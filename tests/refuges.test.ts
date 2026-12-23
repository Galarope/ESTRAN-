import { describe, expect, it } from 'vitest';
import { makeApp, run } from '../tools/headless.ts';
import { Play } from '../src/game/play.ts';
import { REFUGES } from '../src/world/mapgen.ts';
import { TIDES } from '../src/data/tides.ts';

describe('départs en barque', () => {
  it('on débarque toujours au sec, et rester au refuge ne tue pas', () => {
    const app = makeApp(5), bad: string[] = [];
    app.state.refuges = [true, true, true, true, true];
    app.state.flags.tuto = 1;
    const ref = new Play(app, 'mer');
    for (let n = 0; n < 5; n++) {
      const h = ref.t.base[REFUGES[n].y * 160 + REFUGES[n].x];
      TIDES.forEach((d, k) => {
        if (d.low >= h - 4 || k === 27 || k % 2) return;
        app.state.day = k + 1;
        app.state.snap = null;
        const g = new Play(app, 'mer', n);
        app.replace(g);
        run(app, 15);
        if (!app.stack.includes(g) || g.p.heat < 80 || g.p.depth > 8) bad.push(`${REFUGES[n].name} jour ${k + 1} : chaleur ${Math.round(g.p.heat)}, eau ${Math.round(g.p.depth)}`);
      });
    }
    expect(bad).toEqual([]);
  });
});
