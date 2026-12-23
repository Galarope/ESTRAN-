import { describe, expect, it } from 'vitest';
import { parseSave, Saves, type Store } from '../src/game/save.ts';
import { newState, nextCycle } from '../src/game/state.ts';

const fake = (): Store & { m: Map<string, string> } => {
  const m = new Map<string, string>();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};
describe('sauvegardes', () => {
  it('relit exactement ce qui a été écrit', () => {
    const st = fake(), s = newState(3);
    Object.assign(s, { day: 9, sols: 120, relics: [1, 4], bells: ['cadette'], flags: { tuto: 1 }, quests: { mare: 'done' }, store: { bois: 3 } });
    s.snap = { t: 0.4, k: 1.2, x: 900, y: 1200, heat: 80, basket: { coque: 2 }, taken: ['a'], works: [[2000, -12]], sand: 2, gates: [1], finds: [] };
    new Saves(st).write(0, s);
    expect(new Saves(st).read(0)).toEqual(s);
  });
  it('une sauvegarde abîmée est remplacée par sa copie de secours', () => {
    const st = fake(), sv = new Saves(st), s = newState(3);
    s.day = 4;
    sv.write(1, s);
    s.day = 5;
    sv.write(1, s);
    st.m.set('estran.save.1', '{"v":2,"day":');
    expect(sv.read(1)?.day).toBe(4);
  });
  it('écrire par-dessus une sauvegarde abîmée ne détruit pas la copie saine', () => {
    const st = fake(), sv = new Saves(st), s = newState(3);
    s.day = 4;
    sv.write(1, s);
    s.day = 5;
    sv.write(1, s);
    st.m.set('estran.save.1', 'xx');
    s.day = 6;
    sv.write(1, s);
    st.m.set('estran.save.1', 'xx');
    expect(sv.read(1)?.day).toBe(4);
  });
  it('répare les valeurs absurdes et refuse le reste', () => {
    const s = parseSave(JSON.stringify({ v: 1, day: 99, sols: -5, tools: 3, store: { bois: 'x', inconnu: 4, corde: 2 }, relics: [1, 1, 999, 'a'], refuges: null, quests: { a: 'bof' } }))!;
    expect(s).toMatchObject({ v: 2, day: 28, sols: 0, tools: ['pelle'], store: { corde: 2 }, relics: [1], quests: {}, endings: [], cycle: 1 });
    for (const bad of [null, '', 'null', '[]', '{}', '3', '{"v":99,"day":3}']) expect(parseSave(bad)).toBeNull();
  });
  it('trois emplacements indépendants, effaçables', () => {
    const sv = new Saves(fake());
    for (const n of [0, 1, 2]) sv.write(n, { ...newState(n), day: n + 1 });
    sv.erase(1);
    expect([0, 1, 2].map((n) => sv.read(n)?.day)).toEqual([1, undefined, 3]);
  });
  it('un stockage plein ou interdit ne fait pas planter le jeu', () => {
    const boom = () => { throw new Error('quota'); };
    const sv = new Saves({ getItem: boom, setItem: boom, removeItem: boom });
    expect(sv.write(0, newState())).toBe(false);
    expect(sv.read(0)).toBeNull();
    expect(sv.settings().music).toBeGreaterThan(0);
    sv.erase(0);
  });
  it('la nouvelle lunaison garde l’outillage et remet le monde à zéro', () => {
    const s = newState(1);
    Object.assign(s, { day: 28, sols: 301, tools: ['pelle', 'conque'], bells: ['reine'], endings: ['barques'] });
    expect(nextCycle(s)).toMatchObject({ day: 1, sols: 151, tools: ['pelle', 'conque'], bells: [], endings: ['barques'], cycle: 2 });
  });
});
