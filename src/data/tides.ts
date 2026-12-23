import { smooth } from '../core/math.ts';

export type Weather = 'clair' | 'brume' | 'pluie' | 'nuit' | 'orage' | 'dore' | 'phospho';

export interface TideDay {
  /** Niveau de la basse mer. */
  low: number;
  weather: Weather;
  title: string;
  /** Événement particulier du jour. */
  event?: string;
  note: string;
}

/** L'almanach : 28 marées, une lunaison. */
export const TIDES: TideDay[] = [
  { low: -62, weather: 'clair', title: 'Première descente', note: 'La mer découvre la Grève. Commence petit.' },
  { low: -80, weather: 'clair', title: 'Eau claire', note: 'On voit le début du vieux Gois.' },
  { low: -95, weather: 'clair', title: 'La marche des crabes', event: 'crabes', note: 'Les crabes verts montent tous ensemble. Pépin est intenable.' },
  { low: -105, weather: 'brume', title: 'Brume légère', note: 'On n’y voit pas à vingt pas. Tends l’oreille.' },
  { low: -112, weather: 'clair', title: 'L’échouée', event: 'dauphin', note: 'Josse a vu un aileron sur le sable de la Grève.' },
  { low: -108, weather: 'pluie', title: 'Crachin', note: 'Le sable est gorgé d’eau : la pelle entre toute seule.' },
  { low: -102, weather: 'nuit', title: 'Marée de nuit', note: 'Basse mer après le coucher. Certaines bêtes ne sortent que là.' },
  { low: -112, weather: 'clair', title: 'Jour de marché', event: 'marche', note: 'Un caboteur mouille au large : tout se vend moitié plus cher.' },
  { low: -122, weather: 'clair', title: 'L’odeur du varech', note: 'Le bord de la forêt de laminaires se découvre.' },
  { low: -135, weather: 'orage', title: 'Coup de chien', event: 'epaves', note: 'La houle va jeter du bois à la côte. L’eau remontera vite.' },
  { low: -150, weather: 'dore', title: 'Lendemain d’orage', event: 'epaves', note: 'Le sable est couvert de débris.' },
  { low: -168, weather: 'clair', title: 'Grandes algues', note: 'Toute la forêt est à sec, ou presque.' },
  { low: -186, weather: 'brume', title: 'Le cimetière', note: 'Des mâts dans la brume, là où il n’y avait que de l’eau.' },
  { low: -200, weather: 'clair', title: 'Vive-eau', note: 'Le plus grand retrait depuis quarante ans, dit Gwenolé.' },
  { low: -214, weather: 'nuit', title: 'Pleine lune', note: 'La lune éclaire les Orgues. On les entend du village.' },
  { low: -210, weather: 'dore', title: 'Le chant des colonnes', note: 'Le vent vient du sud : les Orgues jouent.' },
  { low: -200, weather: 'clair', title: 'Le jusant', note: 'La mer hésite.' },
  { low: -186, weather: 'pluie', title: 'Morte-eau', note: 'Petite marée. Bon jour pour ce qu’on a remis à plus tard.' },
  { low: -180, weather: 'phospho', title: 'La mer de lait', event: 'phospho', note: 'L’eau brille quand on la touche. Nuit rare.' },
  { low: -196, weather: 'brume', title: 'Le silence', note: 'Plus un oiseau. Plus une vague.' },
  { low: -214, weather: 'clair', title: 'La reprise', event: 'marche', note: 'Le caboteur repasse. Le capitaine ne veut pas rester.' },
  { low: -236, weather: 'clair', title: 'Une muraille', note: 'Au bout de la longue-vue : un mur. Droit. Taillé.' },
  { low: -258, weather: 'dore', title: 'La porte', note: 'La ville a une porte, et elle est ouverte.' },
  { low: -280, weather: 'clair', title: 'Ys', note: 'La basse ville se découvre jusqu’aux canaux.' },
  { low: -296, weather: 'nuit', title: 'Les lampes', note: 'Il y a de la lumière dans la ville.' },
  { low: -308, weather: 'brume', title: 'Le parvis', note: 'La mer se retire en marche arrière, comme on quitte une chambre.' },
  { low: -320, weather: 'clair', title: 'La veille', note: 'Demain, l’almanach s’arrête. La page est blanche.' },
  { low: -400, weather: 'dore', title: 'Le Souffle', event: 'final', note: 'Coefficient : illisible.' },
];

/** Durée d'une sortie, en secondes de jeu. */
export const TIDE_LEN = 440;
const FALL = 0.32, SLACK = 0.62;

/** Niveau de la mer à l'instant t (0..1) de la sortie. */
export function levelAt(low: number, t: number, storm = false): number {
  const rise = storm ? 0.26 : 0.38;
  if (t < FALL) return low * (0.1 + 0.9 * smooth(t / FALL));
  if (t < SLACK) return low;
  return low * (1 - smooth((t - SLACK) / rise)) + (t >= SLACK + rise ? 2 : 0);
}
export const SLACK_END = SLACK;

/** Coefficient affiché, à la manière des almanachs français (20 à 120). */
export const coef = (low: number) => Math.round(20 + (Math.min(320, -low) / 320) * 100);
