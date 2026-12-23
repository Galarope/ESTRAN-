import { Surface, art, type Sprite } from './surface.ts';
import { INK, SEA, YELLOW, RUST, KELP, YS, GLOW, WOOD, BASALT, MUD, SKIN } from './palette.ts';

const cache = new Map<string, Sprite>();
const memo = (k: string, f: () => Sprite) => cache.get(k) ?? (cache.set(k, f()), cache.get(k)!);

const CRABS: Record<string, [string, string, string, string]> = {
  crabevert: ['h', 'i', 'j', '0'], etrille: ['v', 'w', 'x', 'M'], tourteau: ['v', 'x', 'x', '0'], crabelampe: ['F', 'G', 'H', 'P'], homard: ['n', 'o', 'p', '0'],
};
const CRAB = [
  ['aa.......aa', 'ab..e.e..ba', '.b.bcccb.b.', '..bcccccb..', '.abbbbbbba.', 'a.a.a.a.a.a', 'a.........a'],
  ['aa.......aa', '.ba.e.e.ab.', '.b.bcccb.b.', '..bcccccb..', '.abbbbbbba.', '.a.a.a.a.a.', '.a.......a.'],
];
export function crab(id: string, f: number): Sprite {
  return memo(`${id}${f & 1}`, () => {
    const [a, b, c, e] = CRABS[id];
    const s = art(CRAB[f & 1].map((r) => r.replace(/[abce]/g, (k) => ({ a, b, c, e })[k as 'a'])), 1).outline(INK);
    if (id === 'crabelampe') s.ball(6, 2, 2, 2, GLOW, 5, 7);
    return s.sprite(6, 8);
  });
}
const FISH: Record<string, string[][]> = {
  crevette: [['.xx..', 'xLLx.', '..LLx', '...x.'], ['.xx..', 'xLLxx', '..LL.', '..x..']],
  hippocampe: [['.tt.', 'tut.', '.ut.', '.tts', '..t.', '.t..'], ['.tt.', 'tut.', '.utt', '.ts.', '..t.', '..t.']],
  seiche: [['.AAAA..A', 'AzAzAAA.', 'AAzAAA.A', '.AAAA.A.'], ['.AAAA.A.', 'AzAzAAAA', 'AAzAAA..', '.AAAA.AA']],
  meduse: [['..qqq..', '.qpNpq.', 'qpNqNpq', 'qqqqqqq', '.p.q.p.', 'p..q..p'], ['.......', '.qqqqq.', 'qpNqNpq', 'qqqqqqq', '.pq.qp.', '..p.p..']],
  anguille: [['HI..HII..', 'I0II..IIH', '...H.....'], ['...HII...', 'II.I..II.', 'I0II...IH']],
  carpe: [['..tt...t', '.tuuts.t', 't0uutstt', '.tuuts.t', '..ss...t'], ['..tt..t.', '.tuutst.', 't0uutst.', '.tuutst.', '..ss..t.']],
};
export function fish(id: string, f: number): Sprite {
  return memo(`f${id}${f & 1}`, () => {
    const s = art(FISH[id][f & 1], 1).outline(INK);
    return s.sprite(s.w >> 1, s.h - 1);
  });
}
export const octopus = (f: number): Sprite => memo('po' + f, () => art([
  ['...xxxx...', '..xLLxxx..', '..xLxxxw..', '..x0xx0w..', '...xxxxw..', '.xxxwxxwx.', 'x..x.xw..x', 'x.x..x.w.x'],
  ['...xxxx...', '..xLLxxx..', '..xLxxxw..', '..x0xx0w..', '..xxxxxw..', 'x.xwxwxx.x', '.x.x.x.wx.', '..x..x..w.'],
][f & 1], 1).outline(INK).sprite(6, 9));

export const gull = (f: number): Sprite => memo('g' + f, () => art([
  ['5....................5', '665................566', '.7765............5677.', '..777766..77..667777..', '....77777777777777....', '......5777777775......', '.........777t.........', '..........7...........'],
  ['......................', '......................', '.........777t.........', '....67777777777776....', '..677775577775577776..', '.6775...577775...5776.', '665.......77.......566', '5....................5'],
][f & 1], 1).outline(INK).sprite(11, 5));

export const conger = (f: number): Sprite => memo('c' + f, () => {
  const s = new Surface(46, 20);
  for (let k = 0; k < 40; k++) {
    const y = 10 + Math.sin(k * 0.28 + f * 1.6) * (1 + k * 0.09), r = k < 7 ? 3.4 : 3.2 * (1 - (k - 7) / 38) + 0.5;
    for (let j = -r; j <= r; j++) s.px(3 + k, y + j, BASALT + (j > r * 0.3 ? 5 : j < -r * 0.5 ? 2 : 3));
  }
  s.rect(2, 11 + Math.sin(f * 1.6), 5, 1, INK);
  s.px(6, 8 + Math.sin(f * 1.6), YELLOW + 6);
  return s.outline(INK).sprite(10, 14);
});

/** Le Dormeur : crabe colossal. `m` 0 dort, 1-2 marche, 3 retourné. `on` : cloche en place. */
export function sleeper(m: number, on: boolean): Sprite {
  return memo(`sl${m}${on}`, () => {
    const s = new Surface(66, 58);
    const cy = 36, legs = m === 1 ? 2 : m === 2 ? -2 : 0;
    if (m !== 3) {
      for (const d of [-1, 1]) for (let k = 0; k < 4; k++) {
        const x = 33 + d * 18, y = cy + 2 + k * 3, o = (k & 1 ? legs : -legs) * d;
        s.line(x, y, x + d * (9 + k), y - 5 + o, RUST + 2);
        s.line(x, y + 1, x + d * (9 + k), y - 4 + o, RUST + 3);
        s.line(x + d * (9 + k), y - 5 + o, x + d * (12 + k), y + 7 + o, RUST + 3);
        s.line(x + d * (10 + k), y - 5 + o, x + d * (13 + k), y + 7 + o, RUST + 2);
      }
      for (const d of [-1, 1]) {
        const cx = 33 + d * 22, y = m ? cy + 6 : cy + 13;
        s.ball(cx, y, 8, 6, RUST, 2, 6);
        s.poly([cx - 3, y - 4, cx + d * 7, y - 11, cx + 3, y - 2], RUST + 4);
        s.rect(cx - 1, y - 4, 2, 4, INK);
      }
      s.ball(33, cy, 23, 14, RUST, 1, 6);
      for (let k = 0; k < 24; k++) { const a = k * 2.4, q = (k % 6) / 6; s.ball(33 + Math.cos(a) * 19 * q, cy - 3 + Math.sin(a) * 9 * q, 1.4, 1.2, k % 3 ? MUD : YS, 4, 7); }
      for (const d of [-1, 1]) {
        s.line(33 + d * 6, cy + 9, 33 + d * 7, cy + 5, RUST + 5);
        if (m) { s.ball(33 + d * 7, cy + 4, 2, 2, INK, 6, 7); s.px(33 + d * 7, cy + 5, INK); }
        else s.rect(33 + d * 7 - 2, cy + 5, 4, 1, INK);
      }
      s.dither(15, cy + 6, 36, 6, KELP + 3, 5);
      if (on) {
        for (let y = 0; y < 17; y++) { const q = y / 16, hw = 5 + q * q * 6; for (let x = -hw; x <= hw; x++) s.px(33 + x, 10 + y, KELP + Math.round(5.5 - ((x / hw + 0.4) ** 2) * 3 - (y === 12 ? 1 : 0))); }
        s.rect(21, 26, 24, 2, KELP + 3);
        s.rect(31, 7, 4, 3, KELP + 2);
        for (const x of [24, 30, 38, 41]) s.ball(x, 27, 2, 1.6, YS, 4, 7);
      }
    } else {
      s.ball(33, cy, 23, 13, SKIN, 2, 6);
      for (let y = cy - 8; y < cy + 10; y += 4) s.line(18, y, 48, y, SKIN + 2);
      for (const d of [-1, 1]) for (let k = 0; k < 4; k++) { s.line(33 + d * (12 + k * 2), cy - 6 + k * 3, 33 + d * (17 + k * 3), cy - 16 + k * 4, RUST + 3); s.line(33 + d * (17 + k * 3), cy - 16 + k * 4, 33 + d * (13 + k * 3), cy - 21 + k * 4, RUST + 4); }
    }
    return s.outline(INK).sprite(33, 52);
  });
}
/** Feu errant d'Ys. */
export const wisp = (f: number, hostile: boolean): Sprite => memo(`w${f}${hostile}`, () => {
  const s = new Surface(14, 18);
  const r = hostile ? RUST : GLOW;
  s.ball(7, 9, 4 + (f & 1) * 0.6, 5, r, 4, 7);
  s.poly([4, 7, 7, f & 1 ? 0 : 1, 10, 7], r + 6);
  s.rect(5, 9, 1, 2, INK); s.rect(8, 9, 1, 2, INK);
  return s.outline(r + 2).sprite(7, 16);
});
/** Coffre à pattes. */
export const mimic = (f: number): Sprite => memo('mi' + f, () => {
  const s = new Surface(24, 24);
  for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { const o = (k + f) & 1 ? 2 : 0; s.line(12 + d * 5, 15 + k, 12 + d * (9 + k), 13 + k * 2 + o, RUST + 4); s.line(12 + d * (9 + k), 13 + k * 2 + o, 12 + d * (9 + k), 18 + k + o, RUST + 3); }
  s.rect(5, 9, 14, 7, WOOD + 3); s.rect(5, 3, 14, 6, WOOD + 4); s.rect(6, 2, 12, 1, WOOD + 6); s.rect(11, 8, 3, 3, YELLOW + 4);
  s.rect(6, 15, 12, 3, INK);
  for (const x of [8, 14]) { s.rect(x, 15, 2, 2, INK + 7); s.px(x, 16, INK); }
  return s.outline(INK).sprite(12, 21);
});
