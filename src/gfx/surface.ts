import { T, BAYER, shift, CH } from './palette.ts';

export interface Sprite {
  w: number;
  h: number;
  d: Uint8Array;
  /** Point d'ancrage (pieds). */
  ox: number;
  oy: number;
}

/** Image indexée 8 bits avec primitives de dessin au pixel. */
export class Surface {
  w: number;
  h: number;
  d: Uint8Array;
  constructor(w: number, h: number, fill = T) {
    this.w = w;
    this.h = h;
    this.d = new Uint8Array(w * h).fill(fill);
  }
  clear(c = T) {
    this.d.fill(c);
  }
  px(x: number, y: number, c: number) {
    x |= 0;
    y |= 0;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  get(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : T;
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    x = Math.max(0, x);
    if (x1 <= x) return;
    for (let j = Math.max(0, y); j < y1; j++) this.d.fill(c, j * this.w + x, j * this.w + x1);
  }
  frame(x: number, y: number, w: number, h: number, c: number) {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  }
  /** Remplissage tramé : `level` de 0 (vide) à 16 (plein). */
  dither(x: number, y: number, w: number, h: number, c: number, level: number) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) if (BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] < level) this.px(x + i, y + j, c);
  }
  /** Décale les nuances dans un rectangle (ombres, voiles). */
  tone(x: number, y: number, w: number, h: number, delta: number) {
    const m = shift(delta);
    const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    for (let j = Math.max(0, y); j < y1; j++)
      for (let i = Math.max(0, x); i < x1; i++) {
        const k = j * this.w + i;
        this.d[k] = m[this.d[k]];
      }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: number) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const a = (x - cx) / (rx + 0.01), b = (y - cy) / (ry + 0.01);
        if (a * a + b * b <= 1) this.px(x, y, c);
      }
  }
  ring(cx: number, cy: number, r: number, c: number, ratio = 1) {
    const n = Math.max(8, Math.ceil(r * 7));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.px(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * ratio), c);
    }
  }
  /** Ellipse modelée : rampe éclairée depuis le haut-gauche, tramée. */
  ball(cx: number, cy: number, rx: number, ry: number, ramp: number, lo: number, hi: number, cut?: (x: number, y: number) => boolean) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const a = (x - cx) / (rx + 0.01), b = (y - cy) / (ry + 0.01);
        if (a * a + b * b > 1 || (cut && cut(x, y))) continue;
        const l = 0.5 - (a * 0.45 + b * 0.6) * 0.75;
        const v = lo + l * (hi - lo) + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.7;
        this.px(x, y, ramp + Math.max(lo, Math.min(hi, Math.round(v))));
      }
  }
  poly(pts: number[], c: number) {
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 1; i < pts.length; i += 2) {
      y0 = Math.min(y0, pts[i]);
      y1 = Math.max(y1, pts[i]);
    }
    const n = pts.length / 2;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const xs: number[] = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[j * 2], by = pts[j * 2 + 1];
        if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) xs.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) this.rect(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]), 1, c);
    }
  }
  /** Copie un sprite. `map` remplace les couleurs, `flip` le retourne. */
  blit(s: Sprite | Surface, x: number, y: number, flip = false, map?: Uint8Array) {
    x = Math.floor(x);
    y = Math.floor(y);
    for (let j = 0; j < s.h; j++) {
      const dy = y + j;
      if (dy < 0 || dy >= this.h) continue;
      for (let i = 0; i < s.w; i++) {
        const c = s.d[j * s.w + (flip ? s.w - 1 - i : i)];
        if (c === T) continue;
        const dx = x + i;
        if (dx < 0 || dx >= this.w) continue;
        this.d[dy * this.w + dx] = map ? map[c] : c;
      }
    }
  }
  /** Ajoute un contour sombre autour des pixels opaques. */
  outline(c: number, diag = false): this {
    const src = this.d.slice();
    const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? src[y * this.w + x] : T);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (at(x, y) !== T) continue;
        let n = at(x - 1, y) !== T || at(x + 1, y) !== T || at(x, y - 1) !== T || at(x, y + 1) !== T;
        if (diag && !n) n = at(x - 1, y - 1) !== T || at(x + 1, y - 1) !== T || at(x - 1, y + 1) !== T || at(x + 1, y + 1) !== T;
        if (n) this.d[y * this.w + x] = c;
      }
    return this;
  }
  sprite(ox = this.w >> 1, oy = this.h - 1): Sprite {
    return { w: this.w, h: this.h, d: this.d, ox, oy };
  }
}

/** Construit une surface depuis un dessin en texte (une lettre = un pixel). */
export function art(rows: string | string[], pad = 0): Surface {
  const r = typeof rows === 'string' ? rows.trim().split(/\s*\n\s*/) : rows;
  const w = Math.max(...r.map((l) => l.length));
  const s = new Surface(w + pad * 2, r.length + pad * 2);
  r.forEach((l, y) => [...l].forEach((c, x) => {
    const v = CH[c];
    if (v === undefined) throw new Error(`Couleur inconnue « ${c} »`);
    if (v !== T) s.px(x + pad, y + pad, v);
  }));
  return s;
}
