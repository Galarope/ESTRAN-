import { clamp } from '../core/math.ts';
import { Terrain, W, H, TILE, M } from '../world/terrain.ts';
import { BAYER, RGB, SHIFT, UNDER1, UNDER2, SEA, SAND, WET, T, INK } from './palette.ts';
import { buildTextures, JIT, WAVE, TS } from './textures.ts';
import { Surface, type Sprite } from './surface.ts';

export const VW = 384;
export const VH = 216;

export interface Light { x: number; y: number; r: number; p: number }

/** Ambiance lumineuse d'une scène. */
export interface Mood {
  /** Lumière ambiante, 0 (noir) à 1 (plein jour). */
  amb: number;
  /** Teinte vers laquelle fond ce qui n'est pas éclairé (nuit, brume…). */
  gloom: [number, number, number];
  /** Multiplicateur de couleur général. */
  tint: [number, number, number];
}

const HARD = new Set<number>([M.PLANK]);
const TILE_TEX = buildTextures();

export class Renderer {
  fb = new Surface(VW, VH, 0);
  ui = new Surface(VW, VH);
  out = new Uint32Array(VW * VH);
  camX = 0;
  camY = 0;
  time = 0;
  mood: Mood = { amb: 1, gloom: [16, 20, 44], tint: [1, 1, 1] };
  lights: Light[] = [];
  /** Voile de transition, 0 (visible) à 1 (noir). */
  fade = 0;
  /** L'eau luit au contact (nuit de phosphorescence). */
  glow = false;
  private lut = new Uint32Array(16 * 128);
  private lm = new Float32Array((VW / 4 + 1) * (VH / 4 + 1));

  /** Dessine sol et mer, au pixel, à partir du relief interpolé. */
  terrain(t: Terrain) {
    const { fb, camX, camY, time } = this;
    const d = fb.d, { h, w, mat, wall, wet } = t;
    const a1 = Math.floor(time * 5), a2 = Math.floor(time * 3.1), a3 = Math.floor(time * 2);
    for (let sy = 0; sy < VH; sy++) {
      const wy = camY + sy;
      const cy = clamp((wy - 8) >> 4, 0, H - 2), fy = clamp(wy - 8 - cy * 16, 0, 15) / 16;
      let sx = 0;
      while (sx < VW) {
        const wx0 = camX + sx;
        const cx = clamp((wx0 - 8) >> 4, 0, W - 2);
        const end = cx >= W - 2 ? VW : Math.min(VW, (cx + 1) * 16 + 8 - camX);
        const i = cy * W + cx, i1 = i + 1, i2 = i + W, i3 = i2 + 1;
        const h0 = h[i], h1 = h[i1], h2 = h[i2], h3 = h[i3];
        let S = -9999;
        if (!wall[i] && w[i] > h0) S = w[i];
        if (!wall[i1] && w[i1] > h1 && w[i1] > S) S = w[i1];
        if (!wall[i2] && w[i2] > h2 && w[i2] > S) S = w[i2];
        if (!wall[i3] && w[i3] > h3 && w[i3] > S) S = w[i3];
        const L = h0 + (h2 - h0) * fy, R = h1 + (h3 - h1) * fy;
        const gx = R - L;
        for (; sx < end; sx++) {
          const wx = camX + sx, fx = (wx - 8 - cx * 16) / 16;
          const hp = L + gx * fx;
          const tk = ((wy & 63) << 6) | (wx & 63);
          const by = BAYER[((wy & 3) << 2) | (wx & 3)];
          // Matière, frontières brouillées
          let ti = clamp(wy >> 4, 0, H - 1) * W + clamp(wx >> 4, 0, W - 1);
          if (!HARD.has(mat[ti])) {
            const tj = clamp((wy + JIT[tk * 2 + 1]) >> 4, 0, H - 1) * W + clamp((wx + JIT[tk * 2]) >> 4, 0, W - 1);
            if (!HARD.has(mat[tj])) ti = tj;
          }
          let c = TILE_TEX[mat[ti]][tk];
          // Relief éclairé depuis le nord-ouest
          const gy = (h2 - h0) + ((h3 - h1) - (h2 - h0)) * fx;
          const sh = Math.floor((gx + gy) * 0.13 + by / 16 + 0.02);
          // Humidité
          const wt = wet[ti];
          if (wt > 0.02 && by < wt * 18) {
            if (c >= SAND && c < SAND + 8) c = WET + Math.min(7, (c & 7));
            else if ((c & 7) > 1 && by < 9) c--;
          }
          if (sh !== 0) c = SHIFT[(sh < -3 ? -3 : sh > 3 ? 3 : sh) + 4][c];
          if (S > -9000) {
            const wv = WAVE[(((wy * 2 + a2) & 63) << 6) | ((wx + a1) & 63)] + WAVE[(((wy + a3) & 63) << 6) | ((wx - a2 + 21) & 63)];
            const dep = S - hp - 0.9 + (WAVE[tk] - 128) * 0.007;
            if (dep > 0) {
              // Pas d'écume sur un fond plat : une simple pellicule d'eau.
              if (dep < 1.1 + (wv - 250) * 0.008 && Math.abs(gx) + Math.abs(gy) > 1.6) c = this.glow ? 126 : by < 12 ? SEA + 7 : SEA + 6;
              else if (dep < 6) c = by < dep * 2.6 ? UNDER1[c] : c;
              else if (dep < 14) c = by < (dep - 6) * 2 ? UNDER2[c] : UNDER1[c];
              else if (dep < 28) c = by < (dep - 14) * 1.15 ? SEA + 2 : UNDER2[c];
              else c = by < (dep - 28) * 0.22 ? SEA + 1 : SEA + 2;
              if (dep > 3) {
                if (wv > 352) c = dep < 14 ? SEA + 6 : SEA + 4;
                else if (wv > 326 && by < 10) c = Math.min(SEA + 7, c + 1);
              }
            }
          }
          d[sy * VW + sx] = c;
        }
      }
    }
  }

  /** Sprite ancré aux pieds en coordonnées monde ; `sub` pixels sont sous l'eau. */
  sprite(s: Sprite, wx: number, wy: number, flip = false, sub = 0, map?: Uint8Array) {
    const x0 = Math.round(wx) - this.camX - (flip ? s.w - 1 - s.ox : s.ox), y0 = Math.round(wy) - this.camY - s.oy;
    if (x0 >= VW || y0 >= VH || x0 + s.w <= 0 || y0 + s.h <= 0) return;
    const d = this.fb.d;
    const cut = sub > 0 ? s.oy + 1 - Math.round(sub) : 9999;
    for (let j = Math.max(0, -y0); j < s.h; j++) {
      const y = y0 + j;
      if (y >= VH) break;
      const off = j - cut;
      if (off > 12) break;
      for (let i = Math.max(0, -x0); i < s.w; i++) {
        const x = x0 + i;
        if (x >= VW) break;
        let c = s.d[j * s.w + (flip ? s.w - 1 - i : i)];
        if (c === T) continue;
        if (map) c = map[c];
        if (off >= 0) {
          if (BAYER[((y & 3) << 2) | (x & 3)] < off * 1.6) continue;
          c = UNDER2[c];
        }
        d[y * VW + x] = c;
      }
    }
  }
  shadow(wx: number, wy: number, rx: number, ry: number) {
    const cx = Math.round(wx) - this.camX, cy = Math.round(wy) - this.camY, m = SHIFT[2], d = this.fb.d;
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx + 0.1) + (y * y) / (ry * ry + 0.1) > 1) continue;
        const X = cx + x, Y = cy + y;
        if (X < 0 || Y < 0 || X >= VW || Y >= VH) continue;
        d[Y * VW + X] = m[d[Y * VW + X]];
      }
  }
  light(wx: number, wy: number, r: number, p = 1) {
    this.lights.push({ x: wx - this.camX, y: wy - this.camY, r, p });
  }
  visible(wx: number, wy: number, m = 48) {
    return wx > this.camX - m && wx < this.camX + VW + m && wy > this.camY - m && wy < this.camY + VH + m * 1.6;
  }

  /** Conversion finale : palette + lumière → RVBA, interface par-dessus. */
  present() {
    const { mood, lut, lm, out } = this;
    const [gr, gg, gb] = mood.gloom, [tr, tg, tb] = mood.tint;
    const f = 1 - this.fade;
    for (let l = 0; l < 16; l++) {
      const k = l / 15;
      for (let c = 0; c < 128; c++) {
        // Les couleurs phosphorescentes résistent à l'obscurité.
        const kk = c >= 120 ? Math.max(k, 0.8) : k;
        const r = (gr + (RGB[c * 3] * tr - gr) * kk) * f, g = (gg + (RGB[c * 3 + 1] * tg - gg) * kk) * f, b = (gb + (RGB[c * 3 + 2] * tb - gb) * kk) * f;
        lut[l * 128 + c] = (255 << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255);
      }
    }
    const fb = this.fb.d, ui = this.ui.d;
    if (mood.amb >= 0.999) for (let i = 0; i < out.length; i++) out[i] = lut[15 * 128 + (fb[i] & 127)];
    else {
      const lw = VW / 4 + 1, lh = VH / 4 + 1;
      lm.fill(mood.amb * 15);
      for (const L of this.lights) {
        const x0 = Math.max(0, ((L.x - L.r) / 4) | 0), x1 = Math.min(lw - 1, Math.ceil((L.x + L.r) / 4));
        const y0 = Math.max(0, ((L.y - L.r) / 4) | 0), y1 = Math.min(lh - 1, Math.ceil((L.y + L.r) / 4));
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const q = 1 - Math.hypot(x * 4 + 2 - L.x, (y * 4 + 2 - L.y) * 1.2) / L.r;
            if (q > 0) lm[y * lw + x] += Math.min(1, q * 1.7) * L.p * 15;
          }
      }
      for (let y = 0; y < VH; y++)
        for (let x = 0; x < VW; x++) {
          const i = y * VW + x;
          let l = Math.floor(lm[(y >> 2) * lw + (x >> 2)] + BAYER[((y & 3) << 2) | (x & 3)] / 16);
          l = l > 15 ? 15 : l;
          out[i] = lut[l * 128 + (fb[i] & 127)];
        }
    }
    for (let i = 0; i < out.length; i++) {
      const c = ui[i];
      if (c !== T) out[i] = (255 << 24) | (RGB[c * 3 + 2] << 16) | (RGB[c * 3 + 1] << 8) | RGB[c * 3];
    }
    this.lights.length = 0;
  }
}
export { TILE, TS };
