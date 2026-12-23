export interface BellDef { id: string; name: string; note: number; text: string }
/** Ordre de découverte (et rampes de couleur dans gfx/props). */
export const BELLS: BellDef[] = [
  { id: 'cadette', name: 'La Cadette', note: 74, text: 'Petite, jaune, gaie. Elle vibre encore quand on la pose.' },
  { id: 'dormeuse', name: 'La Dormeuse', note: 69, text: 'Couverte de balanes. Son timbre donne envie de s’asseoir.' },
  { id: 'noyee', name: 'La Noyée', note: 65, text: 'Quarante ans dans une cale. Sa voix a gardé l’eau.' },
  { id: 'chanteuse', name: 'La Chanteuse', note: 62, text: 'Les colonnes l’ont accordée pendant quarante ans.' },
  { id: 'reine', name: 'La Reine', note: 57, text: 'Celle qui n’a jamais voulu quitter la ville.' },
];
/** Ordre de la comptine : indices dans BELLS. */
export const RHYME = [0, 2, 3, 1, 4];
export const RHYME_LINES = [
  'La Cadette ouvre le bal,',
  'la Noyée lui dit bonsoir,',
  'la Chanteuse a mis son châle,',
  'la Dormeuse éteint le soir,',
  'et la Reine ferme la porte.',
];
/** La berceuse des Orgues : numéros de colonnes. */
export const LULLABY = [0, 2, 1, 4, 3];
export const ORGAN_NOTES = [62, 65, 67, 69, 72];
