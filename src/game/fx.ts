import { VW, VH, type Renderer } from '../gfx/renderer.ts';
import { SHIFT, INK, SEA, SAND } from '../gfx/palette.ts';
import type { Terrain } from '../world/terrain.ts';
import type { Weather } from '../data/tides.ts';
import { text, textWidth } from '../gfx/font.ts';

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; c: number; g: number; s: number }
interface Ring { x: number; y: number; r: number; v: number; max: number; c: number }
interface Pop { x: number; y: number; t: number; s: string; c: number }

/** Particules, traces de pas, ondes et météo. */
export class Fx {
  parts: P[] = [];
  rings: Ring[] = [];
  pops: Pop[] = [];
  steps = new Float32Array(160 * 3);
  private si = 0;
  shake = 0;

  burst(x: number, y: number, n: number, c: number[], sp = 40, up = 60, life = 0.6, s = 1) {
    for (let i = 0; i < n && this.parts.length < 500; i++) {
      const a = Math.random() * 6.28, v = Math.random() * sp;
      this.parts.push({ x, y, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: up * (0.4 + Math.random() * 0.6), life: life * (0.6 + Math.random() * 0.6), c: c[(Math.random() * c.length) | 0], g: 190, s });
    }
  }
  float(x: number, y: number, c: number, vx: number, vy: number, life: number) {
    if (this.parts.length < 500) this.parts.push({ x, y, z: 0, vx, vy, vz: 0, life, c, g: 0, s: 1 });
  }
  ring(x: number, y: number, max: number, v = 60, c = INK + 7) {
    this.rings.push({ x, y, r: 2, v, max, c });
  }
  pop(x: number, y: number, s: string, c = INK + 7) {
    this.pops.push({ x, y: y - this.pops.filter((p) => p.t < 0.3 && Math.abs(p.x - x) < 40).length * 9, t: 0, s, c });
  }
  step(x: number, y: number, side: number) {
    this.steps[this.si] = x + side;
    this.steps[this.si + 1] = y;
    this.steps[this.si + 2] = 1;
    this.si = (this.si + 3) % this.steps.length;
  }
  update(dt: number) {
    this.shake = Math.max(0, this.shake - dt * 9);
    for (const p of this.parts) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= p.g * dt;
      if (p.z < 0 && p.g) {
        p.z = 0;
        p.vz *= -0.3;
        p.vx *= 0.5;
        p.vy *= 0.5;
      }
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const r of this.rings) r.r += r.v * dt;
    this.rings = this.rings.filter((r) => r.r < r.max);
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1.5);
  }
  /** Traces de pas : l'eau les efface pour de bon. */
  ground(r: Renderer, t: Terrain, dt: number) {
    const m = SHIFT[2], d = r.fb.d;
    for (let i = 0; i < this.steps.length; i += 3) {
      if (this.steps[i + 2] <= 0) continue;
      const x = this.steps[i], y = this.steps[i + 1];
      this.steps[i + 2] -= dt / 40;
      if (t.depthAt(x, y) > 0.5) {
        this.steps[i + 2] = 0;
        continue;
      }
      const sx = Math.floor(x) - r.camX, sy = Math.floor(y) - r.camY;
      if (sx < 0 || sy < 0 || sx >= VW - 2 || sy >= VH - 1) continue;
      for (const k of [sy * VW + sx, sy * VW + sx + 1]) d[k] = m[d[k]];
    }
  }
  draw(r: Renderer) {
    const { camX, camY, fb } = r;
    for (const p of this.parts) fb.rect(Math.floor(p.x) - camX, Math.floor(p.y - p.z) - camY, p.s, p.s, p.c);
    for (const q of this.rings) {
      const f = q.r / q.max;
      const n = Math.ceil(q.r * 5);
      for (let i = 0; i < n; i++) if ((i & 3) > f * 4 - 0.5) fb.px(Math.round(q.x + Math.cos((i / n) * 6.283) * q.r) - camX, Math.round(q.y + Math.sin((i / n) * 6.283) * q.r * 0.62) - camY, q.c);
    }
  }
  overlay(r: Renderer) {
    for (const p of this.pops) {
      const y = p.y - 26 - Math.min(12, p.t * 34);
      if (p.t < 1.2 || (p.t * 20) % 2 < 1) text(r.ui, p.s, p.x - r.camX - textWidth(p.s) / 2, y - r.camY, p.c, INK);
    }
  }
}

export function drawWeather(r: Renderer, w: Weather, time: number, inSea: boolean) {
  const d = r.fb;
  if (w === 'pluie' || w === 'orage') {
    const n = w === 'orage' ? 130 : 80, wind = w === 'orage' ? 0.5 : 0.18;
    for (let i = 0; i < n; i++) {
      const sp = 260 + (i % 7) * 26;
      const y = (i * 97.3 + time * sp) % (VH + 20) - 10;
      const x = (((i * 57.7 - y * wind - r.camX * 0.9) % VW) + VW) % VW;
      for (let k = 0; k < 5; k++) d.px(x - k * wind, y + k, k > 2 ? INK + 6 : SEA + 5);
    }
  } else if (w === 'dore' && !inSea) {
    for (let i = 0; i < 16; i++) {
      const x = (((i * 71 + time * (5 + (i % 4)) - r.camX) % VW) + VW) % VW, y = (((i * 43 + Math.sin(time + i) * 6 - r.camY) % VH) + VH) % VH;
      if (Math.sin(time * 2 + i * 1.7) > 0) d.px(x, y, SAND + 7);
    }
  }
}
