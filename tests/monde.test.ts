import { beforeAll, describe, expect, it } from 'vitest';
import { world } from '../src/game/play.ts';
import { fixedSpots } from '../src/game/spawn.ts';
import { H, W } from '../src/world/terrain.ts';
import { REFUGES } from '../src/world/mapgen.ts';
import { BOTTLES, RELICS } from '../src/data/relics.ts';
import { TIDES } from '../src/data/tides.ts';

/** Cases joignables à pied sec depuis la cale, vannes d'Ys ouvertes ou non. */
let seen: Uint8Array;
const w = world(), t = w.t;
const DEEP = Math.min(...TIDES.map((d) => d.low));
beforeAll(() => {
  seen = new Uint8Array(W * H);
  const q = [29 * W + 80];
  seen[q[0]] = 1;
  while (q.length) {
    const i = q.pop()!, x = i % W, y = (i / W) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + a, Y = y + b, j = Y * W + X;
      if (X < 0 || Y < 0 || X >= W || Y >= H || seen[j] || t.solid[j] || t.wall[j] || t.h[j] < DEEP - 4) continue;
      seen[j] = 1;
      q.push(j);
    }
  }
});
const near = (x: number, y: number) => {
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (seen[(y + b) * W + x + a]) return true;
  return false;
};
describe('monde', () => {
  it('chaque relique et chaque bouteille est joignable', () => {
    const s = fixedSpots(w), bad: string[] = [];
    RELICS.forEach((r, n) => { const p = s.relics[n]; if (!p || !near(p.x, p.y)) bad.push(`${n} ${r.name}`); });
    BOTTLES.forEach((_, n) => { const p = s.bottles[n]; if (!p || !near(p.x, p.y)) bad.push(`bouteille ${n}`); });
    expect(bad).toEqual([]);
  });
  it('chaque refuge et chaque cloche est joignable', () => {
    const bad = REFUGES.filter((r) => !near(r.x, r.y)).map((r) => r.name);
    for (const [k, p] of Object.entries(w.marks)) if (k !== 'gosier' && !near(p.x, p.y)) bad.push(k);
    expect(bad).toEqual([]);
  });
});
