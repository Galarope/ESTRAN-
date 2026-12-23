import { Z } from '../world/mapgen.ts';

export type Move = 'enfoui' | 'pose' | 'mare' | 'marche' | 'nage' | 'poteau' | 'cache';
export interface Item {
  id: string;
  name: string;
  price: number;
  desc: string;
  mat?: boolean;
}
export interface Species extends Item {
  zones: number[];
  n: number;
  move: Move;
  /** Conditions d'apparition. */
  night?: boolean;
  from?: number;
  where: string;
}

export const MATERIALS: Item[] = [
  { id: 'bois', name: 'Bois flotté', price: 3, mat: true, desc: 'Poli par des années de roulis. Bran en fait des refuges.' },
  { id: 'corde', name: 'Cordage', price: 4, mat: true, desc: 'Du chanvre goudronné. Il tient encore mieux que les promesses.' },
  { id: 'laiton', name: 'Laiton', price: 9, mat: true, desc: 'Des ferrures de navire. Le métal qui n’a pas peur du sel.' },
  { id: 'huile', name: 'Flacon d’huile', price: 6, mat: true, desc: 'De l’huile de phare, scellée à la cire.' },
];

const { GREVE, BOUCHOTS, GOIS, LAMINAIRES, COQUES, ORGUES, YS } = Z;

export const SPECIES: Species[] = [
  { id: 'coque', name: 'Coque', price: 2, zones: [GREVE, GOIS], n: 11, move: 'enfoui', where: 'Sous deux petits trous, dans le sable de la Grève', desc: 'Elle siffle quand on l’oublie dans un seau.' },
  { id: 'palourde', name: 'Palourde', price: 3, zones: [GOIS, BOUCHOTS], n: 8, move: 'enfoui', where: 'Sable et vase du Gois et des Bouchots', desc: 'Compte ses années en stries, comme Gwenolé en rides.' },
  { id: 'couteau', name: 'Couteau', price: 4, zones: [GREVE, BOUCHOTS], n: 6, move: 'enfoui', where: 'Sable de la Grève et des Bouchots', desc: 'S’enfonce d’un mètre à la seconde. Un seul coup de pelle.' },
  { id: 'bigorneau', name: 'Bigorneau', price: 2, zones: [GREVE, GOIS], n: 9, move: 'pose', where: 'Au pied des rochers', desc: 'Se mange à l’épingle, en parlant d’autre chose.' },
  { id: 'patelle', name: 'Patelle', price: 2, zones: [GOIS, LAMINAIRES], n: 7, move: 'pose', where: 'Collée à la roche', desc: 'Revient chaque nuit exactement à la même place.' },
  { id: 'moule', name: 'Moule', price: 2, zones: [BOUCHOTS], n: 16, move: 'poteau', where: 'Sur les pieux des Bouchots', desc: 'Des grappes noires, serrées comme un banc d’église.' },
  { id: 'crevette', name: 'Crevette rose', price: 4, zones: [GREVE, GOIS, BOUCHOTS], n: 9, move: 'nage', where: 'Dans les mares proches du village', desc: 'File à reculons au moindre pas. Il faut une épuisette.' },
  { id: 'crabevert', name: 'Crabe vert', price: 4, zones: [GREVE, GOIS, BOUCHOTS], n: 7, move: 'marche', where: 'Partout sur le sable, de biais', desc: 'Salue avant de fuir. Pépin leur donne des noms.' },
  { id: 'etoile', name: 'Étoile de mer', price: 5, zones: [GOIS, LAMINAIRES], n: 6, move: 'mare', where: 'Au fond des mares', desc: 'Un bras perdu repousse. Un bras seul aussi.' },
  { id: 'huitre', name: 'Huître plate', price: 6, zones: [BOUCHOTS, GOIS], n: 6, move: 'pose', from: 3, where: 'Sur les fonds durs du Gois et des Bouchots', desc: 'Goût de noisette et de lendemain de tempête.' },
  { id: 'oursin', name: 'Oursin', price: 7, zones: [LAMINAIRES, COQUES], n: 7, move: 'mare', where: 'Mares des Laminaires et des Coques', desc: 'Violet dehors, soleil dedans.' },
  { id: 'lancon', name: 'Lançon', price: 6, zones: [GOIS, COQUES], n: 6, move: 'enfoui', where: 'Sable clair du Gois et des Coques', desc: 'Une lame d’argent. Le sable en est plein, il suffit d’être vif.' },
  { id: 'etrille', name: 'Étrille', price: 9, zones: [GOIS, LAMINAIRES, COQUES], n: 4, move: 'marche', from: 5, where: 'Gois, Laminaires, Coques', desc: 'Yeux rouges, pattes de velours. Vole tout ce qui dépasse d’une hotte.' },
  { id: 'ormeau', name: 'Ormeau', price: 14, zones: [LAMINAIRES], n: 8, move: 'pose', where: 'Au pied des grandes laminaires', desc: 'Une oreille de nacre collée à la roche. Elle écoute.' },
  { id: 'hippocampe', name: 'Hippocampe', price: 16, zones: [LAMINAIRES], n: 4, move: 'nage', where: 'Mares de la forêt', desc: 'S’accroche aux algues par la queue pour ne pas rêver trop loin.' },
  { id: 'tourteau', name: 'Tourteau', price: 13, zones: [LAMINAIRES, COQUES], n: 5, move: 'marche', where: 'Laminaires et Coques', desc: 'Lent, têtu, délicieux.' },
  { id: 'seiche', name: 'Seiche', price: 12, zones: [COQUES], n: 5, move: 'nage', where: 'Mares du Cimetière', desc: 'Change de couleur selon qui la regarde.' },
  { id: 'poulpe', name: 'Poulpe', price: 18, zones: [COQUES, ORGUES], n: 4, move: 'cache', where: 'Déguisé en pierre, près des épaves', desc: 'Trois cœurs, et aucune patience.' },
  { id: 'homard', name: 'Homard bleu', price: 22, zones: [COQUES, ORGUES], n: 4, move: 'marche', where: 'Coques et Orgues', desc: 'Bleu comme une nuit qu’on n’aurait pas finie.' },
  { id: 'meduse', name: 'Méduse-lune', price: 10, zones: [LAMINAIRES, COQUES, ORGUES], n: 5, move: 'nage', where: 'Mares profondes. Elle pique.', desc: 'De l’eau qui a décidé d’être quelqu’un.' },
  { id: 'verlune', name: 'Ver-lune', price: 15, zones: [GREVE, GOIS, LAMINAIRES, ORGUES], n: 5, move: 'enfoui', night: true, where: 'Dans le sable, seulement aux marées de nuit', desc: 'Ne sort que lorsque la lune tire assez fort.' },
  { id: 'anguille', name: 'Anguille d’Ys', price: 26, zones: [YS], n: 5, move: 'nage', where: 'Canaux d’Ys', desc: 'Blanche et aveugle. Elle connaît le plan de la ville.' },
  { id: 'crabelampe', name: 'Crabe-lanterne', price: 30, zones: [ORGUES, YS], n: 4, move: 'marche', from: 20, where: 'Ys et les Orgues, à la fin de la lunaison', desc: 'Il porte sur son dos une lampe de rue. Allumée.' },
  { id: 'carpe', name: 'Carpe de Dahut', price: 40, zones: [YS], n: 2, move: 'nage', where: 'Bassins d’Ys', desc: 'Sa famille vivait dans la fontaine de la place. Elle attend le retour de l’eau douce.' },
];

export const ITEMS: Record<string, Item> = Object.fromEntries([...MATERIALS, ...SPECIES].map((i) => [i.id, i]));

export interface Upgrade { id: string; name: string; icon: string; sols: number; mats: Record<string, number>; from: number; desc: string; needs?: string }
export const UPGRADES: Upgrade[] = [
  { id: 'bottes', name: 'Bottes d’égoutier', icon: 'bottes', sols: 60, mats: { corde: 1 }, from: 2, desc: 'La vase et l’eau peu profonde ne te ralentissent plus.' },
  { id: 'hotte2', name: 'Grande hotte', icon: 'hotte', sols: 70, mats: { bois: 2, corde: 1 }, from: 3, desc: 'La hotte contient 20 prises au lieu de 12.' },
  { id: 'vareuse', name: 'Vareuse huilée', icon: 'vareuse', sols: 110, mats: { huile: 1 }, from: 5, desc: 'Le froid mord deux fois moins vite.' },
  { id: 'pelle2', name: 'Pelle de saunier', icon: 'pelle', sols: 130, mats: { laiton: 2 }, from: 6, desc: 'Creuse deux fois plus profond à chaque coup.' },
  { id: 'montre', name: 'Montre de marée', icon: 'relique7', sols: 120, mats: { laiton: 2 }, from: 8, desc: 'Affiche le temps qu’il reste avant que la mer atteigne tes pieds.' },
  { id: 'hotte3', name: 'Hotte de goémonier', icon: 'hotte', sols: 190, mats: { bois: 4, corde: 3 }, from: 9, needs: 'hotte2', desc: 'La hotte contient 32 prises.' },
  { id: 'liege', name: 'Ceinture de liège', icon: 'liege', sols: 150, mats: { corde: 3 }, from: 10, desc: 'Tu nages presque aussi vite que tu marches.' },
  { id: 'lanterne2', name: 'Lentille de Fresnel', icon: 'lanterne', sols: 180, mats: { laiton: 2, huile: 2 }, from: 12, needs: 'lanterne', desc: 'Ta lanterne porte bien plus loin, de nuit et dans la brume.' },
  { id: 'pompe2', name: 'Pompe à deux temps', icon: 'pompe', sols: 260, mats: { laiton: 4 }, from: 14, needs: 'pompe', desc: 'Vide les mares deux fois et demie plus vite.' },
  { id: 'sacs', name: 'Sacs de sable', icon: 'hotte', sols: 280, mats: { corde: 4 }, from: 13, desc: 'Tu pars avec 12 pelletées de sable d’avance, de quoi dresser une digue.' },
  { id: 'semelles', name: 'Semelles cloutées', icon: 'bottes', sols: 420, mats: { laiton: 4 }, from: 15, needs: 'bottes', desc: 'Tu marches 10 % plus vite, partout.' },
  { id: 'bonbonne', name: 'Seconde bonbonne', icon: 'casque', sols: 520, mats: { laiton: 5 }, from: 16, needs: 'casque', desc: 'Le casque contient deux minutes d’air au lieu d’une.' },
  { id: 'barque', name: 'Calfater la grande barque', icon: 'relique24', sols: 750, mats: { bois: 12, corde: 6 }, from: 18, desc: 'Un cadeau pour tout le village. Ils y verront une raison de te croire (+1 confiance).' },
];

export interface Recipe { id: string; name: string; needs: Record<string, number>; desc: string; from: number }
export const RECIPES: Recipe[] = [
  { id: 'godaille', name: 'Godaille du matin', needs: { coque: 3, moule: 2 }, from: 1, desc: 'Tu supportes bien mieux le froid (+40 % de chaleur).' },
  { id: 'farcies', name: 'Palourdes farcies', needs: { palourde: 4 }, from: 2, desc: 'Des jambes neuves : tu marches 12 % plus vite.' },
  { id: 'cidre', name: 'Crevettes au cidre', needs: { crevette: 4 }, from: 3, desc: 'Tout le monde est de bonne humeur : ventes +25 % jusqu’à demain matin.' },
  { id: 'etrilles', name: 'Bisque d’étrilles', needs: { etrille: 2 }, from: 6, desc: 'L’odeur éloigne les voleurs : crabes et goélands t’évitent.' },
  { id: 'cotriade', name: 'Cotriade', needs: { huitre: 2, tourteau: 1 }, from: 10, desc: 'De quoi porter le monde : hotte +8.' },
  { id: 'meuniere', name: 'Ormeaux meunière', needs: { ormeau: 3 }, from: 10, desc: 'L’oreille fine : la conque porte deux fois plus loin.' },
  { id: 'armoricaine', name: 'Homard bleu flambé', needs: { homard: 1, crevette: 2 }, from: 13, desc: 'Un repas de fête : chaleur, vitesse et hotte améliorées.' },
  { id: 'bouillon', name: 'Bouillon de ver-lune', needs: { verlune: 2, coque: 2 }, from: 8, desc: 'Le temps coule plus lentement : la sortie dure 15 % de plus.' },
];

export const TOOLS = [
  { id: 'pelle', name: 'Pelle', hint: 'Creuser · [alt] déposer le sable' },
  { id: 'epuisette', name: 'Épuisette', hint: 'Attraper ce qui bouge' },
  { id: 'conque', name: 'Conque', hint: 'Souffler, puis écouter' },
  { id: 'pompe', name: 'Pompe', hint: 'À poser au bord d’une mare' },
] as const;
export type ToolId = (typeof TOOLS)[number]['id'];
