/**
 * Palette indexée : 16 rampes de 8 nuances. Un index = rampe * 8 + nuance.
 * Ombrer un pixel revient à glisser le long de sa rampe : la cohérence
 * chromatique est garantie par construction.
 */
export const T = 255; // transparent

export const INK = 0, SAND = 8, WET = 16, MUD = 24, ROCK = 32, BASALT = 40, GRASS = 48, KELP = 56,
  SEA = 64, YELLOW = 72, RUST = 80, WOOD = 88, SKIN = 96, YS = 104, CORAL = 112, GLOW = 120;

const KEYS: string[][] = [
  ['0b0e1a', '2a3350', '7d8ba6', 'f2efe2'], // encre
  ['4a3440', '8f6a5e', 'cfa582', 'f6e3bf'], // sable sec
  ['2e2a3d', '5f5262', '94807f', 'cdbdaa'], // sable mouillé
  ['221e28', '473d44', '6f6159', 'a39380'], // vase
  ['1c1d2b', '454659', '7d7d8c', 'c6c3c0'], // granite
  ['0f1424', '273349', '4d6079', '9fb2bf'], // basalte
  ['16262b', '35543f', '7a8f4f', 'cfcf86'], // lande
  ['1d1a1c', '4c3d22', '8c7430', 'd9bd5e'], // algues
  ['0c1c33', '17496a', '3b98a0', 'cdeee0'], // mer
  ['5a2a14', 'c2711c', 'f4b92a', 'fff3a0'], // ciré
  ['2a1020', '7a2a2c', 'c75a38', 'f5b27e'], // rouille
  ['1e1519', '50372e', '8f6645', 'd3ac78'], // bois
  ['4a2430', 'a35f4c', 'dfa077', 'fbdcb4'], // peau
  ['1b2a35', '4d7275', '9dbfa8', 'f1f3d2'], // pierre d'Ys
  ['35123a', '8e2f5f', 'e0708a', 'ffd0c4'], // corail
  ['0a2a4a', '1f7f9f', '6fe6d2', 'f2fff4'], // phosphorescence
];

export const RGB = new Uint8Array(128 * 3);
KEYS.forEach((keys, r) => {
  const c = keys.map((k) => [0, 2, 4].map((i) => parseInt(k.slice(i, i + 2), 16)));
  for (let s = 0; s < 8; s++) {
    const p = (s / 7) * 3, i = Math.min(2, Math.floor(p)), f = p - i;
    for (let k = 0; k < 3; k++) RGB[(r * 8 + s) * 3 + k] = Math.round(c[i][k] + (c[i + 1][k] - c[i][k]) * f);
  }
});

/** Décale une couleur le long de sa rampe. */
export function shade(idx: number, d: number): number {
  if (idx > 127) return idx;
  const s = (idx & 7) + d;
  return (idx & 0x78) | (s < 0 ? 0 : s > 7 ? 7 : s);
}

/** Tables précalculées : décalages -4..+4, et teintes sous-marines. */
export const SHIFT: Uint8Array[] = [];
for (let d = -4; d <= 4; d++) SHIFT.push(Uint8Array.from({ length: 256 }, (_, i) => shade(i, d)));
export const shift = (d: number) => SHIFT[(d < -4 ? -4 : d > 4 ? 4 : d) + 4];

export const UNDER1 = Uint8Array.from({ length: 256 }, (_, i) => (i > 127 ? i : SEA | Math.min(7, Math.max(2, (i & 7)))));
export const UNDER2 = Uint8Array.from({ length: 256 }, (_, i) => (i > 127 ? i : SEA | Math.min(5, Math.max(1, (i & 7) - 1))));

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Trame de Bayer 4×4, valeurs 0..15. */
export const BAYER = Uint8Array.from(B4);

/** Correspondance lettres → couleurs pour les sprites dessinés en texte. */
export const CH: Record<string, number> = { '.': T, ' ': T };
const def = (chars: string, ramp: number, shades: number[]) => [...chars].forEach((c, i) => (CH[c] = ramp + shades[i]));
def('01234567', INK, [0, 1, 2, 3, 4, 5, 6, 7]);
def('abcd', SAND, [2, 4, 6, 7]);
def('TUV', WET, [2, 4, 6]);
def('QRS', MUD, [2, 4, 6]);
def('efg', ROCK, [2, 4, 6]);
def('WXY', BASALT, [2, 4, 6]);
def('hij', GRASS, [2, 4, 6]);
def('klm', KELP, [2, 4, 6]);
def('nopq', SEA, [2, 4, 5, 7]);
def('rstu', YELLOW, [2, 4, 5, 7]);
def('vwx', RUST, [2, 4, 6]);
def('yzA', WOOD, [2, 4, 6]);
def('BCDE', SKIN, [2, 4, 5, 7]);
def('FGHI', YS, [2, 4, 5, 7]);
def('JKL', CORAL, [2, 4, 6]);
def('MNOP', GLOW, [2, 4, 5, 7]);
