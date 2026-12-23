import { noise2, hash2, Rng } from '../core/rng.ts';
import { clamp } from '../core/math.ts';
import { INK, SAND, WET, MUD, ROCK, BASALT, GRASS, KELP, SEA, WOOD, YS, RUST, CORAL } from './palette.ts';

/** Textures de sol 64×64, périodiques, dessinées par le code. */
export const TS = 64;
type Fn = (x: number, y: number) => number;
const make = (f: Fn) => {
  const d = new Uint8Array(TS * TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) d[y * TS + x] = f(x, y);
  return d;
};
const n = (x: number, y: number, s: number, seed: number) => noise2(x / s, y / s, seed, TS / s);
const c = (ramp: number, v: number) => ramp + clamp(Math.round(v), 0, 7);

/** Pavage irrégulier : distance aux deux germes les plus proches. */
function cells(count: number, seed: number, sx = 1, sy = 1) {
  const r = new Rng(seed);
  const p = Array.from({ length: count }, () => [r.next() * TS, r.next() * TS, r.next()]);
  return (x: number, y: number) => {
    let a = 1e9, b = 1e9, id = 0, ax = 0, ay = 0;
    for (const [px, py, v] of p) {
      let dx = Math.abs(x - px), dy = Math.abs(y - py);
      const sxn = dx > TS / 2, syn = dy > TS / 2;
      if (sxn) dx = TS - dx;
      if (syn) dy = TS - dy;
      const d = Math.hypot(dx * sx, dy * sy);
      if (d < a) { b = a; a = d; id = v; ax = (x - px) * (sxn ? -1 : 1); ay = (y - py) * (syn ? -1 : 1); } else if (d < b) b = d;
    }
    return { a, edge: b - a, id, ax, ay };
  };
}

export function buildTextures(): Uint8Array[] {
  const ripple = (x: number, y: number, k: number) => Math.sin(((y + n(x, y, 16, 3) * 14) / TS) * Math.PI * 2 * k);
  const sand = make((x, y) => {
    const r = ripple(x, y, 9);
    let v = 5 + (r > 0.72 ? 0.8 : r < -0.8 ? -0.9 : 0) + (n(x, y, 8, 1) - 0.5) * 1.1;
    const h = hash2(x, y, 4);
    if (h > 0.992) v = 7;
    if (h < 0.006) v = 2;
    return c(SAND, v);
  });
  const mud = make((x, y) => {
    const v = 3.4 + (n(x, y, 16, 7) - 0.5) * 2.6 + (n(x, y, 4, 8) - 0.5) * 1.2;
    return hash2(x, y, 9) > 0.99 ? MUD + 6 : c(MUD, v);
  });
  const pebbles = cells(130, 12);
  const shingle = make((x, y) => {
    const q = pebbles(x, y);
    if (q.edge < 0.9) return ROCK + 1;
    const ramp = q.id < 0.5 ? ROCK : q.id < 0.8 ? WET : SAND;
    return c(ramp, 4 + q.id * 1.2 - (q.ax + q.ay) * 0.35);
  });
  const slabs = cells(16, 5, 1, 1.35);
  const rock = make((x, y) => {
    const q = slabs(x, y);
    if (q.edge < 0.8) return ROCK + 1;
    if (n(x, y, 8, 31) > 0.72) return c(KELP, 2 + n(x, y, 4, 32) * 2.4);
    return c(ROCK, 3 + q.id * 1.3 + (n(x, y, 4, 13) - 0.5) * 1.6 - (q.ax + q.ay) * 0.05);
  });
  const grass = make((x, y) => {
    let v = 3.3 + (n(x, y, 16, 21) - 0.5) * 2.2;
    const h = hash2(x, y >> 1, 22);
    if (h > 0.9) v += 1;
    if (h < 0.07) v -= 1;
    return c(GRASS, v);
  });
  const stones = cells(64, 33, 1, 1.2);
  const cobble = make((x, y) => {
    const q = stones(x, y);
    if (q.edge < 1) return hash2(x, y, 2) < 0.3 ? KELP + 2 : ROCK + 1;
    return c(ROCK, 4.6 + q.id * 1.1 - (q.ax + q.ay) * 0.22);
  });
  const kelpbed = make((x, y) => {
    const s = n(x, y, 8, 41);
    if (s > 0.62) return c(KELP, 1.4 + n(x, y, 4, 42) * 3);
    return c(WET, 4 + (n(x, y, 8, 43) - 0.5) * 1.8);
  });
  const hexes = cells(30, 51);
  const basalt = make((x, y) => {
    const q = hexes(x, y);
    if (q.edge < 1) return BASALT;
    return c(BASALT, 2.6 + q.id * 1.8 - (q.ax + q.ay) * 0.1 + (q.edge < 2 ? 0.8 : 0));
  });
  const plank = make((x, y) => {
    const row = y >> 3;
    if ((y & 7) === 7) return WOOD;
    if ((x + row * 23) % 32 === 0) return WOOD + 1;
    return c(WOOD, 3 + hash2(row, 0, 6) * 1.2 + (n(x * 0.5, y * 4, 4, 61) - 0.5) * 1.8 - ((y & 7) === 0 ? -0.8 : 0));
  });
  const pave = make((x, y) => {
    const row = y >> 3, ox = (x + (row & 1) * 8) & 63, col = ox >> 4;
    if ((y & 7) === 7 || (ox & 15) === 15) return YS + 1;
    if (hash2(col, row, 72) < 0.12 && n(x, y, 4, 73) > 0.5) return c(KELP, 3);
    return c(YS, 3 + hash2(col, row, 71) * 1.3 + (n(x, y, 4, 74) - 0.5) * 1.1 + ((y & 7) === 0 ? 0.6 : 0));
  });
  const silt = make((x, y) => {
    const r = ripple(x, y, 6);
    let v = 3.4 + (n(x, y, 16, 81) - 0.5) * 1.6 + (r > 0.8 ? 0.8 : r < -0.85 ? -0.8 : 0);
    if (hash2(x, y, 82) > 0.994) v = 6;
    return c(WET, v);
  });
  const path = make((x, y) => {
    const h = hash2(x, y, 92);
    if (h > 0.97) return ROCK + 5;
    return c(SAND, 3.6 + (n(x, y, 8, 91) - 0.5) * 1.8 - (h < 0.05 ? 1 : 0));
  });
  const seagrass = make((x, y) => {
    const s = n(x, y, 8, 101);
    if (s > 0.45) return c(GRASS, 1.6 + hash2(x, y >> 2, 102) * 3);
    return sand[y * TS + x];
  });
  const abyss = make((x, y) => {
    const q = slabs(x, y);
    if (q.edge < 0.8) return INK;
    if (hash2(x, y, 113) > 0.995) return SEA + 6;
    return c(BASALT, 1.2 + q.id * 1.2 + (n(x, y, 4, 112) - 0.5) * 1.6);
  });
  return [sand, mud, shingle, rock, grass, cobble, kelpbed, basalt, plank, pave, silt, path, seagrass, abyss];
}

/** Décalages qui brouillent les frontières entre matières. */
export const JIT = new Int8Array(TS * TS * 2);
/** Houle : hauteur 0..255, périodique. */
export const WAVE = new Uint8Array(TS * TS);
for (let y = 0; y < TS; y++)
  for (let x = 0; x < TS; x++) {
    const i = y * TS + x;
    JIT[i * 2] = Math.round((n(x, y, 8, 201) - 0.5) * 15 + (hash2(x, y, 203) - 0.5) * 3);
    JIT[i * 2 + 1] = Math.round((n(x, y, 8, 202) - 0.5) * 15 + (hash2(x, y, 204) - 0.5) * 3);
    WAVE[i] = clamp((n(x, y, 8, 211) * 0.6 + n(x, y * 2, 16, 212) * 0.4) * 255, 0, 255);
  }
