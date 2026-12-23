import type { App, Screen } from '../game/engine.ts';
import type { Play } from '../game/play.ts';
import { Play as PlayScreen } from '../game/play.ts';
import { VW, VH } from '../gfx/renderer.ts';
import { C, List, panel, para, tip, veil, key, type Row } from './kit.ts';
import { text, textC, textR, textWidth, bigText, LINE } from '../gfx/font.ts';
import { icon } from '../gfx/icons.ts';
import { bell } from '../gfx/props.ts';
import { INK, SEA, YELLOW, RUST, SAND, GLOW, ROCK, KELP, BASALT, YS, GRASS, MUD } from '../gfx/palette.ts';
import { ITEMS, RECIPES, SPECIES, TOOLS, UPGRADES } from '../data/items.ts';
import { BOTTLES, RELICS } from '../data/relics.ts';
import { BELLS, RHYME, RHYME_LINES } from '../data/bells.ts';
import { QUESTS } from '../data/quests.ts';
import { TIDES, coef } from '../data/tides.ts';
import { capacity, give, hasAll, nextCycle, sellPrice, speciesCount, takeAll, total, trusted, EVACUATE } from '../game/state.ts';
import { isDone, progress } from '../game/talk.ts';
import { H, W } from '../world/terrain.ts';
import { REFUGES, Z, ZONE_NAMES } from '../world/mapgen.ts';
import { ENDINGS } from '../data/endings.ts';
import { openTitle, SettingsScreen, HelpScreen } from './title.ts';
import { Choice, NAMES } from './dialog.ts';

const ico = (app: App) => (id: string, x: number, y: number) => app.r.ui.blit(icon(id), x, y);
const closing = (app: App, ...extra: ('bag' | 'map' | 'log')[]) => app.input.eat('back') || app.input.eat('pause') || extra.some((e) => app.input.eat(e));

// ------------------------------------------------------------------ Pause
class Pause implements Screen {
  g: Play;
  list = new List(132, 62, 120, 7, 15);
  constructor(g: Play) {
    this.g = g;
  }
  update() {
    const { app } = this.g;
    if (closing(app)) return app.pop(this);
    const k = this.list.update(app, 6);
    if (k < 0) return;
    app.sound.sfx('ok');
    if (k === 0) app.pop(this);
    else if (k === 1) openJournal(this.g);
    else if (k === 2) openMap(this.g);
    else if (k === 3) app.push(new HelpScreen(app));
    else if (k === 4) app.push(new SettingsScreen(app));
    else {
      this.g.snapshot();
      if (this.g.mode === 'bourg') app.save();
      app.fade(() => openTitle(app));
    }
  }
  draw() {
    const u = this.g.r.ui;
    veil(u, 8);
    panel(u, 122, 46, 140, 114, 'Pause');
    this.list.draw(u, ['Reprendre', 'Carnet', 'Carte', 'Commandes', 'Réglages', 'Sauvegarder et quitter'].map((label) => ({ label })));
    if (this.g.mode === 'mer' && !this.g.final) u.rect(74, 164, 236, 17, INK), textC(u, 'La marée est suspendue. Ta sortie est sauvegardée.', VW / 2, 168, C.txt, INK);
  }
}
export const openPause = (g: Play) => g.app.push(new Pause(g));

// ------------------------------------------------------------------ Hotte
class Bag implements Screen {
  g: Play;
  list: List;
  constructor(g: Play) {
    this.g = g;
    this.list = new List(34, 44, 146, 9, 14);
  }
  private get src() {
    return this.g.mode === 'mer' ? this.g.basket : this.g.S.store;
  }
  update() {
    const { app } = this.g;
    if (closing(app, 'bag')) return app.pop(this);
    const ids = Object.keys(this.src), k = this.list.update(app, ids.length);
    if (k >= 0 && this.g.mode === 'mer') {
      give(this.src, ids[k], -1);
      app.sound.sfx('sable');
    }
  }
  draw() {
    const { g } = this, u = g.r.ui, S = g.S, mer = g.mode === 'mer', ids = Object.keys(this.src);
    veil(u, 8);
    panel(u, 24, 28, 336, 156, mer ? `Hotte  ${total(this.src)}/${capacity(S)}` : 'Réserve du village');
    if (!ids.length) text(u, mer ? 'Vide. Le sable, lui, est plein.' : 'Rien en réserve.', 40, 50, C.dim);
    this.list.draw(u, ids.map((id) => ({ label: ITEMS[id].name, right: '×' + this.src[id], icon: id })), ico(g.app));
    u.rect(188, 38, 1, 136, INK + 3);
    const id = ids[this.list.sel];
    let y = 44;
    if (id) {
      text(u, ITEMS[id].name, 198, y, C.gold);
      y = para(u, ITEMS[id].desc, 198, y + 13, 150);
      text(u, `Valeur : ${ITEMS[id].price} sols`, 198, y + 2, C.dim);
    }
    text(u, 'Équipement', 198, 112, C.sea);
    const eq = [...S.tools, ...S.ups.filter((k) => k !== 'conque2' && k !== 'filet2' && !S.tools.includes(k)).map((k) => UPGRADES.find((q) => q.id === k)?.icon ?? 'reveil')];
    eq.forEach((k, i) => u.blit(icon(k), 197 + (i % 11) * 14, 124 + Math.floor(i / 11) * 14));
    text(u, `${S.sols} sols`, 198, 164, C.gold);
    tip(u, mer ? [[g.app.keys.act, 'jeter une prise'], [g.app.keys.bag, 'fermer']] : [[g.app.keys.bag, 'fermer']], 190);
  }
}
export const openBag = (g: Play) => g.app.push(new Bag(g));

// ------------------------------------------------------------------ Carnet
const TABS = ['Objectifs', 'Almanach', 'Reliques', 'Bestiaire', 'Journal de Yann', 'Cloches'];
class Journal implements Screen {
  g: Play;
  tab: number;
  sel = 0;
  list = new List(24, 48, 150, 9, 14);
  constructor(g: Play, tab = 0) {
    this.g = g;
    this.tab = tab;
    if (tab === 1) this.sel = g.S.day - 1;
  }
  private setTab(k: number) {
    this.tab = (k + TABS.length) % TABS.length;
    this.sel = this.tab === 1 ? this.g.S.day - 1 : 0;
    this.list = new List(24, 48, 150, 9, 14);
    this.g.app.sound.sfx('bouge');
  }
  private grid(): [number, number] | null {
    return this.tab === 1 ? [28, 14] : this.tab === 2 ? [30, 10] : this.tab === 3 ? [SPECIES.length, 8] : null;
  }
  private cell(k: number): [number, number, number, number] {
    if (this.tab === 1) return [27 + (k % 14) * 24, 52 + Math.floor(k / 14) * 44, 22, 40];
    if (this.tab === 2) return [26 + (k % 10) * 17, 52 + Math.floor(k / 10) * 19, 16, 17];
    return [26 + (k % 8) * 19, 52 + Math.floor(k / 8) * 20, 18, 18];
  }
  update() {
    const { app } = this.g, i = app.input;
    if (closing(app, 'log')) return app.pop(this);
    if (i.clicked && i.my >= 24 && i.my < 38) {
      const k = this.tabX().findIndex(([a, b]) => i.mx >= a && i.mx < b);
      if (k >= 0) return this.setTab(k);
    }
    if (i.hit('next')) return this.setTab(this.tab + 1);
    if (i.hit('prev')) return this.setTab(this.tab - 1);
    const gr = this.grid();
    if (gr) {
      const [n, w] = gr, o = this.sel;
      if (i.hit('left')) this.sel--;
      if (i.hit('right')) this.sel++;
      if (i.hit('up')) this.sel -= w;
      if (i.hit('down')) this.sel += w;
      this.sel = this.sel < 0 || this.sel >= n ? o : this.sel;
      if (i.mouseMoved || i.clicked) for (let k = 0; k < n; k++) {
        const [x, y, cw, ch] = this.cell(k);
        if (i.mx >= x && i.mx < x + cw && i.my >= y && i.my < y + ch) this.sel = k;
      }
      if (this.sel !== o) app.sound.sfx('bouge');
    } else {
      if (i.hit('left')) return this.setTab(this.tab - 1);
      if (i.hit('right')) return this.setTab(this.tab + 1);
      this.list.update(app, this.rows().length);
    }
  }
  private tabX(): [number, number][] {
    let x = 18;
    return TABS.map((t) => {
      const w = textWidth(t) + 10, r: [number, number] = [x, x + w];
      x += w + 2;
      return r;
    });
  }
  private quests() {
    const s = this.g.S;
    return [...QUESTS.filter((q) => s.quests[q.id] === 'active'), ...QUESTS.filter((q) => s.quests[q.id] === 'done')];
  }
  private rows(): Row[] {
    const s = this.g.S;
    if (this.tab === 0) return this.quests().map((q) => ({ label: q.title, off: s.quests[q.id] === 'done', right: s.quests[q.id] === 'done' ? '✓' : isDone(s, q) ? '!' : '' }));
    if (this.tab === 4) return BOTTLES.map((_, k) => ({ label: s.bottles.includes(k) ? `Page ${k + 1}` : '· · ·', off: !s.bottles.includes(k) }));
    return BELLS.map((b) => ({ label: s.bells.includes(b.id) ? b.name : '? ? ?', off: !s.bells.includes(b.id) }));
  }
  draw() {
    const { g } = this, u = g.r.ui, s = g.S;
    veil(u, 9);
    panel(u, 12, 36, 360, 156);
    this.tabX().forEach(([a, b], k) => {
      const on = k === this.tab;
      u.rect(a, on ? 23 : 25, b - a, on ? 15 : 12, INK);
      u.rect(a + 1, on ? 24 : 26, b - a - 2, on ? 14 : 11, on ? INK + 1 : INK);
      if (on) u.rect(a + 1, 24, b - a - 2, 1, YELLOW + 5);
      text(u, TABS[k], a + 5, 27, on ? C.gold : C.dim);
    });
    if (this.tab === 0) this.drawQuests();
    else if (this.tab === 1) this.drawAlmanac();
    else if (this.tab === 2 || this.tab === 3) this.drawGrid();
    else if (this.tab === 4) {
      this.list.draw(u, this.rows());
      u.rect(182, 46, 1, 138, INK + 3);
      const k = this.list.sel;
      if (s.bottles.includes(k)) para(u, BOTTLES[k].text, 192, 52, 168, C.hi);
      else para(u, 'Une page manque. La conque entend aussi le verre.', 192, 52, 168, C.dim);
    } else {
      this.list.draw(u, this.rows());
      u.rect(182, 46, 1, 138, INK + 3);
      const k = this.list.sel, own = s.bells.includes(BELLS[k].id);
      if (own) {
        u.blit(bell(k), 192, 50);
        para(u, BELLS[k].text, 218, 54, 144, C.hi);
      } else para(u, 'Pas encore retrouvée.', 192, 54, 168, C.dim);
      text(u, 'La comptine', 192, 96, C.sea);
      const known = (n: number) => s.flags.comptine3 || (n < 2 && s.flags.comptine1) || (n < 3 && s.flags.comptine2);
      RHYME.forEach((_, n) => text(u, known(n) ? RHYME_LINES[n] : '…', 192, 109 + n * LINE, known(n) ? C.txt : C.dim));
      text(u, `Confiance du village : ${trusted(s)} (il en faut ${EVACUATE})`, 192, 170, C.gold);
    }
    tip(u, [[`F`, 'onglet précédent'], [g.app.keys.next, 'suivant'], [g.app.keys.log, 'fermer']], 198);
  }
  private drawQuests() {
    const { g } = this, u = g.r.ui, s = g.S, qs = this.quests();
    this.list.draw(u, this.rows());
    u.rect(182, 46, 1, 138, INK + 3);
    const q = qs[this.list.sel];
    if (!q) return void para(u, 'Aucun objectif pour l’instant. Parle aux habitants de Port-Sourd : un « ! » signale une demande.', 192, 52, 168);
    text(u, q.title, 192, 52, C.gold);
    let y = para(u, q.goal, 192, 66, 168, C.hi);
    const pr = progress(s, q);
    if (s.quests[q.id] === 'active' && pr) y = para(u, pr, 192, y + 3, 168, C.sea);
    if (s.quests[q.id] === 'done') text(u, 'Accomplie', 192, y + 3, C.dim);
    text(u, 'Pour ' + NAMES[q.npc].split(',')[0], 192, 172, C.dim);
  }
  private drawAlmanac() {
    const { g } = this, u = g.r.ui, s = g.S;
    TIDES.forEach((d, k) => {
      const [x, y, w, h] = this.cell(k), on = k === this.sel, past = k + 1 < s.day, now = k + 1 === s.day;
      u.rect(x, y, w, h, now ? INK + 3 : INK);
      const f = k === 27 ? h - 12 : Math.round(((coef(d.low) - 20) / 100) * (h - 14));
      u.rect(x + 2, y + 11, w - 4, h - 13, SEA + (past ? 1 : 2));
      u.rect(x + 2, y + 11, w - 4, f, past ? INK + 3 : SAND + 4);
      u.rect(x + 2, y + 11 + f, w - 4, 1, SEA + 6);
      textC(u, String(k + 1), x + w / 2 + 1, y + 1, now ? C.gold : past ? C.dim : C.txt);
      if (on) u.frame(x - 1, y - 1, w + 2, h + 2, YELLOW + 5);
    });
    const d = TIDES[this.sel], sky = { clair: 'Temps clair', brume: 'Brume', pluie: 'Pluie', nuit: 'Marée de nuit', orage: 'Orage', dore: 'Lumière dorée', phospho: 'Nuit phosphorescente' }[d.weather];
    text(u, `Marée ${this.sel + 1} — ${d.title}`, 27, 144, C.gold);
    textR(u, this.sel === 27 ? 'Coefficient illisible' : `Coefficient ${coef(d.low)} · ${sky}`, 362, 144, C.sea);
    para(u, d.note, 27, 157, 334, C.txt);
    // Moteur de décision : ce que cette marée découvre.
    const lim: [number, string][] = [[-50, 'la Grève'], [-100, 'le Gois et les Bouchots'], [-165, 'les Laminaires'], [-178, 'le Cimetière'], [-210, 'les Orgues'], [-262, 'Ys'], [-390, 'le Gosier']];
    const far = lim.filter(([l]) => d.low <= l).pop();
    if (far) text(u, `Découvre jusqu’à : ${far[1]}`, 27, 174, C.dim);
  }
  private drawGrid() {
    const { g } = this, u = g.r.ui, s = g.S, rel = this.tab === 2;
    const n = rel ? 30 : SPECIES.length;
    for (let k = 0; k < n; k++) {
      const [x, y, w, h] = this.cell(k), own = rel ? s.relics.includes(k) : !!s.species[SPECIES[k].id];
      u.rect(x, y, w, h, k === this.sel ? INK + 3 : INK);
      const ic = icon(rel ? 'relique' + k : SPECIES[k].id);
      if (own) u.blit(ic, x + ((w - 12) >> 1), y + ((h - 12) >> 1));
      else for (let j = 0; j < ic.h; j++) for (let i = 0; i < ic.w; i++) if (ic.d[j * ic.w + i] !== 255) u.px(x + ((w - 12) >> 1) + i, y + ((h - 12) >> 1) + j, INK + 2);
      if (k === this.sel) u.frame(x - 1, y - 1, w + 2, h + 2, YELLOW + 5);
    }
    text(u, rel ? `Reliques ${s.relics.length}/30` : `Espèces ${speciesCount(s)}/${n}`, 26, 122, C.sea);
    if (rel) para(u, 'Enfouies, au fond des mares ou dans les cales. La conque répond aux reliques.', 26, 136, 160, C.dim);
    else para(u, 'Pépin tient les comptes. Chaque bête a sa zone, son heure et sa façon de t’échapper.', 26, 136, 160, C.dim);
    u.rect(202, 46, 1, 138, INK + 3);
    const k = this.sel;
    if (rel) {
      if (s.relics.includes(k)) {
        text(u, RELICS[k].name, 212, 52, C.gold);
        para(u, RELICS[k].text, 212, 67, 150, C.hi);
      } else {
        text(u, '? ? ?', 212, 52, C.dim);
        para(u, 'Quelque part : ' + zoneName(RELICS[k].x, RELICS[k].y) + '.\n' + { sol: 'Posée sur le sol.', enfoui: 'Enfouie : conque, puis pelle.', mare: 'Au fond d’une mare.', coffre: 'Dans un coffre.' }[RELICS[k].how], 212, 67, 150, C.txt);
      }
    } else {
      const sp = SPECIES[k], own = s.species[sp.id];
      text(u, own ? sp.name : '? ? ?', 212, 52, own ? C.gold : C.dim);
      let y = 67;
      if (own) y = para(u, sp.desc, 212, y, 150, C.hi) + 3;
      y = para(u, sp.where + '.', 212, y, 150, C.txt);
      if (own) text(u, `${sp.price} sols · observée ${own} fois`, 212, y + 3, C.dim);
    }
  }
}
function zoneName(x: number, y: number) {
  const z = y < 62 && x < 92 ? 1 : y < 97 ? (x > 91 ? 2 : 3) : y < 146 ? (x < 84 ? 4 : 5) : y < 173 ? 6 : y < 209 ? 7 : 8;
  return ZONE_NAMES[z];
}
export const openJournal = (g: Play, tab = 0) => g.app.push(new Journal(g, tab));
const openRelicsTab = (g: Play) => openJournal(g, 2);
export const openRelics = (g: Play, _back: () => void) => openRelicsTab(g);

// ------------------------------------------------------------------ Carte
class MapScreen implements Screen {
  g: Play;
  private img: Uint8Array | null = null;
  constructor(g: Play) {
    this.g = g;
  }
  update() {
    if (closing(this.g.app, 'map') || this.g.app.input.eat('act')) this.g.app.pop(this);
  }
  private bake() {
    // Une case = un pixel, la carte est couchée : le sud à droite.
    const { t, w } = this.g, d = new Uint8Array(H * W), S = this.g.S;
    const col = [SAND + 5, MUD + 4, ROCK + 5, ROCK + 3, GRASS + 4, ROCK + 6, KELP + 3, BASALT + 3, 92, YS + 4, 20, SAND + 4, GRASS + 3, BASALT + 1];
    const props = new Map(w.props.map((p) => [p.y * W + p.x, p.kind]));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, seen = y < 29 || S.seen[(y >> 2) * (W / 4) + (x >> 2)] === '1';
      let c = col[t.mat[i]];
      const slope = t.h[i + 1] - t.h[i];
      if (slope > 3) c = Math.min(c + 1, c | 7);
      if (props.get(i) === 'laminaire') c = KELP + 5;
      if (props.get(i) === 'rocher') c = ROCK + 2;
      if (t.wall[i]) c = [0, 90, YS + 7, BASALT + 5, ROCK + 1, KELP + 6, YS + 2][t.wall[i]];
      else if (t.zone[i] === Z.LARGE || t.sill[i] - t.h[i] > 4) c = SEA + 3;
      d[x * H + y] = seen ? c : (x + y) % 4 === 0 ? INK + 2 : INK + 1;
    }
    this.img = d;
  }
  draw() {
    const { g } = this, u = g.r.ui, ox = 60, oy = 24;
    if (!this.img) this.bake();
    veil(u, 10);
    panel(u, ox - 6, oy - 6, H + 12, W + 12, 'Carte de l’estran');
    for (let y = 0; y < W; y++) for (let x = 0; x < H; x++) u.px(ox + x, oy + y, this.img![y * H + x]);
    // Limite de la basse mer du jour
    if (!g.final) for (let y = 20; y < 140; y++) for (let x = 60; x < H - 1; x++) {
      const a = g.t.h[x * W + y] > g.day.low, b = g.t.h[(x + 1) * W + y] > g.day.low;
      if (a && !b && (y & 1) && !g.t.wall[x * W + y]) u.px(ox + x, oy + y, SEA + 7);
    }
    const dot = (x: number, y: number, c: number, s = 1) => {
      u.rect(ox + y - s, oy + x - s, s * 2 + 1, s * 2 + 1, INK);
      u.rect(ox + y - s + 1, oy + x - s + 1, s * 2 - 1, s * 2 - 1, c);
    };
    REFUGES.forEach((r, n) => (g.S.refuges[n] || g.S.seen[(r.y >> 2) * (W / 4) + (r.x >> 2)] === '1') && dot(r.x, r.y, g.S.refuges[n] ? YELLOW + 6 : RUST + 4, 2));
    if (g.pump) dot(g.pump.x >> 4, g.pump.y >> 4, KELP + 6, 1);
    if (g.time % 0.8 < 0.5) dot(g.p.x >> 4, g.p.y >> 4, RUST + 7, 2);
    u.rect(6, 30, 46, 74, INK);
    text(u, '< nord', 10, 34, C.gold);
    u.rect(10, 50, 4, 4, YELLOW + 6);
    text(u, 'refuge', 17, 47, C.txt);
    u.rect(10, 62, 4, 4, RUST + 7);
    text(u, 'toi', 17, 59, C.txt);
    u.rect(10, 74, 4, 1, SEA + 7);
    text(u, 'basse', 17, 71, C.txt);
    text(u, 'mer', 17, 81, C.txt);
    textR(u, 'Village', ox + 26, oy + 6, C.hi, INK);
    tip(u, [[g.app.keys.map, 'fermer']], 200);
  }
}
export const openMap = (g: Play) => g.app.push(new MapScreen(g));

// ------------------------------------------------------------------ Commerce
abstract class Shop implements Screen {
  g: Play;
  back: () => void;
  list = new List(30, 46, 158, 9, 14);
  constructor(g: Play, back: () => void) {
    this.g = g;
    this.back = back;
  }
  abstract title: string;
  abstract rows(): Row[];
  abstract pick(k: number): void;
  abstract detail(k: number, x: number, y: number, w: number): void;
  verb = 'choisir';
  update() {
    const { app } = this.g;
    if (closing(app)) {
      app.pop(this);
      return this.back();
    }
    const r = this.rows(), k = this.list.update(app, r.length);
    if (k >= 0) {
      if (r[k].off) app.sound.sfx('non');
      else this.pick(k);
    }
  }
  draw() {
    const u = this.g.r.ui, r = this.rows();
    veil(u, 8);
    panel(u, 20, 30, 344, 154, this.title);
    this.list.draw(u, r, ico(this.g.app));
    u.rect(196, 40, 1, 134, INK + 3);
    if (r.length) this.detail(Math.min(this.list.sel, r.length - 1), 206, 48, 148);
    else para(u, 'Rien pour l’instant.', 32, 50, 150, C.dim);
    text(u, `${this.g.S.sols} sols`, 206, 168, C.gold);
    tip(u, [[this.g.app.keys.act, this.verb], ['Échap', 'retour']], 192);
  }
}
class Sell extends Shop {
  title = 'Vendre à l’auberge';
  verb = 'vendre';
  market = TIDES[this.g.S.day - 1].event === 'marche';
  private ids() {
    return Object.keys(this.g.S.store).filter((k) => !ITEMS[k].mat);
  }
  /** Ce que réclament les quêtes en cours. */
  private kept(id: string) {
    return QUESTS.filter((q) => this.g.S.quests[q.id] === 'active').reduce((a, q) => Math.max(a, q.need?.[id] ?? 0), 0);
  }
  rows(): Row[] {
    const S = this.g.S, r: Row[] = this.ids().map((k) => ({ label: ITEMS[k].name + ' ×' + S.store[k], right: `${sellPrice(S, k, this.market)}`, icon: k }));
    const all = this.ids().reduce((a, k) => a + Math.max(0, S.store[k] - this.kept(k)) * sellPrice(S, k, this.market), 0);
    return r.length ? [{ label: 'Tout vendre (sauf quêtes)', right: `${all}`, off: !all, color: C.gold }, ...r] : [];
  }
  private sell(k: string, n: number) {
    const S = this.g.S, v = sellPrice(S, k, this.market) * n;
    give(S.store, k, -n);
    S.sols += v;
    S.stats.earned += v;
  }
  pick(k: number) {
    if (k === 0) for (const id of this.ids()) this.sell(id, Math.max(0, this.g.S.store[id] - this.kept(id)));
    else this.sell(this.ids()[k - 1], 1);
    this.g.app.sound.sfx('sous');
    this.g.app.save();
  }
  detail(k: number, x: number, y: number, w: number) {
    const u = this.g.r.ui;
    if (this.market) y = para(u, 'Jour de marché : tout se vend moitié plus cher !', x, y, w, C.sea) + 4;
    if (k === 0) return void para(u, 'Corentine pèse, note, paie comptant. Elle met de côté ce que tes objectifs réclament. Garde de quoi cuisiner !', x, y, w);
    const id = this.ids()[k - 1];
    text(u, ITEMS[id].name, x, y, C.gold);
    y = para(u, ITEMS[id].desc, x, y + 13, w) + 4;
    const use = RECIPES.filter((r) => r.needs[id]).map((r) => r.name);
    if (use.length) para(u, 'Entre dans : ' + use.join(', '), x, y, w, C.dim);
  }
}
export const openSell = (g: Play, back: () => void) => g.app.push(new Sell(g, back));

class Kitchen extends Shop {
  title = 'La marmite de Corentine';
  verb = 'manger';
  private known() {
    return RECIPES.filter((r) => this.g.S.day >= r.from);
  }
  rows(): Row[] {
    return this.known().map((r) => ({ label: r.name, off: !hasAll(this.g.S.store, r.needs) || !!this.g.S.meal }));
  }
  pick(k: number) {
    const r = this.known()[k], { S, app } = this.g;
    takeAll(S.store, r.needs);
    S.meal = r.id;
    app.sound.sfx('quete');
    app.save();
    app.pop(this);
    this.g.say([{ who: 'corentine', text: `${r.name}. Mange pendant que c’est chaud.` }, { text: r.desc }], this.back);
  }
  detail(k: number, x: number, y: number, w: number) {
    const r = this.known()[k], u = this.g.r.ui, st = this.g.S.store;
    text(u, r.name, x, y, C.gold);
    y = para(u, r.desc, x, y + 13, w, C.hi) + 5;
    for (const [id, n] of Object.entries(r.needs)) {
      u.blit(icon(id), x, y - 2);
      text(u, `${ITEMS[id].name}  ${Math.min(st[id] ?? 0, n)}/${n}`, x + 15, y, (st[id] ?? 0) >= n ? C.txt : C.bad);
      y += 14;
    }
    if (this.g.S.meal) para(u, 'Un seul repas par marée.', x, y + 2, w, C.dim);
  }
}
export const openKitchen = (g: Play, back: () => void) => g.app.push(new Kitchen(g, back));

class Forge extends Shop {
  title = 'L’atelier de Bran';
  verb = 'commander';
  private stock() {
    const S = this.g.S;
    return UPGRADES.filter((q) => S.day >= q.from && !S.ups.includes(q.id) && (!q.needs || S.ups.includes(q.needs) || S.tools.includes(q.needs)));
  }
  rows(): Row[] {
    const S = this.g.S;
    return this.stock().map((q) => ({ label: q.name, right: String(q.sols), icon: q.icon, off: S.sols < q.sols || !hasAll(S.store, q.mats) }));
  }
  pick(k: number) {
    const q = this.stock()[k], { S, app } = this.g;
    S.sols -= q.sols;
    takeAll(S.store, q.mats);
    S.ups.push(q.id);
    app.sound.sfx('marteau');
    app.sound.sfx('quete');
    app.save();
    this.g.toast(`${q.name} : c’est à toi.`);
  }
  detail(k: number, x: number, y: number, w: number) {
    const q = this.stock()[k], u = this.g.r.ui, S = this.g.S;
    text(u, q.name, x, y, C.gold);
    y = para(u, q.desc, x, y + 13, w, C.hi) + 5;
    text(u, `${q.sols} sols`, x, y, S.sols >= q.sols ? C.txt : C.bad);
    y += 14;
    for (const [id, n] of Object.entries(q.mats)) {
      u.blit(icon(id), x, y - 2);
      text(u, `${ITEMS[id].name}  ${Math.min(S.store[id] ?? 0, n)}/${n}`, x + 15, y, (S.store[id] ?? 0) >= n ? C.txt : C.bad);
      y += 14;
    }
  }
}
export const openShop = (g: Play, back: () => void) => g.app.push(new Forge(g, back));

// ------------------------------------------------------------------ Bilan
export interface Recap { why: 'cale' | 'refuge' | 'temps' | 'evanouie'; haul: Record<string, number>; lost: Record<string, number>; finds: string[]; sols: number; day: number; slept: boolean }
class RecapScreen implements Screen {
  opaque = true;
  app: App;
  d: Recap;
  t = 0;
  constructor(app: App, d: Recap) {
    this.app = app;
    this.d = d;
    app.sound.music('');
    app.sound.ambience(0.25, 0, 0.3);
  }
  update(dt: number) {
    const a = Math.floor(this.t * 6);
    this.t += dt;
    if (Math.floor(this.t * 6) !== a && a < Object.keys(this.d.haul).length) this.app.sound.sfx('prise', 0.5, 0.9 + a * 0.04);
    if (this.t > 0.6 && (this.app.input.eat('act') || this.app.input.clicked)) {
      this.app.input.clicked = false;
      this.app.sound.sfx('reveil');
      this.app.fade(() => startDay(this.app));
    }
  }
  draw() {
    const { app, d } = this, u = app.r.ui;
    nightSky(app);
    panel(u, 42, 30, 300, 146, d.slept ? 'Marée passée' : `Marée ${d.day} — retour`);
    const why = d.slept ? 'Tu as dormi. La mer est venue, repartie, sans toi.' : { cale: 'Tu remontes la cale, les bottes pleines de sable.', refuge: 'Josse te ramène en barque. Il ne dit rien. C’est agréable.', temps: 'La mer a tout repris. Tu rentres par la digue.', evanouie: 'Le froid a gagné. Josse t’a repêchée. La moitié de ta hotte est restée au fond.' }[d.why];
    para(u, why, 56, 44, 272, d.why === 'evanouie' ? C.bad : C.hi);
    const ids = Object.keys(d.haul), n = Math.floor(this.t * 6);
    ids.slice(0, 18).forEach((id, k) => {
      if (k > n) return;
      const x = 56 + (k % 6) * 46, y = 70 + Math.floor(k / 6) * 16;
      u.blit(icon(id), x, y);
      text(u, '×' + d.haul[id], x + 15, y + 3, C.txt);
    });
    if (!ids.length && !d.slept) text(u, 'Ta hotte est vide.', 56, 72, C.dim);
    d.finds.slice(-4).forEach((f, k) => text(u, '• ' + f, 56, 122 + k * 11, C.gold));
    if (d.sols) textR(u, `+${d.sols} sols trouvés`, 330, 122, C.gold);
    if (this.t > 0.6 && this.t % 1 < 0.7) key(u, app.keys.act, 322, 160);
    textC(u, 'Partie sauvegardée', VW / 2, 186, C.txt, INK);
  }
}
export function nightSky(app: App) {
  const { fb, mood } = app.r;
  mood.amb = 1;
  mood.tint = [1, 1, 1];
  fb.clear(INK);
  for (let y = 0; y < VH; y++) fb.dither(0, y, VW, 1, y < 150 ? INK + 1 : SEA + 1, Math.min(14, y / 11));
  for (let k = 0; k < 70; k++) if ((k * 7 + Math.floor(app.time * 2)) % 23) fb.px((k * 97) % VW, (k * 53) % 130, k % 5 ? INK + 4 : INK + 7);
  const day = app.state?.day ?? 1, a = ((day - 1) / 28) * Math.PI * 2;
  fb.ball(320, 34, 14, 14, INK, 6, 7);
  fb.ball(320 + Math.cos(a) * 26, 34 - Math.sin(a) * 3, 15, 15, INK, 0, 1);
  for (let y = 150; y < VH; y += 3) for (let x = 0; x < VW; x += 5) if (Math.sin(x * 0.11 + y * 0.7 + app.time * 1.4) > 0.86) fb.rect(x, y, 4, 1, SEA + 4);
}
export const showRecap = (app: App, d: Recap) => app.replace(new RecapScreen(app, d));

/** Réveil au village. */
export function startDay(app: App) {
  const g = new PlayScreen(app, 'bourg');
  app.replace(g);
  app.save();
  const S = app.state, d = TIDES[S.day - 1];
  g.banner = { s: S.day === 28 ? 'Dernier jour' : `Jour ${S.day}`, sub: d.title, t: 0 };
  if (S.day === 28 && !S.flags.vu28) {
    S.flags.vu28 = 1;
    g.say([
      { text: 'Il n’y a pas un bruit. Pas une mouette. La mer n’est plus à l’horizon : elle est derrière.' },
      { who: 'gwenole', text: `Bran et les autres ont porté les cloches au Gosier cette nuit : ${S.bells.length} sur 5.${S.flags.battant ? ' La Sourde aussi.' : ''}` },
      { who: 'gwenole', text: 'Elle retient son souffle depuis quarante ans, Nolwenn. Aujourd’hui, elle expire. Descends. Ou monte dans la barque. Mais ne reste pas là.' },
    ]);
  } else if (S.day === 22 && !S.flags.vu22) {
    S.flags.vu22 = 1;
    g.say([{ text: 'Ce matin, tout le village est sur la cale. Au sud, au bout du sable, il y a un mur.' }, { who: 'aurelie', text: 'Ce n’est pas une falaise. Les falaises n’ont pas de créneaux.' }]);
  } else if (S.day === 15 && !S.flags.vu15) {
    S.flags.vu15 = 1;
    g.say([{ who: 'gwenole', text: 'La lune est pleine, et la mer aurait dû commencer à revenir. Elle ne revient pas. Elle continue.' }]);
  }
}

// ------------------------------------------------------------------ Fins
class Ending implements Screen {
  opaque = true;
  app: App;
  id: string;
  p = 0;
  t = 0;
  constructor(app: App, id: string) {
    this.app = app;
    this.id = id;
    const S = app.state;
    if (!S.endings.includes(id)) S.endings.push(id);
    app.save();
    app.sound.music(id === 'silence' ? 'orgues' : 'fin');
    app.sound.ambience(id === 'silence' ? 0.6 : 0.4, 0, 0.3);
  }
  update(dt: number) {
    this.t += dt;
    const E = ENDINGS[this.id], { input } = this.app;
    if (this.t < 0.5 || !(input.eat('act') || input.clicked)) return;
    input.clicked = false;
    this.app.sound.sfx('bouge');
    this.t = 0;
    if (++this.p <= E.pages.length + 1) return;
    this.p = E.pages.length + 1;
    const S = this.app.state;
    this.app.push(new Choice(this.app, 'Et maintenant ?', [
      { label: 'Nouvelle lunaison (outils et bestiaire gardés)', act: () => this.app.fade(() => { this.app.state = nextCycle(S); startDay(this.app); }) },
      { label: 'Revivre le dernier jour', act: () => this.app.fade(() => startDay(this.app)) },
      { label: 'Revenir au titre', act: () => this.app.fade(() => openTitle(this.app)) },
    ], undefined, false));
  }
  draw() {
    const { app } = this, u = app.r.ui, E = ENDINGS[this.id], S = app.state;
    E.scene(app, this.app.time);
    if (this.p === 0) {
      u.rect(0, 162, VW, 54, INK);
      u.dither(0, 158, VW, 4, INK, 8);
      bigText(u, E.title, VW / 2, 168, 3, YELLOW + 6, INK);
      textC(u, E.sub, VW / 2, 198, C.hi, INK);
    } else if (this.p <= E.pages.length) {
      panel(u, 34, 142, 316, 62);
      para(u, E.pages[this.p - 1], 48, 153, 290, C.hi);
    } else {
      panel(u, 74, 26, 236, 164, 'Port-Sourd, vingt-huit marées');
      const h = Math.floor(S.stats.time / 3600), m = Math.floor((S.stats.time % 3600) / 60);
      const rows: [string, string][] = [
        ['Fin obtenue', E.title], ['Fins découvertes', `${S.endings.length}/4`], ['Cloches', `${S.bells.length}/5`], ['Reliques', `${S.relics.length}/30`], ['Espèces', `${speciesCount(S)}/${SPECIES.length}`],
        ['Pages de Yann', `${S.bottles.length}/12`], ['Confiance', String(trusted(S))], ['Pelletées', String(S.stats.dug)], ['Mares vidées', String(S.stats.drained)], ['Repêchages', String(S.stats.faint)], ['Temps de jeu', `${h} h ${String(m).padStart(2, '0')}`],
      ];
      rows.forEach(([a, b], k) => {
        text(u, a, 90, 40 + k * 12, C.txt);
        textR(u, b, 296, 40 + k * 12, C.gold);
      });
      textC(u, 'Estran — merci d’avoir joué', VW / 2, 176, C.sea);
    }
    if (this.t > 0.5 && this.t % 1 < 0.6) key(u, app.keys.act, VW - 30, VH - 14);
  }
}
export const showEnding = (app: App, id: string) => app.replace(new Ending(app, id));
