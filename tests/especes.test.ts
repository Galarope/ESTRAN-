import { describe, expect, it } from 'vitest';
import { makeApp } from '../tools/headless.ts';
import { Play } from '../src/game/play.ts';
import { SPECIES } from '../src/data/items.ts';
import { Mussels } from '../src/game/ents/items.ts';
import { Octopus } from '../src/game/ents/creatures.ts';

describe('espèces', () => {
  it('les 24 apparaissent, sur au moins trois marées chacune', () => {
    const days: Record<string, number> = Object.fromEntries(SPECIES.map((s) => [s.id, 0]));
    const app = makeApp(5);
    for (let d = 1; d < 28; d++) {
      app.state.day = d;
      app.state.snap = null;
      const g = new Play(app, 'mer');
      const ids = new Set(g.ents.flatMap((e) => ['item', 'id', 'kind', 'sp'].map((k) => (e as unknown as Record<string, unknown>)[k]).map((v) => (v && typeof v === 'object' && 'id' in v ? (v as { id: string }).id : v)).filter((v): v is string => typeof v === 'string' && v in days)));
      if (g.ents.some((e) => e instanceof Mussels)) ids.add('moule');
      if (g.ents.some((e) => e instanceof Octopus)) ids.add('poulpe');
      for (const i of ids) days[i]++;
    }
    expect(Object.entries(days).filter(([, n]) => n < 3)).toEqual([]);
  });
});
