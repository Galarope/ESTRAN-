/** Partie complète jouée par le robot : `npm run sim [graine] [promeneur]`. */
import { makeApp } from './headless.ts';
import { Bot, setStep } from './bot.ts';
import { speciesCount, trusted } from '../src/game/state.ts';
setStep(1 / 30);
const app = makeApp(Number(process.argv[2] ?? 7)), bot = new Bot(app, true);
bot.casual = process.argv[3] === 'promeneur';
bot.start();
let sea = 0;
const wall = Date.now();
while (app.state.day < 28) {
  const d = app.state.day, f = app.state.stats.faint;
  const t = bot.day();
  sea += t;
  const S = app.state;
  console.log(`J${d} ${Math.round(t)}s | ${S.sols} sols | cloches ${S.bells.length} | reliques ${S.relics.length} | bouteilles ${S.bottles.length} | espèces ${speciesCount(S)} | refuges ${S.refuges.filter(Boolean).length} | quêtes ${Object.values(S.quests).filter((q) => q === 'done').length}${S.stats.faint > f ? ' | ÉVANOUIE' : ''}`);
  if (S.day === d) throw new Error('Jour bloqué ' + d);
}
bot.village();
const S = app.state;
let res: string;
if (S.bells.length === 5) {
  bot.leave(S.refuges[4] ? 4 : 3);
  res = bot.finale();
} else {
  // Sans les cloches : convaincre le village d'embarquer, puis attendre la vague.
  const g = bot.g!;
  bot.use(g.ents.find((e) => 'who' in e && e.who === 'josse')!);
  bot.settle('village');
  bot.settle();
  console.log('évacuation', !!S.flags.evac);
  if (!S.endings.length) {
    bot.leave(-1);
    for (let k = 0; k < 60 * 400 && !S.endings.length; k += 30) bot.tick(30);
  }
  res = S.endings.join(',');
}
console.log('FIN', res, '| confiance', trusted(S), '| battant', !!S.flags.battant, '| quêtes actives', Object.entries(S.quests).filter(([, v]) => v === 'active').map(([k]) => k).join(','));
console.log('reliques manquantes', Array.from({ length: 30 }, (_, k) => k).filter((k) => !S.relics.includes(k)).join(','), '| gagné', S.stats.earned, '| améliorations', S.ups.join(','));
console.log(`temps en mer ${(sea / 3600).toFixed(2)} h ; simulation ${Math.round((Date.now() - wall) / 1000)} s`);
