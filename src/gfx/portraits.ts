import { Surface } from './surface.ts';
import { INK, SAND, SKIN, SEA, YELLOW, RUST, WOOD, YS, GRASS, GLOW, ROCK, KELP, CORAL, BASALT } from './palette.ts';

/** Portraits 48×52. `m` : 0 repos, 1 bouche ouverte ; `b` : paupières closes. */
export const PW = 48, PH = 52;
type P = (s: Surface, m: number, b: boolean) => void;

function eyes(s: Surface, y: number, b: boolean, gap = 7, c: number = INK, cx = 24) {
  for (const d of [-1, 1]) {
    const x = cx + d * gap - 1;
    if (b) s.rect(x - 1, y + 1, 4, 1, SKIN + 1);
    else {
      s.rect(x - 1, y - 1, 4, 3, INK + 7);
      s.rect(x, y - 1, 2, 3, c);
      s.px(x, y - 1, INK + 7);
      s.rect(x - 1, y - 2, 4, 1, SKIN + 1);
    }
  }
}
function face(s: Surface, ramp: number, lo: number, hi: number, w = 13, h = 16, y = 25) {
  s.rect(19, y + 10, 10, 10, ramp + lo + 1);
  s.ball(24, y, w, h, ramp, lo, hi);
  s.ball(24 - w, y + 1, 2.4, 3.6, ramp, lo, hi - 1);
  s.ball(24 + w, y + 1, 2.4, 3.6, ramp, lo, hi - 2);
}
const nose = (s: Surface, y: number, ramp: number, d: number, w = 2) => {
  s.rect(24, y - 4, 1, 5, ramp + d);
  s.ball(24, y + 1, w, 1.6, ramp, d, d + 3);
};
const mouth = (s: Surface, y: number, m: number, w = 6, c = RUST + 2) => {
  if (m) { s.rect(24 - w / 2, y - 1, w, 3, INK); s.rect(24 - w / 2 + 1, y + 1, w - 2, 1, RUST + 4); }
  else s.rect(24 - w / 2, y, w, 1, c);
};
const shoulders = (s: Surface, ramp: number, lo: number, hi: number, w = 23) => s.ball(24, 56, w, 14, ramp, lo, hi);

const DRAW: Record<string, P> = {
  nolwenn: (s, m, b) => {
    shoulders(s, YELLOW, 2, 6);
    s.ball(24, 21, 20, 20, YELLOW, 1, 7);
    s.ball(24, 27, 15, 15, YELLOW, 0, 2);
    face(s, SKIN, 3, 7, 12, 13, 27);
    s.poly([11, 23, 15, 13, 34, 13, 37, 25, 32, 19, 26, 17, 18, 18], RUST + 2);
    s.poly([13, 21, 17, 14, 28, 14, 20, 18], RUST + 4);
    eyes(s, 27, b, 6, SEA + 1);
    nose(s, 31, SKIN, 3, 1.5);
    mouth(s, 36, m, 5);
    for (const [x, y] of [[15, 31], [17, 32], [31, 32], [33, 31], [16, 33]]) s.px(x, y, SKIN + 3);
    s.rect(17, 42, 14, 5, RUST + 3);
    s.rect(17, 42, 14, 1, RUST + 5);
  },
  gwenole: (s, m, b) => {
    shoulders(s, INK, 1, 3);
    face(s, SKIN, 2, 6, 13, 15, 26);
    s.ball(24, 38, 15, 12, INK, 5, 7, (x, y) => y < 33 && Math.abs(x - 24) < 11 - (y - 28));
    for (let k = 0; k < 14; k++) s.line(14 + k * 1.5, 40, 16 + k * 1.2, 48, INK + 5 + (k & 1));
    s.ball(24, 33.5, 8, 2.4, INK, 5, 7);
    // Yeux voilés
    for (const x of [16, 28]) { s.rect(x, 24, 5, 3, INK + 6); s.rect(x + 2, 24, 2, 3, INK + 5); s.rect(x - 1, 21, 7, 2, INK + 7); s.rect(x, 27, 5, 1, SKIN + 2); }
    nose(s, 30, SKIN, 2, 3);
    if (m) s.rect(21, 36, 6, 2, INK + 1);
    s.ball(24, 11, 17, 8, INK, 1, 3);
    s.rect(8, 14, 32, 4, INK);
    s.rect(10, 15, 28, 1, INK + 3);
    s.rect(22, 7, 5, 5, YELLOW + 5);
    s.rect(23, 6, 3, 7, YELLOW + 6);
  },
  corentine: (s, m, b) => {
    shoulders(s, RUST, 1, 4);
    s.ball(24, 27, 18, 17, RUST, 2, 5);
    face(s, SKIN, 3, 7, 15, 15, 28);
    s.poly([9, 26, 12, 15, 24, 13, 36, 15, 39, 26, 34, 19, 24, 18, 14, 19], RUST + 3);
    s.poly([14, 16, 17, 0, 31, 0, 34, 16], INK + 7);
    for (let y = 2; y < 15; y += 3) for (let x = 18; x < 31; x += 3) s.px(x, y, INK + 5);
    s.rect(28, 1, 4, 14, INK + 6);
    s.rect(12, 14, 24, 3, INK + 6);
    eyes(s, 27, b, 7, KELP + 1);
    s.ball(14, 33, 3, 2, RUST, 6, 7);
    s.ball(34, 33, 3, 2, RUST, 6, 7);
    nose(s, 31, SKIN, 3, 2);
    mouth(s, 37, m, 8, RUST + 3);
    if (!m) { s.px(19, 36, RUST + 3); s.px(28, 36, RUST + 3); }
    s.poly([14, 52, 20, 44, 28, 44, 34, 52], INK + 7);
  },
  bran: (s, m, b) => {
    shoulders(s, ROCK, 2, 5, 25);
    s.rect(14, 45, 4, 8, WOOD + 3);
    s.rect(30, 45, 4, 8, WOOD + 2);
    face(s, SKIN, 3, 7, 15, 18, 23);
    s.ball(24, 37, 16, 12, RUST, 2, 5, (x, y) => y < 32 && Math.abs(x - 24) < 12 - (y - 26) * 0.8);
    s.rect(8, 22, 3, 12, RUST + 3);
    s.rect(37, 22, 3, 12, RUST + 2);
    s.rect(14, 19, 8, 3, RUST + 3);
    s.rect(26, 19, 8, 3, RUST + 3);
    eyes(s, 24, b, 6, INK + 1);
    nose(s, 29, SKIN, 3, 3);
    s.ball(24, 33, 8, 2, RUST, 3, 5);
    if (m) s.rect(20, 35, 8, 3, INK);
    s.line(31, 9, 35, 15, SKIN + 3);
  },
  aurelie: (s, m, b) => {
    shoulders(s, GRASS, 1, 4);
    s.ball(24, 8, 9, 8, INK, 0, 2);
    s.ball(24, 23, 17, 17, INK, 0, 2);
    face(s, SKIN, 1, 4, 12, 15, 27);
    s.poly([11, 27, 13, 15, 24, 12, 35, 15, 37, 27, 32, 19, 24, 17, 16, 19], INK + 1);
    eyes(s, 27, b, 6, INK);
    for (const x of [18, 30]) s.ring(x, 27, 5, YELLOW + 5);
    s.rect(23, 26, 2, 1, YELLOW + 5);
    nose(s, 32, SKIN, 1, 1.6);
    mouth(s, 37, m, 6, RUST + 4);
    s.poly([16, 52, 20, 43, 24, 48, 28, 43, 32, 52], INK + 7);
    s.ball(24, 47, 2, 2, SAND, 4, 7);
    s.line(33, 6, 40, 0, WOOD + 5);
  },
  pepin: (s, m, b) => {
    shoulders(s, SEA, 2, 4, 18);
    for (let y = 44; y < 52; y += 4) for (let x = 6; x < 42; x++) if (s.get(x, y) < 128) { s.px(x, y, INK + 7); s.px(x, y + 1, INK + 7); }
    face(s, SKIN, 3, 7, 14, 14, 27);
    s.ball(24, 16, 16, 10, WOOD, 2, 5);
    for (const [x, y, a, c] of [[10, 12, 4, 2], [18, 5, 16, -2], [28, 4, 31, -1], [36, 9, 44, 4], [14, 22, 10, 28], [35, 22, 39, 28]]) s.poly([x - 4, y + 6, a, c, x + 5, y + 5], WOOD + 4);
    s.poly([12, 24, 14, 16, 34, 16, 36, 24, 30, 20, 26, 23, 21, 19, 17, 23], WOOD + 3);
    eyes(s, 28, b, 7, GRASS + 1);
    nose(s, 31, SKIN, 3, 1.4);
    mouth(s, 36, m, 8, INK + 1);
    s.rect(22, 36, 2, 2, INK + 7);
    for (const [x, y] of [[13, 32], [15, 33], [17, 32], [31, 32], [33, 33], [35, 32]]) s.px(x, y, SKIN + 3);
  },
  josse: (s, m, b) => {
    shoulders(s, SEA, 0, 3);
    face(s, SKIN, 2, 6, 13, 16, 27);
    s.ball(24, 36, 13, 9, INK, 2, 4, (x, y) => y < 34 && Math.abs(x - 24) < 9);
    s.ball(24, 13, 18, 11, SEA, 1, 5);
    s.rect(2, 18, 44, 4, SEA + 1);
    s.rect(4, 18, 38, 1, SEA + 4);
    s.poly([2, 22, 8, 22, 4, 32], SEA + 1);
    s.poly([46, 22, 40, 22, 44, 32], SEA + 1);
    eyes(s, 27, b, 6, SEA + 1);
    s.line(10, 24, 16, 23, INK + 2);
    s.line(32, 23, 37, 24, INK + 2);
    nose(s, 32, SKIN, 2, 3);
    if (m) s.rect(20, 37, 6, 2, INK);
    s.line(26, 38, 37, 42, WOOD + 3);
    s.rect(35, 38, 6, 5, WOOD + 2);
    s.rect(36, 37, 4, 1, RUST + 5);
  },
  anselme: (s, m, b) => {
    shoulders(s, INK, 0, 2);
    face(s, SKIN, 3, 7, 11, 17, 27);
    s.rect(11, 20, 3, 9, INK + 5);
    s.rect(34, 20, 3, 9, INK + 4);
    s.ball(24, 9, 13, 8, INK, 0, 2);
    s.ball(24, 15, 23, 3, INK, 0, 2);
    s.line(15, 22, 21, 24, INK + 3); s.line(15, 23, 21, 25, INK + 3);
    s.line(33, 22, 27, 24, INK + 3); s.line(33, 23, 27, 25, INK + 3);
    eyes(s, 28, b, 5, INK);
    nose(s, 33, SKIN, 3, 2);
    s.line(18, 34, 19, 39, SKIN + 3); s.line(30, 34, 29, 39, SKIN + 3);
    mouth(s, 39, m, 7);
    s.rect(18, 45, 12, 3, INK + 7);
    s.rect(23, 48, 2, 4, YELLOW + 5);
  },
  dahut: (s, m, b) => {
    s.ball(24, 30, 21, 26, GLOW, 1, 4);
    shoulders(s, YS, 3, 6, 18);
    face(s, YS, 4, 7, 12, 16, 26);
    s.poly([9, 34, 12, 12, 24, 7, 36, 12, 39, 34, 34, 20, 24, 14, 14, 20], GLOW + 5);
    for (let k = 0; k < 5; k++) { s.line(8 + k, 20, 5 + k * 2, 51, GLOW + 3 + (k % 4)); s.line(40 - k, 20, 43 - k * 2, 51, GLOW + 3 + (k % 4)); }
    s.rect(12, 9, 24, 2, YS + 6);
    for (let k = 0; k < 5; k++) s.poly([12 + k * 5, 9, 14 + k * 5, 2 - (k === 2 ? 2 : 0), 16 + k * 5, 9], YS + 7);
    for (const x of [16, 28]) { if (b) s.rect(x, 26, 5, 1, YS + 2); else { s.rect(x, 24, 5, 4, GLOW + 1); s.rect(x + 1, 24, 2, 3, GLOW + 7); } }
    nose(s, 31, YS, 4, 1.3);
    if (m) s.rect(22, 36, 4, 3, GLOW + 1); else s.rect(21, 37, 6, 1, CORAL + 3);
  },
};
const cache = new Map<string, Surface>();
export function portrait(id: string, m = 0, b = false): Surface | null {
  if (!DRAW[id]) return null;
  const k = id + m + b;
  let s = cache.get(k);
  if (!s) {
    const big = new Surface(PW, PH);
    DRAW[id](big, m, b);
    big.outline(INK);
    cache.set(k, (s = big));
  }
  return s;
}
