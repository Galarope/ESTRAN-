import { ITEMS, SPECIES } from '../data/items.ts';

export const SAVE_VERSION = 2;

export interface TideSnap {
  /** Avancement 0..1 et étirement de la marée. */
  t: number; k?: number; x: number; y: number; heat: number; basket: Record<string, number>;
  taken: string[]; works: [number, number][]; sand: number; gates: number[]; finds: string[];
}
export interface State {
  v: number;
  seed: number;
  day: number;
  sols: number;
  tools: string[];
  ups: string[];
  store: Record<string, number>;
  relics: number[];
  bottles: number[];
  species: Record<string, number>;
  bells: string[];
  refuges: boolean[];
  quests: Record<string, 'active' | 'done'>;
  flags: Record<string, number>;
  meal: string;
  /** Carte dévoilée, en blocs de 4×4 cases. */
  seen: string;
  stats: { tides: number; earned: number; dug: number; drained: number; faint: number; time: number };
  endings: string[];
  cycle: number;
  snap: TideSnap | null;
}

export function newState(seed = (Math.random() * 1e9) | 0): State {
  return {
    v: SAVE_VERSION, seed, day: 1, sols: 0, tools: ['pelle'], ups: [], store: {}, relics: [], bottles: [], species: {},
    bells: [], refuges: [false, false, false, false, false], quests: {}, flags: {}, meal: '', seen: '',
    stats: { tides: 0, earned: 0, dug: 0, drained: 0, faint: 0, time: 0 }, endings: [], cycle: 1, snap: null,
  };
}
/** Nouvelle lunaison : on garde le savoir et l'outillage, le monde recommence. */
export function nextCycle(s: State): State {
  const n = newState(s.seed + 7919);
  return { ...n, cycle: s.cycle + 1, sols: Math.round(s.sols / 2), tools: [...s.tools], ups: [...s.ups], species: { ...s.species }, seen: s.seen, endings: [...s.endings], stats: { ...s.stats }, flags: { tuto: 1 } };
}

export const total = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
export const give = (r: Record<string, number>, id: string, n = 1) => {
  const v = (r[id] ?? 0) + n;
  if (v > 0) r[id] = v;
  else delete r[id];
};
export const hasAll = (r: Record<string, number>, need: Record<string, number>) => Object.entries(need).every(([k, n]) => (r[k] ?? 0) >= n);
export const takeAll = (r: Record<string, number>, need: Record<string, number>) => Object.entries(need).forEach(([k, n]) => give(r, k, -n));

export function capacity(s: State): number {
  const base = s.ups.includes('hotte3') ? 32 : s.ups.includes('hotte2') ? 20 : 12;
  return base + (s.meal === 'cotriade' ? 8 : s.meal === 'armoricaine' ? 4 : 0);
}
export function sellPrice(s: State, id: string, market: boolean): number {
  const k = (market ? 1.5 : 1) * (s.meal === 'cidre' ? 1.25 : 1);
  return Math.max(1, Math.round(ITEMS[id].price * k));
}
export const speciesCount = (s: State) => SPECIES.filter((k) => s.species[k.id]).length;

/** Quêtes qui ont gagné la confiance d'un habitant. */
export const TRUST: Record<string, string> = {
  gwenole: 'battant', corentine: 'alliance', bran: 'yann', aurelie: 'cabinet3', pepin: 'tetu', josse: 'refuges', anselme: 'preuves',
};
export const trusted = (s: State) => Object.values(TRUST).filter((q) => s.quests[q] === 'done').length + (s.ups.includes('barque') ? 1 : 0);
export const EVACUATE = 4;
