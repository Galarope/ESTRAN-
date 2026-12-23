import { Ent, tx } from './base.ts';
import type { Play } from '../play.ts';
import { ITEMS } from '../../data/items.ts';
import { RELICS, BOTTLES } from '../../data/relics.ts';
import { icon } from '../../gfx/icons.ts';
import { prop } from '../../gfx/props.ts';
import { INK, SAND, WET, YELLOW, GLOW, WOOD } from '../../gfx/palette.ts';
import { SWIM } from '../../world/terrain.ts';
import { Rng } from '../../core/rng.ts';
import { clamp } from '../../core/math.ts';

/** Objet visible, ramassé à la main. */
export class Pickup extends Ent {
  item: string;
  bob = Math.random() * 6;
  constructor(x: number, y: number, item: string, id = '') {
    super(x, y);
    this.item = item;
    this.id = id;
  }
  label(g: Play) {
    if (g.t.depthAt(this.x, this.y) > SWIM && !g.canDive) return '';
    return ITEMS[this.item].name;
  }
  act(g: Play) {
    if (g.gain(this.item, 1, this.x, this.y)) this.take(g);
  }
  draw(g: Play) {
    const d = g.t.depthAt(this.x, this.y);
    g.r.shadow(this.x, this.y, 4, 1);
    g.r.sprite(icon(this.item), this.x, this.y, false, d > 2 ? d * 0.5 : 0);
    if (Math.sin(g.time * 2.4 + this.bob) > 0.96) g.r.fb.px(this.x + 2 - g.r.camX, this.y - 8 - g.r.camY, INK + 7);
  }
}

/** Bête enfouie : deux trous dans le sable. */
export class Burrow extends Ent {
  item: string;
  t = Math.random() * 5;
  constructor(x: number, y: number, item: string, id: string) {
    super(x, y);
    this.item = item;
    this.id = id;
  }
  update(g: Play, dt: number) {
    this.t += dt;
    if (this.t > 4 + (this.x % 3) && g.r.visible(this.x, this.y, 0) && g.t.depthAt(this.x, this.y) < 1) {
      this.t = 0;
      for (let k = 0; k < 4; k++) g.fx.burst(this.x, this.y, 1, [INK + 7, 69], 6, 50, 0.5);
    }
  }
  dug(g: Play) {
    this.take(g);
    const p = new Pickup(this.x, this.y, this.item);
    g.ents.push(p);
    g.fx.burst(this.x, this.y, 6, [SAND + 5, WET + 4], 30, 80);
    if (g.gain(this.item, 1, this.x, this.y)) p.dead = true;
  }
  draw(g: Play) {
    if (g.t.depthAt(this.x, this.y) > 1) return;
    const x = Math.floor(this.x) - g.r.camX, y = Math.floor(this.y) - g.r.camY, d = g.r.fb;
    const lune = this.item === 'verlune';
    for (const k of this.item === 'couteau' ? [-1, 1] : [-3, 3]) {
      d.rect(x + k - 1, y - 1, 3, 2, WET + 3);
      d.rect(x + k, y - 1, 1, 1, INK);
      d.px(x + k - 1, y - 2, SAND + 7);
    }
    if (lune) for (let i = 0; i < 6; i++) d.px(x + Math.cos(g.time * 2 + i) * 6, y + Math.sin(g.time * 2 + i) * 3, GLOW + 5);
  }
}

/** Grappe de moules sur un pieu. */
export class Mussels extends Ent {
  constructor(x: number, y: number, id: string) {
    super(x, y);
    this.id = id;
    this.reach = 22;
  }
  label() {
    return 'Moules';
  }
  act(g: Play) {
    if (g.gain('moule', 1, this.x, this.y - 8)) this.take(g);
  }
  draw(g: Play) {
    const x = Math.floor(this.x) - g.r.camX, y = Math.floor(this.y) - g.r.camY;
    for (const [a, b] of [[-4, -16], [-3, -12], [2, -14], [3, -10], [-2, -20], [1, -7], [-5, -9], [4, -18]]) {
      g.r.fb.rect(x + a, y + b, 3, 4, INK + 1);
      g.r.fb.px(x + a, y + b, 45);
      g.r.fb.px(x + a + 1, y + b + 1, INK + 3);
    }
  }
}

export class Relic extends Ent {
  n: number;
  hidden: boolean;
  chest: boolean;
  open = false;
  constructor(x: number, y: number, n: number) {
    super(x, y);
    this.n = n;
    this.hidden = RELICS[n].how === 'enfoui';
    this.chest = RELICS[n].how === 'coffre';
  }
  echo() {
    return 1;
  }
  label(g: Play) {
    if (this.hidden) return '';
    if (g.t.depthAt(this.x, this.y) > SWIM && !g.canDive) return '';
    return this.chest ? 'Ouvrir le coffre' : 'Ramasser';
  }
  act(g: Play) {
    this.dead = true;
    if (this.chest) {
      g.app.sound.sfx('coffre');
      g.ents.push(new OpenChest(this.x, this.y));
    }
    g.fx.burst(this.x, this.y - 6, 14, [YELLOW + 5, YELLOW + 7], 40, 90);
    g.findRelic(this.n);
  }
  dug(g: Play) {
    if (this.hidden) this.act(g);
  }
  draw(g: Play) {
    const { r } = g;
    if (this.hidden) {
      if (g.t.depthAt(this.x, this.y) < 1) {
        // Un léger creux trahit l'objet.
        r.shadow(this.x, this.y, 5, 2);
        if (Math.sin(g.time * 1.3 + this.n) > 0.985) r.fb.px(this.x - r.camX, this.y - r.camY, INK + 7);
      }
      return;
    }
    if (this.chest) return r.sprite(prop('coffre', 0), this.x, this.y, false, this.sub(g));
    r.shadow(this.x, this.y, 4, 1);
    r.sprite(icon('relique' + this.n), this.x, this.y, false, Math.min(5, this.sub(g)));
    const a = g.time * 1.5 + this.n;
    r.fb.px(this.x + Math.cos(a) * 8 - r.camX, this.y - 6 + Math.sin(a) * 5 - r.camY, YELLOW + 7);
  }
}
class OpenChest extends Ent {
  draw(g: Play) {
    g.r.sprite(prop('coffre', 1), this.x, this.y, false, this.sub(g));
  }
}

/** Coffre ordinaire. */
export class Chest extends Ent {
  seed: number;
  constructor(x: number, y: number, id: string, seed: number) {
    super(x, y);
    this.id = id;
    this.seed = seed;
  }
  label(g: Play) {
    return g.t.depthAt(this.x, this.y) > SWIM && !g.canDive ? '' : 'Ouvrir le coffre';
  }
  act(g: Play) {
    this.take(g);
    g.ents.push(new OpenChest(this.x, this.y));
    g.app.sound.sfx('coffre');
    const r = new Rng(this.seed), deep = clamp(-g.t.h[g.t.tileAt(this.x, this.y)] / 60, 1, 5);
    const sols = Math.round(r.range(8, 16) * deep);
    g.S.sols += sols;
    g.earned += sols;
    g.fx.pop(this.x, this.y, `+${sols} sols`, YELLOW + 6);
    const loot = r.chance(0.55) ? 'laiton' : r.chance(0.5) ? 'huile' : 'corde';
    for (let k = 0; k < 2; k++) g.ents.push(new Pickup(this.x - 9 + k * 18, this.y + 9, k ? loot : r.pick(['laiton', 'corde', 'bois'])));
    g.fx.burst(this.x, this.y - 6, 16, [YELLOW + 5, YELLOW + 7, WOOD + 5], 50, 100);
  }
  draw(g: Play) {
    g.r.shadow(this.x, this.y, 9, 2);
    g.r.sprite(prop('coffre', 0), this.x, this.y, false, this.sub(g));
  }
}

export class Bottle extends Ent {
  n: number;
  constructor(x: number, y: number, n: number) {
    super(x, y);
    this.n = n;
  }
  echo() {
    return 1;
  }
  label() {
    return 'Bouteille';
  }
  act(g: Play) {
    this.dead = true;
    g.S.bottles.push(this.n);
    g.app.sound.sfx('relique');
    g.finds.push(`Page ${this.n + 1} du journal`);
    g.say([{ text: `Un papier roulé dans une bouteille.` }, { text: BOTTLES[this.n].text }]);
  }
  draw(g: Play) {
    g.r.shadow(this.x, this.y, 5, 1);
    g.r.sprite(icon('bouteille'), this.x, this.y, false, Math.min(4, this.sub(g)));
    if ((g.time + this.n) % 3 < 0.12) g.r.fb.rect(this.x - 1 - g.r.camX, this.y - 9 - g.r.camY, 2, 2, INK + 7);
  }
}

/** Objet unique lié à une quête (conque, alliance, caisses d'huile). */
export class Unique extends Ent {
  kind: 'conque' | 'alliance' | 'huile';
  flag: string;
  constructor(x: number, y: number, kind: Unique['kind'], flag: string) {
    super(x, y);
    this.kind = kind;
    this.flag = flag;
  }
  echo() {
    return this.kind === 'conque' ? 0 : 1;
  }
  label(g: Play) {
    if (g.t.depthAt(this.x, this.y) > SWIM * 0.6 && !g.canDive) return '';
    return this.kind === 'huile' ? 'Caisse du ravitailleur' : 'Ramasser';
  }
  act(g: Play) {
    if (this.kind === 'huile') {
      if (!g.gain('huile', 1, this.x, this.y)) return;
    } else if (this.kind === 'conque') {
      g.S.tools.push('conque');
      g.tool = 'conque';
      g.app.sound.sfx('quete');
      g.say([{ text: 'La conque de Gwenolé. Elle est encore tiède.' }, { text: `Sélectionne-la avec [3], puis souffle avec [${g.app.keys.tool}] : l’écho t’indique ce qui est caché. Un anneau épais veut dire « tout près ».` }]);
    } else {
      g.app.sound.sfx('relique');
      g.say([{ text: 'Une alliance, coincée dans une anémone. À l’intérieur : « C. et L., à la prochaine marée ».' }]);
    }
    this.dead = true;
    g.S.flags[this.flag] = 1;
  }
  draw(g: Play) {
    const r = g.r;
    if (this.kind === 'huile') return r.sprite(prop('tonneau'), this.x, this.y, false, this.sub(g));
    r.sprite(icon(this.kind === 'conque' ? 'conque' : 'reveil'), this.x, this.y, false, Math.min(4, this.sub(g)));
    const a = g.time * 2;
    r.fb.px(this.x + Math.cos(a) * 9 - r.camX, this.y - 6 + Math.sin(a) * 6 - r.camY, YELLOW + 7);
  }
}
export { tx };
