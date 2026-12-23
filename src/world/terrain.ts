import { clamp } from '../core/math.ts';

export const TILE = 16;
export const W = 160;
export const H = 224;
/** Un « cran » : la hauteur d'une pelletée. */
export const CRAN = 6;
export const MAX_DIG = 3;
/** Au-delà de ces profondeurs, on patauge puis on nage. */
export const WADE = 8;
export const SWIM = 16;

export const M = {
  SAND: 0, MUD: 1, SHINGLE: 2, ROCK: 3, GRASS: 4, COBBLE: 5, KELPBED: 6, BASALT: 7,
  PLANK: 8, PAVE: 9, SILT: 10, PATH: 11, SEAGRASS: 12, ABYSS: 13,
} as const;
const DIGGABLE = new Set<number>([M.SAND, M.MUD, M.KELPBED, M.SILT, M.SEAGRASS]);

/** Obstacles qui arrêtent aussi l'eau. */
export const WALL = { NONE: 0, HULL: 1, YS: 2, BASALT: 3, CLIFF: 4, GATE: 5, HOUSE: 6 } as const;
const WALL_H = [0, 44, 44, 60, 200, 44, 70];

const HMIN = -760;
const BUCKETS = 1300;

/**
 * Le relief et la mer.
 *
 * `sill` (le seuil) est, pour chaque case, la hauteur du point le plus haut du
 * chemin le plus bas qui la relie à la mer. C'est un « priority flood ».
 * Tout en découle : une case est envahie quand la mer dépasse son seuil, et
 * une cuvette garde son eau jusqu'à son seuil quand la mer se retire.
 * Creuser une tranchée abaisse un seuil : la mare se vide. Dresser une digue
 * l'élève : la mer attend.
 */
export class Terrain {
  h = new Int16Array(W * H);
  base = new Int16Array(W * H);
  mat = new Uint8Array(W * H);
  solid = new Uint8Array(W * H);
  wall = new Uint8Array(W * H);
  zone = new Uint8Array(W * H);
  sill = new Int16Array(W * H);
  /** Surface de l'eau (plus basse que `h` = sec). */
  w = new Float32Array(W * H);
  /** Humidité du sol (0..1), pour l'aspect du sable. */
  wet = new Float32Array(W * H);
  level = 0;
  dirty = true;

  idx(x: number, y: number) {
    return y * W + x;
  }
  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < W && y < H;
  }
  eff(i: number) {
    return this.h[i] + WALL_H[this.wall[i]];
  }

  private heads = new Int32Array(BUCKETS);
  private nexts = new Int32Array(W * H);

  computeSills() {
    const { heads, nexts, sill } = this;
    heads.fill(-1);
    sill.fill(32000);
    const push = (i: number, v: number) => {
      sill[i] = v;
      const b = clamp(v - HMIN, 0, BUCKETS - 1);
      nexts[i] = heads[b];
      heads[b] = i;
    };
    // La mer entre par l'ouest, l'est et le sud.
    for (let y = 0; y < H; y++) {
      push(y * W, this.eff(y * W));
      push(y * W + W - 1, this.eff(y * W + W - 1));
    }
    for (let x = 1; x < W - 1; x++) push((H - 1) * W + x, this.eff((H - 1) * W + x));
    for (let b = 0; b < BUCKETS; b++) {
      let i = heads[b];
      while (i >= 0) {
        heads[b] = nexts[i];
        const x = i % W, y = (i / W) | 0, s = sill[i];
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const n = ny * W + nx;
            if (sill[n] !== 32000) continue;
            push(n, Math.max(s, this.eff(n)));
          }
        i = heads[b];
      }
    }
    this.dirty = false;
  }

  /** Marée haute : toutes les cuvettes sont pleines. */
  fillAll(level: number) {
    this.level = level;
    if (this.dirty) this.computeSills();
    for (let i = 0; i < this.w.length; i++) this.w[i] = Math.max(level, this.sill[i]);
    this.wet.fill(1);
  }

  update(dt: number, level: number) {
    this.level = level;
    if (this.dirty) this.computeSills();
    const { w, sill, h, wet } = this;
    const dry = dt / 45;
    const up = 34 * dt, down = 15 * dt;
    for (let i = 0; i < w.length; i++) {
      const s = sill[i];
      if (level > s) {
        if (w[i] < h[i]) w[i] = h[i];
        w[i] = w[i] < level ? Math.min(level, w[i] + up) : level;
      } else if (w[i] > s) w[i] = Math.max(s, w[i] - down);
      if (w[i] > h[i]) wet[i] = 1;
      else if (wet[i] > 0) wet[i] = Math.max(clamp(-h[i] / 220, 0, 0.55), wet[i] - dry);
    }
  }

  depth(i: number) {
    return this.w[i] - this.h[i];
  }

  /** Hauteur interpolée au pixel près (la même que celle affichée). */
  heightAt(px: number, py: number) {
    const x = clamp(px / TILE - 0.5, 0, W - 1.001), y = clamp(py / TILE - 0.5, 0, H - 1.001);
    const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, i = yi * W + xi, h = this.h;
    return (h[i] * (1 - fx) + h[i + 1] * fx) * (1 - fy) + (h[i + W] * (1 - fx) + h[i + W + 1] * fx) * fy;
  }
  depthAt(px: number, py: number) {
    const x = clamp(px / TILE - 0.5, 0, W - 1.001) | 0, y = clamp(py / TILE - 0.5, 0, H - 1.001) | 0;
    let s = -9999;
    for (const i of [y * W + x, y * W + x + 1, y * W + W + x, y * W + W + x + 1]) if (this.w[i] > this.h[i] && !this.wall[i] && this.w[i] > s) s = this.w[i];
    return Math.max(0, s - this.heightAt(px, py));
  }

  tileAt(px: number, py: number) {
    const x = clamp(Math.floor(px / TILE), 0, W - 1), y = clamp(Math.floor(py / TILE), 0, H - 1);
    return y * W + x;
  }
  blocked(px: number, py: number) {
    const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
    if (!this.inside(x, y)) return true;
    const i = y * W + x;
    return this.solid[i] !== 0 || this.wall[i] !== 0;
  }

  canDig(i: number) {
    return DIGGABLE.has(this.mat[i]) && !this.wall[i] && !this.solid[i] && this.h[i] > this.base[i] - CRAN * MAX_DIG;
  }
  canPile(i: number) {
    return !this.wall[i] && !this.solid[i] && this.h[i] < this.base[i] + CRAN * MAX_DIG && this.mat[i] !== M.PLANK && this.mat[i] !== M.PATH;
  }
  dig(i: number, crans: number) {
    this.h[i] = Math.max(this.base[i] - CRAN * MAX_DIG, this.h[i] - CRAN * crans);
    this.dirty = true;
  }
  pile(i: number) {
    this.h[i] += CRAN;
    this.dirty = true;
  }
  /** La mer efface les travaux qu'elle recouvre largement. */
  erode() {
    let changed = false;
    for (let i = 0; i < this.h.length; i++) {
      if (this.h[i] > this.base[i] && this.w[i] > this.h[i] + 1) {
        this.h[i]--;
        changed = true;
      }
    }
    if (changed) this.dirty = true;
  }
  resetWorks() {
    this.h.set(this.base);
    this.dirty = true;
  }
  /** Travaux en cours, pour la sauvegarde en pleine marée. */
  works(): [number, number][] {
    const out: [number, number][] = [];
    for (let i = 0; i < this.h.length; i++) if (this.h[i] !== this.base[i]) out.push([i, this.h[i] - this.base[i]]);
    return out;
  }

  /** Cases connectées de la même mare. */
  pool(i: number, max = 900): number[] {
    if (this.depth(i) <= 0) return [];
    const seen = new Set([i]), q = [i];
    for (let k = 0; k < q.length && q.length < max; k++) {
      const x = q[k] % W, y = (q[k] / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, n = ny * W + nx;
        if (!this.inside(nx, ny) || seen.has(n) || this.wall[n] || this.depth(n) <= 0) continue;
        seen.add(n);
        q.push(n);
      }
    }
    return q;
  }
}
