export type Action =
  | 'up' | 'down' | 'left' | 'right' | 'act' | 'tool' | 'alt'
  | 't1' | 't2' | 't3' | 't4' | 't5' | 'next' | 'prev'
  | 'bag' | 'map' | 'log' | 'pause' | 'back';

const KEYS: Record<string, Action[]> = {
  KeyW: ['up'], ArrowUp: ['up'], KeyS: ['down'], ArrowDown: ['down'],
  KeyA: ['left'], ArrowLeft: ['left'], KeyD: ['right'], ArrowRight: ['right'],
  KeyE: ['act'], Space: ['act'], Enter: ['act'],
  KeyJ: ['tool'], KeyX: ['tool'], KeyK: ['alt'], KeyC: ['alt'],
  Digit1: ['t1'], Digit2: ['t2'], Digit3: ['t3'], Digit4: ['t4'], Digit5: ['t5'],
  KeyR: ['next'], KeyF: ['prev'],
  KeyI: ['bag'], Tab: ['bag'], KeyM: ['map'], Semicolon: ['map'], KeyL: ['log'],
  Escape: ['pause', 'back'], KeyP: ['pause'], Backspace: ['back'],
};
/** Boutons de manette (disposition standard). */
const PAD: Record<number, Action[]> = {
  0: ['act'], 1: ['back', 'alt'], 2: ['tool'], 3: ['bag'], 4: ['prev'], 5: ['next'],
  8: ['map'], 9: ['pause'], 12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'],
};

/** État des commandes, sans dépendance au DOM : un robot de test peut le piloter. */
export class Input {
  held = new Set<Action>();
  private fresh = new Set<Action>();
  /** Souris en pixels de jeu. */
  mx = -1;
  my = -1;
  mouseMoved = false;
  clicked = false;
  mdown = false;
  rdown = false;
  wheel = 0;
  axis = { x: 0, y: 0 };

  press(a: Action) {
    if (!this.held.has(a)) this.fresh.add(a);
    this.held.add(a);
  }
  release(a: Action) {
    this.held.delete(a);
  }
  hit(a: Action) {
    return this.fresh.has(a);
  }
  down(a: Action) {
    return this.held.has(a);
  }
  /** Consomme un appui pour éviter qu'il traverse deux écrans. */
  eat(a: Action) {
    const h = this.fresh.has(a);
    this.fresh.delete(a);
    return h;
  }
  endFrame() {
    this.fresh.clear();
    this.clicked = false;
    this.mouseMoved = false;
    this.wheel = 0;
  }
  reset() {
    this.held.clear();
    this.endFrame();
    this.axis.x = this.axis.y = 0;
    this.mdown = this.rdown = false;
  }
}

export function bindDom(input: Input, canvas: HTMLCanvasElement, vw: number, vh: number, onGesture: () => void) {
  const down = new Map<string, Action[]>();
  addEventListener('keydown', (e) => {
    const acts = KEYS[e.code];
    if (!acts || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    onGesture();
    if (e.repeat) return;
    down.set(e.code, acts);
    acts.forEach((a) => input.press(a));
  });
  addEventListener('keyup', (e) => {
    const acts = down.get(e.code);
    down.delete(e.code);
    const still = new Set([...down.values()].flat());
    acts?.forEach((a) => still.has(a) || input.release(a));
  });
  addEventListener('blur', () => {
    down.clear();
    input.reset();
  });
  const pos = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    input.mx = Math.floor(((e.clientX - r.left) / r.width) * vw);
    input.my = Math.floor(((e.clientY - r.top) / r.height) * vh);
  };
  addEventListener('pointermove', (e) => {
    pos(e);
    input.mouseMoved = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    pos(e);
    onGesture();
    if (e.button === 0) input.clicked = input.mdown = true;
    if (e.button === 2) input.rdown = true;
  });
  addEventListener('pointerup', () => (input.mdown = input.rdown = false));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.wheel += Math.sign(e.deltaY);
  }, { passive: false });

  const padHeld = new Set<Action>();
  return function pollPad() {
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    if (!pad) return;
    const now = new Set<Action>();
    for (const [i, acts] of Object.entries(PAD)) if (pad.buttons[+i]?.pressed) acts.forEach((a) => now.add(a));
    const dz = (v: number) => (Math.abs(v) > 0.25 ? v : 0);
    const ax = dz(pad.axes[0] ?? 0), ay = dz(pad.axes[1] ?? 0);
    input.axis.x = ax;
    input.axis.y = ay;
    if (ax < -0.6) now.add('left');
    if (ax > 0.6) now.add('right');
    if (ay < -0.6) now.add('up');
    if (ay > 0.6) now.add('down');
    if (now.size) onGesture();
    now.forEach((a) => padHeld.has(a) || input.press(a));
    padHeld.forEach((a) => now.has(a) || input.release(a));
    padHeld.clear();
    now.forEach((a) => padHeld.add(a));
  };
}
