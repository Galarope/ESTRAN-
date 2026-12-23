import type { Play } from './play.ts';
import { hero } from '../gfx/people.ts';
import { bell } from '../gfx/props.ts';
import { icon } from '../gfx/icons.ts';
import { INK, SEA, WET, SAND, GLOW, ROCK, T, WOOD } from '../gfx/palette.ts';
import { CRAN, M, SWIM, WADE, TILE } from '../world/terrain.ts';
import { clamp } from '../core/math.ts';
import { Pump } from './ents/story.ts';
import type { ToolId } from '../data/items.ts';
import type { Sprite } from '../gfx/surface.ts';

type Dir = 'd' | 'u' | 'r' | 'l';
export const AIR = 60;
export const airMax = (ups: string[]) => (ups.includes('bonbonne') ? AIR * 2 : AIR);

/** Nolwenn : déplacements, froid, outils. */
export class Player {
  x: number;
  y: number;
  dir: Dir = 'd';
  fx = 0;
  fy = 1;
  anim = 0;
  moving = false;
  heat = 100;
  maxHeat = 100;
  air = AIR;
  inv = 0;
  kx = 0;
  ky = 0;
  swing = 0;
  swingT = 0;
  cool = 0;
  horn = 0;
  hornCool = 0;
  bell: number | null = null;
  sand = 0;
  depth = 0;
  swim = false;
  private stepT = 0;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  private free(g: Play, x: number, y: number) {
    for (const [a, b] of [[-5, -3], [5, -3], [-5, 2], [5, 2]]) if (g.t.blocked(x + a, y + b)) return false;
    return true;
  }
  /** Libère la joueuse si un obstacle apparaît sur elle. */
  unstick(g: Play) {
    if (this.free(g, this.x, this.y)) return;
    for (let r = 8; r < 200; r += 8) for (let a = 0; a < 16; a++) {
      const x = this.x + Math.cos((a / 16) * 6.283) * r, y = this.y + Math.sin((a / 16) * 6.283) * r;
      if (this.free(g, x, y)) {
        this.x = x;
        this.y = y;
        return;
      }
    }
  }

  speed(g: Play): number {
    const S = g.S;
    let v = 88;
    if (S.meal === 'farcies') v *= 1.12;
    if (S.ups.includes('semelles')) v *= 1.1;
    if (S.meal === 'armoricaine') v *= 1.08;
    const boots = S.ups.includes('bottes');
    const d = this.depth;
    if (d > SWIM) v *= g.diving ? 0.7 : S.ups.includes('liege') ? 0.85 : 0.52;
    else if (d > WADE) v *= boots ? 0.78 : 0.62;
    else if (d > 3) v *= boots ? 1 : 0.8;
    else if (g.t.mat[g.t.tileAt(this.x, this.y)] === M.MUD && !boots) v *= 0.74;
    if (g.kelpAt(this.x, this.y)) v *= 0.68;
    if (this.bell !== null) v *= 0.66;
    return v;
  }

  update(g: Play, dt: number) {
    const inp = g.app.input;
    let mx = +inp.down('right') - +inp.down('left'), my = +inp.down('down') - +inp.down('up');
    if (Math.hypot(inp.axis.x, inp.axis.y) > 0.3) [mx, my] = [inp.axis.x, inp.axis.y];
    const l = Math.hypot(mx, my);
    if (l > 1) {
      mx /= l;
      my /= l;
    }
    this.inv = Math.max(0, this.inv - dt);
    this.cool = Math.max(0, this.cool - dt);
    this.swing = Math.max(0, this.swing - dt);
    this.horn = Math.max(0, this.horn - dt);
    this.hornCool = Math.max(0, this.hornCool - dt);
    this.depth = g.t.depthAt(this.x, this.y);
    this.swim = this.depth > SWIM && !g.diving;
    const rooted = this.horn > 0.3 || (this.swing > 0.12 && g.tool === 'pelle');
    const v = rooted ? 0 : this.speed(g);
    this.moving = l > 0.1 && v > 0;
    if (l > 0.1) {
      this.fx = mx / Math.max(0.01, l);
      this.fy = my / Math.max(0.01, l);
      this.dir = Math.abs(mx) > Math.abs(my) + 0.01 ? (mx > 0 ? 'r' : 'l') : Math.abs(my) > 0 ? (my > 0 ? 'd' : 'u') : this.dir;
    }
    const dx = mx * v * dt + this.kx * dt, dy = my * v * dt + this.ky * dt;
    this.kx *= 1 - Math.min(1, dt * 9);
    this.ky *= 1 - Math.min(1, dt * 9);
    const bx = this.x, by = this.y;
    if (this.free(g, this.x + dx, this.y)) this.x += dx;
    else if (dx && !my) this.slide(g, 0, dt * 50); // glisse le long des coins
    if (this.free(g, this.x, this.y + dy)) this.y += dy;
    else if (dy && !mx) this.slide(g, dt * 50, 0);
    const moved = Math.hypot(this.x - bx, this.y - by);

    if (this.moving && moved > 0.05) {
      this.anim += dt * (v / 88) * 9;
      this.stepT -= moved;
      if (this.stepT <= 0) {
        this.stepT = 15;
        const mat = g.t.mat[g.t.tileAt(this.x, this.y)];
        if (this.depth > 1) {
          g.app.sound.sfx('pasEau', this.depth > 6 ? 1 : 0.6);
          g.fx.burst(this.x, this.y, this.depth > 6 ? 5 : 3, g.weather === 'phospho' ? [GLOW + 6, GLOW + 7] : [SEA + 7, SEA + 6], 26, 46, 0.45);
          if (this.depth > 3) g.fx.ring(this.x, this.y - 2, 13, 26, g.weather === 'phospho' ? GLOW + 6 : SEA + 7);
        } else {
          const hard = mat === M.ROCK || mat === M.COBBLE || mat === M.PAVE || mat === M.PLANK || mat === M.BASALT;
          g.app.sound.sfx(hard ? 'pasPierre' : 'pas');
          if (!hard && mat !== M.GRASS) {
            g.fx.step(this.x, this.y + (Math.floor(this.anim) & 1), Math.floor(this.anim) & 1 ? 2 : -3);
            if (Math.random() < 0.4) g.fx.burst(this.x, this.y, 1, [SAND + 6, WET + 5], 12, 30, 0.3);
          }
        }
      }
    } else if (!this.moving) this.anim = 0;
    if (g.mode === 'mer') this.warmth(g, dt);
  }
  private slide(g: Play, sx: number, sy: number) {
    for (const s of [1, -1]) for (const k of [5, 9]) {
      const nx = this.x + (sx ? s * k : 0), ny = this.y + (sy ? s * k : 0);
      const tx = this.x + (sx ? s * k : this.fx * 3), ty = this.y + (sy ? s * k : this.fy * 3);
      if (this.free(g, nx, ny) && this.free(g, tx, ty)) {
        const x = this.x + (sx ? s * Math.min(sx, k) : 0), y = this.y + (sy ? s * Math.min(sy, k) : 0);
        if (this.free(g, x, y)) {
          this.x = x;
          this.y = y;
        }
        return;
      }
    }
  }
  private warmth(g: Play, dt: number) {
    const S = g.S;
    let cold = 0;
    if (this.depth > SWIM) {
      if (S.tools.includes('casque') && this.air > 0) {
        this.air = Math.max(0, this.air - dt);
        if (Math.random() < dt * 3) g.fx.float(this.x, this.y - 18, SEA + 7, Math.random() * 6 - 3, -18, 0.9);
        if (this.air === 0) g.toast('Plus d’air ! Le froid te rattrape.');
        cold = 0.4;
      } else cold = 6;
    } else {
      this.air = Math.min(airMax(S.ups), this.air + dt * 14);
      if (this.depth > WADE) cold = 2;
    }
    if (S.ups.includes('vareuse')) cold *= 0.55;
    if (cold) this.heat -= cold * dt;
    else if (g.weather !== 'pluie' && g.weather !== 'orage') this.heat = Math.min(this.maxHeat, this.heat + 1.3 * dt);
    if (this.heat <= 0) g.faint();
  }

  /** Case visée par l'outil. */
  target(g: Play): number {
    return g.t.tileAt(this.x + this.fx * 15, this.y - 1 + this.fy * 13);
  }
  aim(x: number, y: number) {
    const a = Math.atan2(y - this.y + 6, x - this.x), o = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
    this.fx = Math.cos(o);
    this.fy = Math.sin(o);
    this.dir = Math.abs(this.fx) > Math.abs(this.fy) + 0.05 ? (this.fx > 0 ? 'r' : 'l') : this.fy > 0 ? 'd' : 'u';
  }

  use(g: Play) {
    if (this.cool > 0) return;
    if (this.bell !== null) return g.toast('Tes mains sont prises par la cloche.');
    if (this.swim) return g.toast('Impossible en nageant.');
    const tool: ToolId = g.tool;
    if (tool === 'pelle') this.dig(g);
    else if (tool === 'epuisette') this.netSwing(g);
    else if (tool === 'conque') this.blow(g);
    else this.placePump(g);
  }
  private dig(g: Play) {
    const t = g.t, power = g.S.ups.includes('pelle2') ? 2 : 1;
    this.cool = 0.3;
    this.swing = this.swingT = 0.26;
    const hx = this.x + this.fx * 14, hy = this.y - 4 + this.fy * 12;
    for (const e of g.ents) if (!e.dead && Math.hypot(e.x - hx, e.y - 4 - hy) < (e.reach > 28 ? 30 : 17) && e.hit(g)) return g.app.sound.sfx('coup');
    const i = this.target(g), cx = (i % 160) * TILE + 8, cy = ((i / 160) | 0) * TILE + 8;
    if (!t.canDig(i)) {
      g.app.sound.sfx('coup');
      if (!t.solid[i] && !t.wall[i] && t.h[i] <= t.base[i] - CRAN * 3) g.hintOnce('fond', 'Le trou est au plus profond.');
      else if (g.mode === 'mer') g.fx.burst(hx, hy, 4, [ROCK + 6, INK + 7], 50, 40, 0.25);
      return;
    }
    g.app.sound.sfx('pelle');
    t.dig(i, power);
    g.S.stats.dug++;
    this.sand = Math.min(this.maxSand(g), this.sand + power);
    g.fx.burst(cx, cy, 10, [WET + 5, WET + 3, SAND + 5], 46, 90, 0.55, Math.random() < 0.5 ? 1 : 2);
    g.shake(0.8);
    for (const e of g.ents) if (!e.dead && Math.abs(e.x - cx) < 11 && Math.abs(e.y - cy) < 11) e.dug(g);
  }
  maxSand(g: Play) {
    return g.S.ups.includes('pelle2') ? 24 : 12;
  }
  pile(g: Play) {
    if (this.cool > 0 || this.bell !== null || this.swim) return;
    const i = this.target(g);
    this.cool = 0.22;
    if (this.sand <= 0) return g.hintOnce('sable', 'Tu n’as pas de sable : creuse d’abord.');
    const own = g.t.tileAt(this.x, this.y) === i;
    if (!g.t.canPile(i) || own) return g.app.sound.sfx('non');
    this.sand--;
    this.swing = this.swingT = 0.2;
    g.t.pile(i);
    g.app.sound.sfx('sable');
    g.fx.burst((i % 160) * 16 + 8, ((i / 160) | 0) * 16 + 8, 8, [SAND + 6, WET + 5], 30, 40, 0.4);
  }
  private netSwing(g: Play) {
    this.cool = 0.42;
    this.swing = this.swingT = 0.32;
    g.app.sound.sfx('filet');
    const R = g.S.ups.includes('filet2') ? 25 : 18;
    const hx = this.x + this.fx * 15, hy = this.y - 3 + this.fy * 13;
    let n = 0;
    for (const e of g.ents.slice()) if (!e.dead && n < 2 && Math.hypot(e.x - hx, e.y - 3 - hy) < R && e.net(g)) n++;
  }
  private blow(g: Play) {
    if (this.hornCool > 0) return g.hintOnce('souffle', 'Reprends ton souffle.');
    this.hornCool = 5;
    this.horn = 1.1;
    g.app.sound.sfx('conque');
    g.listen();
  }
  private placePump(g: Play) {
    this.cool = 0.4;
    if (g.pump) return g.toast('Ta pompe est déjà posée ailleurs.');
    const i = this.target(g);
    if (g.t.solid[i] || g.t.wall[i]) return g.app.sound.sfx('non');
    const p = new Pump((i % 160) * 16 + 8, ((i / 160) | 0) * 16 + 12);
    g.pump = p;
    g.ents.push(p);
    g.app.sound.sfx('marteau', 0.6);
  }

  draw(g: Play) {
    const { r } = g;
    if (this.inv > 0 && this.inv < 1.2 && Math.floor(g.time * 18) & 1) return;
    const f = this.moving ? [1, 0, 2, 0][Math.floor(this.anim) % 4] : 0;
    const d = this.dir === 'l' ? 'r' : this.dir;
    const s: Sprite = hero(d, f, this.bell === null);
    const bob = this.swim ? Math.round(Math.sin(g.time * 4)) : f === 0 && this.moving ? 0 : 0;
    const under = this.depth > SWIM && g.diving;
    const sub = under ? 0 : this.swim ? 12 : Math.min(9, this.depth * 0.6);
    if (sub < 3) r.shadow(this.x, this.y, 6, 2);
    const front = this.dir === 'u';
    if (this.swing > 0 && front) this.drawTool(g);
    r.sprite(s, this.x, this.y + bob, this.dir === 'l', sub);
    if (under) {
      r.sprite(icon('casque'), this.x, this.y - 9);
    }
    if (this.bell !== null) r.sprite(bell(this.bell), this.x, this.y - 19 + (Math.floor(this.anim) & 1));
    if (this.horn > 0) r.sprite(icon('conque'), this.x + this.fx * 9, this.y - 8 + this.fy * 3, this.fx < 0);
    if (this.swing > 0 && !front) this.drawTool(g);
    const lamp = g.S.tools.includes('lanterne');
    r.light(this.x, this.y - 8, g.S.ups.includes('lanterne2') ? 150 : lamp ? 100 : 46, lamp ? 1.1 : 0.75);
    if (lamp && g.r.mood.amb < 0.8 && !this.swim) r.fb.rect(this.x + (this.dir === 'l' ? -6 : 5) - r.camX, this.y - 7 - r.camY, 2, 3, 78);
  }
  private drawTool(g: Play) {
    const q = 1 - this.swing / Math.max(0.01, this.swingT);
    const base = Math.atan2(this.fy, this.fx), net = g.tool === 'epuisette';
    const a = base + (net ? 1.3 - q * 2.6 : 0) * (this.fx < 0 ? -1 : 1);
    const reach = net ? 17 : 9 + Math.sin(q * Math.PI) * 9;
    const x0 = this.x - g.r.camX + Math.cos(a) * 4, y0 = this.y - 8 - g.r.camY + Math.sin(a) * 3;
    const x1 = x0 + Math.cos(a) * reach, y1 = y0 + Math.sin(a) * reach * 0.85;
    const d = g.r.fb;
    d.line(x0, y0 + 1, x1, y1 + 1, INK);
    d.line(x0, y0, x1, y1, WOOD + 6);
    if (net) {
      d.ring(x1, y1, 6, INK + 6, 0.85);
      d.dither(Math.round(x1) - 4, Math.round(y1) - 4, 9, 8, INK + 6, 5);
    } else {
      d.ball(x1, y1 + 1, 3, 3, INK, 4, 7);
      if (q > 0.45) d.ball(x1, y1 - 1, 2, 1.6, WET, 4, 6);
    }
  }
}
