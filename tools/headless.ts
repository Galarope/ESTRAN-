import { App } from '../src/game/engine.ts';
import { Renderer, VW, VH } from '../src/gfx/renderer.ts';
import { Input } from '../src/core/input.ts';
import { SILENT } from '../src/audio/audio.ts';
import { memoryStore, Saves } from '../src/game/save.ts';
import { newState } from '../src/game/state.ts';
import { savePng } from './png.ts';

export function makeApp(seed = 7) {
  const app = new App(new Renderer(), new Input(), SILENT, new Saves(memoryStore));
  app.state = newState(seed);
  return app;
}
export const run = (app: App, s: number, draw = false) => {
  for (let k = 0; k < s * 60; k++) {
    app.tick(1 / 60);
    if (draw && k % 6 === 0) app.draw();
  }
};
export function shot(app: App, name: string, k = 3) {
  app.draw();
  const o = app.r.out;
  savePng(`shots/${name}.png`, VW, VH, (x, y) => {
    const c = o[y * VW + x];
    return [c & 255, (c >> 8) & 255, (c >> 16) & 255];
  }, k);
}
/** Planche de plusieurs captures. */
export function sheet(app: App, name: string, cols: number, list: (() => void)[]) {
  const rows = Math.ceil(list.length / cols), buf: Uint32Array[] = [];
  for (const f of list) {
    f();
    app.draw();
    buf.push(app.r.out.slice());
  }
  savePng(`shots/${name}.png`, VW * cols + (cols - 1) * 4, VH * rows + (rows - 1) * 4, (x, y) => {
    const c = Math.floor(x / (VW + 4)), r = Math.floor(y / (VH + 4)), b = buf[r * cols + c], ix = x - c * (VW + 4), iy = y - r * (VH + 4);
    if (!b || ix >= VW || iy >= VH) return [0, 0, 0];
    const v = b[iy * VW + ix];
    return [v & 255, (v >> 8) & 255, (v >> 16) & 255];
  }, 2);
}
