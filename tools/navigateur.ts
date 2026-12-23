/** Essai du jeu compilé dans un vrai Chrome : `npm run build && npm run nav`. */
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { newState, type State } from '../src/game/state.ts';

mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=user-gesture-required'] });
const url = pathToFileURL('dist/index.html').href, errors: string[] = [];
let bad = 0;
const check = (name: string, ok: unknown, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'OK    ' : 'ÉCHEC ', name, more);
};
async function open(save?: Partial<State>, size = { width: 1152, height: 648 }) {
  const c = await browser.newContext({ viewport: size });
  await c.addInitScript((s) => {
    if (s && !localStorage.getItem('estran.save.0')) localStorage.setItem('estran.save.0', s);
    const A = window.AudioContext;
    (window as never as { ctxs: AudioContext[] }).ctxs = [];
    window.AudioContext = class extends A { constructor() { super(); (window as never as { ctxs: AudioContext[] }).ctxs.push(this); } };
  }, save ? JSON.stringify({ ...newState(5), ...save }) : '');
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto(url);
  await p.waitForTimeout(500);
  const key = async (k: string, n = 1, ms = 60) => {
    for (let i = 0; i < n; i++) {
      await p.keyboard.press(k, { delay: 40 });
      await p.waitForTimeout(ms);
    }
  };
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('estran.save.0') ?? 'null')) as Promise<State | null>;
  const shot = (n: string) => p.screenshot({ path: `shots/nav-${n}.png` });
  const fps = () => p.evaluate(() => new Promise<{ fps: number; p95: number }>((ok) => {
    const d: number[] = [];
    let l = performance.now();
    const f = (t: number) => {
      d.push(t - l);
      l = t;
      if (d.length < 180) requestAnimationFrame(f);
      else { d.sort((a, b) => a - b); ok({ fps: Math.round(1000 / (d.reduce((a, b) => a + b) / d.length)), p95: Math.round(d[171]) }); }
    };
    requestAnimationFrame(f);
  }));
  return { p, key, read, shot, fps };
}

async function fresh() {
  const { p, key, read, shot } = await open();
  await shot('titre');
  await key('Enter');
  await p.waitForTimeout(400);
  await shot('emplacements');
  await key('Enter');
  await p.waitForTimeout(1500);
  await shot('intro');
  const audio = await p.evaluate(() => (window as never as { ctxs: AudioContext[] }).ctxs.map((c) => c.state + ' ' + (c.currentTime > 0)));
  check('le son démarre au premier geste', audio[0] === 'running true', audio.join());
  for (let k = 0; k < 40 && !(await read()); k++) await key('Enter', 1, 350);
  const s = await read();
  check('nouvelle partie créée et sauvegardée', s?.day === 1);
  await key('Enter', 30, 90);
  await p.waitForTimeout(600);
  await shot('village');
}
async function sea() {
  const { p, key, read, shot, fps } = await open({ day: 5, flags: { tuto: 1 }, tools: ['pelle', 'epuisette', 'conque'], refuges: [true, false, false, false, false],
    snap: { t: 0.4, x: 80 * 16, y: 46 * 16, heat: 90, basket: { coque: 2 }, taken: [], works: [], sand: 0, gates: [], finds: [] } });
  await key('Enter');
  await p.waitForTimeout(1800);
  await shot('estran');
  const f = await fps();
  check('fluide sur l’estran', f.fps >= 50, JSON.stringify(f));
  await p.keyboard.down('KeyS');
  await p.waitForTimeout(1200);
  await p.keyboard.up('KeyS');
  await key('Digit1');
  await key('KeyX', 3, 380);
  for (const [k, n] of [['Tab', 'besace'], ['KeyM', 'carte'], ['KeyL', 'journal'], ['Escape', 'pause']] as const) {
    await key(k);
    await p.waitForTimeout(250);
    await shot(n);
    await key('Escape');
    await p.waitForTimeout(200);
  }
  await p.waitForTimeout(600);
  await key('Escape');
  await p.waitForTimeout(300);
  const a = await read();
  check('la pause sauvegarde la sortie en cours', a?.snap && a.snap.t > 0.4 && a.snap.y > 46 * 16, JSON.stringify({ t: a?.snap?.t, y: a?.snap?.y, trous: a?.snap?.works.length }));
  check('les trous sont dans la sauvegarde', (a?.snap?.works.length ?? 0) > 0);
  await p.reload();
  await p.waitForTimeout(500);
  await key('Enter');
  await p.waitForTimeout(1800);
  await shot('reprise');
  await key('Escape');
  await p.waitForTimeout(300);
  const b = await read();
  check('recharger la page reprend au même endroit', b?.snap && Math.abs(b.snap.y - a!.snap!.y) < 6 && b.snap.works.length === a!.snap!.works.length);
}
async function late(day: number, x: number, y: number, name: string) {
  const { p, key, shot, fps } = await open({ day, flags: { tuto: 1, vu15: 1, vu22: 1, vu28: 1, battant: 1 }, bells: ['cadette', 'dormeuse', 'noyee', 'chanteuse', 'reine'], tools: ['pelle', 'epuisette', 'conque', 'lanterne', 'pompe'], refuges: [true, true, true, true, true],
    snap: { t: 0.4, x: x * 16, y: y * 16, heat: 90, basket: {}, taken: [], works: [], sand: 0, gates: [], finds: [] } });
  await key('Enter');
  await p.waitForTimeout(2200);
  await shot(name);
  const f = await fps();
  check('fluide : ' + name, f.fps >= 50, JSON.stringify(f));
}
async function sizes() {
  for (const [w, h] of [[390, 844], [800, 600], [1920, 1080], [2560, 1080]]) {
    const { p } = await open(undefined, { width: w, height: h });
    const b = await p.locator('#jeu').boundingBox();
    check(`cadrage ${w}×${h}`, b && b.x >= -1 && b.y >= -1 && b.x + b.width <= w + 1 && b.y + b.height <= h + 1 && b.width >= Math.min(w, 384) - 1, `${Math.round(b!.width)}×${Math.round(b!.height)}`);
    await p.context().close();
  }
}
await sizes();
await fresh();
await sea();
await late(12, 40, 128, 'laminaires');
await late(26, 96, 184, 'ys');
await late(28, 88, 214, 'gosier');
check('aucune erreur dans la console', !errors.length, errors.slice(0, 5).join(' | '));
await browser.close();
process.exit(bad ? 1 : 0);
