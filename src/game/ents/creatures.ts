import { Ent } from './base.ts';
import { Pickup, Chest } from './items.ts';
import type { Play } from '../play.ts';
import { crab, fish, octopus, gull, conger, wisp, mimic } from '../../gfx/beasts.ts';
import { prop } from '../../gfx/props.ts';
import { INK, SEA, RUST, GLOW, WET } from '../../gfx/palette.ts';
import { dist } from '../../core/math.ts';
import { ITEMS } from '../../data/items.ts';

const DARK = [WET + 3, WET + 5];

/** Déplacement avec collisions, sans quitter le sol sec (ou l'eau, si `aqua`). */
function walk(g: Play, e: Ent, vx: number, vy: number, dt: number, aqua = false): boolean {
  let ok = true;
  const can = (x: number, y: number) => !g.t.blocked(x, y) && (aqua ? g.t.depthAt(x, y) > 3 : true) && y > 29 * 16;
  if (can(e.x + vx * dt, e.y)) e.x += vx * dt;
  else ok = false;
  if (can(e.x, e.y + vy * dt)) e.y += vy * dt;
  else ok = false;
  return ok;
}

/** Crabes et homards : marchent de biais, fuient ; l'étrille, elle, vole. */
export class Walker extends Ent {
  sp: string;
  a = Math.random() * 6.28;
  t = Math.random() * 2;
  vx = 0;
  vy = 0;
  loot = '';
  stun = 0;
  cool = 0;
  constructor(x: number, y: number, sp: string, id: string) {
    super(x, y);
    this.sp = sp;
    this.id = id;
  }
  update(g: Play, dt: number) {
    if (!g.r.visible(this.x, this.y, 120)) return;
    this.t -= dt;
    this.cool -= dt;
    if (this.stun > 0) {
      this.stun -= dt;
      return;
    }
    const d = this.near(g), slow = this.sp === 'tourteau';
    const thief = this.sp === 'etrille' && !this.loot && this.cool <= 0 && g.S.meal !== 'etrilles' && g.basketTotal() > 0 && !g.p.bell;
    if (thief && d < 96) {
      const k = 74 / Math.max(1, d);
      walk(g, this, (g.p.x - this.x) * k, (g.p.y - this.y) * k, dt);
      if (d < 11 && g.p.inv <= 0) {
        const s = g.stolen();
        if (s) {
          this.loot = s;
          g.app.sound.sfx('crabe');
          g.fx.pop(this.x, this.y, `Volé : ${ITEMS[s].name} !`, RUST + 6);
        }
        this.cool = 6;
      }
      return;
    }
    const scare = this.loot ? 150 : slow ? 26 : this.sp === 'homard' ? 60 : 46;
    if (d < scare) {
      // Fuite de biais
      const a = Math.atan2(this.y - g.p.y, this.x - g.p.x) + Math.sin(g.time * 3 + this.a) * 0.9;
      const v = this.loot ? 66 : slow ? 22 : this.sp === 'homard' ? 84 : 62;
      this.vx = Math.cos(a) * v;
      this.vy = Math.sin(a) * v;
      if (Math.random() < dt * 5) g.app.sound.sfx('crabe', 0.35);
    } else if (this.t <= 0) {
      this.t = 1 + Math.random() * 2.5;
      const v = Math.random() < 0.45 ? 0 : 16;
      this.a = Math.random() * 6.28;
      this.vx = Math.cos(this.a) * v;
      this.vy = Math.sin(this.a) * v * 0.4;
    }
    if (!walk(g, this, this.vx, this.vy, dt)) {
      this.vx *= -1;
      this.vy *= -1;
    }
  }
  private catch(g: Play) {
    if (this.loot) {
      g.gain(this.loot, 1, this.x, this.y);
      this.loot = '';
    }
    if (g.gain(this.sp, 1, this.x, this.y)) this.take(g);
    else this.stun = 1;
  }
  label(g: Play) {
    return (this.stun > 0 || this.sp === 'tourteau') && this.near(g) < 18 ? ITEMS[this.sp].name : '';
  }
  act(g: Play) {
    this.catch(g);
  }
  hit(g: Play) {
    this.stun = 2.4;
    g.fx.burst(this.x, this.y - 3, 5, [INK + 7], 40, 40, 0.3);
    if (this.loot) {
      g.ents.push(new Pickup(this.x, this.y + 6, this.loot));
      this.loot = '';
    }
    g.app.sound.sfx('crabe');
    return true;
  }
  net(g: Play) {
    this.catch(g);
    return true;
  }
  draw(g: Play) {
    const moving = Math.abs(this.vx) + Math.abs(this.vy) > 5 && this.stun <= 0;
    g.r.shadow(this.x, this.y, 5, 1);
    g.r.sprite(crab(this.sp, moving ? Math.floor(g.time * 12) : 0), this.x, this.y, false, this.sub(g));
    if (this.sp === 'crabelampe') g.r.light(this.x, this.y - 4, 46, 0.9);
    if (this.stun > 0) for (let k = 0; k < 3; k++) g.r.fb.px(this.x + Math.cos(g.time * 6 + k * 2.1) * 6 - g.r.camX, this.y - 10 + Math.sin(g.time * 6 + k * 2.1) * 2 - g.r.camY, 78);
  }
}

/** Bêtes de mare : filent à l'approche. Une mare vidée les échoue. */
export class Swimmer extends Ent {
  sp: string;
  vx = 0;
  vy = 0;
  t = Math.random() * 2;
  flip = false;
  cool = 0;
  constructor(x: number, y: number, sp: string, id: string) {
    super(x, y);
    this.sp = sp;
    this.id = id;
  }
  get stranded() {
    return this.dry;
  }
  dry = false;
  update(g: Play, dt: number) {
    if (!g.r.visible(this.x, this.y, 60)) return;
    this.dry = g.t.depthAt(this.x, this.y) < 2.2;
    if (this.dry) return;
    this.t -= dt;
    this.cool -= dt;
    const d = this.near(g), lazy = this.sp === 'meduse';
    if (lazy) {
      if (d < 10 && g.p.depth > 5 && this.cool <= 0) {
        this.cool = 3;
        g.hurt(9, this.x, this.y, 'La méduse t’a piquée.');
      }
      this.vx *= 0.98;
      this.vy *= 0.98;
      if (this.t <= 0) {
        this.t = 1.4;
        const a = Math.random() * 6.28;
        this.vx = Math.cos(a) * 12;
        this.vy = Math.sin(a) * 9;
      }
    } else if (d < 34 && g.p.moving) {
      const a = Math.atan2(this.y - g.p.y, this.x - g.p.x) + (Math.random() - 0.5) * 1.4;
      const v = this.sp === 'hippocampe' ? 34 : 74;
      this.vx = Math.cos(a) * v;
      this.vy = Math.sin(a) * v;
    } else {
      this.vx *= 0.95;
      this.vy *= 0.95;
      if (this.t <= 0) {
        this.t = 0.8 + Math.random() * 1.6;
        const a = Math.random() * 6.28;
        this.vx = Math.cos(a) * 18;
        this.vy = Math.sin(a) * 12;
      }
    }
    if (!walk(g, this, this.vx, this.vy, dt, true)) {
      this.vx *= -0.8;
      this.vy *= -0.8;
    }
    if (Math.abs(this.vx) > 2) this.flip = this.vx > 0;
  }
  label(g: Play) {
    return this.dry && this.near(g) < 18 ? ITEMS[this.sp].name : '';
  }
  act(g: Play) {
    if (g.gain(this.sp, 1, this.x, this.y)) this.take(g);
  }
  net(g: Play) {
    this.act(g);
    return true;
  }
  draw(g: Play) {
    const hop = this.dry && this.sp !== 'meduse' ? Math.abs(Math.sin(g.time * 9 + this.x)) * 3 : 0;
    if (!this.dry && this.sp !== 'meduse') g.r.shadow(this.x, this.y + 2, 4, 1);
    g.r.sprite(fish(this.sp, Math.floor(g.time * (this.dry ? 10 : 5) + this.x)), this.x, this.y - hop, this.flip);
    if (g.weather === 'phospho' || this.sp === 'meduse') g.r.light(this.x, this.y, 22, 0.6);
  }
}

/** Le poulpe se fait passer pour un rocher. */
export class Octopus extends Ent {
  shown = 0;
  constructor(x: number, y: number, id: string) {
    super(x, y);
    this.id = id;
  }
  update(g: Play, dt: number) {
    const d = this.near(g);
    if (!this.shown && d < 24) {
      this.shown = 0.01;
      g.app.sound.sfx('plouf', 0.6);
      g.fx.burst(this.x, this.y - 4, 16, [INK, INK + 1, INK + 2], 60, 40, 0.9, 2);
    }
    if (this.shown) {
      this.shown += dt;
      const a = Math.atan2(this.y - g.p.y, this.x - g.p.x) + Math.sin(g.time * 5) * 0.8;
      walk(g, this, Math.cos(a) * 58, Math.sin(a) * 58, dt);
      if (this.shown > 6 && d > 110) this.shown = 0;
    }
  }
  net(g: Play) {
    if (g.gain('poulpe', 1, this.x, this.y)) this.take(g);
    return true;
  }
  hit(g: Play) {
    if (!this.shown) this.shown = 0.01;
    g.app.sound.sfx('coup');
    return true;
  }
  draw(g: Play) {
    if (this.shown) g.r.sprite(octopus(Math.floor(g.time * 9)), this.x, this.y, false, this.sub(g));
    else {
      g.r.sprite(prop('rocher', 3), this.x, this.y, false, this.sub(g));
      if (g.time % 4 < 0.14) g.r.fb.rect(this.x - 2 - g.r.camX, this.y - 7 - g.r.camY, 2, 1, 78);
    }
  }
}

/** Le goéland pique sur les hottes odorantes. */
export class Gull extends Ent {
  st: 'rode' | 'pique' | 'part' = 'rode';
  t = 0;
  z = 90;
  loot = '';
  constructor(x: number, y: number) {
    super(x, y);
    this.zy = 400;
  }
  update(g: Play, dt: number) {
    this.t += dt;
    const p = g.p;
    if (this.st === 'rode') {
      this.x += (p.x + Math.cos(this.t * 1.5) * 70 - this.x) * dt * 1.6;
      this.y += (p.y + Math.sin(this.t * 1.5) * 34 - this.y) * dt * 1.6;
      if (this.t > 5) {
        this.st = 'pique';
        this.t = 0;
        g.app.sound.sfx('mouette');
      }
    } else if (this.st === 'pique') {
      this.z = Math.max(4, this.z - dt * 78);
      const k = Math.min(1, dt * 3.4);
      this.x += (p.x - this.x) * k;
      this.y += (p.y - this.y) * k;
      if (this.z <= 8) {
        if (this.near(g) < 16 && p.inv <= 0) {
          this.loot = g.stolen() ?? '';
          if (this.loot) g.fx.pop(p.x, p.y, `Le goéland a pris : ${ITEMS[this.loot].name}`, RUST + 6);
        }
        this.st = 'part';
        this.t = 0;
      }
    } else {
      this.z += dt * 60;
      this.x += dt * 90;
      this.y -= dt * 50;
      if (this.t > 4) this.dead = true;
    }
  }
  hit(g: Play) {
    if (this.st !== 'pique' || this.z > 55) return false;
    this.st = 'part';
    this.t = 0;
    g.app.sound.sfx('mouette');
    g.fx.burst(this.x, this.y - this.z, 10, [INK + 7, INK + 6], 40, 20, 1);
    g.fx.pop(this.x, this.y, 'Ouste !');
    return true;
  }
  draw(g: Play) {
    g.r.shadow(this.x, this.y, this.z > 40 ? 4 : 7, this.z > 40 ? 1 : 2);
    g.r.sprite(gull(this.st === 'pique' ? 1 : Math.floor(g.time * 5)), this.x, this.y - this.z, this.st !== 'part');
  }
}

/** Le congre garde les eaux profondes : on ne le bat pas, on lui retire l'eau. */
export class Conger extends Ent {
  hx: number;
  hy: number;
  cool = 1;
  lunge = 0;
  vx = 0;
  vy = 0;
  flip = false;
  constructor(x: number, y: number) {
    super(x, y);
    this.hx = x;
    this.hy = y;
  }
  update(g: Play, dt: number) {
    const dep = g.t.depthAt(this.x, this.y);
    if (dep < 4) return;
    this.cool -= dt;
    const d = this.near(g);
    if (this.lunge > 0) {
      this.lunge -= dt;
      walk(g, this, this.vx, this.vy, dt, true);
      if (d < 14 && this.cool <= 0) {
        this.cool = 3.2;
        g.hurt(18, this.x, this.y, 'Le congre !');
      }
    } else if (d < 78 && g.p.depth > 5 && this.cool <= 0) {
      this.lunge = 0.55;
      const k = 150 / Math.max(1, d);
      this.vx = (g.p.x - this.x) * k;
      this.vy = (g.p.y - this.y) * k;
      this.flip = this.vx > 0;
      g.app.sound.sfx('plouf', 0.7);
    } else {
      const a = g.time * 0.6;
      const bx = this.hx + Math.cos(a) * 26 - this.x, by = this.hy + Math.sin(a) * 18 - this.y;
      walk(g, this, bx, by, dt, true);
      this.flip = bx > 0;
    }
  }
  hit(g: Play) {
    this.cool = 2.5;
    this.lunge = 0;
    g.app.sound.sfx('coup');
    return true;
  }
  draw(g: Play) {
    const dry = g.t.depthAt(this.x, this.y) < 4;
    g.r.sprite(conger(dry ? Math.floor(g.time * 9) & 1 : Math.floor(g.time * 5) % 4), this.x, this.y, this.flip, dry ? 0 : 7);
  }
}

/** Les Lampes d'Ys : elles suivent, et volent la chaleur. La conque les apaise. */
export class Wisp extends Ent {
  calm = 0;
  hx: number;
  hy: number;
  cool = 0;
  constructor(x: number, y: number) {
    super(x, y);
    this.hx = x;
    this.hy = y;
  }
  update(g: Play, dt: number) {
    this.calm -= dt;
    this.cool -= dt;
    const d = this.near(g);
    const hostile = this.calm <= 0 && d < 130;
    const [gx, gy] = hostile ? [g.p.x, g.p.y] : [this.hx + Math.cos(g.time * 0.5 + this.hx) * 40, this.hy + Math.sin(g.time * 0.7) * 26];
    const l = Math.max(1, dist(this.x, this.y, gx, gy)), v = hostile ? 40 : 26;
    this.x += ((gx - this.x) / l) * v * dt;
    this.y += ((gy - this.y) / l) * v * dt;
    if (hostile && d < 13 && this.cool <= 0) {
      this.cool = 2.2;
      g.hurt(14, this.x, this.y, 'La lampe boit ta chaleur. La conque peut l’apaiser.');
      this.calm = 1.5;
    }
  }
  hit() {
    return false;
  }
  draw(g: Play) {
    const hostile = this.calm <= 0 && this.near(g) < 130;
    g.r.sprite(wisp(Math.floor(g.time * 7) & 1, hostile), this.x, this.y - 8 + Math.sin(g.time * 3 + this.hx) * 3);
    g.r.light(this.x, this.y - 12, 54, 0.9);
    if (Math.random() < 0.2) g.fx.float(this.x + Math.random() * 6 - 3, this.y - 6, (hostile ? RUST : GLOW) + 5, 0, -12, 0.7);
  }
}

/** Bernard-l'ermite logé dans un coffre. */
export class Mimic extends Ent {
  up = false;
  a = 0;
  hp = 2;
  seed: number;
  constructor(x: number, y: number, id: string, seed: number) {
    super(x, y);
    this.id = id;
    this.seed = seed;
  }
  label() {
    return this.up ? '' : 'Ouvrir le coffre';
  }
  act(g: Play) {
    this.up = true;
    g.app.sound.sfx('crabe');
    g.fx.pop(this.x, this.y, 'Il a des pattes !', RUST + 6);
  }
  update(g: Play, dt: number) {
    if (!this.up) return;
    const d = this.near(g);
    if (d > 170) return;
    this.a = Math.atan2(this.y - g.p.y, this.x - g.p.x) + Math.sin(g.time * 2.3) * 1.1;
    const v = d < 90 ? 78 : 30;
    if (!walk(g, this, Math.cos(this.a) * v, Math.sin(this.a) * v, dt)) this.a += 2;
  }
  hit(g: Play) {
    if (!this.up) this.up = true;
    g.app.sound.sfx('choc', 0.4);
    if (--this.hp <= 0) {
      this.take(g);
      const c = new Chest(this.x, this.y, '', this.seed);
      g.ents.push(c);
      c.act(g);
      c.dead = true;
      g.S.sols += 25;
      g.earned += 25;
      g.fx.pop(this.x, this.y - 8, '+25 sols (loyer impayé)', 78);
    }
    return true;
  }
  draw(g: Play) {
    g.r.shadow(this.x, this.y, 9, 2);
    g.r.sprite(this.up ? mimic(Math.floor(g.time * 12) & 1) : prop('coffre', 0), this.x, this.y, false, this.sub(g));
  }
}
