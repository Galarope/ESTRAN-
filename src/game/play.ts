import type { App, Screen } from './engine.ts';
import type { Renderer } from '../gfx/renderer.ts';
import { VW, VH } from '../gfx/renderer.ts';
import { generateWorld, REFUGES, Z, ZONE_NAMES, type Prop, type World } from '../world/mapgen.ts';
import { H, SWIM, TILE, W, WALL, type Terrain } from '../world/terrain.ts';
import { levelAt, SLACK_END, TIDE_LEN, TIDES, type TideDay, type Weather } from '../data/tides.ts';
import { ITEMS, TOOLS, type ToolId } from '../data/items.ts';
import { RELICS } from '../data/relics.ts';
import { BELLS } from '../data/bells.ts';
import type { Line } from '../data/quests.ts';
import { capacity, EVACUATE, give, total, trusted, type State } from './state.ts';
import { Fx, drawWeather } from './fx.ts';
import { airMax, Player } from './player.ts';
import { spawnDaily, spawnFinale, spawnFixed } from './spawn.ts';
import type { Ent } from './ents/base.ts';
import { tx } from './ents/base.ts';
import { BellEnt, Npc, type Pump } from './ents/story.ts';
import { Gull } from './ents/creatures.ts';
import { Spot } from './ents/spot.ts';
import { prop, wallTile } from '../gfx/props.ts';
import { INK, SEA, YELLOW, GLOW } from '../gfx/palette.ts';
import { clamp, dist, smooth } from '../core/math.ts';
import { hash2 } from '../core/rng.ts';
import { Choice, Dialog } from '../ui/dialog.ts';
import { drawHud } from '../ui/hud.ts';
import { marker, talk } from './talk.ts';
import { openBag, openJournal, openMap, openPause, showEnding, showRecap } from '../ui/screens.ts';

let shared: World | null = null;
/** La carte est générée une fois ; chaque marée en efface les travaux. */
export function world(): World {
  return (shared ??= generateWorld());
}
const DOUX = [1, 1.35, 1.8];
export type EndReason = 'cale' | 'refuge' | 'temps' | 'evanouie';
export interface Toast { s: string; t: number }

export class Play implements Screen {
  opaque = true;
  app: App;
  mode: 'bourg' | 'mer';
  w: World;
  t: Terrain;
  p: Player;
  ents: Ent[] = [];
  fx = new Fx();
  time = 0;
  tool: ToolId = 'pelle';
  basket: Record<string, number> = {};
  taken = new Set<string>();
  finds: string[] = [];
  earned = 0;
  gates: number[] = [];
  tune: number[] = [];
  rung: number[] = [];
  pump: Pump | null = null;
  /** Avancement de la marée, 0..1. */
  tide = 0;
  day: TideDay;
  weather: Weather;
  toasts: Toast[] = [];
  banner = { s: '', sub: '', t: 9 };
  focus: Ent | null = null;
  zone = -1;
  slots = 0;
  danger = 0;
  private hints = new Set<string>();
  private rows: Prop[][] = Array.from({ length: H }, () => []);
  private kelp = new Uint8Array(W * H);
  private over = false;
  private saveT = 4;
  private erodeT = 0;
  private gullT = 24;
  private seaD = 1;
  private seaT = 0;
  /** L'eau est simulée à 20 Hz : assez pour l'œil, trois fois moins coûteux. */
  private waterT = 0;
  private flash = 0;
  private calmed = 0;
  private wave = 0;
  private cam = { x: 0, y: 0 };

  constructor(app: App, mode: 'bourg' | 'mer', refuge = -1) {
    this.app = app;
    this.mode = mode;
    this.day = TIDES[this.S.day - 1];
    this.weather = this.day.weather;
    this.w = world();
    this.t = this.w.t;
    for (const p of this.w.props) {
      this.rows[p.y].push(p);
      if (p.kind === 'laminaire') this.kelp[p.y * W + p.x] = 1;
    }
    for (const n of [1, 2, 3]) this.t.wall[this.gateIdx(n)] = WALL.GATE;
    this.t.resetWorks();
    this.t.fillAll(0);
    this.t.update(60, this.level());
    const m = this.w.marks, snap = mode === 'mer' ? this.S.snap : null;
    if (snap) {
      this.taken = new Set(snap.taken);
      this.basket = { ...snap.basket };
      this.finds = [...snap.finds];
      this.tide = snap.t;
      this.stretch = snap.k ?? 1;
    }
    this.p = mode === 'bourg' ? new Player(tx(m.home.x), tx(m.home.y) + 26) : refuge >= 0 ? new Player(tx(REFUGES[refuge].x), tx(REFUGES[refuge].y) + 6) : new Player(tx(m.cale.x), tx(m.cale.y) + 12);
    this.p.maxHeat = this.S.meal === 'godaille' ? 140 : this.S.meal === 'armoricaine' ? 125 : 100;
    this.p.heat = this.p.maxHeat;
    this.p.air = airMax(this.S.ups);
    if (this.S.ups.includes('sacs')) this.p.sand = 12;
    if (mode === 'mer') {
      if (this.final) spawnFinale(this);
      else {
        spawnFixed(this);
        spawnDaily(this);
      }
      if (snap) {
        this.p.x = snap.x;
        this.p.y = snap.y;
        this.p.heat = snap.heat;
        this.p.sand = snap.sand;
        snap.gates.forEach((n) => this.openGate(n));
        for (const [i, d] of snap.works) if (i >= 0 && i < W * H) this.t.h[i] = this.t.base[i] + d;
        this.t.dirty = true;
        // Rejoue la marée jusqu'à l'instant sauvegardé.
        for (let k = 0; k <= 40; k++) this.t.update(6, levelAt(this.day.low, (snap.t * k) / 40, this.weather === 'orage'));
        this.p.unstick(this);
      } else if (refuge >= 0 && !this.final) this.landAt(refuge);
      this.banner = { s: this.final ? 'Le Souffle' : this.day.title, sub: `Marée ${this.S.day}`, t: 0 };
      if (this.S.tools.includes('conque') && this.S.flags.outil) this.tool = 'conque';
      this.tool = 'pelle';
    } else {
      this.tide = 0;
      this.spawnVillage();
    }
    this.snapCam();
  }

  /** La barque attend que le refuge se découvre avant de débarquer. */
  private stretch = 1;
  private landAt(n: number) {
    const h = this.t.base[REFUGES[n].y * W + REFUGES[n].x];
    while (this.tide < 0.4 && this.level() > h - 3) this.tide += 0.004;
    // Le reste de la marée s'étire : une sortie depuis un refuge dure autant qu'une autre.
    this.stretch = Math.min(1.35, 1 / (1 - this.tide));
    for (let k = 0; k <= 40; k++) this.t.update(6, this.level((this.tide * k) / 40));
    this.p.unstick(this);
    this.toast('Josse te dépose dès que le refuge se découvre.');
  }

  get S(): State {
    return this.app.state;
  }
  get r(): Renderer {
    return this.app.r;
  }
  get final() {
    return this.S.day === 28;
  }
  /** Le casque permet de prendre au fond ce qu'on voit depuis le bord. */
  get canDive() {
    return this.S.tools.includes('casque') && this.p.air > 0;
  }
  get diving() {
    return this.S.tools.includes('casque') && this.p.air > 0 && this.p.depth > SWIM;
  }
  get length() {
    return TIDE_LEN * DOUX[this.app.settings.tide] * (this.S.meal === 'bouillon' ? 1.15 : 1) * this.stretch;
  }
  level(t = this.tide): number {
    if (this.final) return -400;
    return levelAt(this.day.low, t, this.weather === 'orage');
  }
  gateIdx(n: number) {
    const v = this.w.marks['vanne' + n];
    return v.y * W + v.x;
  }
  openGate(n: number) {
    if (this.gates.includes(n)) return;
    this.gates.push(n);
    this.t.wall[this.gateIdx(n)] = 0;
    this.t.dirty = true;
  }
  kelpAt(x: number, y: number) {
    return this.kelp[this.t.tileAt(x, y)] === 1;
  }

  private spawnVillage() {
    const m = this.w.marks;
    for (const who of ['gwenole', 'corentine', 'bran', 'aurelie', 'pepin', 'josse', 'anselme']) this.ents.push(new Npc(tx(m[who].x), tx(m[who].y), who));
    this.ents.push(new Spot(tx(m.home.x), tx(m.home.y) - 6, 'Ta maison', () => this.homeMenu()));
  }
  private homeMenu() {
    if (this.final) return this.say([{ text: 'Le lit est fait. Tu ne dormiras pas ici ce soir.' }]);
    if (this.S.day === 1) return this.say([{ text: 'Dormir ? Tu viens de te lever. Gwenolé t’attend au pied du phare.' }]);
    this.app.push(new Choice(this.app, 'Ta maison', [
      { label: 'Ressortir', act: () => {} },
      { label: 'Laisser passer cette marée (dormir)', act: () => this.endTide('cale', true) },
    ]));
  }

  // ---------------------------------------------------------------- Messages
  say(lines: Line[], after?: () => void) {
    this.app.push(new Dialog(this.app, lines, after));
  }
  talk(who: string) {
    talk(this, who);
  }
  marker(who: string) {
    return marker(this, who);
  }
  toast(s: string) {
    if (this.toasts.some((k) => k.s === s && k.t < 3)) return;
    this.toasts.push({ s, t: 0 });
    if (this.toasts.length > 3) this.toasts.shift();
  }
  hintOnce(id: string, s: string) {
    if (this.hints.has(id)) return;
    this.hints.add(id);
    this.toast(s);
  }
  shake(n: number) {
    if (this.app.settings.shake) this.fx.shake = Math.max(this.fx.shake, n);
  }

  // ---------------------------------------------------------------- Hotte
  basketTotal() {
    return total(this.basket);
  }
  get cap() {
    return capacity(this.S);
  }
  gain(item: string, n: number, x: number, y: number): boolean {
    if (this.basketTotal() + n > this.cap) {
      this.app.sound.sfx('non');
      this.toast('Ta hotte est pleine. Mets-la à l’abri dans un refuge, ou rentre.');
      return false;
    }
    give(this.basket, item, n);
    this.app.sound.sfx('prise');
    this.fx.pop(x, y, ITEMS[item].name + (this.basket[item] > 1 ? ` ×${this.basket[item]}` : ''));
    this.fx.burst(x, y - 4, 6, [INK + 7, YELLOW + 6], 30, 60, 0.4);
    if (!ITEMS[item].mat) {
      if (!this.S.species[item]) {
        this.finds.push('Espèce : ' + ITEMS[item].name);
        this.toast(`Nouvelle espèce : ${ITEMS[item].name}`);
      }
      this.S.species[item] = (this.S.species[item] ?? 0) + n;
    }
    return true;
  }
  stolen(): string | null {
    const k = Object.keys(this.basket).filter((i) => !ITEMS[i].mat);
    if (!k.length) return null;
    const i = k[Math.floor(Math.random() * k.length)];
    give(this.basket, i, -1);
    return i;
  }
  findRelic(n: number) {
    if (this.S.relics.includes(n)) return;
    this.S.relics.push(n);
    this.finds.push('Relique : ' + RELICS[n].name);
    this.app.sound.sfx('relique');
    this.say([{ text: `${RELICS[n].name}  (${this.S.relics.length}/30)\n${RELICS[n].text}` }]);
  }

  // ---------------------------------------------------------------- Dangers
  hurt(n: number, x: number, y: number, msg: string) {
    const p = this.p;
    if (p.inv > 0 || this.over) return;
    p.inv = 1.3;
    p.heat -= n;
    const d = Math.max(1, dist(p.x, p.y, x, y));
    p.kx = ((p.x - x) / d) * 190;
    p.ky = ((p.y - y) / d) * 190;
    this.app.sound.sfx('mal');
    this.shake(5);
    this.fx.burst(p.x, p.y - 8, 12, [SEA + 7, INK + 7], 70, 80, 0.5);
    this.toast(msg);
    if (p.bell !== null) this.dropBell();
    if (p.heat <= 0) this.faint();
  }
  dropBell() {
    if (this.p.bell === null) return;
    const b = new BellEnt(this.p.x, this.p.y + 1, this.p.bell);
    this.p.bell = null;
    this.ents.push(b);
    this.app.sound.sfx('choc', 0.5);
  }
  faint() {
    if (this.over) return;
    this.p.heat = 0;
    this.app.sound.sfx('evanoui');
    this.S.stats.faint++;
    if (this.final) return this.finale('vague');
    this.endTide('evanouie');
  }
  /** La conque : tout ce qui est caché alentour répond. */
  listen() {
    const p = this.p, R = (this.S.ups.includes('conque2') ? 34 : 20) * TILE * (this.S.meal === 'meuniere' ? 2 : 1);
    this.fx.ring(p.x, p.y - 6, 150, 170, GLOW + 7);
    this.fx.ring(p.x, p.y - 6, 100, 120, GLOW + 5);
    for (const e of this.ents) if ('calm' in e && e.near(this) < 200) (e as Ent & { calm: number }).calm = 14;
    const l = this.ents.filter((e) => !e.dead && e.echo(this) && e.near(this) < R && this.t.depthAt(e.x, e.y) < 40).sort((a, b) => a.near(this) - b.near(this)).slice(0, 3);
    this.echoes = l.map((e, k) => ({ x: e.x, y: e.y, t: -0.5 - k * 0.28 - e.near(this) / R / 2, q: 1 - e.near(this) / R, big: e.echo(this) === 2, played: false }));
    if (!l.length) this.toast('Le sable reste muet, ici.');
  }
  echoes: { x: number; y: number; t: number; q: number; big: boolean; played: boolean }[] = [];

  // ---------------------------------------------------------------- Départ et retour
  /** Lance la sortie, depuis la cale ou un refuge. */
  depart(refuge = -1) {
    this.app.fade(() => {
      this.S.snap = null;
      const g = new Play(this.app, 'mer', refuge);
      this.app.replace(g);
      g.snapshot();
    });
  }
  snapshot() {
    if (this.mode !== 'mer' || this.final || this.over) return;
    this.S.snap = {
      t: this.tide, k: this.stretch, x: Math.round(this.p.x), y: Math.round(this.p.y), heat: Math.round(this.p.heat), basket: { ...this.basket },
      taken: [...this.taken], works: this.t.works(), sand: this.p.sand, gates: [...this.gates], finds: [...this.finds],
    };
    this.app.save();
  }
  private stow() {
    for (const [k, n] of Object.entries(this.basket)) give(this.S.store, k, n);
    this.basket = {};
  }
  private deliver() {
    const n = this.p.bell;
    if (n === null) return;
    this.p.bell = null;
    this.S.bells.push(BELLS[n].id);
    this.finds.push('Cloche : ' + BELLS[n].name);
    this.app.sound.bell(n);
    this.app.sound.sfx('quete');
  }
  refugeMenu(n: number) {
    const bell = this.p.bell;
    this.app.push(new Choice(this.app, REFUGES[n].name, [
      ...(bell !== null ? [{ label: `Confier ${BELLS[bell].name} à Josse`, act: () => { this.deliver(); this.toast('Josse la ramènera au village en barque.'); } }] : []),
      { label: 'Mettre la hotte à l’abri', right: `${this.basketTotal()}/${this.cap}`, off: !this.basketTotal(), act: () => { this.saved += this.basketTotal(); for (const [k, v] of Object.entries(this.basket)) give(this.kept, k, v); this.stow(); this.app.sound.sfx('sous'); this.toast('Tes prises sont au sec.'); } },
      { label: 'Attendre la barque et rentrer', act: () => this.endTide('refuge') },
      { label: 'Repartir', act: () => {} },
    ]));
  }
  saved = 0;
  kept: Record<string, number> = {};
  endTide(why: EndReason, slept = false) {
    if (this.over) return;
    this.over = true;
    const lost: Record<string, number> = {};
    if (why === 'evanouie') {
      for (const [k, n] of Object.entries(this.basket)) {
        const l = Math.ceil(n / 2);
        lost[k] = l;
        give(this.basket, k, -l);
      }
    } else this.deliver();
    const haul: Record<string, number> = { ...this.kept };
    for (const [k, n] of Object.entries(this.basket)) give(haul, k, n);
    this.stow();
    const S = this.S, day = S.day;
    if (!slept) S.stats.tides++;
    S.meal = '';
    S.snap = null;
    S.day = Math.min(28, S.day + 1);
    this.app.save();
    this.app.fade(() => showRecap(this.app, { why, haul, lost, finds: this.finds, sols: this.earned, day, slept }));
  }

  // ---------------------------------------------------------------- Final
  timeSkip(k: number) {
    this.tide = Math.min(1, this.tide + k);
  }
  fiveRung() {
    this.calmed = 0.01;
    this.app.sound.music('fin');
    this.toast(this.S.flags.battant ? 'La mer attend. La Sourde est là, au nord du trou. Réponds-lui.' : 'La mer expire…');
  }
  finale(how: 'reponse' | 'souffle' | 'vague') {
    if (this.over) return;
    this.over = true;
    const id = how === 'reponse' ? 'reponse' : how === 'souffle' ? 'souffle' : this.S.flags.evac ? 'barques' : 'silence';
    setTimeoutFrames(this, how === 'reponse' ? 3 : 0.6, () => this.app.fade(() => showEnding(this.app, id)));
  }
  later: { t: number; f: () => void }[] = [];

  // ---------------------------------------------------------------- Boucle
  update(dt: number) {
    const { input } = this.app;
    this.step(dt);
    if (this.over) return;
    const p = this.p;
    if (input.eat('pause')) return openPause(this);
    if (input.eat('bag')) return openBag(this);
    if (input.eat('map')) return openMap(this);
    if (input.eat('log')) return openJournal(this);
    p.update(this, dt);
    if (this.over) return;
    if (this.mode === 'mer') {
      const have = TOOLS.filter((k) => this.S.tools.includes(k.id)).map((k) => k.id);
      TOOLS.forEach((k, i) => {
        if (input.hit(('t' + (i + 1)) as 't1') && have.includes(k.id)) this.pick(k.id);
      });
      const s = input.wheel || +input.hit('next') - +input.hit('prev');
      if (s) this.pick(have[(have.indexOf(this.tool) + Math.sign(s) + have.length) % have.length]);
      if (input.mdown || input.rdown) p.aim(input.mx + this.r.camX, input.my + this.r.camY);
      if (input.hit('tool') || input.clicked || (this.tool === 'pelle' && (input.down('tool') || input.mdown))) p.use(this);
      if (input.hit('alt') || input.rdown || input.down('alt')) p.pile(this);
    }
    this.focus = null;
    let best = 1e9;
    for (const e of this.ents) {
      if (e.dead) continue;
      const d = e.near(this);
      if (d < e.reach && d < best && e.label(this)) {
        best = d;
        this.focus = e;
      }
    }
    if (input.hit('act')) {
      if (this.focus) this.focus.act(this);
      else if (p.bell !== null) this.dropBell();
    }
    this.borders();
  }
  private pick(id: ToolId) {
    if (id === this.tool) return;
    this.tool = id;
    this.app.sound.sfx('bouge');
  }
  /** Sous un dialogue, le décor vit mais le temps ne passe pas. */
  idle(dt: number) {
    this.time += dt;
    this.fx.update(dt);
  }

  private step(dt: number) {
    this.time += dt;
    this.S.stats.time += dt;
    this.banner.t += dt;
    for (const k of this.toasts) k.t += dt;
    this.toasts = this.toasts.filter((k) => k.t < 4.6);
    for (const k of this.later) k.t -= dt;
    this.later.filter((k) => k.t <= 0).forEach((k) => k.f());
    this.later = this.later.filter((k) => k.t > 0);
    for (const e of this.echoes) {
      e.t += dt;
      if (e.t > 0 && !e.played) {
        e.played = true;
        this.app.sound.sfx('echo', 0.4 + e.q * 0.8, (e.big ? 0.6 : 0.8) + e.q * 0.7);
      }
    }
    this.echoes = this.echoes.filter((e) => e.t < 3.2);
    if (this.mode === 'mer' && !this.over) this.tides(dt);
    this.waterT += dt;
    if (this.waterT >= 0.05) {
      this.t.update(this.waterT, this.level());
      this.waterT = 0;
    }
    if (!this.over) for (const e of this.ents) if (!e.dead) e.update(this, dt);
    this.ents = this.ents.filter((e) => !e.dead);
    this.fx.update(dt);
    this.zoneMusic(dt);
    this.moveCam(dt);
  }

  private tides(dt: number) {
    const before = this.tide;
    if (this.final) return this.lastTide(dt);
    this.tide += dt / this.length;
    if (before < SLACK_END && this.tide >= SLACK_END) {
      this.app.sound.sfx('carillon');
      this.toast('L’étale est finie : la mer remonte.');
      this.fx.ring(this.p.x, this.p.y, 220, 150, SEA + 6);
    }
    this.erodeT += dt;
    if (this.erodeT > 0.8) {
      this.erodeT = 0;
      this.t.erode();
    }
    this.saveT -= dt;
    if (this.saveT <= 0) {
      this.saveT = 8;
      this.snapshot();
    }
    this.gullT -= dt;
    const fishy = Object.keys(this.basket).some((k) => !ITEMS[k].mat);
    if (this.gullT <= 0 && fishy && this.S.day > 1 && this.S.day < 20 && (this.weather === 'clair' || this.weather === 'dore') && this.zone >= Z.GREVE && this.zone <= Z.GOIS && this.S.meal !== 'etrilles') {
      this.gullT = 45 + Math.random() * 40;
      this.ents.push(new Gull(this.p.x - 220, this.p.y - 60));
      this.hintOnce('goeland', 'Un goéland lorgne ta hotte. Un coup de pelle quand il plonge !');
    }
    if (this.weather === 'orage' && Math.random() < dt * 0.05) {
      this.flash = 1;
      this.app.sound.sfx('choc', 0.8, 0.6);
    }
    this.flash = Math.max(0, this.flash - dt * 3);
    this.tutorial();
    if (this.tide >= 1) this.endTide(this.p.depth > SWIM ? 'evanouie' : 'temps');
  }
  private tutorial() {
    const k = this.app.keys, S = this.S;
    if (S.day === 1 && S.cycle === 1) {
      if (this.time > 3) this.hintOnce('a', `Cherche deux petits trous dans le sable, puis creuse avec [${k.tool}].`);
      if (this.time > 22) this.hintOnce('b', 'La courbe en haut à droite montre la mer. Le trait jaune, c’est toi.');
      if (this.time > 45) this.hintOnce('c', `Le sable creusé se repose avec [${k.alt}]. Une digue retient l’eau.`);
      if (this.basketTotal() >= 5) this.hintOnce('d', 'Ta pêche est bonne. Rentre par la cale pavée, au nord, quand tu veux.');
    }
    if (this.p.depth > SWIM) this.hintOnce('nage', 'Tu nages : le froid te gagne vite. Rejoins un fond plus haut !');
    if (this.zone === Z.LAMINAIRES) this.hintOnce('algue', 'Les laminaires ralentissent. Longe les rochers.');
  }

  private lastTide(dt: number) {
    if (this.calmed) {
      this.calmed += dt;
      if (this.S.flags.battant ? this.calmed > 60 : this.calmed > 5) this.finale('souffle');
      return;
    }
    this.tide += dt / (330 * DOUX[this.app.settings.tide]);
    if (this.time > 3) this.hintOnce('f1', 'Le Gosier est plein sud, derrière Ys. La brèche est au sud-ouest de la ville.');
    if (this.zone === Z.GOSIER) this.hintOnce('f2', 'Sonne les cloches dans l’ordre de la comptine.');
    if (this.tide > 0.82) {
      if (!this.wave) {
        this.wave = 0.01;
        this.app.sound.sfx('vague');
        this.toast('Au sud, l’horizon se lève.');
      }
      this.wave += dt;
      this.shake(1.5);
    }
    if (this.tide >= 1) this.finale('vague');
  }

  private borders() {
    const m = this.w.marks, p = this.p;
    if (this.mode === 'bourg') {
      if (p.y > tx(m.cale.y) - 6) {
        p.y = tx(m.cale.y) - 10;
        this.app.push(new Choice(this.app, this.final ? 'Le dernier jour' : `Marée ${this.S.day} — ${this.day.title}`, [
          { label: this.final ? 'Descendre au Gosier' : 'Descendre sur l’estran', act: () => this.depart() },
          { label: 'Rester au village', act: () => {} },
        ]));
      }
    } else if (p.y < tx(m.cale.y) - 4 && p.x > tx(76) && p.x < tx(84)) {
      p.y = tx(m.cale.y) - 2;
      if (this.final) {
        this.app.push(new Choice(this.app, 'Remonter ?', [{ label: 'Retourner au bord', act: () => {} }, { label: 'Renoncer, attendre la vague', act: () => this.finale('vague') }]));
        return;
      }
      if (this.p.bell !== null) {
        const n = this.p.bell;
        this.deliver();
        this.say([{ text: `${BELLS[n].name} est en sûreté. Bran la porte à la forge.` }]);
        return;
      }
      this.app.push(new Choice(this.app, 'Rentrer au village ?', [
        { label: 'Rentrer (fin de la sortie)', act: () => this.endTide('cale') },
        { label: 'Continuer', act: () => (p.y += 8) },
      ]));
    }
  }

  // ---------------------------------------------------------------- Ambiance
  private zoneMusic(dt: number) {
    const p = this.p, i = this.t.tileAt(p.x, p.y);
    let z = this.t.zone[i];
    if (z === Z.LARGE) z = this.zone < 0 ? Z.GREVE : this.zone;
    if (this.mode === 'bourg') z = Z.VILLAGE;
    if (z !== this.zone) {
      const first = this.zone >= 0;
      this.zone = z;
      if (first && this.mode === 'mer') this.banner = { s: ZONE_NAMES[z], sub: '', t: 0 };
    }
    if (!this.calmed) this.app.sound.music(this.final && this.mode === 'mer' ? 'final' : z === Z.VILLAGE ? 'village' : z <= Z.GOIS ? 'greve' : z <= Z.COQUES ? 'algues' : z === Z.ORGUES ? 'orgues' : 'ys');
    // Carte dévoilée
    if (this.mode === 'mer') this.reveal();
    this.seaT -= dt;
    if (this.seaT <= 0) {
      this.seaT = 0.35;
      let near = 26;
      for (let a = 0; a < 12; a++) for (let r = 1; r < near; r += 2) {
        const x = clamp(Math.floor(p.x / 16 + Math.cos((a / 12) * 6.283) * r), 0, W - 1), y = clamp(Math.floor(p.y / 16 + Math.sin((a / 12) * 6.283) * r), 0, H - 1), k = y * W + x;
        if (this.t.level > this.t.sill[k] && this.t.depth(k) > 1) {
          near = r;
          break;
        }
      }
      this.seaD = 1 - near / 26;
      const rising = this.mode === 'mer' && this.tide > SLACK_END && !this.final;
      this.danger = rising ? clamp((this.seaD - 0.35) * 1.3, 0, 1) * (this.p.depth > SWIM ? 1 : 0.7) : this.wave ? 1 : 0;
      this.app.sound.ambience(this.final ? 0 : 0.12 + this.seaD * 0.88, this.danger, z === Z.ORGUES ? 1 : this.weather === 'orage' ? 0.9 : z === Z.YS ? 0.2 : 0.4);
    }
  }
  private reveal() {
    const bw = W / 4, bh = H / 4;
    if (this.S.seen.length !== bw * bh) this.S.seen = '0'.repeat(bw * bh);
    const cx = Math.floor(this.p.x / 64), cy = Math.floor(this.p.y / 64);
    let s = this.S.seen;
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 2; x <= cx + 2; x++) {
      if (x < 0 || y < 0 || x >= bw || y >= bh) continue;
      const k = y * bw + x;
      if (s[k] === '0') s = s.slice(0, k) + '1' + s.slice(k + 1);
    }
    this.S.seen = s;
  }
  /** Temps restant (s) avant que la mer atteigne les pieds ; Infinity si jamais. */
  timeToFeet(): number {
    const s = this.t.sill[this.t.tileAt(this.p.x, this.p.y)] + 2;
    for (let q = this.tide; q <= 1; q += 0.004) if (q > SLACK_END && this.level(q) > s) return (q - this.tide) * this.length;
    return Infinity;
  }

  private snapCam() {
    this.cam.x = this.p.x - VW / 2;
    this.cam.y = this.p.y - VH / 2;
    this.moveCam(1);
  }
  private moveCam(dt: number) {
    const gx = this.p.x - VW / 2 + this.p.fx * 14, gy = this.p.y - 8 - VH / 2 + this.p.fy * 12;
    const k = Math.min(1, dt * 5);
    this.cam.x += (gx - this.cam.x) * k;
    this.cam.y += (gy - this.cam.y) * k;
    const s = this.fx.shake;
    this.r.camX = Math.round(clamp(this.cam.x + (s ? (Math.random() - 0.5) * s : 0), 0, W * TILE - VW));
    this.r.camY = Math.round(clamp(this.cam.y + (s ? (Math.random() - 0.5) * s : 0), 0, H * TILE - VH));
  }

  private mood() {
    const m = this.r.mood, w = this.weather, q = this.mode === 'mer' ? this.tide : 0, hub = this.mode === 'bourg';
    const set = (amb: number, gloom: [number, number, number], tint: [number, number, number]) => {
      m.amb = amb;
      m.gloom = gloom;
      m.tint = tint;
    };
    const dusk = smooth((q - 0.72) / 0.28);
    if (w === 'nuit') set(hub ? 0.5 : 0.24, [14, 20, 50], [0.95, 0.98, 1.05]);
    else if (w === 'phospho') set(hub ? 0.5 : 0.2, [10, 22, 48], [0.9, 1, 1.05]);
    else if (w === 'brume') set(hub ? 0.72 : 0.16, [146, 160, 172], [0.92, 0.97, 1]);
    else if (w === 'pluie') set(1, [40, 50, 70], [0.78, 0.85, 0.96]);
    else if (w === 'orage') set(1, [30, 34, 60], [0.62 + this.flash * 0.7, 0.68 + this.flash * 0.7, 0.84 + this.flash * 0.7]);
    else if (this.final) set(1, [40, 20, 40], [1.06, 0.86, 0.8]);
    else if (w === 'dore') set(1, [60, 30, 40], [1.08, 0.95, 0.8]);
    else set(1, [20, 24, 50], [1 + dusk * 0.06, 1 - dusk * 0.06, 1 - dusk * 0.16]);
    this.r.glow = w === 'phospho';
  }

  // ---------------------------------------------------------------- Rendu
  draw() {
    const { r, t } = this;
    this.mood();
    r.terrain(t);
    this.fx.ground(r, t, 1 / 60);
    const list: { y: number; f: () => void }[] = [];
    const x0 = Math.max(0, (r.camX >> 4) - 1), x1 = Math.min(W - 1, ((r.camX + VW) >> 4) + 1);
    const y0 = Math.max(0, (r.camY >> 4) - 1), y1 = Math.min(H - 1, ((r.camY + VH) >> 4) + 5);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x, k = t.wall[i];
      if (!k) continue;
      const south = y < H - 1 ? i + W : i, open = t.wall[south] === 0 || t.wall[south] === WALL.GATE;
      const deep = open ? t.depth(south) : 0;
      if (t.level > t.eff(i)) continue;
      const v = k === WALL.BASALT ? Math.floor(hash2(x, y, 3) * 5) : Math.floor(hash2(x, y, 4) * 24);
      const s = wallTile(k, v, open, y > 0 && t.wall[i - W] !== 0);
      list.push({ y: y * 16 + 14, f: () => r.sprite(s, x * 16 + 8, y * 16 + 7, false, 0) });
      if (deep > 3) list.push({ y: y * 16 + 14.5, f: () => r.fb.dither(x * 16 - r.camX, y * 16 + 16 - Math.min(16, deep * 0.6) - r.camY, 16, Math.min(16, Math.ceil(deep * 0.6)), SEA + 3, 9) });
    }
    for (let y = Math.max(0, y0 - 2); y < Math.min(H, y1 + 7); y++) for (const p of this.rows[y]) {
      const wx = p.x * 16 + 8, wy = p.y * 16 + 12;
      if (!r.visible(wx, wy, 70)) continue;
      const night = r.mood.amb < 0.8;
      if (p.kind === 'lampadaire') r.light(wx, wy - 24, 80, 1);
      else if (p.kind === 'phare') r.light(wx, wy - 118, 150, 1.2);
      else if (p.kind === 'lampeYs' && this.S.day >= 25) r.light(wx, wy - 26, 64, 0.9);
      else if (night && (p.kind === 'maison' || p.kind === 'auberge' || p.kind === 'forge' || p.kind === 'musee')) r.light(wx, wy - 16, 74, 0.8);
      const lampOn = p.kind === 'lampeYs' && this.S.day >= 25 ? 1 : p.v;
      const sub = p.kind === 'trou' ? 0 : t.depthAt(wx, wy) * 0.9;
      if (sub > 60) continue;
      const s = prop(p.kind, lampOn, p.kind === 'laminaire' ? Math.floor(this.time * 2.2 + p.x) : 0);
      // Un grand décor devant la joueuse devient tramé.
      list.push({ y: p.kind === 'trou' ? -1 : wy, f: () => r.sprite(s, wx, wy, false, sub) });
    }
    for (const e of this.ents) if (r.visible(e.x, e.y, 60)) list.push({ y: e.y + e.zy, f: () => e.draw(this) });
    if (!(this.over && this.wave > 3)) list.push({ y: this.p.y, f: () => this.p.draw(this) });
    list.sort((a, b) => a.y - b.y);
    for (const k of list) k.f();
    if (this.weather === 'brume') for (const l of r.lights) l.r *= 1.6;
    this.fx.draw(r);
    this.drawEchoes();
    if (this.wave) this.drawWave();
    if (this.mode === 'mer' && this.tool !== 'conque' && this.tool !== 'epuisette' && this.p.bell === null && !this.over) this.drawTarget();
    drawWeather(r, this.weather, this.time, false);
    this.fx.overlay(r);
    if (this.app.top === this || this.app.top instanceof Dialog) drawHud(this);
  }
  private drawTarget() {
    const i = this.p.target(this), x = (i % W) * 16 - this.r.camX, y = ((i / W) | 0) * 16 - this.r.camY;
    if (this.tool === 'pelle' && !this.t.canDig(i)) return;
    const c = INK + 7, d = this.r.fb;
    for (const [a, b, u, v] of [[1, 1, 1, 1], [14, 1, -1, 1], [1, 14, 1, -1], [14, 14, -1, -1]]) {
      d.px(x + a, y + b, c);
      d.px(x + a + u, y + b, c);
      d.px(x + a + u * 2, y + b, c);
      d.px(x + a, y + b + v, c);
      d.px(x + a, y + b + v * 2, c);
    }
  }
  private drawEchoes() {
    const { r, p } = this, d = r.fb;
    for (const e of this.echoes) {
      if (e.t < 0) continue;
      const a = Math.atan2(e.y - p.y, e.x - p.x), l = Math.min(dist(e.x, e.y, p.x, p.y), 62);
      const x = p.x + Math.cos(a) * l - r.camX, y = p.y - 6 + Math.sin(a) * l * 0.85 - r.camY;
      const k = 1 - e.t / 3.2, c = e.big ? YELLOW + 6 : GLOW + 6;
      const n = 1 + Math.round(e.q * 3);
      for (let j = 0; j < n; j++) if (Math.floor(this.time * 10 + j) % 5 || k > 0.4) d.ring(x, y, 3 + j * 2 + Math.sin(this.time * 9) * 0.8, c);
      d.ball(x, y, 1.6, 1.6, e.big ? YELLOW : GLOW, 5, 7);
      for (let q = 14; q < l - 8; q += 5) if (((q / 5 + this.time * 14) | 0) % 4 === 0) d.px(p.x + Math.cos(a) * q - r.camX, p.y - 6 + Math.sin(a) * q * 0.85 - r.camY, c);
    }
  }
  /** La vague : un mur d'eau monté du sud de l'écran. */
  private drawWave() {
    const d = this.r.fb, k = smooth((this.tide - 0.82) / 0.18), top = Math.round(VH - k * k * VH * 1.15);
    for (let x = 0; x < VW; x++) {
      const y0 = top + Math.round(Math.sin(x * 0.05 + this.time * 2) * 4 + Math.sin(x * 0.13 - this.time * 3) * 2);
      for (let y = Math.max(0, y0); y < VH; y++) {
        const q = y - y0;
        d.px(x, y, q < 3 ? INK + 7 : q < 8 ? SEA + 6 : SEA + Math.max(0, 5 - Math.floor(q / 18) + ((x + y + Math.floor(this.time * 40)) % 7 === 0 ? 1 : 0)));
      }
    }
  }
  evacReady() {
    return trusted(this.S) >= EVACUATE;
  }
}
function setTimeoutFrames(g: Play, t: number, f: () => void) {
  g.later.push({ t, f });
}
