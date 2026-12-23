import { describe, expect, it } from 'vitest';
import { scene } from './helpers.ts';
import { Sleeper } from '../src/game/ents/story.ts';
import { Relic, Unique } from '../src/game/ents/items.ts';

const T = 60_000;
describe('les cinq cloches, jouées aux commandes', () => {
  it('la tranchée vide la Mare au Diable et la Cadette rentre', () => {
    const { bot, S } = scene(4, (s) => (s.refuges[0] = true), 0);
    bot.doMare();
    expect(S.bells, bot.log.join('\n')).toContain('cadette');
  }, T);
  it('le Dormeur se renverse trois fois et lâche la Dormeuse', () => {
    const { bot, S, g } = scene(12, (s) => (s.refuges[1] = true), 1);
    bot.doSleeper();
    expect(g.ents.some((e) => e instanceof Sleeper && e.hasBell), bot.log.join('\n')).toBe(false);
    expect(S.bells, bot.log.join('\n')).toContain('dormeuse');
  }, T);
  it('la pompe vide L’Espérance', () => {
    const { bot, S, g } = scene(14, (s) => (s.refuges[2] = true), 2);
    expect(g.t.depth(138 * 160 + 116)).toBeGreaterThan(12);
    bot.doWreck();
    expect(S.relics, bot.log.join('\n')).toContain(8);
    expect(S.bells, bot.log.join('\n')).toContain('noyee');
  }, T);
  it('la berceuse libère la Chanteuse', () => {
    const { bot, S } = scene(15, (s) => (s.refuges[3] = true), 3);
    bot.doOrgues();
    expect(S.bells, bot.log.join('\n')).toContain('chanteuse');
  }, T);
  it('les trois vannes vident la cathédrale', () => {
    const { bot, S } = scene(25, (s) => (s.refuges[4] = true), 4);
    bot.doYs();
    expect(S.bells, bot.log.join('\n')).toContain('reine');
  }, T);
  it('sauver le dauphin', () => {
    const { bot, S } = scene(5);
    bot.doDolphin();
    expect(S.flags.dauphin).toBe(1);
  }, T);
});

describe('trouvailles difficiles', () => {
  for (const [day, ref, name, ok] of [
    [16, 1, 'alliance', (e: unknown) => e instanceof Unique && e.kind === 'alliance'],
    [26, 4, 'anneau du seuil', (e: unknown) => e instanceof Relic && e.n === 29],
  ] as const) it(`${name} : prise au scaphandre`, () => {
    const { bot, g } = scene(day, (s) => { s.refuges = [true, true, true, true, true]; s.tools.push('casque'); }, ref);
    const e = g.ents.find(ok)!;
    bot.use(e);
    expect(e.dead).toBe(true);
  }, T);
  it('chacun des cinq refuges se répare', () => {
    for (const n of [0, 1, 2, 3, 4]) {
      const { bot, S } = scene([4, 11, 12, 16, 26][n], (s) => (s.store = { bois: 9, corde: 9, laiton: 9 }));
      bot.doRefuge(n);
      expect(S.refuges[n], bot.log.join('\n')).toBe(true);
    }
  }, T);
});
