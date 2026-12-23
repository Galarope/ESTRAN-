import { Surface, type Sprite } from './surface.ts';
import { T, INK, CH } from './palette.ts';

/** Silhouettes en gabarits : chaque lettre est un rôle, recoloré par personnage. */
const HEAD = {
  d: ['....HHHHHH....', '...HGGHHHHh...', '..HGGHHHHHHh..', '..HGHHHHHHHh..', '.HHhhhhhhhhHh.', '..hSSSSSSSSh..', '..hSESSSSESh..', '..hSESSSSESh..', '...sSSSSSSs...', '....sSSSSs....'],
  u: ['....HHHHHH....', '...HGGHHHHh...', '..HGGHHHHHHh..', '..HGHHHHHHHh..', '.HHHHHHHHHHHh.', '.HHHHHHHHHHhh.', '..hHHHHHHHHh..', '..hhHHHHHHhh..', '...hhhhhhhh...', '....hhhhhh....'],
  r: ['....HHHHH.....', '...HGGHHHh....', '..HGGHHHHHh...', '..HGHHHHHHHh..', '.HHHhhhhhhhhh.', '..HhSSSSSSS...', '..hhSSSSESS...', '..hhSSSSESSs..', '...hSSSSSSS...', '....sSSSSs....'],
};
const BODY = {
  d: ['...CCKKKKCc...', '..LCCCKKCCCc..', '.LCCCCCCCCCcc.', '.LCcCCCCCCcCc.', '.SScCCCCCCcSs.', '...CCCCCCCc...', '...CCCcCCCc...'],
  u: ['...CWWWWWWc...', '..LWwWwWwWwc..', '.LCWWwWwWwwcc.', '.LCWwWwWwWwCc.', '.SSWWwWwWwwSs.', '...WwWwWwWw...', '...CCCcCCCc...'],
  r: ['..W.CCCKKc....', '.WWwCCCCCCc...', '.WwWCCCcCCc...', '.WWwCCCcCCc...', '.WwWCCCcSSc...', '.WWwCCCCCCc...', '....CCCCCcc...'],
};
const LEGS = {
  d: [['....PP..PP....', '....PP..PP....', '....BB..BB....', '...BBb..BBb...'], ['....PP..PP....', '....BB..PP....', '...BBb..BB....', '.......BBBb...'], ['....PP..PP....', '....PP..BB....', '....BB..BBb...', '...BBBb.......']],
  r: [['....PPPp......', '....PPPp......', '....BBBb......', '....BBBBb.....'], ['....PPPPp.....', '...PP..PPp....', '..BBb...BBb...', '..Bb....BBBb..'], ['....PPPp......', '....PPPP......', '....BBPPb.....', '...BBb.BBb....']],
};
type Dir = 'd' | 'u' | 'r';
type Roles = Record<string, string>;

const NOLWENN: Roles = { H: 't', h: 's', G: 'u', S: 'D', s: 'C', E: '0', C: 't', c: 's', L: 'u', K: 'w', P: '2', p: '1', B: 'w', b: 'v', W: 'A', w: 'y' };

function build(rows: string[], roles: Roles): Sprite {
  const s = new Surface(16, rows.length + 2);
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '.') return;
    const v = CH[roles[c] ?? c];
    if (v !== undefined && v !== T) s.px(x + 1, y + 1, v);
  }));
  s.outline(INK);
  return s.sprite(8, rows.length);
}
const cache = new Map<string, Sprite>();
const memo = (k: string, f: () => Sprite) => cache.get(k) ?? (cache.set(k, f()), cache.get(k)!);

/** Nolwenn : `f` 0 = arrêt, 1 et 2 = pas ; le buste s'abaisse d'un pixel en marche. */
export function hero(dir: Dir, f: number, bag: boolean): Sprite {
  return memo(`h${dir}${f}${bag}`, () => {
    const legs = LEGS[dir === 'r' ? 'r' : 'd'][f];
    const roles = bag ? NOLWENN : { ...NOLWENN, W: dir === 'r' ? '.' : 't', w: dir === 'r' ? '.' : 't' };
    const body = bag || dir !== 'r' ? BODY[dir] : BODY[dir].map((r) => '....' + r.slice(4));
    return build([...HEAD[dir], ...body, ...(f ? legs.slice(1) : legs)], roles);
  });
}

const SKIN = { S: 'D', s: 'C', E: '0' };
interface Npc { rows: string[]; roles: Roles }
const NPCS: Record<string, Npc> = {
  gwenole: {
    roles: { ...SKIN, H: '2', h: '1', G: '6', K: '7', k: '6', C: '3', c: '2', P: '1', B: '0', Y: 't' },
    rows: ['....HHHHHH....', '...HHHYYHHH...', '..HHHHHHHHHH..', '..hhhhhhhhhh..', '..GSSSSSSSSG..', '..GSkkSSkkSG..', '..GSSSSSSSSG..', '..KKSKKKKSKK..', '..KKKKKKKKKK..', '...KKKKKKKK...', '..CCKKKKKKCC..', '.CCCCKKKKCCCc.', '.CCCCCKKCCCcc.', '.CcCCYCCYCCcc.', '.SScCCCCCCcSs.', '...CCYCCYCc...', '...CCCCCCCc...', '....PP..PP....', '....PP..PP....', '....BB..BB....', '...BBB..BBB...'],
  },
  corentine: {
    roles: { ...SKIN, H: '7', h: '6', G: 'w', K: '7', k: '6', C: 'w', c: 'v', P: 'v', B: '0' },
    rows: ['.....HHHH.....', '.....HhHh.....', '.....HHHH.....', '....HhHhHh....', '...GHHHHHHG...', '..GGGGGGGGGG..', '..GSSSSSSSSG..', '..GSESSSSESG..', '..SxSSSSSSxS..', '...SSSwwSSS...', '...CCSSSSCC...', '..CCCKKKKCCc..', '.CCCKKKKKKCCc.', '.CCCKKKKKKCCc.', '.SSCKKKKKKCSS.', '..CCKKKKKKCc..', '..CCKKKKKKCc..', '..CCKkKKkKCc..', '..CCCkkkkCCc..', '..CCCCCCCCcc..', '....BB..BB....'],
  },
  bran: {
    roles: { ...SKIN, H: 'w', h: 'v', K: 'z', k: 'y', C: 'f', c: 'e', P: 'X', B: '1' },
    rows: ['....SSSSSS....', '...SESSSSSS...', '..SSSSSSSSSs..', '..SSSSSSSSSs..', '..HhhSSSShhH..', '..HSESSSSESH..', '..HSSSSSSSSH..', '..HHHSSSSHHH..', '...HHHHHHHH...', '..CCHHHHHHCC..', '.CCCCHHHHCCCc.', 'CCCKKHHHHKKCCc', 'CCCKKKHHKKKCCc', 'SSCKKKKKKKKCSS', 'SSCKKKKKKKKCSS', '..CKKKKKKKKc..', '...KkKKKKkK...', '...PPP..PPP...', '...PPP..PPP...', '...BBB..BBB...', '..BBBB..BBBB..'].map((r, i) => (i === 1 ? '...SDSSSSSS...' : r)),
  },
  aurelie: {
    roles: { ...SKIN, S: 'B', s: 'v', H: '1', h: '0', K: '7', k: 't', C: 'i', c: 'h', P: 'h', B: 'y', G: '6' },
    rows: ['.....HHHH.....', '.....HHHH.....', '....HHHHHH....', '...HHHHHHHH...', '..HHHHHHHHHH..', '..HHSSSSSSHH..', '..HGGGSSGGGH..', '..HGEGGGGEGH..', '...GGGSSGGG...', '....SSxxSS....', '....KSSSSK....', '...CCKKKKCc...', '..CCCCkKCCCc..', '.CCcCCCCCCcCc.', '.CCcCCCCCCcCc.', '.SSCCCCCCCCSS.', '...CCCCCCCc...', '..CCCCCCCCcc..', '..CCcCCCcCCc..', '..CCcCCCcCCc..', '....BB..BB....'],
  },
  pepin: {
    roles: { ...SKIN, H: 'z', h: 'y', K: '7', C: 'o', c: 'n', P: 'y', B: 'D' },
    rows: ['....H..HHH....', '...HHHHHHHH...', '..HHHHHHHHHH..', '..HHhHHHhHHh..', '..HSSSSSSSSh..', '..SSESSSSESS..', '..SSESSSSESS..', '..SLSSSSSSLS..', '...SSS00SSS...', '....SSSSSS....', '...KKKKKKKK...', '..CCCCCCCCCC..', '..KKKKKKKKKK..', '..SCCCCCCCCS..', '...KKKKKKKK...', '...PPPPPPPP...', '...PPP..PPP...', '....SS..SS....', '....BB..BB....'],
  },
  josse: {
    roles: { ...SKIN, H: 'o', h: 'n', G: 'p', K: '4', k: '3', C: 'n', c: '1', P: '2', B: 'Q', Z: 'y' },
    rows: ['....HHHHHH....', '...HGGHHHHh...', '..HGHHHHHHHh..', '..HHHHHHHHHh..', '.HHhhhhhhhhHh.', 'HH.SSSSSSSS.HH', '...SESSSSES...', '...SSSSSSSS...', '...kkSSSSkk...', '...kkkkZZkk...', '....kkkkZZZ...', '..CCCkkkkCCC..', '.CCCCGCCGCCCc.', '.CCCCCCCCCCcc.', '.CcCCGCCGCCcc.', '.SScCCCCCCcSs.', '...CCCCCCCc...', '....PP..PP....', '....PP..PP....', '....BB..BB....', '...BBB..BBB...'],
  },
  anselme: {
    roles: { ...SKIN, H: '1', h: '0', K: '7', C: '1', c: '0', L: '2', B: '0', Y: 't', G: '5' },
    rows: ['....HHHHHH....', '....HHHHHH....', '.HHHHHHHHHHHH.', '..hhhhhhhhhh..', '..GSSSSSSSSG..', '..GhhSSSShhG..', '..SSESSSSESS..', '...SSSSSSSS...', '...SSS00SSS...', '....SSSSSS....', '...CCKKKKCC...', '..LCCCKKCCCc..', '.LCCCCCCCCCcc.', '.LCcCCYCCCcCc.', '.LCcCYYYCCcCc.', '.SScCCYCCCcSs.', '...LCCYCCCc...', '..LCCCCCCCcc..', '..LCCCCCCCcc..', '..LCCCCCCCCc..', '...cccccccc...'],
  },
  dahut: {
    roles: { S: 'I', s: 'H', E: 'M', H: 'O', h: 'N', G: 'P', K: 'I', C: 'H', c: 'G', L: 'I' },
    rows: ['...G.GG.G.....', '...GGGGGGG....', '...HGGHHHHh...', '..HGHHHHHHHh..', '..HHSSSSSSHh..', '..HSSSSSSSSh..', '..HSESSSSESh..', '..HSSSSSSSSh..', '..HHsSSSSsHh..', '..HH.sSSs.Hh..', '..HHCCKKCCHh..', '..HLCCCCCCCh..', '..HLCcCCcCCh..', '.HHLCcCCcCCHh.', '.HSSCCCCCCSSh.', '.H.LCCCCCCc.h.', '...LCCcCCCc...', '..LCCcCCcCCc..', '..LCCcCCcCCc..', '.LCCcCCCCcCCc.', '.LCcCCCCCCcCc.'],
  },
};
export const NPC_IDS = Object.keys(NPCS);
/** `f` = 1 : respiration (le buste descend d'un pixel). */
export function npc(id: string, f: number): Sprite {
  return memo(`n${id}${f}`, () => {
    const n = NPCS[id];
    const rows = f ? [...n.rows.slice(0, 15), ...n.rows.slice(16)] : n.rows;
    return build(rows, n.roles);
  });
}
