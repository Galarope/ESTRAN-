import { App } from './game/engine.ts';
import { Renderer, VH, VW } from './gfx/renderer.ts';
import { bindDom, Input } from './core/input.ts';
import { WebSound } from './audio/audio.ts';
import { memoryStore, Saves, type Store } from './game/save.ts';
import { openTitle } from './ui/title.ts';

function storage(): Store {
  try {
    localStorage.setItem('estran.test', '1');
    localStorage.removeItem('estran.test');
    return localStorage;
  } catch {
    return memoryStore;
  }
}

const canvas = document.querySelector<HTMLCanvasElement>('#jeu')!;
canvas.width = VW;
canvas.height = VH;
const ctx = canvas.getContext('2d', { alpha: false })!;
const image = ctx.createImageData(VW, VH);
const sound = new WebSound();
const input = new Input();
const app = new App(new Renderer(), input, sound, new Saves(storage()));
app.r.out = new Uint32Array(image.data.buffer);

function fit() {
  const dpr = devicePixelRatio || 1, w = innerWidth * dpr, h = innerHeight * dpr;
  let k = Math.min(w / VW, h / VH);
  if (app.settings.scale === 'net' && k >= 1) k = Math.floor(k);
  canvas.style.width = `${(VW * k) / dpr}px`;
  canvas.style.height = `${(VH * k) / dpr}px`;
}
addEventListener('resize', fit);
app.onSettings = () => {
  sound.setVolumes(app.settings.music, app.settings.sfx, app.settings.mute);
  fit();
};
app.onSettings();

const poll = bindDom(input, canvas, VW, VH, () => sound.unlock());
// Libellés réels du clavier (AZERTY, QWERTY…), quand le navigateur les donne.
type Layout = { getLayoutMap?: () => Promise<Map<string, string>> };
const kb = (navigator as Navigator & { keyboard?: Layout }).keyboard;
const label = (get: (c: string) => string) => {
  const u = (c: string) => get(c).toUpperCase();
  app.keys = { move: u('KeyW') + u('KeyA') + u('KeyS') + u('KeyD'), act: u('KeyE'), tool: u('KeyX'), alt: u('KeyC'), bag: 'Tab', map: u('Semicolon') === 'M' ? 'M' : u('KeyM'), log: u('KeyL'), next: u('KeyR') };
};
kb?.getLayoutMap?.().then((m) => label((c) => m.get(c) ?? c.slice(3))).catch(() => {});

document.addEventListener('visibilitychange', () => {
  sound.suspend(document.hidden);
  if (document.hidden) {
    const g = app.top as { snapshot?: () => void } | undefined;
    g?.snapshot?.();
    input.press('pause');
  }
});

openTitle(app);
const STEP = 1 / 60;
let last = performance.now(), acc = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  try {
    poll();
    let n = 0;
    while (acc >= STEP && n++ < 5) {
      app.tick(STEP);
      acc -= STEP;
    }
    if (!n) return;
    app.draw();
    ctx.putImageData(image, 0, 0);
    sound.update();
  } catch (e) {
    // Une erreur ne doit jamais coûter la partie : elle est déjà sauvegardée.
    console.error(e);
    document.querySelector('#erreur')!.textContent = 'Une erreur est survenue. Recharge la page : ta partie est sauvegardée.';
    acc = 0;
  }
}
requestAnimationFrame(frame);
if (import.meta.env.DEV) Object.assign(window, { app });
