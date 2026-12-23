import { hash2, noise2, Rng } from '../core/rng.ts';
import { clamp } from '../core/math.ts';
import { Surface, art, type Sprite } from './surface.ts';
import { INK, SAND, WET, MUD, ROCK, BASALT, GRASS, KELP, SEA, YELLOW, RUST, WOOD, YS, CORAL, GLOW, T, BAYER, shade } from './palette.ts';

const cache = new Map<string, Sprite>();
const memo = (k: string, f: () => Sprite) => {
  let s = cache.get(k);
  if (!s) cache.set(k, (s = f()));
  return s;
};
const by = (x: number, y: number) => BAYER[((y & 3) << 2) | (x & 3)] / 16 - 0.5;
const lit = (ramp: number, v: number, lo = 0, hi = 7) => ramp + clamp(Math.round(v), lo, hi);

/** Bloc de pierre bosselé, éclairé du haut-gauche. */
function boulder(w: number, h: number, ramp: number, seed: number, weed = 0): Sprite {
  const s = new Surface(w + 2, h + 2);
  const cx = w / 2 + 0.5, top = h * 0.42;
  for (let y = 1; y <= h; y++)
    for (let x = 1; x <= w; x++) {
      const a = (x - cx) / (w / 2), b = (y - h * 0.56) / (h * 0.52);
      const n = noise2(x * 0.22, y * 0.22, seed) - 0.5;
      const r = Math.pow(Math.abs(a), 2.6) + Math.pow(Math.abs(b), 2.4) + n * 0.5;
      if (r > 1) continue;
      const facet = noise2(x * 0.3 + y * 0.12, y * 0.3 - x * 0.1, seed + 5);
      let v = y < top + n * 5 ? 5.4 : 3.2;
      v += -a * 0.9 + (facet - 0.5) * 2.4 + by(x, y) * 0.7;
      if (y > h - 2) v -= 1.4;
      let c = lit(ramp, v, 1, 7);
      if (weed && y > h * 0.5 + n * 6 && noise2(x * 0.4, y * 0.3, seed + 9) < weed) c = lit(KELP, 2.4 + facet * 2.5, 1, 6);
      s.px(x, y, c);
    }
  s.outline(INK);
  return s.sprite(Math.round(cx), h - 1);
}

function kelp(v: number, f: number): Sprite {
  const W = 40, H = 46, s = new Surface(W, H), n = 5 + (v % 2);
  for (let k = 0; k < n; k++) {
    // Un stipe souple, puis une lame qui s'élargit et retombe.
    const side = (k / (n - 1) - 0.5) * 2, len = 30 + ((k * 7 + v * 5) % 11), tone = k % 2 ? 0 : 1;
    let x = 20 + side * 3, y = H - 3, a = -Math.PI / 2 + side * 0.32;
    for (let j = 0; j < len; j++) {
      const q = j / len;
      a += side * 0.045 * q * 1.6 + Math.sin(f * 1.571 + j * 0.24 + k + v) * 0.035;
      x += Math.cos(a) * 0.95;
      y += Math.sin(a) * 0.95;
      const wd = q < 0.28 ? 0.6 : Math.sin(((q - 0.28) / 0.72) * Math.PI) ** 0.7 * 2.6;
      const nx = -Math.sin(a), ny = Math.cos(a), frill = Math.sin(j * 1.1 + k) > 0.3 ? 0.6 : 0;
      for (let i = -wd - frill; i <= wd + frill; i += 0.5) {
        const e = Math.abs(i) / (wd + 0.6);
        s.px(x + nx * i, y + ny * i, lit(KELP, 2.2 + tone + q * 1.5 + (e < 0.25 && q > 0.3 ? 1.3 : 0) - (e > 0.8 ? 1 : 0) - (i > 0 ? 0.5 : 0), 1, 7));
      }
    }
  }
  s.outline(INK);
  return s.sprite(20, H - 3);
}
const weed = (v: number) => {
  const s = new Surface(14, 9), r = new Rng(v + 3);
  const ramp = [KELP, GRASS, RUST][v % 3];
  for (let k = 0; k < 9; k++) {
    let x = 7 + r.range(-2, 2), y = 7;
    const d = r.range(-0.9, 0.9);
    for (let j = 0; j < 6; j++) {
      s.px(x, y, ramp + clamp(2 + (j >> 1) + r.int(0, 1), 1, 6));
      x += d;
      y -= r.range(0.3, 1);
    }
  }
  s.outline(INK);
  return s.sprite(7, 7);
};

function bouchot(mussels: boolean): Sprite {
  const s = new Surface(9, 34);
  for (let y = 1; y < 33; y++) for (let x = 2; x <= 6; x++) s.px(x, y, lit(WOOD, 4.6 - (x - 2) * 0.9 + by(x, y) - (y > 26 ? 1 : 0), 1, 6));
  s.rect(3, 1, 3, 1, WOOD + 6);
  if (mussels)
    for (let y = 9; y < 30; y++) for (let x = 1; x <= 7; x++) {
      const h = hash2(x >> 1, y >> 1, 5);
      if (h < 0.75) s.px(x, y, h < 0.25 ? BASALT + 5 : h < 0.5 ? BASALT + 1 : INK + 2);
    }
  s.outline(INK);
  return s.sprite(4, 31);
}
const post = (h: number, w = 3, ramp = WOOD) => {
  const s = new Surface(w + 2, h + 2);
  for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) s.px(x, y, lit(ramp, 5 - x * 0.9 + by(x, y) - (y > h - 5 ? 1.5 : 0), 1, 6));
  s.outline(INK);
  return s.sprite((w >> 1) + 1, h);
};

// ---------- Architecture ----------
function wallTex(s: Surface, x: number, y: number, w: number, h: number, ramp: number, base: number, seed: number) {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const row = j >> 2, off = (i + (row & 1) * 3 + Math.floor(hash2(row, 0, seed) * 4)) | 0;
      const col = Math.floor(off / 6);
      const joint = (j & 3) === 3 || off % 6 === 5;
      const v = joint ? base - 1.3 : base + (hash2(col, row, seed) - 0.5) * 1.6 + by(x + i, y + j) * 0.5;
      s.px(x + i, y + j, lit(ramp, v, 1, 7));
    }
}
function roof(s: Surface, x: number, y: number, w: number, h: number, ramp: number, slope: number) {
  for (let j = 0; j < h; j++) {
    const ins = Math.round((1 - j / h) * slope);
    for (let i = ins; i < w - ins; i++) {
      const row = j % 4, off = (i + (Math.floor(j / 4) & 1) * 3) % 6;
      let v = 3.4 + (hash2(Math.floor((i + (Math.floor(j / 4) & 1) * 3) / 6), j >> 2, 3) - 0.5) * 1.3 + (i < w * 0.5 ? 0.4 : -0.3);
      if (row === 3) v -= 1.4;
      else if (off === 5) v -= 0.8;
      if (j < 2) v += 1.6;
      s.px(x + i, y + j, lit(ramp, v, 0, 7));
    }
  }
}
function windowAt(s: Surface, x: number, y: number, w: number, h: number, shutter: number, on = true) {
  s.rect(x - 1, y - 1, w + 2, h + 2, ROCK + 6);
  s.rect(x, y, w, h, on ? YELLOW + 5 : INK + 2);
  s.rect(x, y, w, 1, on ? YELLOW + 3 : INK + 1);
  s.rect(x + (w >> 1), y, 1, h, WOOD + 1);
  s.rect(x, y + (h >> 1), w, 1, WOOD + 1);
  if (shutter) {
    s.rect(x - 4, y - 1, 3, h + 2, shutter + 3);
    s.rect(x + w + 1, y - 1, 3, h + 2, shutter + 2);
    for (let j = 0; j < h; j += 2) { s.px(x - 3, y + j, shutter + 1); s.px(x + w + 2, y + j, shutter + 1); }
  }
}
function door(s: Surface, x: number, y: number, w: number, h: number, ramp: number) {
  s.rect(x - 1, y - 1, w + 2, h + 1, ROCK + 6);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.px(x + i, y + j, ramp + (i % 3 === 2 ? 1 : 3));
  s.px(x + w - 2, y + (h >> 1), YELLOW + 5);
  s.rect(x - 1, y + h - 1, w + 2, 1, ROCK + 3);
}
function house(v: number): Sprite {
  const W = 84, H = 66, s = new Surface(W, H);
  const shut = [SEA, RUST, GRASS][v % 3];
  s.rect(10, 1, 8, 16, ROCK + 3);
  s.rect(9, 1, 10, 3, ROCK + 5);
  s.rect(W - 18, 5, 7, 12, ROCK + 3);
  s.rect(W - 19, 5, 9, 2, ROCK + 5);
  wallTex(s, 4, 36, W - 8, 28, v % 3 === 0 ? SAND : ROCK, v % 3 === 0 ? 6 : 4.6, v);
  s.rect(4, 36, W - 8, 2, INK + 1);
  s.tone(4, 38, W - 8, 2, -2);
  roof(s, 0, 8, W, 29, BASALT, 9);
  windowAt(s, 15, 45, 8, 9, shut + 1);
  windowAt(s, 60, 45, 8, 9, shut + 1);
  door(s, 37, 45, 10, 19, shut);
  // lucarne
  s.poly([32, 24, 42, 14, 52, 24], BASALT + 5);
  s.rect(35, 23, 14, 10, SAND + 6);
  windowAt(s, 39, 25, 6, 6, 0);
  s.outline(INK);
  return s.sprite(W >> 1, H - 3);
}
function inn(): Sprite {
  const W = 100, H = 80, s = new Surface(W, H);
  s.rect(80, 2, 9, 18, ROCK + 3);
  s.rect(79, 2, 11, 3, ROCK + 5);
  wallTex(s, 4, 40, W - 8, 37, SAND, 6.2, 9);
  for (const x of [4, 34, 64, 93]) s.rect(x, 40, 3, 37, WOOD + 2);
  s.rect(4, 57, W - 8, 3, WOOD + 2);
  s.tone(4, 41, W - 8, 2, -2);
  roof(s, 0, 9, W, 32, RUST, 10);
  windowAt(s, 14, 45, 10, 8, KELP + 1);
  windowAt(s, 44, 45, 10, 8, KELP + 1);
  windowAt(s, 75, 45, 10, 8, KELP + 1);
  windowAt(s, 12, 64, 14, 8, 0);
  windowAt(s, 72, 64, 14, 8, 0);
  door(s, 43, 61, 12, 16, RUST);
  // Enseigne : une marmite
  s.rect(60, 60, 12, 1, INK + 1);
  s.ball(66, 66, 5, 4, INK, 1, 4);
  s.rect(61, 63, 11, 1, INK + 4);
  s.px(64, 61, INK + 6); s.px(67, 60, INK + 6);
  s.outline(INK);
  return s.sprite(W >> 1, H - 3);
}
function chapel(): Sprite {
  const W = 82, H = 92, s = new Surface(W, H);
  wallTex(s, 4, 52, W - 8, 37, ROCK, 5, 4);
  roof(s, 0, 26, W, 28, BASALT, 11);
  wallTex(s, 28, 24, 26, 65, ROCK, 5.4, 5);
  s.poly([25, 25, 41, 2, 57, 25], ROCK + 3);
  s.poly([28, 25, 41, 6, 41, 25], ROCK + 5);
  // Clocher-mur vide : la cloche muette
  s.rect(35, 28, 12, 14, INK);
  s.ellipse(41, 28, 6, 4, INK);
  s.rect(40, 27, 2, 4, WOOD + 3);
  s.ball(41, 35, 4, 4, YELLOW, 1, 4);
  s.rect(36, 38, 11, 2, YELLOW + 2);
  s.ellipse(41, 53, 5, 5, SEA + 2);
  s.ring(41, 53, 5, ROCK + 6);
  s.line(41, 48, 41, 58, ROCK + 6);
  s.line(36, 53, 46, 53, ROCK + 6);
  windowAt(s, 12, 62, 6, 12, 0, false);
  windowAt(s, 64, 62, 6, 12, 0, false);
  door(s, 36, 70, 11, 19, WOOD);
  s.ellipse(41, 70, 6, 4, WOOD + 2);
  s.rect(40, 0, 2, 5, INK + 5);
  s.outline(INK);
  return s.sprite(W >> 1, H - 3);
}
function lighthouse(): Sprite {
  const W = 52, H = 142, s = new Surface(W, H);
  for (let y = 34; y < 128; y++) {
    const hw = 9 + ((y - 34) / 94) * 6;
    for (let x = Math.round(26 - hw); x <= 26 + hw; x++) {
      const a = (x - 26) / hw, band = Math.floor((y - 34) / 16) % 2 === 1;
      const v = 5.6 - a * 2 + by(x, y) - (a > 0.7 ? 1 : 0) - (y % 6 === 5 ? 0.6 : 0);
      s.px(x, y, lit(band ? RUST : INK, band ? v - 0.6 : v + 1, 2, 7));
    }
  }
  wallTex(s, 8, 116, 36, 24, ROCK, 4.6, 2);
  roof(s, 5, 108, 42, 9, BASALT, 4);
  door(s, 21, 124, 10, 16, SEA);
  for (const y of [54, 86]) { s.rect(24, y, 4, 7, INK + 1); s.rect(24, y, 4, 1, INK + 5); }
  // Galerie et lanterne
  s.rect(12, 31, 29, 4, ROCK + 5);
  s.rect(12, 34, 29, 1, ROCK + 2);
  for (let x = 13; x < 41; x += 4) s.rect(x, 25, 1, 6, INK + 4);
  s.rect(12, 25, 29, 1, INK + 5);
  s.rect(18, 14, 17, 17, YELLOW + 6);
  s.rect(22, 16, 9, 13, YELLOW + 7);
  for (const x of [18, 23, 29, 34]) s.rect(x, 14, 1, 17, INK + 2);
  s.poly([15, 15, 26, 3, 38, 15], RUST + 3);
  s.poly([15, 15, 26, 3, 26, 15], RUST + 4);
  s.rect(26, 0, 1, 5, INK + 4);
  s.outline(INK);
  return s.sprite(26, H - 3);
}
function forge(): Sprite {
  const W = 86, H = 56, s = new Surface(W, H);
  s.rect(66, 1, 10, 22, ROCK + 2);
  s.rect(65, 1, 12, 3, ROCK + 4);
  wallTex(s, 4, 30, W - 8, 24, WOOD, 3.6, 8);
  roof(s, 0, 9, W, 23, WOOD, 7);
  s.rect(12, 34, 30, 20, INK);
  s.rect(16, 46, 12, 8, RUST + 4);
  s.dither(14, 42, 16, 10, YELLOW + 5, 7);
  s.rect(32, 46, 8, 3, BASALT + 5);
  s.rect(34, 49, 4, 5, BASALT + 3);
  windowAt(s, 56, 37, 9, 7, 0);
  s.line(48, 34, 48, 50, INK + 5); s.line(45, 36, 51, 36, INK + 5); // ancre
  s.line(44, 46, 48, 51, INK + 5); s.line(52, 46, 48, 51, INK + 5);
  s.outline(INK);
  return s.sprite(W >> 1, H - 3);
}
function museum(): Sprite {
  const W = 86, H = 62, s = new Surface(W, H);
  wallTex(s, 4, 32, W - 8, 28, YS, 5.6, 14);
  roof(s, 0, 10, W, 24, GRASS, 8);
  windowAt(s, 13, 40, 14, 10, 0);
  windowAt(s, 58, 40, 14, 10, 0);
  door(s, 37, 42, 12, 18, GRASS);
  s.rect(26, 34, 34, 6, WOOD + 2);
  for (let x = 29; x < 58; x += 3) s.rect(x, 36, 2, 2, SAND + 7);
  s.ball(43, 22, 6, 5, SAND, 3, 7);
  for (const k of [-4, -2, 0, 2, 4]) s.line(43, 26, 43 + k, 18, SAND + 3);
  s.outline(INK);
  return s.sprite(W >> 1, H - 3);
}
function wreckMast(v: number): Sprite {
  const s = new Surface(60, 84);
  s.poly(v ? [28, 82, 32, 82, 24, 4, 21, 4] : [28, 82, 32, 82, 38, 4, 35, 4], WOOD + 2);
  s.line(v ? 28 : 31, 82, v ? 21 : 35, 4, WOOD + 4);
  s.line(8, 26, 52, 18, WOOD + 3);
  s.line(8, 27, 52, 19, WOOD + 1);
  const r = new Rng(v + 40);
  for (let x = 12; x < 50; x++) {
    const y0 = 27 - (x - 8) * 0.18, l = 10 + noise2(x * 0.2, v, 3) * 26;
    for (let y = 0; y < l; y++) if (r.next() > 0.1 + y / l * 0.35) s.px(x, y0 + y, lit(MUD, 5 - (x % 5) * 0.5 + by(x, y0 + y | 0), 2, 7));
  }
  s.outline(INK);
  return s.sprite(30, 80);
}
function anchor(): Sprite {
  const s = new Surface(34, 40);
  s.rect(15, 6, 4, 28, RUST + 3);
  s.rect(15, 6, 1, 28, RUST + 5);
  s.rect(8, 10, 18, 3, RUST + 3);
  for (let k = 0; k < 40; k++) {
    const a = (k / 39) * Math.PI;
    s.rect(16 + Math.cos(a) * 13, 24 + Math.sin(a) * 11, 3, 3, RUST + 2 + (k % 3));
  }
  s.ring(17, 4, 3, RUST + 4);
  s.outline(INK);
  return s.sprite(17, 35);
}
/** Refuge sur pilotis : `ok` = réparé. */
function refuge(ok: boolean): Sprite {
  const s = new Surface(46, 66);
  for (const x of [8, 34]) for (let y = 22; y < 62; y++) for (let i = 0; i < 4; i++) if (ok || x === 8 || y > 34) s.px(x + i, y, lit(WOOD, 5 - i + by(x + i, y) - (y > 50 ? 1.5 : 0), 1, 6));
  s.line(11, 58, 34, 34, WOOD + 2);
  s.line(11, 59, 34, 35, WOOD + 1);
  if (ok) {
    s.rect(3, 22, 40, 5, WOOD + 4);
    s.rect(3, 22, 40, 1, WOOD + 6);
    s.rect(3, 26, 40, 1, WOOD + 1);
    for (const x of [4, 41]) s.rect(x, 9, 2, 14, WOOD + 3);
    s.rect(4, 14, 39, 1, WOOD + 5);
    s.rect(22, 0, 2, 22, WOOD + 3);
    s.poly([24, 1, 38, 4, 24, 8], RUST + 5);
    s.poly([24, 5, 34, 5, 24, 8], RUST + 3);
    s.rect(9, 11, 5, 6, YELLOW + 6);
    s.frame(8, 10, 7, 8, INK + 1);
    for (let y = 28; y < 62; y += 5) s.rect(17, y, 10, 2, WOOD + 5);
    s.rect(17, 27, 1, 35, WOOD + 2);
    s.rect(26, 27, 1, 35, WOOD + 2);
  } else {
    s.poly([3, 24, 26, 27, 26, 31, 3, 28], WOOD + 3);
    s.poly([24, 62, 44, 56, 45, 59, 26, 64], WOOD + 4);
    s.rect(33, 34, 6, 1, WOOD + 6);
  }
  s.outline(INK);
  return s.sprite(23, 61);
}
export const BELL_RAMPS = [YELLOW, KELP, SEA, BASALT, CORAL, INK];
export function bell(n: number): Sprite {
  return memo('bell' + n, () => {
    const s = new Surface(20, 22), r = BELL_RAMPS[n];
    s.rect(8, 1, 4, 3, r + 2);
    for (let y = 3; y < 18; y++) {
      const q = (y - 3) / 15, hw = 4 + Math.pow(q, 2.2) * 4.4 + (q < 0.2 ? -1 : 0);
      for (let x = Math.round(10 - hw); x < 10 + hw; x++) s.px(x, y, lit(r, 5.6 - ((x - 10) / hw + 0.45) ** 2 * 3 + by(x, y) * 0.8 - (y === 13 || y === 6 ? 1.4 : 0), 1, 7));
    }
    s.rect(1, 17, 18, 2, r + 3);
    s.rect(2, 17, 9, 1, r + 6);
    s.rect(9, 19, 3, 2, r + 1);
    s.outline(INK);
    return s.sprite(10, 20);
  });
}
function statue(): Sprite {
  const s = new Surface(34, 60);
  s.rect(7, 48, 20, 10, YS + 3);
  s.rect(6, 47, 22, 2, YS + 6);
  s.tone(18, 49, 9, 9, -1);
  // Dahut : longue robe, bras ouverts, visage effacé
  for (let y = 18; y < 48; y++) {
    const hw = 3.2 + ((y - 18) / 30) * 5.4;
    for (let x = Math.round(17 - hw); x < 17 + hw; x++) s.px(x, y, lit(YS, 5.4 - (x - 17) / hw * 1.6 - (Math.sin(x * 1.5) > 0.5 ? 1.2 : 0) + by(x, y) * 0.6, 2, 7));
  }
  s.line(13, 21, 5, 30, YS + 6); s.line(13, 22, 5, 31, YS + 5); s.line(13, 23, 6, 32, YS + 3);
  s.line(21, 21, 29, 30, YS + 5); s.line(21, 22, 29, 31, YS + 3);
  s.ball(17, 13, 4, 5, YS, 3, 7);
  for (let y = 9; y < 28; y++) { s.px(12 - ((y >> 2) & 1), y, YS + 3); s.px(13, y, YS + 4); s.px(21 + ((y >> 2) & 1), y, YS + 2); }
  s.rect(12, 7, 10, 2, YS + 6);
  for (const x of [12, 15, 18, 21]) s.px(x, 5, YS + 7);
  for (const x of [12, 15, 18, 21]) s.px(x, 6, YS + 6);
  s.outline(INK);
  return s.sprite(17, 56);
}
function lampYs(on: boolean): Sprite {
  const s = new Surface(12, 34);
  s.rect(5, 10, 2, 22, YS + 2);
  s.rect(5, 10, 1, 22, YS + 4);
  s.rect(3, 31, 6, 2, YS + 3);
  s.ball(6, 6, 4, 5, on ? GLOW : YS, on ? 4 : 1, on ? 7 : 4);
  s.rect(4, 1, 4, 1, YS + 3);
  s.outline(INK);
  return s.sprite(6, 31);
}
function coral(v: number): Sprite {
  const s = new Surface(20, 22), r = new Rng(v * 7 + 1);
  const ramp = [CORAL, RUST, YS, CORAL][v % 4];
  const grow = (x: number, y: number, a: number, l: number, w: number) => {
    for (let i = 0; i < l; i++) {
      s.ball(x, y, w, w, ramp, 2, 7);
      x += Math.cos(a);
      y += Math.sin(a);
    }
    if (l > 3) for (const d of [-0.7, 0.6]) grow(x, y, a + d + r.range(-0.2, 0.2), l - 2, Math.max(0.4, w - 0.4));
  };
  grow(10, 19, -Math.PI / 2, 7, 1.5);
  s.outline(INK);
  return s.sprite(10, 20);
}
function lever(on: boolean, n: number): Sprite {
  const s = new Surface(18, 26);
  s.rect(3, 15, 12, 9, YS + 3);
  s.rect(3, 15, 12, 1, YS + 6);
  for (let k = 0; k < n; k++) s.rect(9 - n * 2 + k * 4 + 1, 19, 2, 3, GLOW + 5);
  s.line(9, 15, on ? 14 : 4, 5, RUST + 3);
  s.line(10, 15, on ? 15 : 5, 5, RUST + 5);
  s.ball(on ? 14 : 4, 4, 2, 2, YELLOW, 3, 6);
  s.outline(INK);
  return s.sprite(9, 23);
}
function organ(h: number, on: boolean): Sprite {
  const s = new Surface(18, h + 14);
  const top = 4;
  for (let y = 0; y < h + 6; y++)
    for (let x = 1; x < 17; x++) {
      const sag = x < 5 ? (5 - x) : x > 12 ? (x - 12) : 0;
      if (y + top + 4 > h + 12 - sag) continue;
      const v = x < 5 ? 4.4 : x < 12 ? 3.2 : 1.8;
      s.px(x, y + top + 4, lit(on ? GLOW : BASALT, v + by(x, y) * 0.7 - (y % 13 === 12 ? 1 : 0), 0, 7));
    }
  s.poly([1, 8, 5, 4, 13, 4, 17, 8, 13, 12, 5, 12], (on ? GLOW : BASALT) + 6);
  s.poly([3, 8, 6, 6, 12, 6, 15, 8, 12, 11, 6, 11], (on ? GLOW : BASALT) + 5);
  s.outline(INK);
  return s.sprite(9, h + 9);
}
const chest = (open: boolean) => {
  const s = new Surface(18, 16);
  s.rect(2, 7, 14, 7, WOOD + 3);
  s.rect(2, 13, 14, 1, WOOD + 1);
  if (open) { s.rect(2, 5, 14, 3, INK); s.rect(2, 1, 14, 4, WOOD + 4); s.rect(2, 1, 14, 1, WOOD + 6); }
  else { s.rect(2, 3, 14, 4, WOOD + 4); s.rect(3, 2, 12, 1, WOOD + 6); s.rect(8, 6, 3, 4, YELLOW + 4); s.px(9, 8, INK); }
  for (const x of [4, 13]) s.rect(x, open ? 8 : 3, 1, open ? 6 : 11, KELP + 5);
  s.outline(INK);
  return s.sprite(9, 13);
};
function sign(): Sprite {
  const s = new Surface(20, 22);
  s.rect(9, 11, 2, 10, WOOD + 2);
  s.rect(2, 2, 16, 10, WOOD + 4);
  s.rect(2, 2, 16, 1, WOOD + 6);
  s.rect(4, 5, 11, 1, WOOD + 1); s.rect(4, 7, 8, 1, WOOD + 1); s.rect(4, 9, 10, 1, WOOD + 1);
  s.outline(INK);
  return s.sprite(10, 20);
}
function boat(): Sprite {
  const s = new Surface(58, 34);
  s.poly([2, 16, 56, 13, 48, 28, 10, 28], WOOD + 3);
  s.poly([2, 16, 56, 13, 55, 16, 3, 19], SEA + 4);
  s.poly([7, 17, 50, 15, 46, 20, 12, 21], WOOD + 1);
  s.rect(20, 16, 4, 5, WOOD + 5); s.rect(36, 15, 4, 5, WOOD + 5);
  s.line(12, 8, 40, 24, WOOD + 6);
  s.outline(INK);
  return s.sprite(29, 26);
}
function dolphin(f: number): Sprite {
  const s = new Surface(44, 22);
  for (let k = 0; k < 34; k++) {
    const q = k / 33, y = 12 - Math.sin(q * 3) * 3 + (f ? Math.max(0, k - 24) * -0.25 : 0), r = Math.sin(Math.min(1, q * 1.15 + 0.12) * Math.PI) * 5.6 + 0.8;
    for (let j = -r; j <= r; j++) s.px(5 + k, y + j, lit(BASALT, j > r * 0.35 ? 6.6 : 4.4 - j * 0.2 + by(k, j | 0) * 0.5, 2, 7));
  }
  s.rect(1, 12, 6, 2, BASALT + 5);
  s.poly([20, 6, 27, 0, 27, 7], BASALT + 3);
  s.poly([36, 8, 43, 2, 41, 10, 43, 15], BASALT + 3);
  s.px(9, 10, INK);
  s.outline(INK);
  return s.sprite(20, 18);
}
const MISC: Record<string, () => Sprite> = {
  ajonc: () => {
    const s = new Surface(18, 14);
    s.ball(9, 8, 7, 5, GRASS, 1, 4);
    for (let k = 0; k < 26; k++) s.px(3 + hash2(k, 1) * 13, 3 + hash2(k, 2) * 8, YELLOW + 4 + (k % 3));
    return s.outline(INK).sprite(9, 12);
  },
  bruyere: () => {
    const s = new Surface(16, 11);
    s.ball(8, 6, 6, 3.6, GRASS, 1, 4);
    for (let k = 0; k < 22; k++) s.px(2 + hash2(k, 3) * 12, 2 + hash2(k, 4) * 6, CORAL + 3 + (k % 3));
    return s.outline(INK).sprite(8, 9);
  },
  herbe: () => {
    const s = new Surface(11, 9);
    for (let k = 0; k < 6; k++) s.line(3 + k * 0.8, 8, 1 + k * 1.7, 1 + (k % 3) * 2, GRASS + 3 + (k % 4));
    return s.sprite(5, 8);
  },
  pierre: () => boulder(9, 6, ROCK, 3),
  banc: () => {
    const s = new Surface(20, 13);
    s.rect(2, 4, 16, 3, WOOD + 4); s.rect(2, 4, 16, 1, WOOD + 6); s.rect(2, 1, 16, 2, WOOD + 3);
    s.rect(3, 7, 2, 4, WOOD + 2); s.rect(15, 7, 2, 4, WOOD + 2);
    return s.outline(INK).sprite(10, 11);
  },
  tonneau: () => {
    const s = new Surface(14, 18);
    for (let y = 2; y < 16; y++) { const hw = 4.4 + Math.sin(((y - 2) / 13) * Math.PI) * 1.4; for (let x = Math.round(7 - hw); x < 7 + hw; x++) s.px(x, y, y === 5 || y === 12 ? INK + 3 : lit(WOOD, 4.6 - (x - 7) * 0.4 - (x % 3 === 0 ? 1 : 0), 1, 6)); }
    s.ellipse(7, 2, 4, 1.4, WOOD + 6);
    return s.outline(INK).sprite(7, 15);
  },
  casiers: () => {
    const s = new Surface(20, 24);
    for (const [x, y] of [[1, 12], [2, 2]]) { s.rect(x, y, 17, 10, KELP + 2); for (let i = 0; i < 17; i++) for (let j = 0; j < 10; j++) if ((i + j) % 4 === 0 || (i - j + 40) % 4 === 0) s.px(x + i, y + j, WOOD + 5); s.frame(x, y, 17, 10, WOOD + 4); }
    return s.outline(INK).sprite(10, 21);
  },
  filets: () => {
    const s = new Surface(24, 14);
    s.ball(12, 8, 10, 5, SEA, 1, 4);
    for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) if (s.get(i, j) !== T && (i + j * 2) % 5 === 0) s.px(i, j, SEA + 5);
    for (const x of [5, 12, 18]) s.ball(x, 9 + (x % 3), 1.6, 1.6, RUST, 3, 6);
    return s.outline(INK).sprite(12, 12);
  },
  puits: () => {
    const s = new Surface(26, 34);
    s.rect(4, 6, 2, 18, WOOD + 3); s.rect(20, 6, 2, 18, WOOD + 2);
    s.poly([1, 9, 13, 1, 25, 9], BASALT + 3); s.poly([1, 9, 13, 1, 13, 9], BASALT + 5);
    wallTex(s, 3, 20, 20, 11, ROCK, 5, 6);
    s.ellipse(13, 20, 9, 3, ROCK + 6); s.ellipse(13, 20, 7, 2, INK);
    s.line(13, 9, 13, 19, SAND + 5);
    return s.outline(INK).sprite(13, 30);
  },
  piquet: () => post(17, 3),
  epi: () => post(20, 6),
  ancre: anchor,
  membrure: () => {
    const s = new Surface(16, 24);
    for (let y = 0; y < 22; y++) { const x = 3 + Math.sin((y / 22) * 2.2) * 8; s.rect(x, 22 - y, 3, 1, WOOD + 2 + (y % 3 ? 1 : 0)); s.px(x, 22 - y, WOOD + 5); }
    return s.outline(INK).sprite(5, 22);
  },
  gravats: () => {
    const s = new Surface(18, 12);
    s.ball(5, 7, 4, 3, YS, 2, 5); s.ball(12, 8, 4, 3, YS, 1, 5); s.rect(7, 3, 5, 5, YS + 4); s.rect(7, 3, 5, 1, YS + 6);
    return s.outline(INK).sprite(9, 10);
  },
  panneau: sign,
  barque: boat,
  phare: lighthouse,
  auberge: inn,
  chapelle: chapel,
  forge,
  musee: museum,
  statue,
  trou: () => {
    const s = new Surface(112, 50);
    s.ellipse(56, 26, 54, 22, INK);
    for (let k = 0; k < 3; k++) s.ring(56, 26, 53 - k * 7, [BASALT + 3, BASALT + 1, SEA + 1][k], 0.42);
    return s.sprite(56, 36);
  },
  socle: () => {
    const s = new Surface(24, 40);
    s.rect(2, 4, 2, 32, YS + 4); s.rect(20, 4, 2, 32, YS + 2); s.rect(1, 2, 22, 3, YS + 5); s.rect(1, 2, 22, 1, YS + 7);
    s.rect(1, 35, 5, 3, YS + 3); s.rect(18, 35, 5, 3, YS + 3); s.rect(11, 5, 2, 3, RUST + 3);
    return s.outline(INK).sprite(12, 37);
  },
  pompe: () => {
    const s = new Surface(20, 22);
    s.rect(3, 10, 12, 10, KELP + 4); s.rect(3, 10, 12, 1, KELP + 6); s.rect(3, 19, 12, 1, KELP + 1); s.rect(14, 11, 1, 9, KELP + 2);
    s.rect(5, 4, 3, 7, KELP + 5); s.line(6, 3, 16, 5, RUST + 4); s.line(6, 2, 16, 4, RUST + 5); s.rect(15, 14, 4, 3, KELP + 3);
    s.ball(10, 15, 2.4, 2.4, INK, 5, 7);
    return s.outline(INK).sprite(9, 19);
  },
  stele: () => {
    const s = new Surface(22, 36);
    s.poly([3, 34, 4, 6, 8, 2, 14, 2, 18, 6, 19, 34], YS + 4);
    s.tone(13, 2, 7, 33, -1);
    for (let y = 9; y < 30; y += 4) for (let x = 6; x < 16; x += 2) if (hash2(x, y, 4) < 0.7) s.rect(x, y, 1, 2, YS + 1);
    return s.outline(INK).sprite(11, 33);
  },
  lampadaire: () => {
    const s = new Surface(12, 34);
    s.rect(5, 9, 2, 23, INK + 2); s.rect(3, 31, 6, 2, INK + 3);
    s.rect(3, 3, 6, 7, YELLOW + 6); s.frame(3, 3, 6, 7, INK + 2); s.rect(4, 1, 4, 2, INK + 3);
    return s.outline(INK).sprite(6, 31);
  },
  cage: () => {
    const s = new Surface(30, 40);
    for (let k = 0; k < 4; k++) { const o = organ(18 + (k % 2) * 5, false); s.blit(o, k * 5, 40 - o.h - (k % 2)); }
    return s.sprite(15, 36);
  },
};

export function prop(kind: string, v = 0, f = 0): Sprite {
  switch (kind) {
    case 'rocher': return memo('r' + v, () => (v < 6 ? boulder(16 + (v % 3) * 4, 14 + (v % 4) * 3, ROCK, v * 13 + 1, 0.4) : boulder(18, 20, v === 7 ? YS : BASALT, v * 9, 0.15)));
    case 'laminaire': return memo(`k${v}_${f & 3}`, () => kelp(v, f & 3));
    case 'algue': return memo('w' + v, () => weed(v));
    case 'bouchot': return memo('b' + v, () => bouchot(v === 0));
    case 'maison': return memo('m' + v, () => house(v));
    case 'mat': return memo('mat' + v, () => wreckMast(v));
    case 'refuge': return memo('ref' + v, () => refuge(v === 1));
    case 'corail': return memo('c' + (v % 4), () => coral(v % 4));
    case 'lampeYs': return memo('ly' + v, () => lampYs(v === 1));
    case 'levier': return memo('lv' + v, () => lever(v >= 10, v % 10));
    case 'orgue': return memo(`o${v}_${f}`, () => organ(14 + v * 5, f > 0));
    case 'coffre': return memo('ch' + v, () => chest(v === 1));
    case 'dauphin': return memo('dau' + f, () => dolphin(f));
    default: return memo(kind, MISC[kind] ?? (() => { throw new Error('Décor inconnu : ' + kind); }));
  }
}

// ---------- Murs par cases ----------
/** `below` : vrai si la case au sud est ouverte (on voit la façade). */
export function wallTile(kind: number, v: number, below: boolean, above: boolean): Sprite {
  return memo(`W${kind}_${v}_${+below}_${+above}`, () => {
    const hgt = [0, 14, 20, 0, 18, 16, 26][kind];
    if (kind === 3) {
      const h = 12 + v * 6, s = new Surface(16, 16 + h);
      for (let k = 0; k < 4; k++) {
        const x0 = (k % 2) * 8 + (k > 1 ? 0 : 0), dy = k > 1 ? 8 : 0, up = Math.floor(hash2(v, k, 6) * 6);
        for (let y = 0; y < h + 8 + up; y++) for (let x = 0; x < 8; x++) s.px(x0 + x, dy + 6 - up + y, lit(BASALT, (x < 2 ? 4.4 : x < 6 ? 3 : 1.4) + by(x, y) * 0.5 - (y % 11 === 10 ? 0.8 : 0) - (y > h ? 1 : 0), 0, 6));
        s.poly([x0, dy + 6 - up, x0 + 2, dy + 3 - up, x0 + 6, dy + 3 - up, x0 + 8, dy + 6 - up, x0 + 6, dy + 9 - up, x0 + 2, dy + 9 - up], BASALT + 4 + (k & 1));
        s.line(x0 + 7, dy + 8 - up, x0 + 7, s.h, INK);
      }
      return s.sprite(8, 7 + h);
    }
    const s = new Surface(16, 16 + hgt);
    if (kind === 1) {
      // Bordé de navire
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s.px(x, y, lit(WOOD, 3.6 + (x % 5 === 4 ? -1.6 : 0) + (hash2(x / 5 | 0, v, 3) - 0.5) + by(x, y) * 0.4, 1, 6));
      for (let y = 16; y < 16 + hgt; y++) for (let x = 0; x < 16; x++) s.px(x, y, (y - 16) % 4 === 3 ? WOOD : lit(WOOD, 2.6 + (hash2(v, (y - 16) >> 2, 4) - 0.5) * 1.6 + by(x, y) * 0.5 - (y > 24 ? 0.7 : 0), 0, 5));
      for (const x of [3, 12]) for (let y = 17; y < 16 + hgt; y += 4) s.px(x, y, RUST + 3);
      if (!above) s.rect(0, 0, 16, 1, WOOD + 6);
      s.rect(0, 15, 16, 1, WOOD + 6);
      if (v % 4 === 1) s.dither(2, 22, 11, 8, KELP + 3, 8);
    } else if (kind === 4) {
      for (let y = 0; y < 16 + hgt; y++) for (let x = 0; x < 16; x++) {
        const nz = noise2((x + v * 16) * 0.2, y * 0.2, v), f2 = noise2((x + v * 9) * 0.35, y * 0.12, v + 3);
        const top = y < 16;
        s.px(x, y, lit(ROCK, (top ? 4 : 2.2) + (nz - 0.5) * 2.2 + (f2 - 0.5) * 2.4 + by(x, y) * 0.5 - (y > 28 ? 1 : 0), 0, 7));
        if (top && nz > 0.62) s.px(x, y, lit(GRASS, 2.5 + f2 * 2, 1, 6));
      }
    } else if (kind === 5) {
      // Vanne de bronze
      s.rect(0, 10, 16, 22, KELP + 2);
      for (let x = 1; x < 16; x += 4) { s.rect(x, 11, 2, 20, KELP + 4); s.rect(x, 11, 1, 20, KELP + 6); }
      s.rect(0, 10, 16, 2, KELP + 6); s.rect(0, 20, 16, 2, KELP + 1); s.rect(0, 30, 16, 2, KELP + 1);
    } else {
      const roofH = kind === 6;
      if (roofH) {
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s.px(x, y, lit(YS, 2.6 + (y % 4 === 3 ? -1.1 : 0) + ((x + (y >> 2) * 3) % 6 === 5 ? -0.8 : 0) + (hash2(x / 6 | 0, y >> 2, v) - 0.5) * 1.5, 0, 6));
      } else {
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s.px(x, y, lit(YS, 5.4 + (hash2(x >> 3, y >> 3, v) - 0.5) + by(x, y) * 0.5 + (x % 8 === 7 || y % 8 === 7 ? -1 : 0), 2, 7));
      }
      wallTex(s, 0, 16, 16, hgt, YS, roofH ? 4.2 : 3.6, v);
      s.rect(0, 15, 16, 1, YS + 6);
      s.tone(0, 16, 16, 2, -2);
      if (roofH && v % 3 !== 0) {
        s.rect(5, 23, 6, 10, INK + 1);
        s.ellipse(7.5, 23, 3, 2, INK + 1);
        s.frame(4, 22, 8, 1, YS + 6);
        if (v % 5 === 1) s.dither(5, 24, 6, 9, GLOW + 4, 8);
      }
      if (v % 4 === 2) s.dither(1, 28, 9, 14, KELP + 3, 7);
      if (v % 7 === 3) for (let k = 0; k < 9; k++) s.px(9 + (k % 4), 18 + k, CORAL + 4 + (k % 2));
    }
    if (!below) {
      const c = new Surface(16, 16);
      c.blit(s, 0, 0);
      return c.sprite(8, 7 + hgt);
    }
    s.rect(0, s.h - 1, 16, 1, INK);
    return s.sprite(8, 7 + hgt);
  });
}
export { art, shade, SAND, WET, MUD, SEA };
