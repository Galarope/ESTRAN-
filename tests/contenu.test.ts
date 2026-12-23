import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hasGlyph } from '../src/gfx/font.ts';
import { icon } from '../src/gfx/icons.ts';
import { ITEMS, RECIPES, SPECIES, UPGRADES } from '../src/data/items.ts';
import { CHATTER, hint, QUESTS } from '../src/data/quests.ts';
import { BOTTLES, RELICS } from '../src/data/relics.ts';
import { levelAt, TIDES } from '../src/data/tides.ts';
import { BELLS, LULLABY, RHYME } from '../src/data/bells.ts';
import { ENDINGS } from '../src/data/endings.ts';
import { parseTrack, SONGS } from '../src/audio/songs.ts';
import { newState, TRUST } from '../src/game/state.ts';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(d + '/' + f).isDirectory() ? files(d + '/' + f) : f.endsWith('.ts') ? [d + '/' + f] : []));
describe('contenu', () => {
  it('28 marées, 24 espèces, 30 reliques, 12 pages, 5 cloches, 4 fins', () => {
    expect([TIDES.length, SPECIES.length, RELICS.length, BOTTLES.length, BELLS.length, Object.keys(ENDINGS).length]).toEqual([28, 24, 30, 12, 5, 4]);
  });
  it('la police sait dessiner chaque caractère écrit dans le jeu', () => {
    const bad = new Set<string>();
    for (const f of files('src').filter((n) => /data|ui|game/.test(n))) {
      const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) for (const c of (m[1] ?? m[2]).replace(/\\n/g, '').replace(/\\u00a0/g, '')) if (c.charCodeAt(0) > 126 && !hasGlyph(c)) bad.add(c + ' ' + f);
    }
    expect([...bad]).toEqual([]);
  });
  it('quêtes : prérequis, objets et progression existent', () => {
    const ids = new Set(QUESTS.map((q) => q.id));
    expect(ids.size).toBe(QUESTS.length);
    for (const q of QUESTS) {
      for (const a of q.after ?? []) expect(ids.has(a), `${q.id} après ${a}`).toBe(true);
      for (const k of Object.keys(q.need ?? {})) expect(k in ITEMS, `${q.id} : ${k}`).toBe(true);
      if (q.done) expect(typeof q.done(newState(1))).toBe('boolean');
      expect(!!q.done || !!q.need, q.id).toBe(true);
    }
    for (const q of Object.values(TRUST)) expect(ids.has(q), q).toBe(true);
    for (let d = 1; d <= 28; d++) expect(hint({ ...newState(1), day: d }).length).toBeGreaterThan(5);
    expect(Object.keys(CHATTER).length).toBeGreaterThan(6);
  });
  it('recettes et améliorations n’utilisent que des objets réels et dessinés', () => {
    for (const r of RECIPES) for (const k of Object.keys(r.needs)) expect(k in ITEMS, r.id).toBe(true);
    for (const u of UPGRADES) {
      for (const k of Object.keys(u.mats)) expect(k in ITEMS, u.id).toBe(true);
      expect(icon(u.icon), u.id).toBeTruthy();
      if (u.needs) expect(UPGRADES.some((v) => v.id === u.needs) || ['pompe', 'casque', 'lanterne', 'epuisette', 'conque'].includes(u.needs), u.id).toBe(true);
    }
    for (const k of Object.keys(ITEMS)) expect(icon(k), k).toBeTruthy();
    RELICS.forEach((_, n) => expect(icon('relique' + n)).toBeTruthy());
  });
  it('la mer descend de plus en plus bas et remonte toujours', () => {
    expect(Math.min(...TIDES.map((d) => d.low))).toBe(TIDES[27].low);
    for (const d of TIDES) {
      expect(levelAt(d.low, 0.4)).toBeLessThan(d.low + 8);
      expect(levelAt(d.low, 1)).toBeGreaterThan(-20);
    }
  });
  it('comptine et berceuse nomment chacune les cinq notes', () => {
    for (const l of [RHYME, LULLABY]) expect([...l].sort()).toEqual([0, 1, 2, 3, 4]);
  });
  it('chaque piste musicale se lit et s’aligne sur sa boucle', () => {
    for (const [id, s] of Object.entries(SONGS)) {
      const L = s.tracks.map((t) => parseTrack(t.notes));
      const max = Math.max(...L.map((t) => t.len));
      for (const t of L) {
        expect(max % t.len, `${id} : ${L.map((k) => k.len)}`).toBe(0);
        for (const e of t.ev) expect(e.midi).toBeGreaterThan(20);
      }
    }
  });
});
