import type { Play } from '../play.ts';
import { dist } from '../../core/math.ts';

/** Ce qu'on rencontre sur l'estran. */
export abstract class Ent {
  x: number;
  y: number;
  /** Identifiant stable : permet de retenir ce qui a été pris. */
  id = '';
  dead = false;
  /** Rayon d'interaction. */
  reach = 18;
  /** Tri d'affichage. */
  zy = 0;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  update(_g: Play, _dt: number): void {}
  abstract draw(g: Play): void;
  /** Libellé de l'action, ou vide si rien à faire. */
  label(_g: Play): string {
    return '';
  }
  act(_g: Play): void {}
  /** Coup de pelle ; vrai si le coup a porté. */
  hit(_g: Play): boolean {
    return false;
  }
  net(_g: Play): boolean {
    return false;
  }
  /** Répond à la conque : 0 non, 1 objet, 2 cloche. */
  echo(_g: Play): number {
    return 0;
  }
  dug(_g: Play): void {}
  near(g: Play) {
    return dist(this.x, this.y, g.p.x, g.p.y);
  }
  sub(g: Play) {
    return g.t.depthAt(this.x, this.y) * 0.8;
  }
  take(g: Play) {
    this.dead = true;
    if (this.id) g.taken.add(this.id);
  }
}
export const tx = (v: number) => v * 16 + 8;
