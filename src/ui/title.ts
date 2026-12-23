import type { App, Screen } from '../game/engine.ts';
import { VW, VH } from '../gfx/renderer.ts';
import { C, List, panel, para, tip, veil, bar, key } from './kit.ts';
import { bigText, text, textC, textR } from '../gfx/font.ts';
import { INK, SEA, YELLOW, SAND, WET } from '../gfx/palette.ts';
import { prop } from '../gfx/props.ts';
import { hero } from '../gfx/people.ts';
import { newState } from '../game/state.ts';
import { Play } from '../game/play.ts';
import { Choice } from './dialog.ts';
import { startDay } from './screens.ts';
import { DEFAULTS } from '../game/save.ts';

const SLOTS = 3;

/** Écran titre : la mer s'y retire et revient, sans fin. */
export class Title implements Screen {
  opaque = true;
  app: App;
  list = new List(132, 116, 120, 5, 14);
  constructor(app: App) {
    this.app = app;
    if (this.last() < 0) this.list.sel = 1;
    app.sound.music('titre');
    app.sound.ambience(0.5, 0, 0.3);
  }
  private last() {
    for (let k = 0; k < SLOTS; k++) {
      const n = (this.app.slot + k) % SLOTS;
      if (this.app.saves.read(n)) return n;
    }
    return -1;
  }
  update() {
    const { app } = this, last = this.last();
    const k = this.list.update(app, 5);
    if (k < 0) return;
    if (k === 0) {
      if (last < 0) return app.sound.sfx('non');
      app.sound.sfx('ok');
      load(app, last);
    } else {
      app.sound.sfx('ok');
      if (k === 1) app.push(new Slots(app, true));
      else if (k === 2) app.push(new Slots(app, false));
      else if (k === 3) app.push(new HelpScreen(app));
      else app.push(new SettingsScreen(app));
    }
  }
  draw() {
    const { app } = this, { fb, ui, mood } = app.r, t = app.time;
    mood.amb = 1;
    mood.tint = [1, 1, 1];
    app.r.camX = app.r.camY = 0;
    // Ciel tramé, lune, îlot, estran
    fb.clear(INK + 1);
    for (let y = 0; y < 104; y++) fb.dither(0, y, VW, 1, y < 52 ? INK + 2 : SEA + 2, Math.floor(((y % 52) / 52) * 16));
    for (let k = 0; k < 40; k++) if (Math.sin(t * 1.5 + k * 2.3) > -0.7) fb.px((k * 131) % VW, (k * 37) % 64, k % 4 ? INK + 4 : INK + 7);
    fb.ball(306, 32, 13, 13, SAND, 5, 7);
    const breath = (1 - Math.cos(t * 0.16)) / 2, shore = 112 + Math.round(breath * 92);
    fb.rect(0, 100, VW, VH - 100, SEA + 2);
    for (let y = 100; y < VH; y++) for (let x = 0; x < VW; x++) {
      const edge = shore + Math.sin(x * 0.03 + 1) * 7 + Math.sin(x * 0.11 + t * 0.5) * 1.6;
      if (y < edge) {
        const wet = edge - y < 26, r = Math.sin(y * 0.9 + Math.sin(x * 0.05) * 3);
        fb.px(x, y, (wet ? WET + 3 : SAND + 3) + (r > 0.75 ? 1 : 0) + (((x + y) & 3) === 0 && y > 130 ? 1 : 0));
      } else if (y - edge < 1.4) fb.px(x, y, SEA + 7);
      else if (Math.sin(x * 0.08 + y * 0.9 - t * 1.1) > 0.82) fb.px(x, y, SEA + 4);
      else fb.px(x, y, SEA + (y - edge < 12 ? 3 : 2));
    }
    fb.ellipse(78, 104, 84, 11, INK + 1);
    fb.ellipse(74, 100, 74, 8, 49);
    app.r.sprite(prop('maison', 1), 116, 100);
    app.r.sprite(prop('chapelle'), 24, 101);
    app.r.sprite(prop('phare'), 70, 102);
    app.r.sprite(hero('r', 0, true), 330, Math.min(shore, 150) - 10 + 2);
    bigText(ui, 'ESTRAN', VW / 2 + 36, 34, 5, INK + 7, INK);
    textC(ui, 'La mer retient son souffle', VW / 2 + 36, 78, YELLOW + 6, INK);
    const last = this.last(), st = last >= 0 ? app.saves.read(last) : null;
    ui.dither(126, 110, 132, 80, INK, 13);
    this.list.draw(ui, [
      { label: 'Continuer', off: last < 0, right: st ? `jour ${st.day}` : '' }, { label: 'Nouvelle partie' }, { label: 'Sauvegardes' }, { label: 'Commandes' }, { label: 'Réglages' },
    ]);
    text(ui, 'v1.0', 4, VH - 11, C.txt, INK);
    textR(ui, 'Casque conseillé', VW - 4, VH - 11, C.txt, INK);
  }
}
export function openTitle(app: App) {
  app.replace(new Title(app));
}
export function load(app: App, slot: number) {
  const s = app.saves.read(slot);
  if (!s) return;
  app.slot = slot;
  app.state = s;
  app.fade(() => {
    if (s.snap) {
      const g = new Play(app, 'mer');
      app.replace(g);
      g.toast('Sortie reprise là où tu l’avais laissée.');
    } else startDay(app);
  });
}

class Slots implements Screen {
  app: App;
  fresh: boolean;
  list = new List(82, 62, 220, SLOTS, 26);
  constructor(app: App, fresh: boolean) {
    this.app = app;
    this.fresh = fresh;
  }
  update() {
    const { app } = this;
    if (app.input.eat('back') || app.input.eat('pause')) return app.pop(this);
    const k = this.list.update(app, SLOTS);
    if (k < 0) return;
    const s = app.saves.read(k);
    app.sound.sfx('ok');
    if (this.fresh) {
      if (!s) return this.begin(k);
      app.push(new Choice(app, 'Cet emplacement est occupé', [{ label: 'Garder cette partie', act: () => {} }, { label: `Effacer (jour ${s.day}) et recommencer`, act: () => this.begin(k) }]));
    } else if (s) {
      app.push(new Choice(app, `Emplacement ${k + 1}`, [{ label: 'Charger', act: () => load(app, k) }, { label: 'Effacer définitivement', act: () => { app.saves.erase(k); app.sound.sfx('evanoui'); } }, { label: 'Annuler', act: () => {} }]));
    }
  }
  private begin(k: number) {
    const { app } = this;
    app.saves.erase(k);
    app.slot = k;
    app.state = newState();
    app.fade(() => app.replace(new Intro(app)));
  }
  draw() {
    const { app } = this, u = app.r.ui;
    veil(u, 10);
    panel(u, 72, 48, 240, 104, this.fresh ? 'Nouvelle partie' : 'Sauvegardes');
    this.list.draw(u, Array.from({ length: SLOTS }, (_, k) => {
      const s = app.saves.read(k);
      return s ? { label: `${k + 1}.  Jour ${s.day}${s.cycle > 1 ? ` · lunaison ${s.cycle}` : ''} · ${s.bells.length} cloches · ${s.relics.length} reliques`, right: `${s.sols} s.` } : { label: `${k + 1}.  Libre`, off: !this.fresh };
    }));
    tip(u, [[app.keys.act, 'choisir'], ['Échap', 'retour']], 160);
  }
}

class Intro implements Screen {
  opaque = true;
  app: App;
  p = 0;
  t = 0;
  pages = [
    'Port-Sourd est un îlot de sept maisons, si l’on compte la chapelle.',
    'Depuis un mois, la mer s’y retire chaque jour un peu plus loin. Elle découvre des choses qu’elle gardait.',
    'Ta mère descendait sur l’estran avec une pelle et une hotte. Elle t’a laissé les deux, et une phrase :',
    '« La mer te prête le sable. Rends-le-lui à l’heure. »',
  ];
  constructor(app: App) {
    this.app = app;
    app.sound.music('greve');
  }
  update(dt: number) {
    this.t += dt;
    const i = this.app.input;
    if (i.eat('back') || i.eat('pause')) this.p = this.pages.length;
    else if (this.t > 0.4 && (i.eat('act') || i.clicked)) {
      i.clicked = false;
      this.p++;
      this.t = 0;
      this.app.sound.sfx('bouge');
    }
    if (this.p >= this.pages.length) {
      this.p = this.pages.length - 1;
      this.app.fade(() => startDay(this.app));
    }
  }
  draw() {
    const { fb, ui, mood } = this.app.r, t = this.app.time;
    mood.amb = 1;
    mood.tint = [1, 1, 1];
    this.app.r.camX = this.app.r.camY = 0;
    fb.clear(INK);
    const y0 = 120 + this.p * 18;
    for (let y = 100; y < VH; y++) for (let x = 0; x < VW; x++) {
      const e = y0 + Math.sin(x * 0.04 + t * 0.6) * 3;
      if (y < e) { if (((x * 3 + y * 5) & 15) < (y - 96) / 3) fb.px(x, y, WET + 2); } else fb.px(x, y, y - e < 1 ? SEA + 6 : Math.sin(x * 0.1 + y - t) > 0.8 ? SEA + 3 : SEA + 1);
    }
    app_sprite(this.app, y0);
    for (let k = 0; k <= this.p; k++) para(ui, this.pages[k], 60, 26 + k * 25, 264, k === this.p ? C.hi : C.dim);
    if (this.t > 0.4 && this.t % 1 < 0.6) key(ui, this.app.keys.act, VW - 26, VH - 16);
  }
}
const app_sprite = (app: App, y: number) => app.r.sprite(hero('u', 0, true), 192, y - 4);

export class HelpScreen implements Screen {
  app: App;
  constructor(app: App) {
    this.app = app;
  }
  update() {
    const i = this.app.input;
    if (i.eat('back') || i.eat('pause') || i.eat('act') || i.clicked) {
      i.clicked = false;
      this.app.pop(this);
    }
  }
  draw() {
    const u = this.app.r.ui, k = this.app.keys;
    veil(u, 11);
    panel(u, 22, 20, 340, 176, 'Commandes');
    const rows: [string, string][] = [
      [k.move, 'Marcher (ou flèches, ou stick)'], [k.act, 'Parler, ramasser, valider (Espace, Entrée)'], [k.tool, 'Utiliser l’outil (J, clic gauche)'], [k.alt, 'Déposer du sable (K, clic droit)'],
      ['1–4', 'Choisir un outil (R, F, molette)'], [k.bag, 'Hotte'], [k.map, 'Carte'], [k.log, 'Carnet : objectifs, almanach, collections'], ['Échap', 'Pause'],
    ];
    rows.forEach(([a, b], n) => text(u, b, Math.max(84, key(u, a, 36, 32 + n * 13)), 33 + n * 13, C.txt));
    para(u, 'La mer descend, s’arrête, remonte. L’eau suit le relief : creuse une tranchée vers plus bas, une mare se vide ; dresse une digue, elle attend.', 36, 154, 312, C.sea);
  }
}

export class SettingsScreen implements Screen {
  app: App;
  list = new List(82, 52, 220, 7, 16);
  constructor(app: App) {
    this.app = app;
  }
  update() {
    const { app } = this, s = app.settings, i = app.input;
    if (i.eat('back') || i.eat('pause')) {
      app.saves.saveSettings(s);
      return app.pop(this);
    }
    let k = this.list.update(app, 7), d = 1;
    if (i.hit('left')) { k = this.list.sel; d = -1; }
    if (i.hit('right')) k = this.list.sel;
    if (k < 0) return;
    const vol = (v: number) => (d > 0 && v >= 1 && !i.hit('right') ? 0 : Math.max(0, Math.min(1, Math.round((v + d * 0.1) * 10) / 10)));
    if (k === 0) s.music = vol(s.music);
    else if (k === 1) s.sfx = vol(s.sfx);
    else if (k === 2) s.mute = !s.mute;
    else if (k === 3) s.tide = (s.tide + d + 3) % 3;
    else if (k === 4) s.shake = !s.shake;
    else if (k === 5) s.scale = s.scale === 'net' ? 'plein' : 'net';
    else Object.assign(s, DEFAULTS);
    app.onSettings();
    app.saves.saveSettings(s);
    app.sound.sfx('ok');
  }
  draw() {
    const { app } = this, s = app.settings, u = app.r.ui;
    veil(u, 10);
    panel(u, 72, 38, 240, 136, 'Réglages');
    this.list.draw(u, [
      { label: 'Musique' }, { label: 'Effets et ambiance' }, { label: 'Muet', right: s.mute ? 'oui' : 'non' }, { label: 'Rythme de la marée', right: ['normal', 'doux (+35 %)', 'très doux (+80 %)'][s.tide] },
      { label: 'Secousses de l’écran', right: s.shake ? 'oui' : 'non' }, { label: 'Affichage', right: s.scale === 'net' ? 'pixels entiers' : 'plein cadre' }, { label: 'Valeurs d’origine' },
    ]);
    bar(u, 214, 57, 80, 5, s.music, YELLOW + 4);
    bar(u, 214, 73, 80, 5, s.sfx, YELLOW + 4);
    tip(u, [['< >', 'régler'], ['Échap', 'retour']], 182);
  }
}
