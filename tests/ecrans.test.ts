import { describe, expect, it } from 'vitest';
import { makeApp, run } from '../tools/headless.ts';
import { scene } from './helpers.ts';
import { load, openTitle, HelpScreen, SettingsScreen } from '../src/ui/title.ts';
import { openBag, openJournal, openKitchen, openMap, openPause, openSell, openShop, showEnding, showRecap, startDay } from '../src/ui/screens.ts';
import { ENDINGS } from '../src/data/endings.ts';
import { Play } from '../src/game/play.ts';
import type { Action } from '../src/core/input.ts';

const mash = (app: ReturnType<typeof makeApp>, keys: Action[]) => {
  for (const k of keys) {
    app.input.press(k);
    app.tick(1 / 60);
    app.input.release(k);
    app.tick(1 / 60);
    app.draw();
  }
};
const rich = () => {
  const s = scene(20, (S) => {
    S.store = { bois: 40, corde: 40, laiton: 40, huile: 40, coque: 9, crevette: 9, homard: 3, moule: 12 };
    S.sols = 9999;
    S.relics = Array.from({ length: 30 }, (_, k) => k);
    S.bottles = Array.from({ length: 12 }, (_, k) => k);
    S.species = { coque: 4, homard: 1 };
    S.flags.cuisine = 1;
  });
  run(s.app, 0.2);
  return s;
};
describe('écrans', () => {
  it('le titre et l’aide s’affichent et se parcourent', () => {
    const app = makeApp();
    openTitle(app);
    run(app, 1, true);
    mash(app, ['down', 'down', 'up']);
    app.push(new HelpScreen(app));
    mash(app, ['right', 'right', 'back']);
    app.push(new SettingsScreen(app));
    mash(app, ['right', 'down', 'left', 'down', 'act', 'down', 'right', 'down', 'act', 'down', 'act', 'back']);
  });
  it('chaque menu s’ouvre, se parcourt et se referme', () => {
    const { app, g } = rich();
    for (const open of [openPause, openBag, openMap, (p: Play) => openSell(p, () => {}), (p: Play) => openShop(p, () => {}), (p: Play) => openKitchen(p, () => {}), ...[0, 1, 2, 3, 4, 5].map((t) => (p: Play) => openJournal(p, t))]) {
      open(g);
      expect(app.top).not.toBe(g);
      mash(app, ['down', 'down', 'right', 'up', 'left', 'down', 'back']);
      for (let k = 0; k < 4 && app.top !== g; k++) mash(app, ['back']);
      expect(app.top).toBe(g);
    }
  });
  it('acheter et vendre ne fait jamais passer sous zéro', () => {
    const { app, g, S } = rich();
    for (const open of [openShop, openKitchen, openSell]) {
      open(g, () => {});
      for (let k = 0; k < 30; k++) mash(app, k % 3 ? ['act'] : ['down', 'act']);
      for (let k = 0; k < 6 && app.top !== g; k++) mash(app, ['back']);
    }
    expect(S.sols).toBeGreaterThanOrEqual(0);
    for (const n of Object.values(S.store)) expect(n).toBeGreaterThan(0);
    expect(new Set(S.ups).size).toBe(S.ups.length);
  });
  it('bilans et fins vont jusqu’au bout', () => {
    for (const id of Object.keys(ENDINGS)) {
      const app = makeApp();
      showEnding(app, id);
      for (let k = 0; k < 14; k++) {
        run(app, 0.6);
        app.draw();
        mash(app, ['act']);
      }
      expect(app.stack.length).toBeGreaterThan(0);
    }
    const app = makeApp();
    startDay(app);
    showRecap(app, { why: 'evanouie', haul: { coque: 2 }, lost: { moule: 3 }, finds: ['Un bouton'], sols: 12, day: 2, slept: false });
    run(app, 2, true);
    mash(app, ['act', 'act']);
  });
  it('recharger en pleine marée retrouve la même situation', () => {
    const { app, g, bot } = scene(8);
    bot.goto(80 * 16 + 8, 40 * 16 + 8, { near: 2 });
    bot.digTile(82, 44, 2);
    g.basket.coque = 3;
    app.save();
    (g as unknown as { snapshot(): void }).snapshot();
    const s = app.saves.read(app.slot)!, { x, y } = g.p, tide = g.tide;
    expect(s.snap).toBeTruthy();
    const b = makeApp();
    b.saves = app.saves;
    load(b, app.slot);
    run(b, 1.5);
    const h = b.stack.find((k) => k instanceof Play) as Play;
    expect(h.mode).toBe('mer');
    expect(Math.hypot(h.p.x - x, h.p.y - y)).toBeLessThan(4);
    expect(h.tide).toBeCloseTo(tide, 1);
    expect(h.basket.coque).toBe(3);
    expect(h.t.works().length).toBe(g.t.works().length);
  });
});
