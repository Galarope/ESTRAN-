import { fbm, noise2, hash2, Rng } from '../core/rng.ts';
import { clamp, curve, smooth } from '../core/math.ts';
import { Terrain, W, H, M, WALL } from './terrain.ts';

export const Z = { VILLAGE: 0, GREVE: 1, BOUCHOTS: 2, GOIS: 3, LAMINAIRES: 4, COQUES: 5, ORGUES: 6, YS: 7, GOSIER: 8, LARGE: 9 } as const;
export const ZONE_NAMES = ['Port-Sourd', 'La Grève', 'Les Bouchots', 'Le Vieux Gois', 'La Forêt de laminaires', 'Le Cimetière des Coques', 'Les Orgues', 'Ys, la basse ville', 'Le Gosier', 'Le large'];

export interface Prop {
  kind: string;
  /** Position en cases (centre de la case de base). */
  x: number;
  y: number;
  v: number;
}
export interface World {
  t: Terrain;
  props: Prop[];
  marks: Record<string, { x: number; y: number }>;
}

/** Profil général du fond marin, du nord (village) au sud (Gosier). */
const PROFILE = [
  [26, 2], [28, -4], [44, -26], [62, -55], [80, -82], [96, -106], [110, -124], [125, -145], [142, -172],
  [150, -186], [160, -200], [172, -216], [176, -234], [190, -250], [206, -262], [209, -300], [215, -350], [219, -392], [224, -470],
] as const;

/** Les chenaux : premiers inondés, ils coupent la retraite. */
const GULLIES: [number, number][][] = [
  [[52, 34], [46, 48], [55, 62], [50, 76], [66, 92], [62, 104], [76, 112], [80, 128], [78, 146], [92, 158], [100, 168], [134, 172]],
  [[104, 32], [112, 46], [106, 60], [114, 74], [104, 90], [96, 104], [92, 122], [88, 140], [92, 158]],
  [[50, 76], [36, 84], [26, 92], [6, 96]],
];

export const REFUGES = [
  { x: 74, y: 84, name: 'Refuge du Gois', zone: Z.GOIS },
  { x: 58, y: 112, name: 'Refuge des Laminaires', zone: Z.LAMINAIRES },
  { x: 101, y: 119, name: 'Refuge des Coques', zone: Z.COQUES },
  { x: 72, y: 152, name: 'Refuge des Orgues', zone: Z.ORGUES },
  { x: 96, y: 170, name: 'Refuge de la Porte', zone: Z.YS },
];

function segDist(px: number, py: number, a: [number, number], b: [number, number]) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = clamp(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy), 0, 1);
  return Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t);
}
const pathDist = (x: number, y: number, p: [number, number][]) => {
  let d = 1e9;
  for (let i = 1; i < p.length; i++) d = Math.min(d, segDist(x, y, p[i - 1], p[i]));
  return d;
};

const GOIS: [number, number][] = [[80, 30], [80, 46], [74, 58], [78, 72], [74, 84], [78, 98], [84, 108]];

export function generateWorld(): World {
  const t = new Terrain();
  const props: Prop[] = [];
  const marks: World['marks'] = {};
  const rng = new Rng(2811);
  const at = (x: number, y: number) => y * W + x;
  const add = (kind: string, x: number, y: number, v = 0) => props.push({ kind, x, y, v });
  const solid = (x: number, y: number) => t.inside(Math.round(x), Math.round(y)) && (t.solid[at(Math.round(x), Math.round(y))] = 1);
  /** Zones où rien d'aléatoire ne doit pousser. */
  const keep = new Uint8Array(W * H);
  const reserve = (cx: number, cy: number, rx: number, ry = rx) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (t.inside(x, y) && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) keep[at(x, y)] = 1;
  };

  // ---- 1. Relief et zones ----
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = at(x, y);
      const side = Math.abs(x - 80 + (noise2(x * 0.05, y * 0.05, 5) - 0.5) * 12);
      const half = 60;
      const drop = side > half ? -smooth((side - half) / 20) * 720 : 0;
      let h = curve(PROFILE, y) + (fbm(x * 0.09, y * 0.09, 11) - 0.5) * 15 + (noise2(x * 0.33, y * 0.33, 23) - 0.5) * 5;
      for (const g of GULLIES) {
        const d = pathDist(x + (noise2(x * 0.2, y * 0.2, 31) - 0.5) * 4, y, g);
        if (d < 3.4 && y > 33) h -= 13 * smooth(1 - d / 3.4);
      }
      h += drop;
      t.h[i] = Math.round(h);
      let z: number = Z.GREVE;
      const qx = x + (noise2(x * 0.09, y * 0.09, 61) - 0.5) * 16 + (hash2(x, y, 63) - 0.5) * 2;
      const qy = y + (noise2(x * 0.09, y * 0.09, 62) - 0.5) * 14 + (hash2(x, y, 64) - 0.5) * 2;
      if (side > half + 5) z = Z.LARGE;
      else if (y < 28) z = Z.VILLAGE;
      else if (y >= 209) z = Z.GOSIER;
      else if (qy >= 174) z = Z.YS;
      else if (qy >= 147) z = Z.ORGUES;
      else if (qy >= 97) z = qx < 84 ? Z.LAMINAIRES : Z.COQUES;
      else if (qx > 91 && qy > 46) z = Z.BOUCHOTS;
      else if (qy > 62) z = Z.GOIS;
      t.zone[i] = z;
      // Matière du sol
      const n = fbm(x * 0.07, y * 0.07, 71), n2 = noise2(x * 0.16, y * 0.16, 91);
      let m: number = M.SAND;
      if (z === Z.GREVE) m = n > 0.64 ? M.SHINGLE : n2 > 0.86 ? M.ROCK : M.SAND;
      else if (z === Z.BOUCHOTS) m = n > 0.45 ? M.MUD : M.SAND;
      else if (z === Z.GOIS) m = n > 0.62 ? M.ROCK : n < 0.36 ? M.SEAGRASS : M.SAND;
      else if (z === Z.LAMINAIRES) m = n > 0.6 ? M.ROCK : M.KELPBED;
      else if (z === Z.COQUES) m = n > 0.6 ? M.MUD : n < 0.4 ? M.SILT : M.SAND;
      else if (z === Z.ORGUES) m = n > 0.44 ? M.BASALT : M.SILT;
      else if (z === Z.YS) m = M.SILT;
      else if (z === Z.GOSIER) m = M.ABYSS;
      t.mat[i] = m;
    }

  // ---- 2. Port-Sourd ----
  for (let y = 0; y < 29; y++)
    for (let x = 0; x < W; x++) {
      const i = at(x, y);
      const ex = (x - 81) / 36, ey = (y - 14) / 14.5;
      const r = ex * ex + ey * ey + (noise2(x * 0.3, y * 0.3, 7) - 0.5) * 0.22;
      const gate = x >= 78 && x <= 82;
      if (r < 0.8) {
        t.h[i] = Math.round(16 + (0.8 - r) * 12);
        t.mat[i] = M.GRASS;
        t.zone[i] = Z.VILLAGE;
      } else if (r < 1.12 && !(gate && y > 20)) {
        t.wall[i] = WALL.CLIFF;
        t.h[i] = 4;
        t.mat[i] = M.ROCK;
      } else if (y < 27 && !gate) {
        // Autour de l'îlot, la mer ne découvre pas.
        t.h[i] = Math.min(t.h[i], Math.round(-30 - Math.abs(x - 81) * 4 - (27 - y) * 8));
        t.mat[i] = M.ROCK;
        t.zone[i] = Z.LARGE;
      }
    }
  // Rues du village
  const street = (x0: number, y0: number, x1: number, y1: number, m: number = M.PATH) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.mat[at(x, y)] = m;
  };
  street(54, 14, 108, 15);
  street(79, 8, 81, 24);
  street(62, 9, 63, 15);
  street(98, 9, 99, 15);
  street(74, 11, 86, 18);
  street(60, 15, 61, 19);
  street(97, 15, 98, 19);
  // La cale : rampe pavée vers la grève
  for (let y = 21; y <= 34; y++)
    for (let x = 78; x <= 82; x++) {
      const i = at(x, y);
      t.wall[i] = 0;
      t.mat[i] = M.COBBLE;
      t.zone[i] = y < 28 ? Z.VILLAGE : Z.GREVE;
      t.h[i] = Math.round(curve([[21, 16], [27, 2], [34, -10]], y));
    }
  const building = (kind: string, x: number, y: number, w: number, d: number, v = 0) => {
    add(kind, x, y, v);
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) solid(x - Math.floor(w / 2) + i, y - j);
  };
  building('phare', 62, 8, 3, 2);
  building('maison', 72, 10, 5, 3, 0); // la maison de Nolwenn
  building('auberge', 90, 10, 6, 3);
  building('chapelle', 99, 8, 5, 3);
  building('forge', 60, 21, 5, 2);
  building('musee', 98, 21, 5, 2);
  building('maison', 70, 21, 5, 2, 1);
  building('maison', 90, 20, 5, 2, 2);
  building('puits', 83, 14, 1, 1);
  marks.home = { x: 72, y: 11 };
  marks.spawn = { x: 80, y: 13 };
  marks.cale = { x: 80, y: 28 };
  marks.gwenole = { x: 65, y: 9 };
  marks.corentine = { x: 91, y: 12 };
  marks.anselme = { x: 98, y: 10 };
  marks.bran = { x: 63, y: 20 };
  marks.aurelie = { x: 95, y: 20 };
  marks.pepin = { x: 77, y: 17 };
  marks.josse = { x: 84, y: 23 };
  marks.cloche = { x: 102, y: 10 };
  for (const [x, y] of [[84, 21], [76, 22]]) add('lampadaire', x, y);
  for (const [x, y, k] of [[86, 21, 'casiers'], [87, 23, 'filets'], [66, 22, 'casiers'], [74, 17, 'banc'], [86, 17, 'banc'], [93, 13, 'tonneau'], [94, 13, 'tonneau'], [57, 20, 'tonneau'], [103, 13, 'casiers']] as const) {
    add(k, x, y);
    solid(x, y);
  }
  for (let k = 0; k < 90; k++) {
    const x = rng.int(50, 112), y = rng.int(3, 24), i = at(x, y);
    if (t.mat[i] !== M.GRASS || t.solid[i] || t.wall[i] || t.solid[i + 1] || t.solid[i - 1] || t.solid[at(x, Math.min(H - 1, y + 1))]) continue;
    add(rng.pick(['ajonc', 'bruyere', 'herbe', 'herbe', 'pierre']), x, y, rng.int(0, 3));
  }

  // ---- 3. Le Vieux Gois ----
  for (let y = 33; y <= 110; y++)
    for (let x = 66; x < 92; x++) {
      const d = pathDist(x, y, GOIS);
      if (d < 1.3) {
        const i = at(x, y);
        t.h[i] = Math.round(curve(PROFILE, y) + 5);
        t.mat[i] = hash2(x, y, 3) < 0.86 ? M.COBBLE : M.SAND;
        keep[i] = 1;
      } else if (d < 2.6 && y > 38 && y % 7 === 0 && x % 3 === 0) add('piquet', x, y, 0);
    }

  const flatten = (cx: number, cy: number, r: number, h: number, m?: number) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if (!t.inside(x, y)) continue;
        const d = Math.hypot(x - cx, y - cy) / r;
        if (d > 1) continue;
        const i = at(x, y), k = smooth((1 - d) * 2);
        t.h[i] = Math.round(t.h[i] * (1 - k) + h * k);
        if (m !== undefined && d < 0.95) t.mat[i] = m;
      }
  };
  for (const r of REFUGES) {
    flatten(r.x, r.y, 4, curve(PROFILE, r.y) + 4);
    reserve(r.x, r.y, 4, 3);
  }

  // ---- 4. La Mare au Diable (cloche 1) : un bassin de roche, un seul bord de sable ----
  {
    const cx = 58, cy = 82, rim = -78;
    marks.mare = { x: cx, y: cy };
    for (let y = cy - 8; y <= cy + 8; y++)
      for (let x = cx - 9; x <= cx + 9; x++) {
        const d = Math.hypot((x - cx) / 1.15, y - cy) + (noise2(x * 0.5, y * 0.5, 41) - 0.5) * 0.9;
        const i = at(x, y);
        if (d < 4.6) {
          t.h[i] = Math.round(rim - 24 * smooth((4.9 - d) / 2));
          t.mat[i] = M.SILT;
        } else if (d < 8) {
          t.h[i] = rim;
          t.mat[i] = d < 6.4 ? M.ROCK : M.SAND;
        }
      }
    // Le bord sud-ouest est en sable, tout près d'un chenal.
    for (let y = cy + 1; y <= cy + 9; y++)
      for (let x = cx - 3; x <= cx + 1; x++) {
        const i = at(x, y);
        if (y < cy + 5) t.h[i] = rim - 24;
        else {
          t.mat[i] = M.SAND;
          t.h[i] = y >= cy + 8 ? rim - 27 : rim;
        }
      }
    for (let y = cy + 8; y <= 101; y++)
      for (let x = 46; x <= 68; x++) {
        const d = pathDist(x, y, [[cx - 1, cy + 8], [58, 95], [62, 101]]);
        if (d < 2) t.h[at(x, y)] = Math.min(t.h[at(x, y)], Math.round(rim - 26 - (y - cy - 8) * 0.8));
      }
    reserve(cx, cy, 10, 11);
    add('panneau', cx - 4, cy + 7, 0);
    solid(cx - 4, cy + 7);
  }

  // ---- 5. Bouchots ----
  for (let y = 53; y <= 86; y += 5)
    for (let x = 96; x <= 132; x++) {
      if ((x - 96) % 13 > 9) continue;
      const i = at(x, y);
      if (keep[i] || t.zone[i] !== Z.BOUCHOTS || t.mat[i] === M.ROCK) continue;
      add('bouchot', x, y, hash2(x, y) < 0.5 ? 0 : 1);
      if (x % 2 === 0) solid(x, y);
    }
  for (let y = 40; y < 60; y += 1) if (y % 2 === 0) { add('epi', 34, y); solid(34, y); }
  for (let x = 96; x < 112; x += 2) { add('epi', x, 40); solid(x, 40); }

  // ---- 6. Laminaires ----
  {
    const cx = 34, cy = 130;
    marks.dormeuse = { x: cx, y: cy };
    flatten(cx, cy, 9, -150, M.SAND);
    reserve(cx, cy, 9);
    marks.alliance = { x: 28, y: 108 };
    // Trou profond : il faut une tranchée, la pompe ou le scaphandre.
    flatten(28, 108, 6, -126, M.KELPBED);
    flatten(28, 108, 2.6, -142, M.ROCK);
    reserve(28, 108, 6);
  }
  for (let y = 98; y <= 145; y++)
    for (let x = 22; x <= 82; x++) {
      const i = at(x, y);
      if (t.zone[i] !== Z.LAMINAIRES || keep[i]) continue;
      const n = fbm(x * 0.16, y * 0.13, 201);
      if (n > 0.66 && hash2(x, y, 9) < 0.75) {
        add('rocher', x, y, rng.int(0, 5));
        solid(x, y);
      } else if (n > 0.44 && n < 0.62 && hash2(x, y, 8) < 0.3) add('laminaire', x, y, rng.int(0, 5));
      else if (hash2(x, y, 12) < 0.05) add('algue', x, y, rng.int(0, 2));
    }

  // ---- 7. Cimetière des Coques ----
  const wreck = (cx: number, cy: number, rx: number, ry: number, ang: number, floor: number, breach: number[], name?: string) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const f = (x: number, y: number) => {
      const u = (x - cx) * ca + (y - cy) * sa, v = -(x - cx) * sa + (y - cy) * ca;
      // Proue effilée, poupe carrée
      const k = v < 0 ? 1 - ((-v / ry) ** 2) * 0.95 : 1 - Math.max(0, v / ry - 0.75) * 0.8;
      return Math.max(Math.abs(u) / (rx * Math.max(0.12, k)), Math.abs(v) / ry);
    };
    const R = Math.ceil(Math.max(rx, ry)) + 1;
    for (let y = cy - R; y <= cy + R; y++)
      for (let x = cx - R; x <= cx + R; x++) {
        if (f(x, y) > 1) continue;
        const i = at(x, y);
        // Les diagonales comptent : l'eau s'y glisserait.
        let edge = false;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (f(x + a, y + b) > 1) edge = true;
        t.h[i] = floor;
        t.mat[i] = M.PLANK;
        keep[i] = 1;
        if (edge) t.wall[i] = WALL.HULL;
      }
    for (let k = 0; k < breach.length; k += 2) {
      const i = at(breach[k], breach[k + 1]);
      t.wall[i] = 0;
      t.h[i] = floor + (name ? 15 : 1);
      t.mat[i] = M.SILT;
    }
    if (name) marks[name] = { x: cx, y: cy };
    reserve(cx, cy, Math.min(rx, ry) + 3);
  };
  wreck(119, 136, 4.6, 10, 0.25, -186, [114, 138, 114, 139], 'esperance');
  wreck(94, 108, 3.6, 7, -0.5, -120, [91, 110, 92, 110, 91, 111, 92, 111, 90, 110]);
  wreck(126, 112, 3.4, 7, 1.2, -124, [126, 115, 127, 115, 125, 115]);
  wreck(106, 142, 3.4, 6, 0.9, -170, [104, 139, 105, 139, 105, 140, 104, 140]);
  wreck(134, 126, 3.2, 6, 0.1, -146, [131, 127, 131, 128, 132, 127]);
  add('mat', 122, 126, 0);
  add('mat', 98, 114, 1);
  add('mat', 112, 130, 1);
  add('ancre', 110, 118, 0);
  solid(110, 118);
  add('ancre', 128, 143, 0);
  solid(128, 143);
  marks.canot = { x: 110, y: 106 };

  // ---- 8. Les Orgues ----
  {
    const cx = 46, cy = 161;
    marks.orgues = { x: cx, y: cy };
    flatten(cx, cy, 8, -196, M.BASALT);
    reserve(cx, cy, 8);
    marks.stele = { x: 84, y: 162 };
    flatten(84, 162, 3, -200, M.BASALT);
    reserve(84, 162, 3);
  }
  for (let y = 147; y <= 172; y++)
    for (let x = 22; x <= 138; x++) {
      const i = at(x, y);
      if (t.zone[i] !== Z.ORGUES || keep[i]) continue;
      const n = fbm(x * 0.14, y * 0.17, 303);
      if (GULLIES.some((g) => pathDist(x, y, g) < 3)) continue;
      if (n > 0.585) {
        t.wall[i] = WALL.BASALT;
        t.mat[i] = M.BASALT;
      } else if (n > 0.55 && hash2(x, y, 5) < 0.3) {
        add('rocher', x, y, 6 + rng.int(0, 1));
        solid(x, y);
      }
    }

  buildYs(t, add, marks, keep, at);
  buildGosier(t, add, marks, at);

  // Petites mares éparses : les garde-manger de l'estran.
  const mares: { x: number; y: number }[] = [];
  for (let k = 0; k < 900 && mares.length < 46; k++) {
    const x = rng.int(26, 134), y = rng.int(36, 170), z = t.zone[at(x, y)];
    let ok = z !== Z.LARGE && !mares.some((m) => Math.hypot(m.x - x, m.y - y) < 8) && !GULLIES.some((g) => pathDist(x, y, g) < 5);
    for (let j = -3; j <= 3 && ok; j++) for (let i = -3; i <= 3 && ok; i++) {
      const n = at(x + i, y + j);
      if (keep[n] || t.solid[n] || t.wall[n]) ok = false;
    }
    if (!ok) continue;
    const r = rng.range(1.7, 3), deep = rng.range(8, 14);
    const rim = Math.round(curve(PROFILE, y) + 1);
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const d = Math.hypot(i, j * 1.15) + (noise2((x + i) * 0.6, (y + j) * 0.6, 77) - 0.5) * 0.9, n = at(x + i, y + j);
      if (d < r) t.h[n] = Math.round(rim - deep * smooth((r - d) / 1.4 + 0.25));
      else if (d < r + 1.2) t.h[n] = rim;
      if (d < r + 1.2) keep[n] = 1;
    }
    mares.push({ x, y });
    marks['petiteMare' + (mares.length - 1)] = { x, y };
  }
  // Faubourgs noyés, hors des murs d'Ys
  for (let y = 176; y < 206; y++) for (let x = 24; x < 138; x++) {
    const i = at(x, y);
    if (keep[i] || t.zone[i] === Z.LARGE || t.wall[i]) continue;
    const n = fbm(x * 0.18, y * 0.18, 404), r = hash2(x, y, 405);
    if (n > 0.6 && r < 0.5) add('corail', x, y, Math.floor(r * 8));
    else if (n < 0.38 && r < 0.12) { add('rocher', x, y, 7); solid(x, y); }
    else if (r > 0.985) add('gravats', x, y, 0);
  }

  // ---- 9. Rochers, algues et piquets épars ----
  for (let y = 36; y < 172; y++)
    for (let x = 20; x < 140; x++) {
      const i = at(x, y), z = t.zone[i];
      if (keep[i] || t.solid[i] || t.wall[i] || z === Z.LARGE || t.mat[i] === M.COBBLE) continue;
      const r = hash2(x, y, 55);
      if (t.mat[i] === M.ROCK && r < 0.16) {
        add('rocher', x, y, Math.floor(hash2(x, y, 56) * 6));
        solid(x, y);
      } else if (z !== Z.LAMINAIRES && r > 0.985) add('algue', x, y, Math.floor(hash2(x, y, 57) * 3));
      else if (z === Z.COQUES && r > 0.972) add('membrure', x, y, Math.floor(hash2(x, y, 58) * 2));
    }

  // Bord de carte : toujours en eau profonde.
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) t.h[at(x, y)] = -700;
  for (let x = 0; x < W; x++) t.h[at(x, H - 1)] = -700;

  t.base.set(t.h);
  t.computeSills();
  return { t, props, marks };
}

function buildYs(t: Terrain, add: (k: string, x: number, y: number, v?: number) => void, marks: World['marks'], keep: Uint8Array, at: (x: number, y: number) => number) {
  const X0 = 66, X1 = 126, Y0 = 174, Y1 = 207;
  const street = (y: number) => Math.round(curve([[174, -234], [190, -250], [207, -262]], y));
  for (let y = Y0; y <= Y1; y++)
    for (let x = X0; x <= X1; x++) {
      const i = at(x, y);
      t.h[i] = street(y);
      t.mat[i] = hash2(x, y, 81) < 0.88 ? M.PAVE : M.SILT;
      t.solid[i] = 0;
      t.zone[i] = Z.YS;
      keep[i] = 1;
      if (x === X0 || x === X1 || y === Y0 || y === Y1) t.wall[i] = WALL.YS;
    }
  // Le glacis devant la porte
  for (let y = 169; y < Y0; y++) for (let x = 93; x <= 99; x++) {
    const i = at(x, y);
    t.wall[i] = 0;
    t.solid[i] = 0;
    t.h[i] = Math.round(curve([[169, -212], [174, -234]], y));
    t.mat[i] = hash2(x, y, 82) < 0.6 ? M.PAVE : M.SILT;
  }
  const open = (x: number, y: number) => (t.wall[at(x, y)] = 0);
  for (const x of [95, 96, 97]) open(x, Y0); // porte nord
  for (const y of [188, 189]) open(X0, y); // brèche ouest
  for (const x of [83, 84, 85]) open(x, Y1); // brèche sud, vers le Gosier

  // Cathédrale : la nef est une cuvette
  const C = { x0: 87, x1: 105, y0: 195, y1: 206 };
  const inC = (x: number, y: number, m = 0) => x >= C.x0 - m && x <= C.x1 + m && y >= C.y0 - m && y <= C.y1 + m;
  const inCanal = (x: number, y: number, m = 0) => x >= 105 - m && y >= 197 - m && y <= 205 + m;
  const plaza = (x: number, y: number) => Math.hypot(x - 96, (y - 188) * 1.2) < 6.5;

  // Pâtés de maisons
  for (let by = 0; by < 6; by++)
    for (let bx = 0; bx < 8; bx++) {
      const x0 = X0 + 3 + bx * 7 + (bx > 3 ? 2 : 0), y0 = Y0 + 3 + by * 5;
      const w = 4 + (hash2(bx, by, 5) < 0.5 ? 1 : 0), d = 3;
      let ok = x0 + w < X1 - 1 && y0 + d < Y1 - 1;
      for (let y = y0 - 1; y <= y0 + d && ok; y++)
        for (let x = x0 - 1; x <= x0 + w && ok; x++) {
          if (inC(x, y, 1) || inCanal(x, y, 1) || plaza(x, y) || (x >= 94 && x <= 98)) ok = false;
          for (const [lx, ly] of [[118, 180], [72, 202], [73, 179]]) if (Math.hypot(x - lx, y - ly) < 2.5) ok = false;
        }
      if (!ok) continue;
      const ruin = hash2(bx, by, 6) < 0.34;
      for (let y = y0; y < y0 + d; y++)
        for (let x = x0; x < x0 + w; x++) {
          const edge = x === x0 || x === x0 + w - 1 || y === y0;
          if (!ruin) t.wall[at(x, y)] = WALL.HOUSE;
          else if (edge && hash2(x, y, 7) < 0.85) t.wall[at(x, y)] = WALL.YS;
        }
      if (ruin) marks['ruine' + Object.keys(marks).filter((k) => k.startsWith('ruine')).length] = { x: x0 + (w >> 1), y: y0 + 1 };
    }
  for (let y = C.y0; y <= C.y1; y++)
    for (let x = C.x0; x <= C.x1; x++) {
      const i = at(x, y);
      t.mat[i] = M.PAVE;
      const edge = x === C.x0 || x === C.x1 || y === C.y0 || y === C.y1;
      if (edge) t.wall[i] = WALL.YS;
      else {
        t.h[i] = y === C.y0 + 1 ? -266 : -278;
        if ((x === 91 || x === 101) && y % 3 === 0) t.wall[i] = WALL.YS; // piliers
      }
    }
  for (const x of [95, 96, 97]) {
    open(x, C.y0);
    t.h[at(x, C.y0)] = -256;
  }
  // Canaux en cascade : nef → B → A → douve
  const dig = (x0: number, x1: number, y0: number, y1: number, h: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = at(x, y);
      t.h[i] = h;
      t.wall[i] = 0;
      t.solid[i] = 0;
      t.mat[i] = M.PAVE;
      keep[i] = 1;
    }
  };
  dig(106, 111, 199, 203, -281);
  dig(113, 118, 198, 204, -284);
  dig(120, 125, 200, 202, -288);
  const gate = (n: number, x: number, y: number, h: number) => {
    const i = at(x, y);
    t.h[i] = h;
    t.mat[i] = M.PAVE;
    t.wall[i] = WALL.GATE;
    marks['vanne' + n] = { x, y };
  };
  gate(3, 105, 201, -280);
  gate(2, 112, 201, -283);
  gate(1, 119, 201, -286);
  // La douve sort par le mur est
  for (let x = X1; x < W - 1; x++) for (let y = 200; y <= 202; y++) {
    const i = at(x, y);
    t.wall[i] = 0;
    t.solid[i] = 0;
    t.h[i] = Math.min(t.h[i], -289 - (x - X1) * 3);
    t.mat[i] = x < 132 ? M.PAVE : M.ABYSS;
  }
  marks.levier1 = { x: 118, y: 180 };
  marks.levier2 = { x: 72, y: 202 };
  marks.levier3 = { x: 73, y: 179 };
  marks.reine = { x: 96, y: 204 };
  marks.dahut = { x: 96, y: 187 };
  add('statue', 96, 187, 0);
  t.solid[at(96, 187)] = 1;
  for (const [x, y] of [[92, 177], [100, 177], [92, 183], [100, 183], [90, 191], [102, 191], [84, 200], [84, 194]]) {
    if (t.wall[at(x, y)]) continue;
    add('lampeYs', x, y, 0);
    t.solid[at(x, y)] = 1;
  }
  for (let y = Y0 + 1; y < Y1; y++)
    for (let x = X0 + 1; x < X1; x++) {
      const i = at(x, y);
      if (t.wall[i] || t.solid[i] || t.h[i] < street(y) - 3) continue;
      const wallN = t.wall[at(x, y - 1)] > 0;
      const r = hash2(x, y, 91);
      if (wallN && r < 0.22) add('corail', x, y, Math.floor(r * 18));
      else if (r > 0.985) add('gravats', x, y, 0);
    }
}

function buildGosier(t: Terrain, add: (k: string, x: number, y: number, v?: number) => void, marks: World['marks'], at: (x: number, y: number) => number) {
  const cx = 88, cy = 216;
  for (let y = 208; y < H - 1; y++)
    for (let x = 60; x < 118; x++) {
      const i = at(x, y);
      if (t.zone[i] === Z.LARGE) continue;
      const d = Math.hypot((x - cx) / 1.7, y - cy);
      t.wall[i] = 0;
      t.solid[i] = 0;
      if (d > 7.2 && !(x >= 82 && x <= 86 && y < 214)) {
        if (d < 10 || y < 211) {
          t.wall[i] = WALL.BASALT;
          t.h[i] = -300;
        }
      } else {
        t.h[i] = Math.round(curve([[208, -264], [213, -320], [216, -350], [222, -366]], y));
        t.mat[i] = M.ABYSS;
      }
    }
  marks.gosier = { x: cx, y: cy };
  // Le trou, au centre
  for (let y = cy - 1; y <= cy + 2; y++) for (let x = cx - 3; x <= cx + 3; x++) if (Math.hypot((x - cx) / 1.5, y - cy - 0.5) < 2) t.solid[at(x, y)] = 1;
  add('trou', cx, cy + 1, 0);
  const pos = [[78, 214], [80, 219], [88, 221], [96, 219], [98, 214]];
  pos.forEach(([x, y], k) => (marks['socle' + k] = { x, y }));
  marks.sourde = { x: 88, y: 212 };
}
