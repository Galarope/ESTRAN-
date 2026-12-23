/** Planches de contrôle des menus : `node tools/ecrans.ts`. */
import { run, sheet } from './headless.ts';
import { scene } from '../tests/helpers.ts';
import { HelpScreen, SettingsScreen } from '../src/ui/title.ts';
import { openJournal, openKitchen, openMap, openSell, openShop, showEnding, showRecap } from '../src/ui/screens.ts';
import { Dialog } from '../src/ui/dialog.ts';
import type { Play } from '../src/game/play.ts';
const { app, g, S } = scene(20, (s) => {
  s.store = { bois: 12, corde: 7, laiton: 6, huile: 3, coque: 9, crevette: 9, homard: 3, moule: 12, hippocampe: 1 };
  s.sols = 620;
  s.relics = Array.from({ length: 21 }, (_, k) => k);
  s.bottles = [0, 1, 2, 3, 4, 6];
  s.species = { coque: 4, homard: 1, crevette: 9, moule: 12, hippocampe: 1 };
  s.bells = ['cadette', 'noyee'];
  s.refuges = [true, true, true, false, false];
  s.quests = { mare: 'done', refuges: 'active', alliance: 'active', berceuse: 'active' };
  s.flags.cuisine = 1;
  s.seen = '';
});
run(app, 0.3);
const with_ = (f: (p: Play) => void) => () => { app.stack.length = 1; f(g); run(app, 0.4); };
sheet(app, 'ecransA', 2, [0, 1, 2, 3, 4, 5].map((t) => with_((p) => openJournal(p, t))));
sheet(app, 'ecransB', 2, [
  with_((p) => openSell(p, () => {})), with_((p) => openShop(p, () => {})), with_((p) => openKitchen(p, () => {})), with_(openMap),
  with_(() => app.push(new HelpScreen(app))), with_(() => app.push(new SettingsScreen(app))),
]);
sheet(app, 'ecransC', 2, [
  with_(() => { app.push(new Dialog(app, [{ who: 'corentine', text: 'Il a suivi le Gois, un soir de grande marée, pour voir. J’ai lancé mon alliance derrière lui.' }])); run(app, 3); }),
  () => { showRecap(app, { why: 'evanouie', haul: { coque: 2, moule: 5 }, lost: { moule: 3 }, finds: ['Cadenas sans porte'], sols: 34, day: 20, slept: false }); run(app, 3); },
  ...['reponse', 'souffle', 'barques', 'silence'].map((id) => () => { showEnding(app, id); run(app, 2); }),
]);
