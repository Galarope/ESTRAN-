import type { Play } from '../game/play.ts';
import { VW, VH } from '../gfx/renderer.ts';
import { text, textC, textR, textWidth, bigText } from '../gfx/font.ts';
import { C, bar, key, panel } from './kit.ts';
import { icon } from '../gfx/icons.ts';
import { INK, SEA, YELLOW, RUST, SAND, GLOW } from '../gfx/palette.ts';
import { TOOLS } from '../data/items.ts';
import { QUESTS } from '../data/quests.ts';
import { airMax } from '../game/player.ts';
import { SLACK_END } from '../data/tides.ts';
import { ready } from '../game/talk.ts';
import { clamp } from '../core/math.ts';

export function drawHud(g: Play) {
  const u = g.r.ui, S = g.S, p = g.p, top = g.app.top === g;
  if (g.mode === 'mer') {
    // Chaleur et hotte
    const low = p.heat < 32 && Math.floor(g.time * 6) % 2 === 0;
    text(u, '♥', 7, 7, low ? RUST + 7 : RUST + 5, INK);
    bar(u, 16, 8, 62, 5, p.heat / p.maxHeat, p.heat < 32 ? RUST + 4 : YELLOW + 4);
    if (p.depth > 16 && S.tools.includes('casque')) bar(u, 16, 16, 62, 3, p.air / airMax(S.ups), SEA + 5);
    u.blit(icon('hotte'), 5, 21);
    const n = g.basketTotal(), full = n >= g.cap;
    text(u, `${n}/${g.cap}`, 19, 24, full ? RUST + 6 : C.hi, INK);
    if (p.sand > 0) {
      u.rect(50, 28, 5, 3, SAND + 5);
      u.rect(51, 26, 3, 2, SAND + 6);
      text(u, String(p.sand), 58, 24, C.txt, INK);
    }
    drawTide(g, VW - 116, 5);
    drawTools(g);
  } else {
    text(u, `Jour ${S.day}/28`, 7, 6, C.hi, INK);
    text(u, `${S.sols} sols`, 7, 17, C.gold, INK);
    if (S.meal) text(u, 'Repas pris', 7, 28, C.txt, INK);
    drawObjective(g, VW - 7, 6);
  }
  if (g.banner.t < 3.4 && g.app.top === g) drawBanner(g);
  g.toasts.forEach((k, i) => {
    const w = textWidth(k.s) + 12, y = VH - 46 - (g.toasts.length - 1 - i) * 14, x = (VW - w) / 2 | 0;
    const slide = clamp((0.15 - k.t) * 60, 0, 8);
    if (k.t > 4.3 && Math.floor(k.t * 20) % 2) return;
    u.rect(x, y + slide, w, 12, INK);
    u.rect(x + 1, y + 1 + slide, w - 2, 10, INK + 1);
    u.rect(x, y + slide, 2, 12, SEA + 5);
    text(u, k.s, x + 7, y + 1 + slide, C.hi);
  });
  if (top && g.focus) {
    const f = g.focus, l = f.label(g), w = textWidth(l) + 15;
    const x = clamp(Math.round(f.x) - g.r.camX - (w >> 1), 3, VW - w - 3), y = clamp(Math.round(f.y) - g.r.camY + 7, 40, VH - 42);
    u.rect(x - 3, y - 2, w + 4, 14, INK);
    text(u, l, key(u, g.app.keys.act, x, y), y + 1, C.hi);
  } else if (top && g.mode === 'mer' && p.bell !== null) {
    text(u, `[${g.app.keys.act}] poser la cloche`, 7, 38, C.txt, INK);
  }
}

/** La courbe de marée : la mer, le temps, et la hauteur du sol sous tes pieds. */
function drawTide(g: Play, x: number, y: number) {
  const u = g.r.ui, w = 110, h = 34, S = g.S;
  panel(u, x, y, w, h);
  const low = g.final ? -400 : g.day.low, px = x + 6, pw = w - 12, py = y + 6, ph = h - 12;
  const Y = (l: number) => py + clamp((-l / -low) * ph, 0, ph);
  if (g.final) {
    const q = g.tide;
    bar(u, px, y + 18, pw, 4, 1 - q, q > 0.8 ? RUST + 4 : SEA + 4);
    text(u, 'Le souffle retenu', px, y + 7, C.txt);
    return;
  }
  for (let i = 0; i < pw; i++) {
    const l = g.level(i / pw), yy = Math.round(Y(l));
    u.rect(px + i, yy, 1, py + ph - yy + 1, SEA + 2);
    u.px(px + i, yy, SEA + 5);
  }
  const sill = g.t.sill[g.t.tileAt(g.p.x, g.p.y)], fy = Math.round(Y(sill));
  for (let i = 0; i < pw; i += 3) u.px(px + i, fy, YELLOW + 5);
  const mx = px + Math.round(g.tide * pw), my = Math.round(Y(g.level()));
  u.rect(mx, py - 2, 1, ph + 5, INK + 7);
  u.ball(mx, my, 2, 2, INK, 6, 7);
  // Première intersection à venir : l'heure où la mer sera là.
  for (let q = Math.max(g.tide, SLACK_END); q < 1; q += 0.01) if (g.level(q) > sill) {
    const cx = px + Math.round(q * pw);
    u.rect(cx - 1, fy - 1, 3, 3, RUST + 5);
    break;
  }
  if (S.ups.includes('montre')) {
    const t = g.timeToFeet(), s = t === Infinity ? 'hors d’eau' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    textR(u, s, x + w - 2, y + h + 3, t < 30 ? RUST + 6 : C.gold, INK);
  }
  const rising = g.tide > SLACK_END;
  text(u, rising ? 'Elle monte' : g.tide < 0.32 ? 'Elle descend' : 'Étale', x + 3, y + h + 5, rising ? RUST + 6 : SEA + 6, INK);
}

function drawTools(g: Play) {
  const u = g.r.ui, have = TOOLS.filter((t) => g.S.tools.includes(t.id));
  const w = TOOLS.length * 19, x0 = (VW - w) >> 1, y = VH - 21;
  TOOLS.forEach((t, i) => {
    const x = x0 + i * 19, own = have.includes(t), on = g.tool === t.id;
    u.rect(x, y, 18, 18, INK);
    u.rect(x + 1, y + 1, 16, 16, on ? INK + 3 : INK + 1);
    if (on) u.frame(x, y, 18, 18, YELLOW + 5);
    if (own) u.blit(icon(t.id), x + 3, y + 3);
    text(u, String(i + 1), x + 1, y - 7, on ? C.gold : C.dim, INK);
  });
  const t = TOOLS.find((k) => k.id === g.tool)!;
  if (g.time < 60 || g.p.sand > 0) {
    const e = key(u, g.app.keys.tool, x0 + w + 5, y + 4);
    text(u, t.id === 'pelle' ? 'creuser' : t.id === 'conque' ? 'souffler' : t.id === 'pompe' ? 'poser' : 'attraper', e, y + 5, C.txt, INK);
    if (t.id === 'pelle') {
      const s = 'combler', sx = x0 - 6 - textWidth(s);
      text(u, s, sx, y + 5, C.txt, INK);
      key(u, g.app.keys.alt, sx - 13, y + 4);
    }
  }
}

function drawObjective(g: Play, rx: number, y: number) {
  const u = g.r.ui, act = QUESTS.filter((q) => g.S.quests[q.id] === 'active');
  act.slice(0, 4).forEach((q, k) => {
    const ok = ready(g.S, q.npc) === q;
    textR(u, (ok ? '✓ ' : '• ') + q.title, rx, y + k * 11, ok ? GLOW + 6 : C.txt, INK);
  });
  if (!act.length && g.S.day < 28) textR(u, '• Parle aux habitants', rx, y, C.txt, INK);
  if (g.time < 14 && g.S.day < 4) textC(u, `Descends par la cale, au sud, pour partir en mer.   [${g.app.keys.log}] carnet   [${g.app.keys.map}] carte`, VW / 2, VH - 14, C.txt, INK);
}

function drawBanner(g: Play) {
  const u = g.r.ui, b = g.banner, k = Math.min(1, b.t * 3, (3.4 - b.t) * 3);
  const w = Math.max(textWidth(b.s) * 2 + 40, 130), h = Math.round((b.sub ? 34 : 24) * k), y = 66 - (h >> 1), x = (VW - w) >> 1;
  if (h < 4) return;
  u.dither(x - 14, y, w + 28, h, INK, 9);
  u.rect(x, y, w, h, INK);
  u.rect(x, y, w, 1, SEA + 5);
  u.rect(x, y + h - 1, w, 1, SEA + 5);
  if (k < 0.9) return;
  bigText(u, b.s, VW / 2, y + (b.sub ? 14 : 5), 2, YELLOW + 6);
  if (b.sub) textC(u, b.sub, VW / 2, y + 3, C.txt);
}
