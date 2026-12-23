import type { App } from '../game/engine.ts';
import { VW, VH } from '../gfx/renderer.ts';
import { INK, SEA, SAND, YELLOW, RUST, YS, GLOW, CORAL } from '../gfx/palette.ts';
import { prop, bell } from '../gfx/props.ts';
import { hero, npc, NPC_IDS } from '../gfx/people.ts';
import { wallTile } from '../gfx/props.ts';

export interface EndingDef { title: string; sub: string; pages: string[]; scene: (app: App, t: number) => void }

/** Nappe d'eau et ses rides, sur une portion d'écran. */
function water(app: App, sea: number, x0: number, y0: number) {
  const { fb } = app.r;
  fb.rect(x0, y0, VW - x0, VH - y0, sea);
  for (let y = y0 + (y0 & 1); y < VH; y += 2) for (let x = x0 - (x0 % 4); x < VW; x += 4) if (x >= x0 && Math.sin(x * 0.09 + y * 0.8 + app.time * 1.2) > 0.8) fb.rect(x, y, 3, 1, Math.min(sea + 2, sea | 7));
}
function sky(app: App, top: number, mid: number, sea: number, horizon = 112) {
  const { fb, mood } = app.r;
  mood.amb = 1;
  mood.tint = [1, 1, 1];
  app.r.camX = app.r.camY = 0;
  fb.clear(top);
  for (let y = 0; y < horizon; y++) fb.dither(0, y, VW, 1, mid, Math.floor((y / horizon) * 17));
  water(app, sea, 0, horizon);
}
const people = (app: App, ids: string[], x: number, y: number, gap = 18) => ids.forEach((id, k) => app.r.sprite(npc(id, Math.sin(app.time * 2 + k) > 0 ? 1 : 0), x + k * gap, y + (k % 2) * 3));

export const ENDINGS: Record<string, EndingDef> = {
  reponse: {
    title: 'La Réponse', sub: 'La sixième voix',
    pages: [
      'Tu frappes la Sourde. Elle a trois siècles de retard et une voix de pierre. Le son descend dans le trou, longtemps.',
      'Puis la mer répond. Pas une vague : un soupir. Elle remonte le long du sable comme on rentre chez soi, sans allumer, pour ne réveiller personne.',
      'Elle s’arrête au pied des murs d’Ys. Désormais, la ville émerge à chaque basse mer. On y va en carriole, un jour sur deux.',
      'Dahut n’est plus sur la place. À l’endroit où elle se tenait, il y a une corde de cloche, et la marque de deux mains.',
      'Port-Sourd a changé son panneau. Pépin a proposé « Port-Pas-Sourd ». On a gardé la phrase qu’il a peinte dessous : « Ici, on répond. »',
    ],
    scene: (app, t) => {
      sky(app, SEA + 4, SAND + 7, SEA + 4, 104);
      const { fb } = app.r;
      fb.ball(292, 70, 16, 16, YELLOW, 6, 7);
      for (let k = 0; k < 15; k++) app.r.sprite(wallTile(k % 3 ? 6 : 2, k * 5, true, false), 40 + k * 15, 98 + (k % 2) * 2);
      app.r.sprite(prop('chapelle'), 150, 104);
      fb.rect(0, 124, VW, 20, SAND + 5);
      fb.dither(0, 120, VW, 6, SAND + 6, 8);
      app.r.sprite(bell(5), 214 + Math.round(Math.sin(t * 2) * 3), 122);
      app.r.sprite(prop('socle'), 214, 134);
      app.r.sprite(hero('d', 0, true), 238, 134);
      people(app, NPC_IDS.filter((n) => n !== 'dahut'), 258, 134, 16);
    },
  },
  souffle: {
    title: 'Le Long Souffle', sub: 'Cinq cloches, et un silence',
    pages: [
      'La Reine ferme la porte. Les cinq voix se posent l’une sur l’autre, et l’air se met à trembler.',
      'La mer expire. Doucement, longuement, jusqu’au soir. Elle recouvre les Orgues, le Cimetière, le Gois. Elle recouvre Ys, une dernière fois.',
      'Elle s’arrête à la laisse de haute mer, exactement. Le village est debout. Personne n’ose applaudir.',
      'La nuit, pourtant, si l’on se tait, on entend cinq coups au large. Puis une attente. Toujours la même attente.',
      'Gwenolé reste longtemps à sa fenêtre. « Elle a posé la question », dit-il. « On n’a pas répondu. » (Une autre fin existe : il gardait quelque chose.)',
    ],
    scene: (app, t) => {
      sky(app, INK + 1, CORAL + 3, SEA + 2, 110);
      app.r.sprite(prop('phare'), 80, 150);
      for (let k = 0; k < 70; k++) app.r.fb.rect(0, 146 + k, 164 + Math.round(Math.sin(k * 0.31) * 5 + k * 0.5), 1, INK + 1);
      app.r.fb.ellipse(80, 148, 88, 9, INK + 1);
      app.r.sprite(npc('gwenole', Math.sin(t) > 0 ? 1 : 0), 120, 146);
      app.r.sprite(hero('u', 0, true), 138, 147);
      for (let k = 0; k < 5; k++) app.r.fb.ring(250 + k * 14, 128 + (k % 2) * 6, 3 + ((t * 5 + k * 3) % 12), SEA + 5, 0.4);
    },
  },
  barques: {
    title: 'Les Barques', sub: 'Une ville, c’est des gens',
    pages: [
      'La vague passe sous la grande barque comme une bête immense qui ne vous a pas vus. Josse tient la barre. Il chante faux.',
      'Quand la mer retombe, il n’y a plus de village. Il reste le phare, penché, et la marmite de Corentine, qui flotte.',
      'Vous êtes tous là. Bran compte à voix haute. Il recompte. Le compte est bon les deux fois.',
      'On rebâtira plus haut. Anselme a déjà choisi le mauvais emplacement. Aurélie tient une liste. Pépin a sauvé Le Têtu.',
      'Au fond, quelque part, quelqu’un attend encore une réponse. Mais cette fois, personne n’a fermé de porte.',
    ],
    scene: (app, t) => {
      sky(app, INK + 2, YELLOW + 5, SEA + 3, 108);
      const y = 142 + Math.round(Math.sin(t * 1.1) * 3);
      app.r.sprite(prop('phare'), 326, 178);
      water(app, SEA + 3, 290, 128);
      people(app, NPC_IDS.filter((n) => n !== 'dahut'), 122, y - 3, 17);
      app.r.sprite(hero('r', 0, true), 104, y - 2);
      for (let k = 0; k < 3; k++) app.r.sprite(prop('barque'), 122 + k * 46, y + 10);
    },
  },
  silence: {
    title: 'Port-Muet', sub: 'La mer a expiré',
    pages: [
      'La vague ne fait pas de bruit. C’est ce que tu retiendras. Un mur d’eau, et pas un bruit.',
      'Tu te réveilles sur la galerie du phare, dans la vareuse de Gwenolé. Il ne reste que la lumière qui tourne, et l’eau, partout, très calme.',
      'Des voix, au matin. Quelques-unes. Pas toutes. Tu les comptes comme il comptait les vagues.',
      'L’almanach est ouvert à la page blanche. En haut, une écriture d’enfant : « Marée 1 ».',
      'La lune, elle, recommence. (Rends les cinq cloches, ou gagne la confiance du village : la mer laisse toujours une autre marée.)',
    ],
    scene: (app) => {
      sky(app, INK, INK + 2, SEA + 1, 116);
      app.r.sprite(prop('phare'), 192, 196);
      water(app, SEA + 1, 0, 140);
      for (let k = 0; k < 9; k++) app.r.fb.rect(150 + k * 9, 142 + (k % 3) * 9, 7, 1, YELLOW + 4);
      app.r.fb.ball(60, 40, 12, 12, INK, 5, 7);
    },
  },
};
