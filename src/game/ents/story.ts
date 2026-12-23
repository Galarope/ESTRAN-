import { Ent, tx } from './base.ts';
import type { Play } from '../play.ts';
import { BELLS, LULLABY, RHYME, RHYME_LINES } from '../../data/bells.ts';
import { bell, prop } from '../../gfx/props.ts';
import { sleeper } from '../../gfx/beasts.ts';
import { npc } from '../../gfx/people.ts';
import { INK, YELLOW, GLOW, RUST, SEA, WET, YS } from '../../gfx/palette.ts';
import { WADE, WALL, CRAN } from '../../world/terrain.ts';
import { REFUGES } from '../../world/mapgen.ts';
import { give, hasAll } from '../state.ts';
import { ITEMS } from '../../data/items.ts';
import { clamp } from '../../core/math.ts';
import { text, textWidth } from '../../gfx/font.ts';

/** Une cloche à rapporter : lourde, elle oblige à prévoir le retour. */
export class BellEnt extends Ent {
  n: number;
  locked: (g: Play) => string;
  constructor(x: number, y: number, n: number, locked: (g: Play) => string = () => '') {
    super(x, y);
    this.n = n;
    this.locked = locked;
    this.reach = 22;
  }
  echo() {
    return 2;
  }
  label(g: Play) {
    return g.p.bell === null && !this.locked(g) ? `Soulever ${BELLS[this.n].name}` : '';
  }
  act(g: Play) {
    if (g.t.depthAt(this.x, this.y) > WADE) {
      g.app.sound.sfx('non');
      return g.toast('Trop d’eau : impossible de la soulever.');
    }
    this.dead = true;
    g.p.bell = this.n;
    g.app.sound.bell(this.n);
    const first = !g.S.flags['vu_' + BELLS[this.n].id];
    g.S.flags['vu_' + BELLS[this.n].id] = 1;
    g.fx.ring(this.x, this.y - 8, 90, 70, YELLOW + 6);
    g.fx.ring(this.x, this.y - 8, 60, 45, INK + 7);
    if (first) g.say([{ text: `${BELLS[this.n].name}. ${BELLS[this.n].text}` }, { text: `Elle est lourde : tu marches moins vite et tes mains sont prises. Ramène-la à la cale ou à un refuge debout. [${g.app.keys.act}] pour la poser.` }]);
  }
  draw(g: Play) {
    if (this.locked(g) === 'cachée') return;
    g.r.shadow(this.x, this.y, 9, 2);
    g.r.sprite(bell(this.n), this.x, this.y, false, this.sub(g) * 0.8);
    const a = (g.time * 0.8) % 1;
    if (a < 0.03) g.fx.ring(this.x, this.y - 6, 26, 22, YELLOW + 6);
  }
}

/** Le Dormeur : il charge tout droit. Un trou profond le renverse. */
export class Sleeper extends Ent {
  st: 'dort' | 'vise' | 'charge' | 'tombe' | 'rentre' = 'dort';
  t = 0;
  hp = 3;
  vx = 0;
  vy = 0;
  hx: number;
  hy: number;
  hasBell: boolean;
  struck = false;
  constructor(x: number, y: number, hasBell: boolean) {
    super(x, y);
    this.hx = x;
    this.hy = y;
    this.hasBell = hasBell;
    this.reach = 30;
  }
  echo() {
    return this.hasBell ? 2 : 0;
  }
  label() {
    return this.st === 'dort' && this.hasBell ? 'Toucher la cloche' : '';
  }
  act(g: Play) {
    this.wake(g);
  }
  private wake(g: Play) {
    this.st = 'vise';
    this.t = 1.3;
    g.app.sound.sfx('choc');
    g.shake(5);
    g.toast('Le Dormeur se réveille ! Attire-le dans un trou profond.');
  }
  update(g: Play, dt: number) {
    if (!g.r.visible(this.x, this.y, 260)) return;
    this.t -= dt;
    const d = this.near(g);
    if (this.st === 'vise') {
      const l = Math.max(1, d);
      this.vx = (g.p.x - this.x) / l;
      this.vy = (g.p.y - this.y) / l;
      if (Math.random() < dt * 14) g.fx.burst(this.x - this.vx * 20, this.y - 2, 2, [WET + 5, WET + 3], 30, 40);
      if (this.t <= 0) {
        this.st = 'charge';
        this.t = 1.35;
        g.app.sound.sfx('coup', 1.4, 0.6);
      }
    } else if (this.st === 'charge') {
      const v = 172 + (3 - this.hp) * 16;
      const nx = this.x + this.vx * v * dt, ny = this.y + this.vy * v * dt;
      const i = g.t.tileAt(nx, ny);
      if (g.t.base[i] - g.t.h[i] >= CRAN * 2) {
        this.st = 'tombe';
        this.t = 5;
        this.struck = false;
        this.x = nx;
        this.y = ny;
        g.shake(8);
        g.app.sound.sfx('choc');
        g.fx.burst(nx, ny, 30, [WET + 5, WET + 3, WET + 6], 90, 130, 0.9, 2);
        g.toast('Renversé ! Frappe la cloche à la pelle.');
        g.hintOnce('fosse', 'En se relevant, il fera s’effondrer la fosse. Creuses-en d’autres.');
        return;
      }
      if (g.t.blocked(nx, ny) || this.t <= 0 || Math.hypot(nx - this.hx, ny - this.hy) > 190) {
        this.st = 'vise';
        this.t = 1.1;
        g.shake(3);
        g.app.sound.sfx('choc', 0.5);
      } else {
        this.x = nx;
        this.y = ny;
        if (Math.random() < dt * 30) g.fx.burst(this.x, this.y, 2, [WET + 5, WET + 6], 40, 60, 0.5, 2);
      }
      if (d < 24 && g.p.inv <= 0) g.hurt(20, this.x, this.y, 'Percutée par le Dormeur !');
    } else if (this.st === 'tombe' && this.t <= 0) {
      // Il s'extirpe et la fosse s'effondre : il en faudra une autre.
      const X = Math.floor(this.x / 16), Y = Math.floor(this.y / 16);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const k = g.t.idx(X + i, Y + j);
        if (g.t.h[k] < g.t.base[k]) g.t.h[k] = g.t.base[k];
      }
      g.t.dirty = true;
      g.app.sound.sfx('sable');
      this.st = 'vise';
      this.t = 1;
    } else if (this.st === 'rentre') {
      const l = Math.hypot(this.hx - this.x, this.hy - this.y);
      if (l < 6) this.st = 'dort';
      else {
        this.x += ((this.hx - this.x) / l) * 50 * dt;
        this.y += ((this.hy - this.y) / l) * 50 * dt;
      }
    }
    if ((this.st === 'vise' || this.st === 'charge') && (d > 230 || g.t.depthAt(this.x, this.y) > 14)) {
      this.st = 'rentre';
      this.hp = 3;
    }
  }
  hit(g: Play) {
    if (this.st === 'dort' && this.hasBell) this.wake(g);
    if (this.st !== 'tombe' || this.struck) {
      g.app.sound.sfx('coup', 1, 0.7);
      return true;
    }
    this.struck = true;
    this.hp--;
    g.app.sound.bell(1);
    g.app.sound.sfx('choc');
    g.shake(6);
    g.fx.burst(this.x, this.y - 20, 20, [YS + 6, YS + 5, RUST + 4], 80, 120, 0.9, 2);
    if (this.hp > 0) {
      g.fx.pop(this.x, this.y - 20, `Encore ${this.hp} !`, YELLOW + 6);
      this.t = Math.min(this.t, 1);
    } else {
      this.hasBell = false;
      g.S.flags.libre_dormeuse = 1;
      this.st = 'rentre';
      const b = new BellEnt(this.x, this.y + 20, 1);
      if (g.t.blocked(b.x, b.y)) b.y -= 34;
      g.ents.push(b);
      g.app.sound.sfx('quete');
      g.toast('La cloche s’est décrochée. Le Dormeur retourne se coucher.');
    }
    return true;
  }
  draw(g: Play) {
    const m = this.st === 'dort' ? 0 : this.st === 'tombe' ? 3 : 1 + (Math.floor(g.time * (this.st === 'charge' ? 14 : 6)) & 1);
    const j = this.st === 'vise' ? Math.round(Math.sin(g.time * 50)) : 0;
    g.r.shadow(this.x, this.y, 24, 6);
    g.r.sprite(sleeper(m, this.hasBell && m !== 3), this.x + j, this.y + (m === 0 ? Math.round(Math.sin(g.time * 1.4) * 0.8) : 0), false, Math.min(20, this.sub(g)));
    if (m === 0 && g.time % 2.6 < 0.02) g.fx.pop(this.x + 14, this.y - 16, 'z z z', SEA + 6);
    if (this.st === 'tombe' && !this.struck && this.hasBell) g.r.sprite(bell(1), this.x, this.y + 6 + Math.round(Math.sin(g.time * 20)));
    if (this.st === 'vise') {
      // Ligne de charge : le danger se lit au sol.
      for (let k = 30; k < 170; k += 7) if ((k / 7 + Math.floor(g.time * 12)) % 3 < 1) g.r.fb.rect(this.x + this.vx * k - g.r.camX, this.y + this.vy * k - g.r.camY, 2, 2, RUST + 5);
    }
  }
}

/** Colonne sonore des Orgues. */
export class Organ extends Ent {
  n: number;
  lit = 0;
  constructor(x: number, y: number, n: number) {
    super(x, y);
    this.n = n;
    this.reach = 22;
  }
  label() {
    return `Colonne ${this.n + 1}`;
  }
  update(_g: Play, dt: number) {
    this.lit = Math.max(0, this.lit - dt);
  }
  act(g: Play) {
    this.lit = 0.8;
    g.app.sound.organ(this.n);
    g.fx.ring(this.x, this.y - 30, 40, 50, GLOW + 6);
    if (g.S.flags.libre_chanteuse) return;
    if (LULLABY[g.tune.length] === this.n) g.tune.push(this.n);
    else {
      const was = g.tune.length;
      g.tune = LULLABY[0] === this.n ? [this.n] : [];
      if (was > 0) {
        g.app.sound.sfx('plouf');
        g.fx.burst(g.p.x, g.p.y, 40, [SEA + 6, SEA + 5, INK + 7], 60, 170, 0.9, 2);
        g.hurt(12, this.x, this.y, 'Fausse note : un geyser glacé jaillit !');
      }
    }
    if (g.tune.length === LULLABY.length) {
      g.S.flags.libre_chanteuse = 1;
      g.shake(6);
      g.app.sound.sfx('levier');
      g.app.sound.bell(3);
      g.toast('Les colonnes s’abaissent. La Chanteuse est libre.');
    }
  }
  draw(g: Play) {
    g.r.sprite(prop('orgue', this.n, this.lit > 0 ? 1 : 0), this.x, this.y, false, this.sub(g));
    const s = String(this.n + 1);
    text(g.r.fb, s, this.x - g.r.camX - textWidth(s) / 2, this.y - 9 - g.r.camY, GLOW + (this.lit > 0 ? 1 : 5));
    if (this.lit > 0) g.r.light(this.x, this.y - 20, 50, 0.8);
  }
}
export class Cage extends Ent {
  z = 0;
  draw(g: Play) {
    const free = !!g.S.flags.libre_chanteuse;
    this.z = clamp(this.z + (free ? 0.5 : -1), 0, 40);
    if (this.z >= 40) return;
    const s = prop('cage'), cut = { ...s, h: Math.max(1, s.h - Math.round(this.z)) };
    g.r.sprite({ ...cut, oy: s.oy - Math.round(this.z) }, this.x, this.y);
  }
}

/** Levier d'une vanne d'Ys. */
export class Lever extends Ent {
  n: number;
  constructor(x: number, y: number, n: number) {
    super(x, y);
    this.n = n;
  }
  label(g: Play) {
    return g.gates.includes(this.n) ? '' : `Levier ${['', 'à une marque', 'à deux marques', 'à trois marques'][this.n]}`;
  }
  act(g: Play) {
    const t = g.t, spot = [0, [122, 201], [115, 201], [108, 201]][this.n] as number[];
    const wet = t.depth(t.idx(spot[0], spot[1]));
    const blocked = this.n === 1 ? t.level > -270 : wet > 6 || !g.gates.includes(this.n - 1);
    if (blocked) {
      g.app.sound.sfx('non');
      g.shake(2);
      return g.toast(this.n === 1 ? 'La mer appuie encore sur la vanne. Il faut une marée plus basse.' : 'Le levier résiste : le bassin suivant est encore plein.');
    }
    g.openGate(this.n);
    g.app.sound.sfx('levier');
    g.app.sound.sfx('gargouille');
    g.shake(4);
    g.toast(['', 'Au loin, un bassin se vide dans la douve.', 'Le second bassin s’écoule à son tour.', 'La cathédrale se vide !'][this.n]);
  }
  draw(g: Play) {
    g.r.sprite(prop('levier', this.n + (g.gates.includes(this.n) ? 10 : 0)), this.x, this.y, false, this.sub(g));
  }
}

const COSTS: Record<string, number>[] = [{ bois: 3, corde: 1 }, { bois: 4, corde: 2 }, { bois: 5, corde: 2, laiton: 1 }, { bois: 5, corde: 3, laiton: 1 }, { bois: 6, corde: 3, laiton: 2 }];
export const costText = (c: Record<string, number>, have: (k: string) => number) => Object.entries(c).map(([k, n]) => `${ITEMS[k].name} ${Math.min(n, have(k))}/${n}`).join(' · ');

export class Refuge extends Ent {
  n: number;
  constructor(n: number) {
    super(tx(REFUGES[n].x), tx(REFUGES[n].y));
    this.n = n;
    this.reach = 30;
  }
  label(g: Play) {
    return g.S.refuges[this.n] ? 'Refuge' : 'Réparer le refuge';
  }
  act(g: Play) {
    const S = g.S, all = (k: string) => (g.basket[k] ?? 0) + (S.store[k] ?? 0);
    if (S.refuges[this.n]) return g.refugeMenu(this.n);
    const c = COSTS[this.n];
    const pool: Record<string, number> = {};
    for (const k of Object.keys(c)) pool[k] = all(k);
    if (!hasAll(pool, c)) {
      g.app.sound.sfx('non');
      return g.say([{ text: `${REFUGES[this.n].name}, en ruine. Il faudrait : ${costText(c, all)}. (Ta réserve au village compte aussi.)` }]);
    }
    for (const [k, n] of Object.entries(c)) {
      const a = Math.min(n, g.basket[k] ?? 0);
      if (a) give(g.basket, k, -a);
      if (n - a) give(S.store, k, a - n);
    }
    S.refuges[this.n] = true;
    g.app.sound.sfx('marteau');
    g.app.sound.sfx('quete');
    g.fx.burst(this.x, this.y - 20, 40, [91, 93, 95, YELLOW + 6], 90, 120, 1, 2);
    g.shake(3);
    g.toast(`${REFUGES[this.n].name} est debout !`);
    g.finds.push(REFUGES[this.n].name + ' réparé');
  }
  update(g: Play, dt: number) {
    if (g.S.refuges[this.n] && this.near(g) < 34) g.p.heat = Math.min(g.p.maxHeat, g.p.heat + 9 * dt);
  }
  draw(g: Play) {
    const ok = g.S.refuges[this.n];
    g.r.shadow(this.x, this.y, 18, 4);
    g.r.sprite(prop('refuge', ok ? 1 : 0), this.x, this.y, false, this.sub(g));
    if (ok) g.r.light(this.x - 10, this.y - 46, 90, 1);
  }
}

export class Dolphin extends Ent {
  constructor(x: number, y: number) {
    super(x, y);
    this.reach = 34;
  }
  count(g: Play) {
    let n = 0;
    const X = Math.floor(this.x / 16), Y = Math.floor(this.y / 16);
    for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) {
      const k = g.t.idx(X + i, Y + j);
      if (g.t.h[k] < g.t.base[k]) n++;
    }
    return n;
  }
  label(g: Play) {
    return g.S.flags.dauphin ? '' : 'Rassurer l’animal';
  }
  act(g: Play) {
    g.say([{ text: `Elle respire vite, la peau sèche. Il faut creuser autour d’elle pour garder l’eau : ${this.count(g)}/6 trous.` }]);
  }
  update(g: Play) {
    if (!g.S.flags.dauphin && this.count(g) >= 6) {
      g.S.flags.dauphin = 1;
      g.app.sound.sfx('quete');
      g.fx.burst(this.x, this.y - 6, 40, [SEA + 6, INK + 7], 70, 130, 1);
      g.S.sols += 60;
      g.earned += 60;
      g.say([{ text: 'L’eau suinte dans la souille. Elle souffle, se calme, te regarde. Elle tiendra jusqu’au flot.' }, { text: 'Près de sa nageoire, une bourse de cuir : 60 sols. Et le sentiment d’avoir été reconnue.' }]);
    }
  }
  draw(g: Play) {
    g.r.sprite(prop('dauphin', 0, Math.floor(g.time * 2) & 1), this.x, this.y, false, g.S.flags.dauphin ? 5 : 0);
    if (g.S.flags.dauphin && Math.random() < 0.05) g.fx.burst(this.x - 6, this.y - 10, 4, [SEA + 6], 12, 60, 0.5);
  }
}

export class Npc extends Ent {
  who: string;
  t = Math.random() * 9;
  constructor(x: number, y: number, who: string) {
    super(x, y);
    this.who = who;
    this.reach = 24;
  }
  label() {
    return 'Parler';
  }
  act(g: Play) {
    g.talk(this.who);
  }
  draw(g: Play) {
    g.r.shadow(this.x, this.y, 6, 2);
    g.r.sprite(npc(this.who, Math.sin(g.time * 2.2 + this.t) > 0.3 ? 1 : 0), this.x, this.y);
    const m = g.marker(this.who);
    if (m) {
      const y = this.y - 34 + Math.round(Math.sin(g.time * 4) * 1.5);
      const x = Math.floor(this.x) - g.r.camX - 4;
      g.r.fb.rect(x - 1, y - g.r.camY - 2, 9, 11, INK);
      text(g.r.fb, m, x + (m === '!' ? 3 : 1), y - g.r.camY, m === '!' ? YELLOW + 6 : GLOW + 6);
    }
  }
}

export class Pump extends Ent {
  tick = 0;
  tiles: number[] = [];
  work = 0;
  drained = false;
  label(g: Play) {
    return g.p.bell === null ? 'Reprendre la pompe' : '';
  }
  act(g: Play) {
    this.dead = true;
    g.pump = null;
    g.app.sound.sfx('prise');
  }
  update(g: Play, dt: number) {
    const t = g.t;
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = 0.4;
      let best = -1, bd = 40;
      const X = Math.floor(this.x / 16), Y = Math.floor(this.y / 16);
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const k = t.idx(X + i, Y + j);
        if (t.depth(k) > 0.4 && Math.hypot(i, j) < bd) {
          bd = Math.hypot(i, j);
          best = k;
        }
      }
      this.tiles = best >= 0 ? t.pool(best, 1200) : [];
      if (this.tiles.length && this.near(g) < 130) {
        g.app.sound.sfx('pompe');
        g.fx.burst(this.x + 8, this.y - 6, 5, [SEA + 6, SEA + 5], 40, 50, 0.5);
      }
    }
    this.work = 0;
    if (!this.tiles.length || this.near(g) > 130) return;
    const sea = this.tiles.some((i) => t.level > t.sill[i]);
    if (sea) {
      if (this.tick > 0.38) g.toast('La mer est plus forte que la pompe.');
      return;
    }
    this.work = 1;
    const q = ((g.S.ups.includes('pompe2') ? 190 : 76) * dt) / this.tiles.length;
    let deep = 0;
    for (const i of this.tiles) {
      t.w[i] -= q;
      deep = Math.max(deep, t.depth(i));
    }
    if (deep < 0.5 && !this.drained) {
      this.drained = true;
      g.S.stats.drained++;
      g.app.sound.sfx('gargouille');
      g.toast('La mare est vide.');
    }
  }
  draw(g: Play) {
    const j = this.work ? Math.round(Math.sin(g.time * 24)) : 0;
    g.r.sprite(prop('pompe'), this.x + j, this.y, false, this.sub(g));
  }
}

export class Stele extends Ent {
  constructor(x: number, y: number) {
    super(x, y);
    this.reach = 24;
  }
  label() {
    return 'Lire la stèle';
  }
  act(g: Play) {
    g.S.flags.comptine3 = 1;
    g.app.sound.sfx('relique');
    g.say([{ text: 'Des lettres d’Ys, et dessous une traduction gravée par un enfant :' }, { text: RHYME_LINES.join('\n') }]);
  }
  draw(g: Play) {
    g.r.shadow(this.x, this.y, 9, 3);
    g.r.sprite(prop('stele'), this.x, this.y, false, this.sub(g));
  }
}
export class Sign extends Ent {
  t: string;
  constructor(x: number, y: number, t: string) {
    super(x, y);
    this.t = t;
    this.reach = 26;
  }
  label() {
    return 'Lire';
  }
  act(g: Play) {
    g.say([{ text: this.t }]);
  }
  draw() {}
}

/** Dahut : elle n'apparaît que dans la ville découverte. */
export class Dahut extends Ent {
  a = 0;
  constructor(x: number, y: number) {
    super(x, y);
    this.reach = 34;
  }
  label(g: Play) {
    return this.a > 0.7 && !g.S.flags['dahut' + g.S.day] ? 'Écouter' : '';
  }
  update(g: Play, dt: number) {
    this.a = clamp(this.a + (this.near(g) < 70 ? dt : -dt), 0, 1);
  }
  act(g: Play) {
    const S = g.S;
    S.flags['dahut' + S.day] = 1;
    S.flags.dahut = (S.flags.dahut ?? 0) + 1;
    const say = [
      ['Tu marches dans ma rue. Personne n’a marché dans ma rue depuis longtemps.', 'Je sonnais la Reine. Quatre fois par jour. Et là-haut, sur le rocher, on me répondait.', 'Un soir, on ne m’a pas répondu. J’ai cru qu’ils dormaient. Ils dormaient.'],
      ['J’ai fermé les portes de l’intérieur. Quelqu’un devait tenir la barre.', 'Ne sois pas triste. Une ville, c’est fait pour abriter des gens. J’ai abrité les vôtres.'],
      ['La mer n’est pas en colère. Elle a posé une question, et elle attend. Tout ce temps, sans respirer.', 'Sonne les cinq. Si quelqu’un, là-haut, a encore la sixième voix… qu’il réponde.'],
    ][Math.min(2, S.flags.dahut - 1)];
    g.app.sound.bell(4);
    g.say(say.map((t) => ({ who: 'dahut', text: t })));
  }
  draw(g: Play) {
    if (this.a <= 0) return;
    g.r.light(this.x, this.y - 12, 60 * this.a, 0.9);
    if (this.a < 0.35 && Math.floor(g.time * 20) % 2) return;
    g.r.sprite(npc('dahut', Math.sin(g.time * 1.6) > 0 ? 1 : 0), this.x, this.y - 2 + Math.round(Math.sin(g.time * 1.3) * 2));
    if (Math.random() < 0.3) g.fx.float(this.x + Math.random() * 14 - 7, this.y - 4, GLOW + 6, 0, -10, 1);
  }
}

/** Les socles du Gosier, le dernier jour. */
export class Stand extends Ent {
  n: number;
  swing = 0;
  constructor(x: number, y: number, n: number) {
    super(x, y);
    this.n = n;
    this.reach = 26;
  }
  has(g: Play) {
    return this.n === 5 ? !!g.S.flags.battant : g.S.bells.includes(BELLS[this.n].id);
  }
  label(g: Play) {
    if (!this.has(g)) return '';
    if (this.n === 5) return g.rung.length === 5 ? 'Répondre' : '';
    return g.rung.length < 5 ? `Sonner ${BELLS[this.n].name}` : '';
  }
  update(_g: Play, dt: number) {
    this.swing = Math.max(0, this.swing - dt);
  }
  act(g: Play) {
    this.swing = 2;
    g.app.sound.bell(this.n);
    g.fx.ring(this.x, this.y - 24, 200, 130, YELLOW + 6);
    g.fx.ring(this.x, this.y - 24, 140, 90, GLOW + 6);
    g.shake(2);
    if (this.n === 5) return g.finale('reponse');
    if (RHYME[g.rung.length] === this.n) {
      g.rung.push(this.n);
      g.fx.pop(this.x, this.y - 24, RHYME_LINES[g.rung.length - 1], YELLOW + 7);
      if (g.rung.length === 5) g.fiveRung();
    } else {
      g.rung = [];
      g.timeSkip(0.05);
      g.shake(9);
      g.app.sound.sfx('vague', 0.6);
      g.toast('Fausse réponse. La mer frémit. Reprends la comptine au début.');
    }
  }
  draw(g: Play) {
    g.r.shadow(this.x, this.y, 11, 3);
    if (this.has(g)) g.r.sprite(bell(this.n), this.x + Math.round(Math.sin(this.swing * 11) * this.swing * 2.5), this.y - 12);
    g.r.sprite(prop('socle'), this.x, this.y);
    if (g.rung.includes(this.n)) g.r.light(this.x, this.y - 20, 60, 1);
    if (g.rung.includes(this.n) && Math.random() < 0.2) g.fx.float(this.x + Math.random() * 16 - 8, this.y - 10, YELLOW + 7, 0, -20, 1);
  }
}
