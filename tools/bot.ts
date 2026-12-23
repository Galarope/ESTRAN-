/**
 * Un robot qui joue vraiment : il pilote les touches, trouve son chemin,
 * remplit les quêtes, creuse, pompe et rentre avant la mer.
 */
import type { App } from '../src/game/engine.ts';
import { Play } from '../src/game/play.ts';
import { Dialog, Choice } from '../src/ui/dialog.ts';
import { startDay } from '../src/ui/screens.ts';
import { H, W } from '../src/world/terrain.ts';
import type { Ent } from '../src/game/ents/base.ts';
import { tx } from '../src/game/ents/base.ts';
import { BellEnt, Dolphin, Lever, Organ, Refuge, Sleeper, Stand, Stele } from '../src/game/ents/story.ts';
import { Bottle, Burrow, Chest, Mussels, Pickup, Relic, Unique } from '../src/game/ents/items.ts';
import { Swimmer, Walker } from '../src/game/ents/creatures.ts';
import { REFUGES } from '../src/world/mapgen.ts';
import { LULLABY, RHYME, BELLS } from '../src/data/bells.ts';
import { ITEMS, RECIPES, UPGRADES } from '../src/data/items.ts';
import { TIDES } from '../src/data/tides.ts';
import { QUESTS } from '../src/data/quests.ts';
import { give, hasAll, sellPrice, takeAll } from '../src/game/state.ts';
import { marker } from '../src/game/talk.ts';
import type { Action } from '../src/core/input.ts';

export let DT = 1 / 60;
/** Pas de simulation : 1/30 suffit pour les longues parties. */
export const setStep = (d: number) => (DT = d);
const DIRS = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
const cost = new Int32Array(W * H), prev = new Int32Array(W * H), heads = new Int32Array(2400), pool = new Int32Array(W * H * 6), next = new Int32Array(W * H * 6);
export class Bot {
  app: App;
  log: string[] = [];
  verbose: boolean;
  /** Promeneur : ramasse, aide, répare, mais ne cherche jamais les cloches. */
  casual = false;
  onTick?: () => void;
  constructor(app: App, verbose = false) {
    this.app = app;
    this.verbose = verbose;
  }
  get g(): Play | null {
    return (this.app.stack.find((s) => s instanceof Play) as Play) ?? null;
  }
  say(s: string) {
    this.log.push(s);
    if (this.verbose) console.log('   ' + s);
  }
  /** `n` est compté en images de 1/60 s. */
  tick(n = 1) {
    for (let k = 0, m = Math.max(1, Math.round(n / 60 / DT)); k < m; k++) {
      this.app.tick(DT);
      this.onTick?.();
    }
  }
  tap(a: Action) {
    this.app.input.press(a);
    this.tick();
    this.app.input.release(a);
  }
  keys(...on: Action[]) {
    for (const a of ['up', 'down', 'left', 'right'] as Action[]) if (on.includes(a)) this.app.input.press(a); else this.app.input.release(a);
  }
  /** Passe les dialogues ; choisit l'option `pick` dans un menu. */
  settle(pick?: string) {
    for (let k = 0; k < 4000; k++) {
      const t = this.app.top;
      if (this.app.fading) this.tick();
      else if (t instanceof Dialog) {
        this.tap('act');
        this.tick(2);
      } else if (t instanceof Choice) {
        const want = pick, opts = (t as unknown as { opts: { label: string; off?: boolean }[] }).opts, i = want ? opts.findIndex((o) => o.label.includes(want) && !o.off) : -1;
        if (i >= 0) {
          (t as unknown as { list: { sel: number } }).list.sel = i;
          this.tap('act');
          pick = undefined;
        } else this.tap('back');
        this.tick(2);
      } else return;
    }
    throw new Error('Dialogue sans fin');
  }
  /** Plus court chemin sur les cases ; `wade` = profondeur tolérée. */
  path(gx: number, gy: number, wade = 7, near = 0): [number, number][] | null {
    const g = this.g!, t = g.t, sx = Math.floor(g.p.x / 16), sy = Math.floor(g.p.y / 16);
    const s = sy * W + sx, MAXC = 2400;
    cost.fill(1e6);
    prev.fill(-1);
    heads.fill(-1);
    const push = (i: number, c: number) => {
      cost[i] = c;
      if (used >= pool.length) return;
      pool[used] = i;
      next[used] = heads[c];
      heads[c] = used++;
    };
    let used = 0;
    push(s, 0);
    const ok = (x: number, y: number) => {
      const i = y * W + x;
      return x >= 0 && y >= 0 && x < W && y < H && !t.solid[i] && !t.wall[i] && (t.w[i] - t.h[i] <= wade || i === s);
    };
    for (let c = 0; c < MAXC; c++) for (let q = heads[c]; q >= 0; q = heads[c]) {
      heads[c] = next[q];
      const i = pool[q];
      if (cost[i] < c) continue;
      const x = i % W, y = (i / W) | 0;
      if (Math.max(Math.abs(x - gx), Math.abs(y - gy)) <= near) {
        const out: [number, number][] = [];
        for (let k = i; k >= 0; k = prev[k]) out.unshift([k % W, (k / W) | 0]);
        return out;
      }
      for (const [dx, dy, w] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (!ok(nx, ny) || (dx && dy && (!ok(nx, y) || !ok(x, ny)))) continue;
        const n = ny * W + nx, nc = c + w + (t.w[n] - t.h[n] > 3 ? 3 : 0) + (g.kelpAt(tx(nx), tx(ny)) ? 1 : 0);
        if (nc < cost[n] && nc < MAXC) {
          push(n, nc);
          prev[n] = i;
        }
      }
    }
    return null;
  }
  /** Marche jusqu'à une position en pixels. */
  goto(px: number, py: number, o: { near?: number; wade?: number; stop?: () => boolean; max?: number } = {}): boolean {
    const near = o.near ?? 0;
    let route = this.path(Math.floor(px / 16), Math.floor(py / 16), o.wade, near);
    if (!route) return false;
    let k = 1, stuck = 0, lx = 0, ly = 0;
    for (let n = 0; n < (o.max ?? 90) / DT; n++) {
      const g = this.g;
      if (!g || g !== this.app.stack[0]) return false;
      if (this.app.top !== g) {
        this.keys();
        this.settle();
        continue;
      }
      if (o.stop?.()) {
        this.keys();
        return true;
      }
      const last = k >= route.length;
      if (last && (near > 0 || Math.hypot(px - g.p.x, py - g.p.y) < 5)) {
        this.keys();
        return true;
      }
      const [ax, ay] = last ? [px, py] : [tx(route[k][0]), tx(route[k][1])];
      const dx = ax - g.p.x, dy = ay - g.p.y;
      if (!last && Math.hypot(dx, dy) < 5) {
        k++;
        continue;
      }
      const on: Action[] = [];
      if (Math.abs(dx) > 2) on.push(dx > 0 ? 'right' : 'left');
      if (Math.abs(dy) > 2) on.push(dy > 0 ? 'down' : 'up');
      if (!on.length) k++;
      this.keys(...on);
      this.tick();
      if (n % Math.round(0.66 / DT) === 0) {
        if (Math.hypot(g.p.x - lx, g.p.y - ly) < 6) {
          if (++stuck > 6) {
            this.keys();
            return false;
          }
          route = this.path(Math.floor(px / 16), Math.floor(py / 16), o.wade, near) ?? route;
          k = Math.min(1, route.length);
        } else stuck = 0;
        lx = g.p.x;
        ly = g.p.y;
      }
    }
    this.keys();
    return false;
  }
  face(px: number, py: number) {
    this.g!.p.aim(px, py + 6);
  }
  use(e: Ent): boolean {
    const g = this.g!;
    if (!this.goto(e.x, e.y, { near: 1, wade: e instanceof Relic || e instanceof Unique ? (g.S.tools.includes('casque') ? 40 : 15) : 7, stop: () => e.dead || (e.near(g) < e.reach - 2 && g.focus === e) })) return false;
    for (let k = 0; k < 30 && !e.dead; k++) {
      if (this.app.top !== g) break;
      if (g.focus === e) {
        this.tap('act');
        return true;
      }
      this.goto(e.x, e.y + 8, { near: 0, max: 1, wade: e instanceof Relic || e instanceof Unique ? 40 : 7, stop: () => g.focus === e });
      this.tick();
    }
    return e.dead;
  }
  /** Creuse une case de `n` crans, depuis une case voisine. */
  digTile(x: number, y: number, n: number): boolean {
    const g = this.g!, t = g.t, i = y * W + x;
    if (g.tool !== 'pelle') this.tap('t1');
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const j = (y + dy) * W + x + dx;
      if (t.solid[j] || t.wall[j] || t.depth(j) > 7) continue;
      if (!this.goto(tx(x + dx), tx(y + dy), { max: 20 })) continue;
      for (let k = 0; k < 24 && t.base[i] - t.h[i] < n * 6 && t.canDig(i); k++) {
        g.p.fx = -dx;
        g.p.fy = -dy;
        this.tap('tool');
        this.tick(19);
        if (this.app.top !== g) this.settle();
        if (this.g !== g) return false;
      }
      if (t.base[i] - t.h[i] >= n * 6) return true;
    }
    return t.base[i] - t.h[i] >= n * 6;
  }

  // -------------------------------------------------------------- Village
  village() {
    const g = this.g!, S = g.S;
    this.settle();
    for (let round = 0; round < 3; round++) {
      for (const who of ['gwenole', 'pepin', 'corentine', 'bran', 'aurelie', 'josse', 'anselme']) {
        for (let k = 0; k < 4 && marker(g, who); k++) {
          const e = g.ents.find((n) => 'who' in n && n.who === who)!;
          if (!this.use(e)) throw new Error('Habitant inaccessible : ' + who);
          this.settle();
        }
      }
    }
    // Vente, cuisine et forge : mêmes règles que les écrans.
    const need = (id: string) => QUESTS.filter((q) => S.quests[q.id] === 'active').reduce((a, q) => Math.max(a, q.need?.[id] ?? 0), 0);
    if (S.flags.cuisine && !S.meal) {
      const r = [...RECIPES].reverse().find((q) => S.day >= q.from && hasAll(S.store, q.needs) && Object.entries(q.needs).every(([k, n]) => S.store[k] - n >= need(k)));
      if (r) {
        takeAll(S.store, r.needs);
        S.meal = r.id;
      }
    }
    for (const id of Object.keys(S.store)) if (!ITEMS[id].mat) {
      const n = Math.max(0, S.store[id] - Math.max(need(id), 0));
      if (!n) continue;
      const v = sellPrice(S, id, TIDES[S.day - 1].event === 'marche') * n;
      give(S.store, id, -n);
      S.sols += v;
      S.stats.earned += v;
    }
    // Garder de quoi relever le prochain refuge.
    const keep = (k: string) => (S.refuges.every(Boolean) ? 0 : { bois: 6, corde: 3, laiton: 2 }[k] ?? 0);
    for (const u of UPGRADES) if (S.day >= u.from && !S.ups.includes(u.id) && (!u.needs || S.ups.includes(u.needs) || S.tools.includes(u.needs)) && S.sols >= u.sols && Object.entries(u.mats).every(([k, n]) => (S.store[k] ?? 0) >= n + need(k) + keep(k))) {
      S.sols -= u.sols;
      takeAll(S.store, u.mats);
      S.ups.push(u.id);
      this.say(`achète ${u.name}`);
    }
  }
  /** Descend sur l'estran, par la cale ou par le meilleur refuge. */
  leave(want: number) {
    const g = this.g!, S = g.S;
    const r = S.flags.barque && want >= 0 && S.refuges[want] && g.t.base[REFUGES[want].y * W + REFUGES[want].x] > TIDES[S.day - 1].low + 4 ? want : -1;
    if (r >= 0) g.depart(r);
    else {
      this.goto(tx(80), tx(28) - 14, { max: 30, stop: () => this.app.top instanceof Choice });
      for (let k = 0; k < 60 && !(this.app.top instanceof Choice); k++) {
        this.keys('down');
        this.tick();
      }
      this.keys();
    }
    this.settle('Descendre');
    this.tick(30);
    if (this.g?.mode !== 'mer') throw new Error('Départ impossible');
  }

  // -------------------------------------------------------------- Sortie
  exits() {
    const g = this.g!;
    return [{ x: tx(80), y: tx(29), n: -1 }, ...REFUGES.map((r, n) => ({ x: tx(r.x), y: tx(r.y) + 8, n })).filter((r) => g.S.refuges[r.n])];
  }
  /** Reste-t-il assez de temps pour rentrer ? */
  safe(margin = 26): boolean {
    const g = this.g;
    if (!g || g.mode !== 'mer') return false;
    if (g.p.heat < 45) return false;
    const e = this.exits().sort((a, b) => Math.hypot(a.x - g.p.x, a.y - g.p.y) - Math.hypot(b.x - g.p.x, b.y - g.p.y))[0];
    const d = Math.hypot(e.x - g.p.x, e.y - g.p.y) * 1.35, v = g.p.bell !== null ? 50 : 76;
    return g.timeToFeet() > d / v + margin && (1 - g.tide) * g.length > d / v + margin;
  }
  home(): boolean {
    for (let tries = 0; tries < 6; tries++) {
      const g = this.g;
      if (!g || g.mode !== 'mer') return true;
      const list = this.exits().map((e) => ({ e, r: this.path(Math.floor(e.x / 16), Math.floor(e.y / 16), 9 + tries * 8, 1) })).filter((k) => k.r).sort((a, b) => a.r!.length - b.r!.length);
      if (!list.length) {
        this.tick(20);
        continue;
      }
      const { e } = list[0];
      if (e.n < 0) {
        this.goto(e.x, e.y, { wade: 9 + tries * 8, max: 100 });
        for (let k = 0; k < 3; k++) {
          for (let q = 0; q < 60 && this.app.top === g; q++) {
            this.keys('up');
            this.tick();
          }
          this.keys();
          this.settle('Rentrer (');
          if (this.g !== g) return true;
        }
      } else {
        const ref = g.ents.find((q) => q instanceof Refuge && q.n === e.n)!;
        if (this.goto(ref.x, ref.y, { near: 1, wade: 9 + tries * 8, max: 100 })) {
          for (let k = 0; k < 4 && this.g === g; k++) {
            this.tick(3);
            if (g.focus !== ref) this.goto(ref.x + 6, ref.y + 9, { max: 2 });
            this.tap('act');
            this.settle(g.p.bell !== null ? 'Confier' : 'Attendre');
          }
          if (this.g !== g) return true;
        }
      }
      if (this.g !== g) return true;
    }
    return false;
  }
  bell(n: number): boolean {
    const g = this.g!, b = g.ents.find((e) => e instanceof BellEnt && e.n === n);
    if (!b || !this.use(b)) return false;
    this.settle();
    if (g.p.bell !== n) return false;
    this.say(`porte ${BELLS[n].name} (marée à ${Math.round(g.tide * 100)} %)`);
    this.home();
    return this.app.state.bells.includes(BELLS[n].id);
  }
  doMare() {
    const g = this.g!, m = g.w.marks.mare;
    // Tranchée plein sud, du chenal vers la mare.
    const x = m.x - 1;
    let top = m.y;
    while (g.t.depth((top + 1) * W + x) > 3) top++;
    for (let y = top + 1; y < m.y + 8; y++) if (g.t.h[y * W + x] > -78 - 15) {
      if (!this.digTile(x, y, 3)) this.say(`case ${x},${y} non creusée`);
      if (this.g !== g) return;
    }
    for (let k = 0; k < 40 && g.t.depth(m.y * W + m.x) > 7; k++) this.tick(15);
    this.say(`mare : profondeur ${g.t.depth(m.y * W + m.x).toFixed(1)} à ${Math.round(g.tide * 100)} %`);
    this.bell(0);
  }
  doSleeper() {
    const g = this.g!, s = g.ents.find((e) => e instanceof Sleeper) as Sleeper;
    if (!s.hasBell) return void this.bell(1);
    const t = g.t, deep = (i: number) => t.base[i] - t.h[i] >= 12;
    const X = Math.floor(s.x / 16), Y = Math.floor(s.y / 16);
    for (const dx of [5, -5]) for (const dy of [0, 1, -1]) this.digTile(X + dx, Y + dy, 2);
    if (this.g !== g) return;
    this.use(s);
    for (let k = 0; k < 2000 && s.hasBell && this.g === g && g.p.heat > 24; k++) {
      if (this.app.top !== g) this.settle();
      if (s.st === 'tombe' && !s.struck) {
        this.goto(s.x, s.y + 10, { near: 1, max: 3, stop: () => s.near(g) < 24 });
        this.face(s.x, s.y - 4);
        this.tap('tool');
        this.tick(20);
        continue;
      }
      // Choisir une case creuse et se placer derrière elle, dans l'axe du crabe.
      let best: [number, number] | null = null, bd = 1e9;
      for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) {
        const q = (Y + j) * W + X + i;
        if (!deep(q) || t.solid[q]) continue;
        const px = tx(X + i), py = tx(Y + j), l = Math.hypot(px - s.x, py - s.y);
        if (l < 26) continue;
        const gx = px + ((px - s.x) / l) * 30, gy = py + ((py - s.y) / l) * 30, d = Math.hypot(gx - g.p.x, gy - g.p.y);
        if (d < bd && !t.blocked(gx, gy)) { bd = d; best = [gx, gy]; }
      }
      if (!best) {
        this.digTile(X + (s.x > tx(X) ? -4 : 4), Y + (k % 3) - 1, 2);
        continue;
      }
      if (bd > 9) this.goto(best[0], best[1], { max: 0.5, stop: () => s.st === 'tombe' && !s.struck }) || this.tick(4);
      else this.tick(4);
    }
    this.say(s.hasBell ? `Dormeur invaincu (reste ${s.hp}, chaleur ${Math.round(g.p.heat)})` : `Dormeur renversé trois fois (chaleur ${Math.round(g.p.heat)}, marée ${Math.round(g.tide * 100)} %)`);
    if (this.g === g && !s.hasBell) this.bell(1);
  }
  doWreck() {
    const g = this.g!, m = g.w.marks.esperance;
    if (!this.goto(tx(113), tx(138), { wade: 9 })) return this.say('L’Espérance inaccessible');
    const i = 138 * W + 115;
    this.tap('t4');
    this.face(tx(114), tx(138) - 6);
    this.tap('tool');
    this.tick(5);
    if (!g.pump) return this.say('pompe non posée');
    const s = g.tide;
    for (let k = 0; k < 60 * 80 && g.t.depth(i) > 6 && this.g === g; k++) this.tick();
    this.say(`cale vidée en ${Math.round((g.tide - s) * g.length)} s`);
    const pipe = g.ents.find((e) => e instanceof Relic && e.n === 8);
    if (pipe) {
      this.use(pipe);
      this.settle();
    }
    this.bell(2);
  }
  doOrgues() {
    const g = this.g!;
    for (const n of LULLABY) {
      const o = g.ents.find((e) => e instanceof Organ && e.n === n)!;
      if (!this.use(o)) return this.say('colonne inaccessible ' + n);
      this.tick(10);
    }
    this.tick(90);
    this.bell(3);
  }
  doYs() {
    const g = this.g!;
    for (const n of [1, 2, 3]) {
      const l = g.ents.find((e) => e instanceof Lever && e.n === n)!;
      for (let k = 0; k < 40 && !g.gates.includes(n); k++) {
        if (!this.use(l)) return this.say('levier inaccessible ' + n);
        this.tick(60);
        if (this.g !== g) return;
      }
      if (!g.gates.includes(n)) return this.say('levier bloqué ' + n);
      this.say(`vanne ${n} ouverte à ${Math.round(g.tide * 100)} %`);
    }
    const c = g.w.marks.reine;
    for (let k = 0; k < 60 && g.t.depth(c.y * W + c.x) > 7; k++) this.tick(30);
    this.bell(4);
  }
  doRefuge(n: number) {
    const g = this.g!, e = g.ents.find((q) => q instanceof Refuge && q.n === n)!;
    const ok = this.use(e);
    this.settle();
    this.say(g.S.refuges[n] ? 'répare ' + REFUGES[n].name : `${REFUGES[n].name} non réparé (accès ${ok}, marée ${Math.round(g.tide * 100)} %, moi ${Math.round(g.p.x / 16)},${Math.round(g.p.y / 16)})`);
  }
  doDolphin() {
    const g = this.g!, d = g.ents.find((e) => e instanceof Dolphin);
    if (!d) return;
    const X = Math.floor(d.x / 16), Y = Math.floor(d.y / 16);
    for (const dx of [-2, -1, 0, 1, 2, 0]) this.digTile(X + dx, Y + (dx === 0 ? 1 : -1), 1);
    for (const dx of [-1, 1]) if (!g.S.flags.dauphin) this.digTile(X + dx, Y + 1, 1);
    this.tick(5);
    this.settle();
    this.say('dauphin : ' + (g.S.flags.dauphin ? 'sauvé' : 'raté'));
  }
  /** Ramasse ce qui est à portée tant que le temps le permet. */
  gather(filter?: (e: Ent) => boolean, limit = 999) {
    const skip = new Set<Ent>();
    for (let n = 0; n < limit; n++) {
      const g = this.g;
      if (!g || g.mode !== 'mer' || !this.safe()) return;
      const low = g.day.low, full = g.basketTotal() >= g.cap;
      const cand = g.ents.filter((e) => !e.dead && !skip.has(e) && (!filter || filter(e)) && g.t.depthAt(e.x, e.y) < (e instanceof Relic || e instanceof Unique ? (g.S.tools.includes('casque') ? 40 : 14) : 7) && g.t.h[g.t.tileAt(e.x, e.y)] > low + 2 && (
        e instanceof Relic || e instanceof Bottle || e instanceof Chest || (e instanceof Unique && (e.kind !== 'huile' || !full)) || (!full && (e instanceof Pickup || e instanceof Burrow || e instanceof Mussels || (e instanceof Swimmer && e.dry) || (e instanceof Swimmer && g.S.tools.includes('epuisette')) || (e instanceof Walker && g.S.tools.includes('epuisette'))))));
      if (!cand.length) return;
      const val = (e: Ent) => (e instanceof Relic || e instanceof Bottle || e instanceof Unique ? 300 : e instanceof Chest ? 160 : 'item' in e && ITEMS[e.item as string].mat ? 60 : 0);
      cand.sort((a, b) => a.near(g) - val(a) - (b.near(g) - val(b)));
      const e = cand[0];
      skip.add(e);
      if (e instanceof Burrow || (e instanceof Relic && e.hidden)) this.digTile(Math.floor(e.x / 16), Math.floor(e.y / 16), 1);
      else if (e instanceof Swimmer || e instanceof Walker) {
        this.tap('t2');
        for (let k = 0; k < 10 && !e.dead && this.safe(); k++) {
          if (!this.goto(e.x, e.y, { near: 1, max: 5, stop: () => e.near(g) < 20 })) break;
          this.face(e.x, e.y - 3);
          this.tap('tool');
          this.tick(26);
        }
      } else this.use(e);
      this.settle();
    }
  }
  finale(): string {
    const g = this.g!;
    for (const n of RHYME) {
      const s = g.ents.find((e) => e instanceof Stand && e.n === n)!;
      if (!this.use(s)) return 'socle inaccessible ' + n;
      this.tick(5);
    }
    this.say(`cinq cloches sonnées à ${Math.round(g.tide * 100)} %`);
    if (g.S.flags.battant) {
      const s = g.ents.find((e) => e instanceof Stand && e.n === 5)!;
      if (!this.use(s)) return 'Sourde inaccessible';
    }
    for (let k = 0; k < 1200 && this.g; k++) this.tick();
    return this.app.state.endings.join(',');
  }
  /** Une journée entière. Renvoie la durée de la sortie. */
  day(): number {
    const S = this.app.state, d = S.day, low = TIDES[d - 1].low;
    this.village();
    const has = (b: string) => S.bells.includes(b), open = (h: number) => low < h - 4;
    let goal: (() => void) | null = null, ref = -1;
    if (S.quests.mare === 'active' && !has('cadette') && open(-90)) goal = () => this.doMare();
    else if (S.quests.dormeuse && !has('dormeuse') && open(-160)) [goal, ref] = [() => this.doSleeper(), S.refuges[1] ? 1 : 0];
    else if (S.tools.includes('pompe') && !has('noyee') && open(-176)) [goal, ref] = [() => this.doWreck(), S.refuges[2] ? 2 : 0];
    else if (S.quests.berceuse && !has('chanteuse') && open(-202)) [goal, ref] = [() => this.doOrgues(), S.refuges[3] ? 3 : S.refuges[1] ? 1 : 0];
    else if (d >= 24 && !has('reine')) [goal, ref] = [() => this.doYs(), S.refuges[4] ? 4 : S.refuges[3] ? 3 : 2];
    else if (TIDES[d - 1].event === 'dauphin') goal = () => this.doDolphin();
    const broken = S.refuges.findIndex((r, n) => !r && open(this.g!.t.base[REFUGES[n].y * W + REFUGES[n].x]) && (n > 0 || S.quests.refuge1));
    if (this.casual) goal = null;
    if (!goal && broken >= 0) goal = () => this.doRefuge(broken);
    if (ref < 0) for (let n = 4; n >= 0; n--) if (S.refuges[n] && open(this.g!.t.base[REFUGES[n].y * W + REFUGES[n].x] - 14)) { ref = d % 3 === 0 ? Math.max(0, n - 1) : n; break; }
    if (goal && ref >= 0 && !S.refuges[ref]) ref = S.refuges[0] ? 0 : -1;
    this.leave(ref);
    const g = this.g!;
    this.settle();
    const t0 = g.time;
    // Attendre que la mer descende assez pour l'objectif.
    if (goal) {
      while (this.g === g && g.level() > low + 6 && g.tide < 0.33) {
        this.gather(undefined, 1);
        this.tick(20);
      }
      if (this.g === g) goal();
    }
    if (this.g === g && broken >= 0 && !S.refuges[broken] && this.safe()) this.doRefuge(broken);
    if (this.g === g) this.gather();
    if (this.g === g && !S.flags.comptine3 && open(-206)) {
      const s = g.ents.find((e) => e instanceof Stele)!;
      if (this.safe(60) && this.use(s)) this.settle();
    }
    for (let k = 0; k < 110 && this.g === g && this.safe(40); k++) {
      this.tick(120);
      this.gather();
    }
    const dur = g.time - t0;
    if (this.g === g) this.home();
    for (let k = 0; k < 30000 && this.g === g; k++) this.tick();
    for (let k = 0; k < 600 && this.app.fading; k++) this.tick();
    // Bilan
    for (let k = 0; k < 900 && !this.g; k++) {
      if (k % 50 === 49) this.tap('act');
      else this.tick();
    }
    while (this.app.fading) this.tick();
    return dur;
  }
  start() {
    startDay(this.app);
  }
}
