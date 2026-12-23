import type { App, Screen } from '../game/engine.ts';
import type { Line } from '../data/quests.ts';
import { C, List, panel, key, veil } from './kit.ts';
import { text, wrap, textWidth, LINE } from '../gfx/font.ts';
import { portrait, PW } from '../gfx/portraits.ts';
import { VW, VH } from '../gfx/renderer.ts';
import { INK, SEA } from '../gfx/palette.ts';

export const NAMES: Record<string, string> = {
  nolwenn: 'Nolwenn', gwenole: 'Gwenolé, gardien du phare', corentine: 'Corentine, aubergiste', bran: 'Bran, forgeron', aurelie: 'Aurélie Vauquelin, du Muséum',
  pepin: 'Pépin', josse: 'Josse, le passeur', anselme: 'Anselme, recteur', dahut: 'Dahut',
};

export class Dialog implements Screen {
  live = true;
  private i = 0;
  private n = 0;
  private lines: string[] = [];
  private t = 0;
  private app: App;
  private src: Line[];
  private after?: () => void;
  constructor(app: App, src: Line[], after?: () => void) {
    this.app = app;
    this.after = after;
    // Un texte trop long pour la boîte est réparti sur plusieurs pages.
    this.src = src.flatMap((l) => {
      const w = wrap(l.text, this.width(l));
      const out: Line[] = [];
      for (let k = 0; k < w.length; k += 4) out.push({ who: l.who, text: w.slice(k, k + 4).join('\n') });
      return out;
    });
    this.load();
  }
  private width(l: Line) {
    return l.who ? 290 : 336;
  }
  private load() {
    this.lines = this.src[this.i].text.split('\n');
    this.n = 0;
  }
  private get len() {
    return this.lines.reduce((a, l) => a + l.length, 0);
  }
  update(dt: number) {
    this.t += dt;
    const { input, sound } = this.app, before = Math.floor(this.n);
    this.n = Math.min(this.len, this.n + dt * 62);
    if (Math.floor(this.n / 3) !== Math.floor(before / 3) && this.src[this.i].who) sound.sfx('texte');
    if (input.eat('act') || input.clicked || input.eat('tool') || input.eat('back')) {
      input.clicked = false;
      if (this.n < this.len) this.n = this.len;
      else if (++this.i < this.src.length) {
        this.load();
        sound.sfx('bouge');
      } else {
        this.app.pop(this);
        this.after?.();
      }
    }
  }
  draw() {
    const u = this.app.r.ui, l = this.src[Math.min(this.i, this.src.length - 1)];
    const x = 12, w = VW - 24, h = 62, y = VH - h - 6;
    panel(u, x, y, w, h);
    let tx = x + 12;
    if (l.who) {
      const talk = this.n < this.len && Math.floor(this.t * 9) % 2 === 0;
      const p = portrait(l.who, talk ? 1 : 0, this.t % 3.4 < 0.12);
      if (p) {
        u.rect(x + 7, y - 2, PW + 4, 59, INK);
        u.rect(x + 8, y - 1, PW + 2, 57, SEA + 2);
        u.dither(x + 8, y - 1, PW + 2, 30, SEA + 3, 7);
        u.blit(p, x + 9, y + 4);
        u.frame(x + 7, y - 2, PW + 4, 59, SEA + 5);
      }
      tx = x + PW + 18;
      const nm = NAMES[l.who];
      u.rect(tx - 3, y - 6, textWidth(nm) + 8, 12, C.ink);
      u.frame(tx - 3, y - 6, textWidth(nm) + 8, 12, SEA + 4);
      text(u, nm, tx + 1, y - 4, C.gold);
    }
    let left = Math.floor(this.n);
    this.lines.forEach((s, k) => {
      if (left > 0) text(u, s.slice(0, left), tx, y + 10 + k * (LINE + 1), l.who === 'dahut' ? 126 : C.hi);
      left -= s.length;
    });
    if (this.n >= this.len && this.t % 0.8 < 0.5) key(u, this.app.keys.act, x + w - 20, y + h - 14);
  }
}

export interface Option { label: string; act: () => void; off?: boolean; right?: string }
export class Choice implements Screen {
  live = true;
  private app: App;
  private title: string;
  private opts: Option[];
  private list: List;
  private who?: string;
  private closable: boolean;
  private y: number;
  private w: number;
  constructor(app: App, title: string, opts: Option[], who?: string, closable = true) {
    this.app = app;
    this.title = title;
    this.opts = opts;
    this.who = who;
    this.closable = closable;
    this.w = Math.max(150, textWidth(title) + 30, ...opts.map((o) => textWidth(o.label + (o.right ?? '')) + 34));
    const h = opts.length * 14 + 16;
    this.y = Math.round((VH - h) / 2);
    this.list = new List(Math.round((VW - this.w) / 2) + 6, this.y + 10, this.w - 12, opts.length, 14);
  }
  update() {
    const k = this.list.update(this.app, this.opts.length);
    if (k >= 0) {
      if (this.opts[k].off) return this.app.sound.sfx('non');
      this.app.sound.sfx('ok');
      this.app.pop(this);
      this.opts[k].act();
    } else if (this.closable && (this.app.input.eat('back') || this.app.input.eat('pause'))) this.app.pop(this);
  }
  draw() {
    const u = this.app.r.ui;
    veil(u, 5);
    panel(u, Math.round((VW - this.w) / 2), this.y, this.w, this.opts.length * 14 + 16, this.title);
    if (this.who) {
      const p = portrait(this.who);
      if (p) u.blit(p, Math.round((VW - this.w) / 2) - PW - 4, this.y);
    }
    this.list.draw(u, this.opts);
  }
}
