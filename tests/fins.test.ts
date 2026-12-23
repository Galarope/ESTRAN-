import { describe, expect, it } from 'vitest';
import { scene } from './helpers.ts';
import { BELLS } from '../src/data/bells.ts';

const T = 60_000, five = BELLS.map((b) => b.id);
const wait = (bot: ReturnType<typeof scene>['bot'], max = 60 * 420) => {
  for (let k = 0; k < max && !bot.app.state.endings.length; k += 30) bot.tick(30);
};
describe('les quatre fins', () => {
  it('La Réponse : cinq cloches, puis la Sourde', () => {
    const { bot, S } = scene(28, (s) => { s.bells = [...five]; s.flags.battant = 1; });
    bot.finale();
    wait(bot);
    expect(S.endings, bot.log.join('\n')).toEqual(['reponse']);
  }, T);
  it('Le Long Souffle : cinq cloches, sans battant', () => {
    const { bot, S } = scene(28, (s) => { s.bells = [...five]; s.refuges[4] = true; }, 4);
    bot.finale();
    wait(bot);
    expect(S.endings, bot.log.join('\n')).toEqual(['souffle']);
  }, T);
  it('Les Barques et Port-Muet : la vague arrive', () => {
    for (const [evac, id] of [[1, 'barques'], [0, 'silence']] as const) {
      const { bot, S, g } = scene(28, (s) => { if (evac) s.flags.evac = 1; });
      g.tide = 0.9;
      wait(bot);
      expect(S.endings).toEqual([id]);
    }
  }, T);
});
