import { newState, SAVE_VERSION, type State } from './state.ts';
import { ITEMS } from '../data/items.ts';
import { RELICS, BOTTLES } from '../data/relics.ts';

export interface Settings { music: number; sfx: number; mute: boolean; tide: number; shake: boolean; scale: 'net' | 'plein' }
export const DEFAULTS: Settings = { music: 0.6, sfx: 0.8, mute: false, tide: 0, shake: true, scale: 'net' };

export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
const mem = new Map<string, string>();
/** Repli en mémoire si le navigateur interdit le stockage. */
export const memoryStore: Store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };

const key = (slot: number) => `estran.save.${slot}`;
const num = (v: unknown, d: number, lo = 0, hi = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const counts = (v: unknown, ok: (k: string) => boolean) => {
  const o: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) if (ok(k) && num(n, 0) > 0) o[k] = Math.floor(num(n, 0));
  return o;
};
const strs = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const ints = (v: unknown, max: number) => (Array.isArray(v) ? [...new Set(v.filter((x) => Number.isInteger(x) && x >= 0 && x < max))] as number[] : []);

/** Relit une sauvegarde quelconque : migre, répare, ou renvoie null si elle est illisible. */
export function parseSave(raw: string | null): State | null {
  if (!raw) return null;
  let o: Partial<State>;
  try {
    o = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!o || typeof o !== 'object' || typeof o.day !== 'number' || typeof o.v !== 'number' || o.v > SAVE_VERSION) return null;
  const d = newState(num(o.seed, 1));
  const s: State = {
    ...d,
    day: Math.round(num(o.day, 1, 1, 28)),
    sols: Math.round(num(o.sols, 0)),
    tools: strs(o.tools),
    ups: strs(o.ups),
    store: counts(o.store, (k) => k in ITEMS),
    relics: ints(o.relics, RELICS.length),
    bottles: ints(o.bottles, BOTTLES.length),
    species: counts(o.species, (k) => k in ITEMS),
    bells: strs(o.bells),
    refuges: d.refuges.map((_, i) => !!o.refuges?.[i]),
    quests: Object.fromEntries(Object.entries(o.quests ?? {}).filter(([, v]) => v === 'active' || v === 'done')) as State['quests'],
    flags: counts(o.flags, () => true),
    meal: typeof o.meal === 'string' ? o.meal : '',
    seen: typeof o.seen === 'string' ? o.seen : '',
    stats: { ...d.stats, ...counts(o.stats, (k) => k in d.stats) },
    // Version 1 : pas de fins mémorisées ni de lunaisons.
    endings: strs(o.endings),
    cycle: num(o.cycle, 1, 1),
    snap: null,
  };
  if (!s.tools.includes('pelle')) s.tools.unshift('pelle');
  const p = o.snap;
  if (p && typeof p === 'object' && num(p.t, -1, -1) >= 0) {
    s.snap = {
      t: num(p.t, 0, 0, 1), k: num(p.k, 1, 1, 1.35), x: num(p.x, 0), y: num(p.y, 0), heat: num(p.heat, 100, 1, 200), basket: counts(p.basket, (k) => k in ITEMS),
      taken: strs(p.taken), works: Array.isArray(p.works) ? p.works.filter((w) => Array.isArray(w) && w.length === 2 && w.every(Number.isInteger)) : [],
      sand: num(p.sand, 0, 0, 20), gates: ints(p.gates, 4), finds: strs(p.finds),
    };
  }
  return s;
}

export class Saves {
  store: Store;
  constructor(store: Store) {
    this.store = store;
  }
  read(slot: number): State | null {
    try {
      return parseSave(this.store.getItem(key(slot))) ?? parseSave(this.store.getItem(key(slot) + '.bak'));
    } catch {
      return null;
    }
  }
  /** Écrit en gardant la version précédente en secours. */
  write(slot: number, s: State): boolean {
    try {
      const old = this.store.getItem(key(slot));
      if (old && parseSave(old)) this.store.setItem(key(slot) + '.bak', old);
      this.store.setItem(key(slot), JSON.stringify(s));
      return true;
    } catch {
      return false;
    }
  }
  erase(slot: number) {
    try {
      this.store.removeItem(key(slot));
      this.store.removeItem(key(slot) + '.bak');
    } catch { /* stockage indisponible */ }
  }
  settings(): Settings {
    try {
      const o = JSON.parse(this.store.getItem('estran.settings') ?? '{}');
      return { music: num(o.music, DEFAULTS.music, 0, 1), sfx: num(o.sfx, DEFAULTS.sfx, 0, 1), mute: !!o.mute, tide: num(o.tide, 0, 0, 2), shake: o.shake !== false, scale: o.scale === 'plein' ? 'plein' : 'net' };
    } catch {
      return { ...DEFAULTS };
    }
  }
  saveSettings(s: Settings) {
    try {
      this.store.setItem('estran.settings', JSON.stringify(s));
    } catch { /* idem */ }
  }
}
