import type { Play } from './play.ts';
import { Rng } from '../core/rng.ts';
import { SPECIES } from '../data/items.ts';
import { RELICS, BOTTLES } from '../data/relics.ts';
import { W, H, M, type Terrain } from '../world/terrain.ts';
import { REFUGES, Z, type World } from '../world/mapgen.ts';
import { TIDES } from '../data/tides.ts';
import { Bottle, Burrow, Chest, Mussels, Pickup, Relic, Unique } from './ents/items.ts';
import { Conger, Mimic, Octopus, Swimmer, Walker, Wisp } from './ents/creatures.ts';
import { BellEnt, Cage, Dahut, Dolphin, Lever, Organ, Refuge, Sign, Sleeper, Stand, Stele } from './ents/story.ts';
import { tx } from './ents/base.ts';

const free = (t: Terrain, i: number) => !t.solid[i] && !t.wall[i];
const soft = (t: Terrain, i: number) => t.mat[i] === M.SAND || t.mat[i] === M.SILT || t.mat[i] === M.MUD || t.mat[i] === M.KELPBED || t.mat[i] === M.SEAGRASS;
/** Profondeur retenue par la cuvette une fois la mer partie. */
export const held = (t: Terrain, i: number) => t.sill[i] - t.h[i];

/** Case valide la plus proche d'un point. */
export function nearest(t: Terrain, x: number, y: number, ok: (i: number) => boolean, max = 26): { x: number; y: number } | null {
  for (let r = 0; r <= max; r++) {
    let best: { x: number; y: number } | null = null, bd = 1e9;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const nx = x + i, ny = y + j;
      if (nx < 2 || ny < 28 || nx >= W - 2 || ny >= H - 2 || !ok(ny * W + nx)) continue;
      const d = i * i + j * j;
      if (d < bd) {
        bd = d;
        best = { x: nx, y: ny };
      }
    }
    if (best) return best;
  }
  return null;
}

const spots = new WeakMap<World, { relics: ({ x: number; y: number } | null)[]; bottles: ({ x: number; y: number } | null)[] }>();
/** Emplacements définitifs des reliques et bouteilles (indépendants du jour). */
export function fixedSpots(w: World) {
  let s = spots.get(w);
  if (s) return s;
  const t = w.t, used = new Set<number>();
  const mark = (p: { x: number; y: number } | null) => {
    if (p) used.add(p.y * W + p.x);
    return p;
  };
  const relics = RELICS.map((r) => mark(nearest(t, r.x, r.y, (i) => {
    if (used.has(i) || !free(t, i) || t.zone[i] === Z.LARGE) return false;
    if (r.how === 'mare') return held(t, i) > 6;
    if (r.how === 'coffre') return t.mat[i] === M.PLANK || t.mat[i] === M.PAVE;
    return held(t, i) < 3 && t.mat[i] !== M.PLANK && (r.how !== 'enfoui' || soft(t, i));
  })));
  const bottles = BOTTLES.map((b) => mark(nearest(t, b.x, b.y, (i) => !used.has(i) && free(t, i) && held(t, i) < 3 && t.zone[i] !== Z.LARGE)));
  s = { relics, bottles };
  spots.set(w, s);
  return s;
}

/** Contenu permanent : reliques, cloches, refuges, énigmes. */
export function spawnFixed(g: Play) {
  const { S, w, ents } = g, m = w.marks, t = w.t;
  const { relics, bottles } = fixedSpots(w);
  relics.forEach((p, n) => p && !S.relics.includes(n) && ents.push(new Relic(tx(p.x), tx(p.y), n)));
  bottles.forEach((p, n) => p && !S.bottles.includes(n) && ents.push(new Bottle(tx(p.x), tx(p.y), n)));
  REFUGES.forEach((_, n) => ents.push(new Refuge(n)));
  const uniq = (x: number, y: number, kind: Unique['kind'], flag: string, ok: (i: number) => boolean = (i) => free(t, i) && held(t, i) < 3) => {
    if (S.flags[flag]) return;
    const p = nearest(t, x, y, ok);
    if (p) ents.push(new Unique(tx(p.x), tx(p.y), kind, flag));
  };
  if (!S.tools.includes('conque')) uniq(36, 59, 'conque', 'conque');
  uniq(m.alliance.x, m.alliance.y, 'alliance', 'alliance', (i) => free(t, i) && held(t, i) > 5);
  uniq(86, 70, 'huile', 'huile0');
  uniq(99, 66, 'huile', 'huile1');
  uniq(72, 91, 'huile', 'huile2');
  uniq(104, 84, 'huile', 'huile3');
  const has = (id: string) => S.bells.includes(id);
  if (!has('cadette')) ents.push(new BellEnt(tx(m.mare.x), tx(m.mare.y), 0));
  if (!has('noyee')) ents.push(new BellEnt(tx(m.esperance.x - 1), tx(m.esperance.y + 5), 2));
  ents.push(new Sleeper(tx(m.dormeuse.x), tx(m.dormeuse.y), !has('dormeuse') && !S.flags.libre_dormeuse));
  if (S.flags.libre_dormeuse && !has('dormeuse')) ents.push(new BellEnt(tx(m.dormeuse.x), tx(m.dormeuse.y) + 42, 1));
  ents.push(new Conger(tx(m.esperance.x), tx(m.esperance.y)));
  for (let k = 0; k < 5; k++) ents.push(new Organ(tx(m.orgues.x - 4 + k * 2), tx(m.orgues.y - 4 + (k % 2 ? 0 : 1)), k));
  if (!has('chanteuse')) {
    ents.push(new BellEnt(tx(m.orgues.x), tx(m.orgues.y + 2), 3, () => (S.flags.libre_chanteuse ? '' : 'cachée')));
    ents.push(new Cage(tx(m.orgues.x), tx(m.orgues.y + 2) + 3));
  }
  ents.push(new Stele(tx(m.stele.x), tx(m.stele.y)));
  if (!has('reine')) ents.push(new BellEnt(tx(m.reine.x), tx(m.reine.y), 4));
  for (const n of [1, 2, 3]) ents.push(new Lever(tx(m['levier' + n].x), tx(m['levier' + n].y), n));
  if (S.day >= 23 && S.day < 28) ents.push(new Dahut(tx(m.dahut.x), tx(m.dahut.y + 2)));
  ents.push(new Sign(tx(m.mare.x - 4), tx(m.mare.y + 7), 'MARE AU DIABLE. Peinture à demi effacée : « Ici le bord est tendre. » Une flèche montre le sable, au sud, et le chenal juste derrière.'));
}

/** Contenu du jour, déterminé par la graine et la date. */
export function spawnDaily(g: Play) {
  const { S, w, ents } = g, t = w.t, day = TIDES[S.day - 1], low = day.low;
  const rng = new Rng(S.seed * 31 + S.day * 7717);
  const night = day.weather === 'nuit' || day.weather === 'phospho';
  const dry: number[][] = Array.from({ length: 10 }, () => []), wet: number[][] = Array.from({ length: 10 }, () => []);
  const nearRock = (i: number) => [1, -1, W, -W].some((d) => t.solid[i + d] || t.mat[i + d] === M.ROCK);
  for (let y = 30; y < H - 3; y++) for (let x = 4; x < W - 4; x++) {
    const i = y * W + x, z = t.zone[i];
    if (!free(t, i) || z === Z.LARGE || z === Z.VILLAGE) continue;
    if (held(t, i) > 5 && t.sill[i] > low) wet[z].push(i);
    else if (t.h[i] > low + 3 && held(t, i) < 2) dry[z].push(i);
  }
  const busy = new Set<number>();
  let n = 0;
  const put = (list: number[], ok: (i: number) => boolean, make: (x: number, y: number, id: string) => void) => {
    const id = `${S.day}:${n++}`;
    for (let k = 0; k < 40 && list.length; k++) {
      const i = rng.pick(list);
      if (busy.has(i) || !ok(i)) continue;
      busy.add(i);
      const x = tx(i % W) + rng.int(-3, 3), y = tx((i / W) | 0) + rng.int(-3, 3);
      if (!g.taken.has(id)) make(x, y, id);
      return;
    }
  };
  for (const s of SPECIES) {
    if (s.from && S.day < s.from) continue;
    if (s.night && !night) continue;
    let count = s.n * (day.event === 'crabes' && s.id === 'crabevert' ? 4 : 1);
    if (day.event === 'phospho' && (s.id === 'meduse' || s.id === 'verlune')) count *= 3;
    if (s.move === 'poteau') continue;
    for (let k = 0; k < count; k++) {
      const z = rng.pick(s.zones);
      const src = s.move === 'mare' || s.move === 'nage' ? wet[z] : dry[z];
      const ok = s.move === 'enfoui' ? (i: number) => soft(t, i) : s.move === 'pose' ? nearRock : () => true;
      put(src, ok, (x, y, id) => {
        if (s.move === 'enfoui') ents.push(new Burrow(x, y, s.id, id));
        else if (s.move === 'nage') ents.push(new Swimmer(x, y, s.id, id));
        else if (s.move === 'marche') ents.push(new Walker(x, y, s.id, id));
        else if (s.move === 'cache') ents.push(new Octopus(x, y, id));
        else ents.push(new Pickup(x, y, s.id, id));
      });
    }
  }
  const posts = w.props.filter((p) => p.kind === 'bouchot' && p.v === 0);
  for (let k = 0; k < 18; k++) {
    const p = rng.pick(posts), id = `${S.day}:m${k}`;
    if (busy.has(p.y * W + p.x) || t.h[p.y * W + p.x] < low) continue;
    busy.add(p.y * W + p.x);
    if (!g.taken.has(id)) ents.push(new Mussels(tx(p.x), tx(p.y) + 1, id));
  }
  // Matériaux : le bois près du bord, le métal près des navires.
  const mat = (item: string, zones: number[], count: number) => {
    for (let k = 0; k < count; k++) put(dry[rng.pick(zones)], () => true, (x, y, id) => ents.push(new Pickup(x, y, item, id)));
  };
  const storm = day.event === 'epaves' ? 3 : 1;
  mat('bois', [Z.GREVE, Z.GREVE, Z.GOIS, Z.LAMINAIRES, Z.COQUES, Z.ORGUES], 9 * storm);
  mat('corde', [Z.GREVE, Z.GOIS, Z.BOUCHOTS, Z.COQUES], 6 * storm);
  mat('laiton', S.day < 6 ? [Z.BOUCHOTS, Z.GOIS] : [Z.BOUCHOTS, Z.GOIS, Z.COQUES, Z.COQUES, Z.ORGUES], S.day < 6 ? 1 : 5);
  mat('huile', [Z.GREVE, Z.GOIS, Z.COQUES], storm > 1 ? 4 : 1);
  // Coffres : loin de préférence, là où la dernière mer a découvert.
  const zones = [Z.GREVE, Z.GOIS, Z.BOUCHOTS, Z.LAMINAIRES, Z.COQUES, Z.ORGUES, Z.YS].filter((z) => dry[z].length > 60);
  for (let k = 0; k < 4 + (storm > 1 ? 2 : 0); k++) put(dry[zones[Math.max(0, zones.length - 1 - (k % 4))]], () => true, (x, y, id) => ents.push(new Chest(x, y, id, S.day * 100 + k)));
  if (S.day >= 9 && S.day % 2) put(dry[rng.pick(zones)], () => true, (x, y, id) => ents.push(new Mimic(x, y, id, S.day * 77)));
  if (S.day >= 13) for (let k = 0; k < 2; k++) put(wet[Z.COQUES], (i) => held(t, i) > 8, (x, y) => ents.push(new Conger(x, y)));
  if (S.day >= 23) for (let k = 0; k < 5; k++) put(dry[Z.YS], (i) => (i / W | 0) > 176, (x, y) => ents.push(new Wisp(x, y)));
  if (day.event === 'dauphin') {
    const flat = (i: number) => [-2, -1, 0, 1, 2].every((a) => [-1, 0, 1].every((b) => free(t, i + a + b * W) && soft(t, i + a + b * W) && held(t, i + a + b * W) < 2));
    const p = nearest(t, 92, 46, flat);
    if (p) ents.push(new Dolphin(tx(p.x), tx(p.y)));
  }
}

/** Le dernier jour : cinq socles, un trou, une question. */
export function spawnFinale(g: Play) {
  const m = g.w.marks;
  for (let k = 0; k < 5; k++) g.ents.push(new Stand(tx(m['socle' + k].x), tx(m['socle' + k].y), [3, 1, 4, 2, 0][k]));
  g.ents.push(new Stand(tx(m.sourde.x), tx(m.sourde.y) + 2, 5));
  REFUGES.forEach((_, n) => g.ents.push(new Refuge(n)));
}
