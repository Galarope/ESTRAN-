import { makeApp } from '../tools/headless.ts';
import { Bot } from '../tools/bot.ts';
import { Play } from '../src/game/play.ts';
import type { State } from '../src/game/state.ts';

/** Place le robot sur l'estran un jour donné, équipé comme à ce moment de la partie. */
export function scene(day: number, setup: (s: State) => void = () => {}, refuge = -1) {
  const app = makeApp(11), S = app.state;
  S.day = day;
  S.tools.push('epuisette', 'conque', 'lanterne');
  if (day > 9) S.tools.push('pompe');
  S.ups.push('bottes', 'hotte2');
  setup(S);
  const g = new Play(app, 'mer', refuge);
  app.replace(g);
  g.tide = 0.3;
  for (let k = 0; k < 60; k++) g.t.update(3, g.level());
  return { app, S, g, bot: new Bot(app) };
}
