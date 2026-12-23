import type { Renderer } from '../gfx/renderer.ts';
import type { Input } from '../core/input.ts';
import type { Sound } from '../audio/audio.ts';
import type { Saves, Settings } from './save.ts';
import type { State } from './state.ts';

/** Un écran de la pile : le dernier reçoit les commandes. */
export interface Screen {
  /** Cache les écrans du dessous. */
  opaque?: boolean;
  /** L'écran du dessous continue de vivre (sans commandes). */
  live?: boolean;
  update(dt: number): void;
  draw(): void;
  onTop?(): void;
}

/** Services partagés. Ne dépend pas du navigateur : tout se teste sous Node. */
export class App {
  r: Renderer;
  input: Input;
  sound: Sound;
  saves: Saves;
  settings: Settings;
  stack: Screen[] = [];
  state!: State;
  slot = 0;
  time = 0;
  /** Libellés des touches selon la disposition du clavier. */
  keys: Record<string, string> = { move: 'ZQSD', act: 'E', tool: 'X', alt: 'C', bag: 'Tab', map: 'M', log: 'L', next: 'R' };
  onSettings: () => void = () => {};
  private trans: { t: number; dir: 1 | -1; mid: () => void } | null = null;

  constructor(r: Renderer, input: Input, sound: Sound, saves: Saves) {
    this.r = r;
    this.input = input;
    this.sound = sound;
    this.saves = saves;
    this.settings = saves.settings();
  }
  get top(): Screen | undefined {
    return this.stack[this.stack.length - 1];
  }
  push(s: Screen) {
    this.stack.push(s);
  }
  pop(s?: Screen) {
    if (s) this.stack = this.stack.filter((x) => x !== s);
    else this.stack.pop();
    this.top?.onTop?.();
  }
  /** Fondu au noir, action, puis retour. */
  fade(mid: () => void) {
    if (this.trans) return;
    this.trans = { t: 0, dir: 1, mid };
  }
  get fading() {
    return this.trans !== null;
  }
  replace(s: Screen) {
    this.stack = [s];
  }
  save(): boolean {
    return this.saves.write(this.slot, this.state);
  }

  tick(dt: number) {
    this.time += dt;
    this.r.time = this.time;
    if (this.trans) {
      const k = this.trans;
      k.t += dt * 2.6 * k.dir;
      if (k.dir === 1 && k.t >= 1) {
        k.t = 1;
        k.dir = -1;
        k.mid();
      } else if (k.dir === -1 && k.t <= 0) this.trans = null;
      this.r.fade = this.trans ? Math.min(1, Math.max(0, k.t)) : 0;
      this.input.endFrame();
      return;
    }
    const list = this.stack.slice(), top = list.length - 1;
    for (let i = 0; i <= top; i++) {
      let live = true;
      for (let j = i + 1; j <= top; j++) if (!list[j].live) live = false;
      if (i === top) list[i].update(dt);
      else if (live) (list[i] as Screen & { idle?: (dt: number) => void }).idle?.(dt);
    }
    this.input.endFrame();
  }
  draw() {
    this.r.ui.clear();
    let from = 0;
    this.stack.forEach((s, i) => s.opaque && (from = i));
    for (let i = from; i < this.stack.length; i++) this.stack[i].draw();
    this.r.present();
  }
}
