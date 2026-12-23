import type { App } from '../game/engine.ts';
import type { Surface } from '../gfx/surface.ts';
import { INK, SEA, YELLOW, RUST } from '../gfx/palette.ts';
import { text, textC, textWidth, wrap, LINE } from '../gfx/font.ts';
import { VW, VH } from '../gfx/renderer.ts';

export const C = { ink: INK, bg: INK + 1, line: INK + 3, dim: INK + 4, txt: INK + 6, hi: INK + 7, gold: YELLOW + 5, sea: SEA + 5, bad: RUST + 5 };

/** Cadre « faïence » : filet double et coins fleuris. */
export function panel(u: Surface, x: number, y: number, w: number, h: number, title = '') {
  x |= 0;
  y |= 0;
  u.rect(x + 1, y + 1, w - 2, h - 2, C.bg);
  u.dither(x + 2, y + h - 14, w - 4, 12, C.ink, 5);
  u.frame(x, y, w, h, C.ink);
  u.frame(x + 1, y + 1, w - 2, h - 2, SEA + 3);
  u.frame(x + 3, y + 3, w - 6, h - 6, INK + 2);
  for (const [cx, cy] of [[x + 1, y + 1], [x + w - 4, y + 1], [x + 1, y + h - 4], [x + w - 4, y + h - 4]]) {
    u.rect(cx, cy, 3, 3, SEA + 6);
    u.px(cx + 1, cy + 1, C.ink);
  }
  if (title) {
    const tw = textWidth(title) + 12;
    u.rect(x + ((w - tw) >> 1), y - 5, tw, 13, C.ink);
    u.frame(x + ((w - tw) >> 1), y - 5, tw, 13, SEA + 4);
    textC(u, title, x + w / 2, y - 2, C.gold);
  }
}
export function para(u: Surface, s: string, x: number, y: number, w: number, c: number = C.txt, max = 99): number {
  for (const l of wrap(s, w).slice(0, max)) {
    text(u, l, x, y, c);
    y += LINE;
  }
  return y;
}
export function bar(u: Surface, x: number, y: number, w: number, h: number, q: number, c: number) {
  u.rect(x - 1, y - 1, w + 2, h + 2, C.ink);
  u.rect(x, y, w, h, INK + 2);
  const f = Math.round(w * Math.max(0, Math.min(1, q)));
  u.rect(x, y, f, h, c);
  if (f > 0) u.rect(x, y, f, 1, Math.min(c + 2, c | 7));
}
/** Touche de clavier dessinée. */
export function key(u: Surface, s: string, x: number, y: number): number {
  const w = Math.max(9, textWidth(s) + 6);
  u.rect(x, y, w, 11, C.ink);
  u.rect(x + 1, y, w - 2, 10, INK + 6);
  u.rect(x + 1, y + 9, w - 2, 1, INK + 4);
  text(u, s, x + (w - textWidth(s)) / 2, y + 1, C.ink);
  return x + w + 3;
}
export function veil(u: Surface, level = 9) {
  u.dither(0, 0, VW, VH, C.ink, Math.min(16, level + 3));
}

export interface Row { label: string; right?: string; off?: boolean; icon?: string; color?: number }

/** Liste sélectionnable au clavier, à la manette et à la souris. */
export class List {
  sel = 0;
  top = 0;
  x: number;
  y: number;
  w: number;
  rowH: number;
  view: number;
  constructor(x: number, y: number, w: number, view: number, rowH = 13) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.view = view;
    this.rowH = rowH;
  }
  /** Renvoie l'indice validé, ou -1. */
  update(app: App, n: number): number {
    const i = app.input;
    if (!n) return -1;
    this.sel = Math.min(this.sel, n - 1);
    const move = (d: number) => {
      this.sel = (this.sel + d + n) % n;
      app.sound.sfx('bouge');
    };
    if (i.hit('up')) move(-1);
    if (i.hit('down')) move(1);
    if (i.wheel) {
      this.top = Math.max(0, Math.min(Math.max(0, n - this.view), this.top + i.wheel));
      this.sel = Math.max(this.top, Math.min(this.top + this.view - 1, this.sel));
    }
    let hover = -1;
    if (i.mx >= this.x && i.mx < this.x + this.w && i.my >= this.y && i.my < this.y + this.view * this.rowH) {
      const k = this.top + Math.floor((i.my - this.y) / this.rowH);
      if (k < n) hover = k;
    }
    if (hover >= 0 && (i.mouseMoved || i.clicked) && hover !== this.sel) {
      this.sel = hover;
      app.sound.sfx('bouge');
    }
    if (this.sel < this.top) this.top = this.sel;
    if (this.sel >= this.top + this.view) this.top = this.sel - this.view + 1;
    if (i.eat('act') || (i.clicked && hover >= 0)) {
      i.clicked = false;
      return this.sel;
    }
    return -1;
  }
  draw(u: Surface, rows: Row[], drawIcon?: (id: string, x: number, y: number) => void) {
    rows.slice(this.top, this.top + this.view).forEach((r, k) => {
      const y = this.y + k * this.rowH, on = this.top + k === this.sel;
      if (on) {
        u.rect(this.x, y, this.w, this.rowH - 1, INK + 2);
        u.rect(this.x, y, 2, this.rowH - 1, C.gold);
      }
      let x = this.x + 6;
      if (r.icon && drawIcon) {
        drawIcon(r.icon, x - 1, y + ((this.rowH - 13) >> 1));
        x += 15;
      }
      const ty = y + ((this.rowH - 9) >> 1);
      text(u, r.label, x, ty, r.off ? C.dim : on ? C.hi : r.color ?? C.txt);
      if (r.right) text(u, r.right, this.x + this.w - 5 - textWidth(r.right), ty, r.off ? C.dim : C.gold);
    });
    if (rows.length > this.view) {
      const h = this.view * this.rowH, bh = Math.max(6, (h * this.view) / rows.length);
      u.rect(this.x + this.w + 1, this.y, 2, h, INK + 2);
      u.rect(this.x + this.w + 1, this.y + ((h - bh) * this.top) / (rows.length - this.view), 2, bh, SEA + 4);
    }
  }
}
export const tip = (u: Surface, parts: [string, string][], y = VH - 13) => {
  let w = 0;
  for (const [k, s] of parts) w += Math.max(9, textWidth(k) + 6) + 3 + textWidth(s) + 10;
  let x = Math.round((VW - w + 10) / 2);
  u.rect(x - 7, y - 3, w + 4, 16, C.ink);
  for (const [k, s] of parts) {
    x = key(u, k, x, y);
    x = text(u, s, x, y + 1, C.txt, C.ink) + 9;
  }
};
