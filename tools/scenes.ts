/** Captures de contrôle, sans navigateur. */
import { makeApp, run, sheet } from './headless.ts';
import { openTitle } from '../src/ui/title.ts';
import { startDay } from '../src/ui/screens.ts';
import { Play } from '../src/game/play.ts';
import { tx } from '../src/game/ents/base.ts';
const app = makeApp();
const at = (day: number, x: number, y: number, tide: number, setup?: (g: Play) => void) => () => {
  app.state.day = day;
  app.state.flags.vu28 = app.state.flags.vu22 = app.state.flags.vu15 = 1;
  const g = new Play(app, 'mer');
  app.replace(g);
  g.tide = tide;
  g.S.snap = null;
  for (let k = 0; k <= 50; k++) g.t.update(5, g.level((tide * k) / 50));
  g.p.x = tx(x);
  g.p.y = tx(y);
  g.p.heat = 80;
  setup?.(g);
  run(app, 1.2);
  g.toasts = [];
  g.banner.t = 9;
};
const which = process.argv[2] ?? 'a';
if (which === 'a') sheet(app, 'sceneA', 2, [
  () => { openTitle(app); run(app, 3); },
  () => { startDay(app); run(app, 1); },
  at(1, 80, 34, 0.1),
  at(2, 58, 78, 0.4),
  at(5, 90, 46, 0.4),
  at(5, 104, 60, 0.45),
]);
if (which === 'b') sheet(app, 'sceneB', 2, [
  at(12, 40, 128, 0.45),
  at(14, 116, 140, 0.45),
  at(14, 96, 116, 0.45),
  at(16, 46, 164, 0.45),
  at(24, 96, 184, 0.45),
  at(25, 98, 199, 0.45, (g) => { g.openGate(1); g.openGate(2); g.openGate(3); g.S.tools.push('lanterne'); for (let k = 0; k < 90; k++) g.t.update(1, g.level()); }),
]);
if (which === 'c') sheet(app, 'sceneC', 2, [
  at(4, 74, 82, 0.4, (g) => { g.S.refuges[0] = true; }),
  at(7, 80, 60, 0.4),
  at(19, 60, 80, 0.7),
  at(10, 40, 50, 0.5),
  at(23, 96, 172, 0.5),
  () => { app.state.bells = ['cadette', 'dormeuse', 'noyee', 'chanteuse', 'reine']; app.state.flags.battant = 1; at(28, 88, 214, 0.2)(); },
]);
