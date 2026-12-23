import { describe, expect, it } from 'vitest';
import { CRAN, H, M, Terrain, W, WALL } from '../src/world/terrain.ts';

/** Une plage plate à -40 avec une cuvette à -60 ; la mer tout au sud. */
function beach() {
  const t = new Terrain();
  t.h.fill(-40);
  t.mat.fill(M.SAND);
  for (let y = 200; y < H; y++) for (let x = 0; x < W; x++) t.h[y * W + x] = -300;
  for (let y = 100; y <= 104; y++) for (let x = 50; x <= 54; x++) t.h[y * W + x] = -60;
  t.base.set(t.h);
  t.computeSills();
  t.fillAll(0);
  return t;
}
const settle = (t: Terrain, level: number) => {
  for (let k = 0; k < 400; k++) t.update(0.5, level);
};
const mid = 102 * W + 52;
describe('eau', () => {
  it('la mer en partant laisse une mare dans la cuvette', () => {
    const t = beach();
    settle(t, -120);
    expect(t.depth(mid)).toBeCloseTo(20, 0);
    expect(t.depth(120 * W + 80)).toBeLessThan(0.5);
  });
  it('une tranchée jusqu’à la mer abaisse la mare de la profondeur creusée', () => {
    const t = beach();
    settle(t, -120);
    for (let y = 105; y < 200; y++) t.dig(y * W + 52, 2);
    settle(t, -120);
    expect(t.depth(mid)).toBeCloseTo(20 - 2 * CRAN, 0);
  });
  it('un mur retient l’eau, une vanne ouverte la relâche', () => {
    const t = beach();
    for (let y = 60; y <= 70; y++) for (let x = 60; x <= 70; x++) if (x === 60 || x === 70 || y === 60 || y === 70) t.wall[y * W + x] = WALL.YS;
    t.computeSills();
    t.fillAll(0);
    settle(t, -120);
    const i = 65 * W + 65;
    expect(t.depth(i)).toBeGreaterThan(30);
    t.wall[70 * W + 65] = 0;
    t.computeSills();
    settle(t, -120);
    expect(t.depth(i)).toBeLessThan(1);
  });
  it('la marée montante recouvre tout', () => {
    const t = beach();
    settle(t, -120);
    settle(t, 0);
    expect(t.depth(120 * W + 80)).toBeCloseTo(40, 0);
  });
  it('les travaux se sauvegardent et s’effacent', () => {
    const t = beach();
    t.dig(mid, 1);
    expect(t.works()).toHaveLength(1);
    t.resetWorks();
    expect(t.works()).toHaveLength(0);
  });
});
