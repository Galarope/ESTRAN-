import type { Surface } from './surface.ts';

/**
 * Police originale dessinée pour Estran. Capitales : 7 px, bas de casse : 5 px,
 * jambages : 2 px. Les accents sont composés à l'exécution.
 */
const G: Record<string, string> = {
  A: '.##./#..#/#..#/####/#..#/#..#/#..#', B: '###./#..#/#..#/###./#..#/#..#/###.',
  C: '.###/#.../#.../#.../#.../#.../.###', D: '###./#..#/#..#/#..#/#..#/#..#/###.',
  E: '####/#.../#.../###./#.../#.../####', F: '####/#.../#.../###./#.../#.../#...',
  G: '.###/#.../#.../#.##/#..#/#..#/.###', H: '#..#/#..#/#..#/####/#..#/#..#/#..#',
  I: '###/.#./.#./.#./.#./.#./###', J: '..##/...#/...#/...#/...#/#..#/.##.',
  K: '#..#/#..#/#.#./##../#.#./#..#/#..#', L: '#.../#.../#.../#.../#.../#.../####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#..#/##.#/##.#/#.##/#.##/#..#/#..#',
  O: '.##./#..#/#..#/#..#/#..#/#..#/.##.', P: '###./#..#/#..#/###./#.../#.../#...',
  Q: '.##./#..#/#..#/#..#/#..#/#.#./.#.#', R: '###./#..#/#..#/###./#.#./#..#/#..#',
  S: '.###/#.../#.../.##./...#/...#/###.', T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#..#/#..#/#..#/#..#/#..#/#..#/.##.', V: '#...#/#...#/#...#/.#.#./.#.#./.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', X: '#..#/#..#/.##./.##./.##./#..#/#..#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '####/...#/..#./.#../#.../#.../####',
  a: '//.##./...#/.###/#..#/.###', b: '#.../#.../###./#..#/#..#/#..#/###.', c: '//.##/#../#../#../.##',
  d: '...#/...#/.###/#..#/#..#/#..#/.###', e: '//.##./#..#/####/#.../.###', f: '.##/#../###/#../#../#../#..',
  g: '//.###/#..#/#..#/.###/...#/###.', h: '#.../#.../###./#..#/#..#/#..#/#..#', i: '#/./#/#/#/#/#',
  j: '.#/../.#/.#/.#/.#/.#/#.', k: '#.../#.../#..#/#.#./##../#.#./#..#', l: '#/#/#/#/#/#/#',
  m: '//####./#.#.#/#.#.#/#.#.#/#.#.#', n: '//###./#..#/#..#/#..#/#..#', o: '//.##./#..#/#..#/#..#/.##.',
  p: '//###./#..#/#..#/###./#.../#...', q: '//.###/#..#/#..#/.###/...#/...#', r: '//#.#/##./#../#../#..',
  s: '//.###/#.../.##./...#/###.', t: '.#./.#./###/.#./.#./.#./..#', u: '//#..#/#..#/#..#/#..#/.###',
  v: '//#...#/#...#/.#.#./.#.#./..#..', w: '//#.#.#/#.#.#/#.#.#/#.#.#/.#.#.', x: '//#..#/#..#/.##./#..#/#..#',
  y: '//#..#/#..#/#..#/.###/...#/###.', z: '//####/...#/.##./#.../####',
  ı: '//#/#/#/#/#',
  0: '.##./#..#/#.##/##.#/#..#/#..#/.##.', 1: '.#./##./.#./.#./.#./.#./###', 2: '.##./#..#/...#/..#./.#../#.../####',
  3: '###./...#/...#/.##./...#/...#/###.', 4: '#..#/#..#/#..#/####/...#/...#/...#', 5: '####/#.../###./...#/...#/#..#/.##.',
  6: '.##./#.../#.../###./#..#/#..#/.##.', 7: '####/...#/..#./..#./.#../.#../.#..', 8: '.##./#..#/#..#/.##./#..#/#..#/.##.',
  9: '.##./#..#/#..#/.###/...#/...#/.##.',
  '.': '//////#', '·': '///#', ',': '//////.#/#.', ':': '///#/./#', ';': '///.#/../.#/#.', '!': '#/#/#/#/#/./#',
  '?': '###./...#/...#/.##./.#../..../.#..', "'": '#/#', '’': '.#/.#/#.', '"': '#.#/#.#', '-': '////###', '–': '////####', '—': '////######',
  '+': '//..#../..#../#####/..#../..#..', '=': '///####/..../####', '/': '...#/...#/..#./..#./.#../.#../#...',
  '(': '.#/#./#./#./#./#./.#', ')': '#./.#/.#/.#/.#/.#/#.', '%': '#..#/...#/..#./..#./.#../.#../#..#',
  '×': '///#.#/.#./#.#', '«': '//..#.#/.#.#./#.#../.#.#./..#.#', '»': '//#.#../.#.#./..#.#/.#.#./#.#..',
  '…': '//////#.#.#', '°': '.#./#.#/.#.', '&': '.##../#..#./.##../##.#./#..#./#..#./.##.#', '*': '/#.#/.#./#.#',
  '>': '/#../.#./..#/.#./#..', '<': '/..#/.#./#../.#./..#', '•': '///##/##', '♪': '..#./..##/..#./..#./###./###.',
  '→': '//..#../...#./#####/...#./..#..', '♥': '/.#.#./#####/#####/.###./..#..', '[': '##/#./#./#./#./#./##', ']': '##/.#/.#/.#/.#/.#/##',
  '✓': '/....#/...#./#..#./.##../.#...', '☾': '.###./##.../#..../#..../#..../##.../.###.', '●': '.###./#####/#####/#####/#####/#####/.###.', '○': '.###./#...#/#...#/#...#/#...#/#...#/.###.',
};
const ACC: Record<string, string> = { aigu: '..#/.#.', grave: '#../.#.', circ: '.#./#.#', trema: '#.#' };
const COMP: Record<string, [string, string]> = {
  é: ['e', 'aigu'], è: ['e', 'grave'], ê: ['e', 'circ'], ë: ['e', 'trema'], à: ['a', 'grave'], â: ['a', 'circ'],
  î: ['ı', 'circ'], ï: ['ı', 'trema'], ô: ['o', 'circ'], û: ['u', 'circ'], ù: ['u', 'grave'], ü: ['u', 'trema'], ö: ['o', 'trema'],
  É: ['E', 'aigu'], È: ['E', 'grave'], Ê: ['E', 'circ'], À: ['A', 'grave'], Â: ['A', 'circ'], Î: ['I', 'circ'], Ô: ['O', 'circ'], Û: ['U', 'circ'],
};

interface Glyph { w: number; p: number[] }
const cache = new Map<string, Glyph>();
const parse = (s: string, dx = 0, dy = 0) => {
  const p: number[] = [];
  let w = 0;
  s.split('/').forEach((row, y) => {
    w = Math.max(w, row.length);
    [...row].forEach((c, x) => c === '#' && p.push(x + dx, y + dy));
  });
  return { w, p };
};
function glyph(c: string): Glyph {
  let g = cache.get(c);
  if (g) return g;
  if (COMP[c]) {
    const [b, a] = COMP[c];
    const base = parse(G[b]);
    const upper = b === b.toUpperCase() && b !== 'ı';
    const w = Math.max(base.w, b === 'ı' ? 3 : 0);
    const off = b === 'ı' ? 1 : 0;
    const rows = ACC[a].split('/').length;
    const acc = parse(ACC[a], Math.max(0, Math.floor((w - 2) / 2)), upper ? -3 : rows === 1 ? 0 : -1);
    g = { w, p: [...base.p.map((v, i) => (i % 2 ? v : v + off)), ...acc.p] };
  } else if (c === 'ç' || c === 'Ç') {
    const base = parse(G[c === 'ç' ? 'c' : 'C']);
    g = { w: base.w, p: [...base.p, 1, 7, 1, 8] };
  } else if (c === 'œ') g = parse('//.##.##./#..#..#/#..####/#..#.../.##.###');
  else if (c === 'Œ') g = parse('.#####/#..#../#..#../#..##./#..#../#..#../.#####');
  else g = parse(G[c] ?? G['?']);
  cache.set(c, g);
  return g;
}

export const LINE = 11;

export function textWidth(s: string): number {
  let w = 0;
  for (const c of s) w += c === ' ' || c === '\u00a0' ? 3 : glyph(c).w + 1;
  return Math.max(0, w - 1);
}

export function text(d: Surface, s: string, x: number, y: number, c: number, shadow = -1): number {
  x = Math.round(x);
  y = Math.round(y);
  if (shadow >= 0) {
    // Contour d'abord, lettres ensuite.
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(d, s, x + a, y + b, shadow);
  }
  for (const ch of s) {
    if (ch === ' ' || ch === '\u00a0') {
      x += 3;
      continue;
    }
    const g = glyph(ch);
    for (let i = 0; i < g.p.length; i += 2) d.px(x + g.p[i], y + g.p[i + 1], c);
    x += g.w + 1;
  }
  return x;
}
export const textC = (d: Surface, s: string, cx: number, y: number, c: number, sh = -1) => text(d, s, cx - textWidth(s) / 2, y, c, sh);
export const textR = (d: Surface, s: string, rx: number, y: number, c: number, sh = -1) => text(d, s, rx - textWidth(s), y, c, sh);

/** Découpe un texte à une largeur donnée ; « \n » force un retour. */
export function wrap(s: string, width: number): string[] {
  const out: string[] = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (textWidth(t) > width && line) {
        out.push(line);
        line = word;
      } else line = t;
    }
    out.push(line);
  }
  return out;
}

/** Texte agrandi (titres), en gros pixels cohérents avec un contour. */
export function bigText(d: Surface, s: string, cx: number, y: number, k: number, c: number, edge = -1) {
  let x = Math.round(cx - (textWidth(s) * k) / 2);
  for (const ch of s) {
    if (ch === ' ') {
      x += 3 * k;
      continue;
    }
    const g = glyph(ch);
    if (edge >= 0) for (let i = 0; i < g.p.length; i += 2) d.rect(x + g.p[i] * k - 1, y + g.p[i + 1] * k - 1, k + 2, k + 3, edge);
    for (let i = 0; i < g.p.length; i += 2) d.rect(x + g.p[i] * k, y + g.p[i + 1] * k, k, k, c);
    x += (g.w + 1) * k;
  }
}
/** Caractères disponibles, pour vérifier tous les textes du jeu en test. */
export const hasGlyph = (c: string) => c === ' ' || c === '\u00a0' || c === '\n' || c in G || c in COMP || 'çÇœŒ'.includes(c);
