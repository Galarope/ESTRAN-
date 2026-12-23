import { Ent } from './base.ts';
import type { Play } from '../play.ts';

/** Point d'interaction sans apparence propre. */
export class Spot extends Ent {
  text: string;
  fn: (g: Play) => void;
  constructor(x: number, y: number, text: string, fn: (g: Play) => void) {
    super(x, y);
    this.text = text;
    this.fn = fn;
    this.reach = 20;
  }
  label() {
    return this.text;
  }
  act(g: Play) {
    this.fn(g);
  }
  draw() {}
}
