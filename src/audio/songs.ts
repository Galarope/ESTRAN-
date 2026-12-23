/**
 * Musiques originales. Chaque piste est une suite de croches :
 * note (D4), « - » tenue, « . » silence, « | » simple repère de mesure.
 */
export type Inst = 'harpe' | 'flute' | 'nappe' | 'basse' | 'cloche' | 'pouls';
export interface Song { bpm: number; tracks: { inst: Inst; vol: number; notes: string }[] }
const rep = (s: string, n: number) => Array(n).fill(s).join(' ');

const VILLAGE_MEL = 'A4 - D5 C5 - A4 | G4 - A4 F4 - D4 | F4 - G4 A4 - C5 | A4 - - - . . | A4 - D5 E5 - F5 | E5 - D5 C5 - A4 | G4 - A4 G4 F4 E4 | D4 - - - . . |';
const VILLAGE_MEL2 = 'F5 - E5 D5 - C5 | D5 - A4 A4 - . | C5 - A4 G4 - F4 | G4 - - - . . | F4 - G4 A4 - D5 | C5 - A4 G4 - E4 | F4 - E4 D4 - C4 | D4 - - - . . |';

export const SONGS: Record<string, Song> = {
  village: {
    bpm: 196,
    tracks: [
      { inst: 'flute', vol: 0.5, notes: VILLAGE_MEL + ' ' + VILLAGE_MEL2 + ' ' + rep('.', 48) },
      { inst: 'harpe', vol: 0.42, notes: rep('D4 A4 D5 F4 A4 D5 | C4 G4 C5 D4 F4 A4 | F4 A4 C5 F4 A4 C5 | A3 E4 A4 C4 E4 A4 | D4 A4 D5 F4 A4 D5 | C4 G4 C5 E4 G4 C5 | G3 D4 G4 A3 E4 A4 | D4 A4 F4 D4 . . |', 3) },
      { inst: 'basse', vol: 0.5, notes: rep('D2 - - A2 - - | C3 - - D2 - - | F2 - - C3 - - | A2 - - - - . | D2 - - A2 - - | C3 - - G2 - - | G2 - - A2 - - | D2 - - - - . |', 3) },
    ],
  },
  greve: {
    bpm: 132,
    tracks: [
      { inst: 'nappe', vol: 0.3, notes: 'D3 - - - - - - - F3 - - - - - - - C3 - - - - - - - G3 - - - - - - - D3 - - - - - - - A3 - - - - - - - G3 - - - - - - - A3 - - - - - - -' },
      { inst: 'nappe', vol: 0.24, notes: 'A3 - - - - - - - C4 - - - - - - - G3 - - - - - - - D4 - - - - - - - F4 - - - - - - - E4 - - - - - - - D4 - - - - - - - C#4 - - - - - - -' },
      { inst: 'harpe', vol: 0.42, notes: 'D5 . A4 . F4 . . . C5 . A4 . . . F4 . E5 . C5 . G4 . . . D5 . B4 . . . . . F5 . D5 . A4 . . . E5 . C5 . . . A4 . B4 . D5 . G5 . . . E5 - - - . . . .' },
      { inst: 'flute', vol: 0.26, notes: rep('.', 64) + ' A4 - - - D5 - - - C5 - A4 - - - . . G4 - - - C5 - - - B4 - - - - - . . A4 - - - D5 - E5 - F5 - E5 - C5 - - - D5 - B4 - G4 - - - A4 - - - - - . .' },
    ],
  },
  algues: {
    bpm: 112,
    tracks: [
      { inst: 'nappe', vol: 0.34, notes: 'A2 - - - - - - - - - - - - - - - F2 - - - - - - - - - - - - - - - D3 - - - - - - - - - - - - - - - E3 - - - - - - - - - - - - - - -' },
      { inst: 'nappe', vol: 0.24, notes: 'C4 - - - - - - - B3 - - - - - - - A3 - - - - - - - C4 - - - - - - - F4 - - - - - - - E4 - - - - - - - B3 - - - - - - - G#3 - - - - - - -' },
      { inst: 'harpe', vol: 0.36, notes: 'A3 . E4 . B4 . . . . . C5 . . . . . F3 . C4 . A4 . . . . . E4 . . . . . D4 . A4 . E5 . . . . . F5 . . . . . E4 . B4 . D5 . . . G#4 . . . . . . .' },
      { inst: 'cloche', vol: 0.2, notes: '. . . . . . . . . . . . E5 . . . . . . . . . . . . . . . A5 . . . . . . . . . . . . . . . B5 . . . . . . . . . . . . . . . . . . .' },
    ],
  },
  orgues: {
    bpm: 96,
    tracks: [
      { inst: 'nappe', vol: 0.34, notes: 'D3 - - - - - - - - - - - - - - - A2 - - - - - - - - - - - - - - - Bb2 - - - - - - - - - - - - - - - A2 - - - - - - - - - - - - - - -' },
      { inst: 'flute', vol: 0.34, notes: 'D4 - - - G4 - - - F4 - - - C5 - - - A4 - - - - - - - . . . . . . . . . . . . D5 - - - C5 - A4 - G4 - F4 - E4 - - - - - - - . . . . . . . .' },
      { inst: 'harpe', vol: 0.26, notes: rep('D4 . . A4 . . D5 . . . F4 . . . . .', 2) + ' ' + rep('Bb3 . . F4 . . D5 . . . A4 . . . . .', 1) + ' A3 . . E4 . . C#5 . . . G4 . . . . .' },
    ],
  },
  ys: {
    bpm: 120,
    tracks: [
      { inst: 'nappe', vol: 0.32, notes: 'F2 - - - - - - - - - - - - - - - G2 - - - - - - - - - - - - - - - A2 - - - - - - - - - - - - - - - E3 - - - - - - - - - - - - - - -' },
      { inst: 'nappe', vol: 0.24, notes: 'A3 - - - - - - - C4 - - - - - - - B3 - - - - - - - D4 - - - - - - - C4 - - - - - - - E4 - - - - - - - B3 - - - - - - - G3 - - - - - - -' },
      { inst: 'cloche', vol: 0.3, notes: 'F5 . C5 . A4 . E5 . . . C5 . . . . . G5 . D5 . B4 . F5 . . . D5 . . . . . A5 . E5 . C5 . G5 . . . E5 . . . . . E5 . B4 . G4 . D5 . . . B4 . . . . .' },
      { inst: 'flute', vol: 0.24, notes: rep('.', 64) + ' E5 - - - C5 - B4 - A4 - - - - - . . F5 - - - D5 - C5 - B4 - - - - - . . A4 - B4 - C5 - E5 - G5 - - - E5 - . . F#5 - E5 - B4 - - - - - - - . . . .' },
    ],
  },
  final: {
    bpm: 144,
    tracks: [
      { inst: 'pouls', vol: 0.5, notes: rep('D2 . . . D2 . . .', 16) },
      { inst: 'nappe', vol: 0.36, notes: 'D3 - - - - - - - - - - - - - - - Bb2 - - - - - - - - - - - - - - - G2 - - - - - - - - - - - - - - - A2 - - - - - - - - - - - - - - -' },
      { inst: 'harpe', vol: 0.4, notes: rep('D4 A4 D5 A4 F4 A4 D5 A4', 2) + ' ' + rep('Bb3 F4 D5 F4 D4 F4 Bb4 F4', 2) + ' ' + rep('G3 D4 Bb4 D4 G4 Bb4 D5 Bb4', 2) + ' ' + rep('A3 E4 C#5 E4 A4 C#5 E5 C#5', 2) },
      { inst: 'flute', vol: 0.4, notes: 'A4 - - - D5 - - - C5 - A4 - G4 - A4 - F4 - - - - - D4 - F4 - G4 - A4 - - - G4 - - - Bb4 - - - A4 - G4 - F4 - G4 - E4 - - - - - - - A4 - - - - - . .' },
    ],
  },
  fin: {
    bpm: 150,
    tracks: [
      { inst: 'cloche', vol: 0.34, notes: VILLAGE_MEL + ' ' + VILLAGE_MEL2 },
      { inst: 'nappe', vol: 0.3, notes: 'D3 - - - - - F3 - - - - - F3 - - - - - A2 - - - - - D3 - - - - - C3 - - - - - G2 - - - - - D3 - - - - - Bb2 - - - - - D3 - - - - - F3 - - - - - C3 - - - - - D3 - - - - - A2 - - - - - Bb2 - - A2 - - D3 - - - - -' },
      { inst: 'harpe', vol: 0.34, notes: rep('D4 A4 D5 F4 A4 D5 C4 G4 C5 D4 F4 A4 F4 A4 C5 F4 A4 C5 A3 E4 A4 C4 E4 A4 D4 A4 D5 F4 A4 D5 C4 G4 C5 E4 G4 C5 G3 D4 G4 A3 E4 A4 D4 A4 F4 D4 . .', 2) },
    ],
  },
};
SONGS.titre = { bpm: 118, tracks: [{ inst: 'harpe', vol: 0.4, notes: VILLAGE_MEL + ' ' + rep('.', 24) }, { inst: 'nappe', vol: 0.3, notes: 'D3 - - - - - F3 - - - - - F3 - - - - - A2 - - - - - D3 - - - - - C3 - - - - - G2 - - - - - D3 - - - - - Bb2 - - - - - - - - - - - A2 - - - - - - - - - - -' }] };

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(n: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(n);
  if (!m) throw new Error('Note illisible : ' + n);
  return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}
export interface Ev { at: number; len: number; midi: number }
/** Transforme une piste en événements (en croches). */
export function parseTrack(s: string): { len: number; ev: Ev[] } {
  const tk = s.split(/\s+/).filter((t) => t && t !== '|');
  const ev: Ev[] = [];
  tk.forEach((t, i) => {
    if (t === '.') return;
    if (t === '-') {
      const last = ev[ev.length - 1];
      if (last && last.at + last.len === i) last.len++;
      return;
    }
    ev.push({ at: i, len: 1, midi: midi(t) });
  });
  return { len: tk.length, ev };
}
