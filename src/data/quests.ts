import type { State } from '../game/state.ts';
import { speciesCount } from '../game/state.ts';

export interface Line { who?: string; text: string }
export interface Quest {
  id: string;
  npc: string;
  title: string;
  goal: string;
  /** Jour minimal et conditions. */
  from: number;
  after?: string[];
  if?: (s: State) => boolean;
  offer: Line[];
  need?: Record<string, number>;
  done?: (s: State) => boolean;
  progress?: (s: State) => string;
  finish: Line[];
  sols?: number;
  tool?: string;
  up?: string;
  flag?: string;
  /** Donné dès l'acceptation. */
  gift?: { tool?: string };
}
const L = (who: string, ...t: string[]): Line[] => t.map((text) => ({ who, text }));
const refuges = (s: State) => s.refuges.filter(Boolean).length;

export const QUESTS: Quest[] = [
  {
    id: 'premiers', npc: 'gwenole', from: 1, title: 'Les premiers pas', goal: 'Rapporter 5 coques à Gwenolé',
    offer: L('gwenole', 'Nolwenn. Tu as pris la pelle de ta mère ? Bien.', 'Descends par la cale. Cherche deux petits trous dans le sable : dessous, il y a une coque. Rapporte m’en cinq.', 'Et regarde la courbe, là-haut. Quand la mer remonte, tu remontes. La mer ne prévient pas deux fois.'),
    need: { coque: 5 }, sols: 25,
    finish: L('gwenole', 'Cinq. Elles sont lourdes. Le sable est resté découvert trop longtemps.', 'J’ai compté les vagues, cette nuit. Il en manquait.', 'Vends le reste chez Corentine. Et parle aux autres : ils auront besoin de tes jambes.'),
  },
  {
    id: 'epuisette', npc: 'pepin', from: 1, title: 'Le crabe qui salue', goal: 'Attraper 2 crabes verts et 2 crevettes',
    offer: L('pepin', 'Hé ! Prends mon épuisette. J’ai pas le droit de descendre, depuis que la mer fait n’importe quoi.', 'Ramène-moi deux crabes verts et deux crevettes. Les crabes, faut les prendre par surprise. Les crevettes sont dans les mares.'),
    gift: { tool: 'epuisette' }, need: { crabevert: 2, crevette: 2 }, sols: 25, flag: 'comptine1',
    finish: L('pepin', 'Il a salué ! T’as vu ? Il a SALUÉ !', 'Garde l’épuisette. Et je t’apprends la comptine, c’est ma grand-mère qui la chantait :', '♪ La Cadette ouvre le bal, la Noyée lui dit bonsoir… ♪', 'Après, y a une histoire de châle, mais je sais plus.'),
  },
  {
    id: 'godaille', npc: 'corentine', from: 2, title: 'La marmite est vide', goal: 'Rapporter 5 moules et 4 bigorneaux',
    offer: L('corentine', 'Ma petite, ma marmite sonne creux. Et une auberge qui sonne creux, c’est un hangar.', 'Cinq moules, sur les pieux des Bouchots, à l’est. Quatre bigorneaux, au pied des rochers. Et je te fais à manger tous les matins.'),
    need: { moule: 5, bigorneau: 4 }, sols: 30, flag: 'cuisine',
    finish: L('corentine', 'Voilà qui sent le lundi heureux !', 'Apporte-moi ce que tu pêches, je cuisine avant ta sortie. Un repas par jour, et chaque plat a sa vertu.'),
  },
  {
    id: 'conque', npc: 'gwenole', from: 2, after: ['premiers'], title: 'L’oreille de Gwenolé', goal: 'Retrouver la conque au bout de l’épi, à l’ouest de la Grève',
    offer: L('gwenole', 'J’ai perdu une conque. Il y a quarante ans, un soir où j’ai eu peur.', 'Elle doit être au bout du vieil épi de bois, à l’ouest de la Grève. Souffle dedans : elle répète ce que le sable cache.'),
    done: (s) => s.tools.includes('conque'), sols: 20,
    finish: L('gwenole', 'Tu l’as. Garde-la. Moi, je n’ai plus envie d’entendre.', 'Quand tu souffles, écoute d’où vient l’écho. Plus il est proche, plus il est rond. Puis creuse.'),
  },
  {
    id: 'refuge1', npc: 'josse', from: 2, title: 'Un toit au milieu de l’eau', goal: 'Réparer le refuge du Gois (3 bois, 1 cordage)',
    offer: L('josse', 'Mouais. T’es la nouvelle. Tu marches vite, mais la mer marche plus longtemps.', 'Y a un refuge sur pilotis, plein sud, sur le Vieux Gois. Remets-le debout : trois bois, un cordage.', 'Après, je peux t’y déposer en barque le matin, et t’y ramasser le soir. Ça t’évitera d’user tes bottes.'),
    done: (s) => s.refuges[0], sols: 30, flag: 'barque',
    finish: L('josse', 'Il tient. Il penche, mais il tient. Comme moi.', 'Viens me voir avant de partir : je t’emmène à n’importe quel refuge debout.'),
  },
  {
    id: 'cabinet1', npc: 'aurelie', from: 2, title: 'Cabinet de curiosités', goal: 'Confier 3 reliques à Aurélie',
    offer: L('aurelie', 'Aurélie Vauquelin, du Muséum. Je suis venue classer des coquillages. Puis la mer s’est mise à rendre des cuillères.', 'Tout ce qui a été fait de main d’homme m’intéresse. Apportez-m’en trois, et je vous dirai ce que j’y lis.'),
    done: (s) => s.relics.length >= 3, progress: (s) => `${s.relics.length}/3`, sols: 50,
    finish: L('aurelie', 'Remarquable. Même atelier, même alliage. Ces objets viennent d’une seule ville.', 'Ys. Oui, je sais. Je n’ose pas encore l’écrire à Paris.'),
  },
  {
    id: 'mare', npc: 'bran', from: 3, title: 'La Mare au Diable', goal: 'Vider la mare à l’ouest du Gois et rapporter ce qui brille au fond',
    offer: L('bran', 'Toi. La pelle. Viens là.', 'À l’ouest du Gois, y a une mare qui ne se vide jamais. Mon frère disait qu’elle avait un cœur jaune.', 'Elle est cernée de roche, sauf au sud. Là, c’est du sable, et un chenal passe juste derrière. Une tranchée assez profonde, et l’eau fera le reste.', 'L’eau est comme les gens : montre-lui un endroit plus bas, elle y va.'),
    done: (s) => s.bells.includes('cadette'), sols: 80,
    finish: L('bran', 'Une cloche. … C’est une des siennes.', 'Mon frère Yann travaillait sur le bateau qui les a prises. Je la garde à la forge, au sec. Il y en a d’autres. Cinq, qu’il disait.'),
  },
  {
    id: 'huile', npc: 'gwenole', from: 4, after: ['premiers'], title: 'L’huile du phare', goal: 'Rapporter 3 flacons d’huile',
    offer: L('gwenole', 'Le phare a soif. Un ravitailleur a perdu ses caisses entre le Gois et les Bouchots, dans le temps.', 'Trois flacons me suffiront. Avec ce qui reste, je te garnirai une lanterne. Les marées de nuit arrivent.'),
    need: { huile: 3 }, tool: 'lanterne', sols: 20,
    finish: L('gwenole', 'Tiens. Accroche-la à ta ceinture, elle s’allume quand il fait sombre.', 'Je ne vois plus la lumière, tu sais. Mais je sens quand elle tourne.'),
  },
  {
    id: 'tetu', npc: 'pepin', from: 5, after: ['epuisette'], title: 'Le Têtu', goal: 'Retrouver le bateau jouet de Pépin, dans une mare du Gois',
    offer: L('pepin', 'J’avais un bateau. Le Têtu. Coque bleue. Il a coulé vers le Gois, dans une mare, à droite de la grande qui fait peur.', 'Enfin il a pas coulé. Il a plongé.'),
    done: (s) => s.relics.includes(24), sols: 40, flag: 'comptine2',
    finish: L('pepin', 'LE TÊTU ! … Tu sais quoi ? Garde-le au musée. Il est célèbre, maintenant.', 'Et je me suis rappelé la suite : ♪ la Chanteuse a mis son châle… ♪', 'Si un jour faut partir en barque, je monte avec toi. J’ai plus peur de l’eau. J’ai peur quand y en a plus.'),
  },
  {
    id: 'cabinet2', npc: 'aurelie', from: 5, after: ['cabinet1'], title: 'L’inventaire d’une ville', goal: 'Confier 8 reliques à Aurélie',
    offer: L('aurelie', 'Il m’en faut davantage. Huit pièces, et je pourrai dater la catastrophe.', 'Votre conque m’intrigue. Avec un peu de laiton, je peux en affiner l’écho.'),
    done: (s) => s.relics.length >= 8, progress: (s) => `${s.relics.length}/8`, sols: 90, up: 'conque2',
    finish: L('aurelie', 'Trois siècles. La ville est morte il y a trois siècles, en une nuit, et ce n’était pas une tempête.', 'J’ai retouché votre conque : elle porte plus loin et distingue désormais ce qui compte.'),
  },
  {
    id: 'laiton', npc: 'bran', from: 7, title: 'Cuivre et patience', goal: 'Rapporter 4 pièces de laiton',
    offer: L('bran', 'J’ai le corps d’une pompe. Il me manque les joints. Quatre pièces de laiton.', 'Y en a dans les coffres, et près de tout ce qui a été un navire.'),
    need: { laiton: 4 }, tool: 'pompe', sols: 30,
    finish: L('bran', 'Voilà. Tu la poses au bord d’une mare, tu tournes la manivelle, et elle avale.', 'Elle vide ce qui ne peut pas s’écouler : les cales, les bassins, les trous de roche. Reste à côté d’elle : elle est timide.'),
  },
  {
    id: 'dormeuse', npc: 'pepin', from: 9, after: ['epuisette'], title: 'Le caillou qui ronfle', goal: 'Reprendre la cloche au Dormeur, au sud-ouest de la forêt',
    offer: L('pepin', 'Dans la forêt d’algues, tout au fond à l’ouest, y a un caillou qui ronfle. Je te jure.', 'Il a une cloche sur la tête. Et quand il se réveille, il fonce tout droit. Il sait pas tourner.', 'Moi, je creuserais des trous.'),
    done: (s) => s.bells.includes('dormeuse'), sols: 110,
    finish: L('pepin', 'T’AS PRIS SON CHAPEAU ? … Il est pas triste ?', 'Bon. S’il dort encore, c’est qu’il est pas fâché.'),
  },
  {
    id: 'alliance', npc: 'corentine', from: 9, after: ['godaille'], title: 'L’alliance', goal: 'Retrouver l’alliance dans une mare, au nord-ouest de la forêt',
    offer: L('corentine', 'Je vais te dire une chose que je ne dis pas. Mon mari n’est pas mort en mer. Il est parti à pied.', 'Il a suivi le Gois, un soir de grande marée, pour voir. J’ai lancé mon alliance derrière lui. De colère.', 'Elle est tombée dans une mare de la forêt, au nord-ouest. Je la voyais luire, certains étés.'),
    done: (s) => !!s.flags.alliance, sols: 100,
    finish: L('corentine', '… Elle est toute petite. J’avais les mains de quelqu’un d’autre.', 'Merci. Je ne la remettrai pas. Mais je vais pouvoir fermer l’auberge, si un jour il faut partir. Avant, je n’aurais pas pu.'),
  },
  {
    id: 'refuges', npc: 'josse', from: 9, after: ['refuge1'], title: 'La ligne des refuges', goal: 'Avoir 4 refuges debout',
    offer: L('josse', 'Y en avait cinq, des refuges. Une ligne droite jusqu’à… jusqu’où, d’ailleurs ? Personne ne construit un abri vers nulle part.', 'Relève-m’en quatre. Que je sache où elle allait.'),
    done: (s) => refuges(s) >= 4, progress: (s) => `${refuges(s)}/4`, sols: 160,
    finish: L('josse', 'Quatre. Ils sont alignés sur la même chose, au sud. Un mur, je dirais.', 'J’ai repeint la grande barque. Elle prend tout le village, si on se serre. Je dis ça comme ça.'),
  },
  {
    id: 'preuves', npc: 'anselme', from: 10, title: 'Trois preuves', goal: 'Montrer au recteur le chandelier, le sceau et le registre (épaves du Cimetière)',
    offer: L('anselme', 'La mer va, la mer vient. Vous affolez mes paroissiens, mademoiselle, avec vos cloches et vos villes.', 'Ys est une fable pour punir les enfants. Apportez-moi des preuves. Du métal, de l’encre, un sceau. Trois, comme il se doit.'),
    done: (s) => [13, 16, 19].every((r) => s.relics.includes(r)), progress: (s) => `${[13, 16, 19].filter((r) => s.relics.includes(r)).length}/3`, sols: 120,
    finish: L('anselme', '… « Rocher de la Sixième, faubourg d’Ys. » C’est le sceau de ma propre sacristie.', 'Trois siècles que nous prêchons contre une ville qui s’est noyée à notre place.', 'S’il faut quitter l’îlot, je le dirai en chaire. On me croira : je ne me suis jamais excusé jusqu’ici.'),
  },
  {
    id: 'bestiaire', npc: 'pepin', from: 8, after: ['epuisette'], title: 'Le grand livre des bêtes', goal: 'Avoir observé 14 espèces',
    offer: L('pepin', 'Je fais un livre. Avec toutes les bêtes de l’estran. J’en ai trois. Il m’en faut quatorze pour que ça tienne debout.'),
    done: (s) => speciesCount(s) >= 14, progress: (s) => `${speciesCount(s)}/14`, sols: 90, up: 'filet2',
    finish: L('pepin', 'Quatorze ! Ça fait un vrai livre, ça a une tranche !', 'Tiens, j’ai retressé ton épuisette. Plus large. Les étrilles vont pleurer.'),
  },
  {
    id: 'cabinet3', npc: 'aurelie', from: 11, after: ['cabinet2'], title: 'Marcher sous l’eau', goal: 'Confier 14 reliques à Aurélie',
    offer: L('aurelie', 'Je possède un casque de scaphandrier. Ne me demandez pas comment : le Muséum croit qu’il est toujours en vitrine.', 'Quatorze reliques, et je vous le confie. Vous pourriez marcher au fond des mares, le temps d’une respiration.'),
    done: (s) => s.relics.length >= 14, progress: (s) => `${s.relics.length}/14`, sols: 120, tool: 'casque',
    finish: L('aurelie', 'Le voici. Une minute d’air, pas davantage. Remontez avant.', 'J’ai écrit à Paris, finalement. J’ai écrit que je restais. Et que si tout le monde part, je porterai les caisses.'),
  },
  {
    id: 'yann', npc: 'bran', from: 11, after: ['mare'], title: 'L’Espérance', goal: 'Retrouver la pipe de Yann dans l’épave de L’Espérance',
    offer: L('bran', 'L’Espérance. La grande coque, au sud-est du Cimetière. Mon frère était second à bord.', 'La cale est pleine d’eau et la mer ne la videra jamais : il te faut la pompe. Yann fumait la pipe. Si tu la trouves… voilà.', 'S’il y a une cloche avec, prends-la aussi. Méfie-toi du congre.'),
    done: (s) => s.relics.includes(8), sols: 140,
    finish: L('bran', '…', 'Il l’a posée à plat. Il faisait toujours ça. Ça veut dire qu’il n’a pas couru.', 'Quarante ans que je refuse de quitter ce caillou, au cas où il rentrerait. Tu peux dire à Josse que je monterai dans sa barque.'),
  },
  {
    id: 'berceuse', npc: 'gwenole', from: 13, after: ['conque'], title: 'La berceuse des colonnes', goal: 'Jouer la berceuse sur les cinq colonnes, à l’ouest des Orgues',
    offer: L('gwenole', 'Cette nuit, j’ai entendu les Orgues. Des colonnes, au sud de la forêt. Cinq d’entre elles chantent.', 'Ma mère fredonnait leur air. De gauche à droite, compte-les de un à cinq. Puis joue :', '♪ Un… trois… deux… cinq… quatre. ♪', 'Ne te trompe pas. Elles sont susceptibles.'),
    done: (s) => s.bells.includes('chanteuse'), sols: 130,
    finish: L('gwenole', 'Tu l’as fait chanter. Je l’ai entendue d’ici.', 'Il y a quarante ans, je l’ai entendue tomber. C’est ce soir-là que j’ai jeté la conque.'),
  },
  {
    id: 'cabinet4', npc: 'aurelie', from: 16, after: ['cabinet3'], title: 'Ce que disent les objets', goal: 'Confier 22 reliques à Aurélie',
    offer: L('aurelie', 'Nous approchons. Il manque une phrase à cette histoire. Vingt-deux pièces, et je crois que je saurai la lire.'),
    done: (s) => s.relics.length >= 22, progress: (s) => `${s.relics.length}/22`, sols: 250, flag: 'verite',
    finish: L('aurelie', 'Asseyez-vous. Ys avait cinq cloches. On les sonnait à chaque marée, et la mer respirait au rythme de la ville.', 'Mais il en fallait une sixième, ici, sur le rocher, pour répondre. Une nuit, elle n’a pas répondu.', 'Quelqu’un avait ôté le battant. La mer a retenu son souffle. Puis Dahut a fermé les portes de l’intérieur, pour que la vague se brise sur la ville, et pas sur nous.', 'La cloche muette de la chapelle, Nolwenn. C’est elle. Demandez à Gwenolé où est le battant.'),
  },
  {
    id: 'reine', npc: 'aurelie', from: 22, title: 'Les trois vannes', goal: 'Vider la cathédrale d’Ys et rapporter la Reine',
    offer: L('aurelie', 'La cinquième cloche n’a jamais quitté la cathédrale d’Ys. Mais la nef est inondée, et l’eau y est chez elle.', 'La ville a trois vannes. Chaque levier porte des marques : une, deux ou trois. Une vanne ne cède que si le bassin suivant est déjà vide.', 'Commencez donc par la plus basse : la une. Au nord-est de la ville, si ma rosace dit vrai. La deux est au sud-ouest, la trois au nord-ouest.'),
    done: (s) => s.bells.includes('reine'), sols: 200,
    finish: L('aurelie', 'Elle est magnifique. Elle est furieuse, aussi. Écoutez-la.'),
  },
  {
    id: 'battant', npc: 'gwenole', from: 22, after: ['berceuse'], if: (s) => s.bells.length >= 4, title: 'Le battant', goal: 'Écouter Gwenolé',
    offer: L('gwenole', 'Assieds-toi. Quatre cloches. Tu iras jusqu’au bout, alors il faut que tu saches.', 'La cloche de notre chapelle est muette parce qu’on lui a ôté le battant. Il y a trois siècles. Les gens d’ici voulaient dormir.', 'Depuis, chaque gardien du phare le transmet au suivant, avec le secret. Et la honte, qui pèse plus lourd.', 'Je l’ai porté quarante ans contre ma jambe. C’est pour ça que je boite. Prends-le.'),
    done: () => true, flag: 'battant', sols: 0,
    finish: L('gwenole', 'Le dernier jour, on descendra la Sourde au Gosier, à dix, s’il le faut. Après les cinq, sonne la sixième. Réponds-leur.', 'Il n’est jamais trop tard pour répondre. C’est ce que je me dis, la nuit.'),
  },
];

/** Répliques ordinaires. La première dont la condition est vraie l'emporte, puis on tourne dans `any`. */
export const CHATTER: Record<string, { when?: [number, number]; text: string }[]> = {
  gwenole: [
    { when: [28, 28], text: 'Tu entends ? Non. Moi non plus. Va, Nolwenn. Va vite.' },
    { when: [24, 27], text: 'La ville a rallumé ses lampes. On dirait qu’elle attend quelqu’un.' },
    { when: [15, 16], text: 'Les Orgues. Ma mère disait : c’est la mer qui cherche sa note.' },
    { text: 'Une vague toutes les neuf secondes, avant. Maintenant, onze. Puis treize.' },
    { text: 'Je suis aveugle, pas sourd. C’est le village qui est sourd. C’est écrit sur le panneau.' },
    { text: 'Quand le chenal se remplit derrière toi, c’est déjà l’heure d’hier.' },
  ],
  corentine: [
    { when: [28, 28], text: 'J’ai laissé la soupe sur le feu. Pour qu’il y ait une raison de revenir.' },
    { when: [20, 20], text: 'Pas un cri de mouette. J’ai cassé une assiette, pour entendre quelque chose.' },
    { text: 'Mange quelque chose de chaud avant d’avoir froid. Après, c’est de la médecine.' },
    { text: 'Les étrilles volent dans les hottes. Une bisque dans le ventre, et elles changent de trottoir.' },
    { text: 'Aurélie met du citron dans les huîtres. Personne n’a osé lui dire.' },
  ],
  bran: [
    { when: [10, 11], text: 'L’orage a craché du bois sur la grève. Ramasse. Le bois, c’est du temps qu’on n’a pas à scier.' },
    { when: [28, 28], text: 'On a porté les cloches cette nuit. Mes mains tremblent. C’est le poids. Oui. Le poids.' },
    { text: 'Un trou profond arrête une charge. Un tas de sable arrête la mer. Un moment.' },
    { text: 'Rapporte du laiton. Le reste, je sais le tordre.' },
    { text: 'La pelle, c’est pas de la force. C’est savoir où l’eau veut aller.' },
  ],
  aurelie: [
    { when: [22, 27], text: 'Une ville entière, et je n’ai qu’un carnet. Je dessine petit.' },
    { when: [28, 28], text: 'Si ça tourne mal, sauvez le registre. Et vous. Vous d’abord. Enfin, presque.' },
    { text: 'Un objet perdu ne ment jamais. Il n’a plus personne à qui plaire.' },
    { text: 'Les reliques enfouies répondent à la conque. Celles des mares se voient, si l’on vide l’eau.' },
    { text: 'On m’avait promis un îlot ennuyeux. Je vais écrire une lettre de réclamation.' },
  ],
  pepin: [
    { when: [3, 3], text: 'LES CRABES ! ILS MONTENT TOUS ! C’EST LE PLUS BEAU JOUR DE MA VIE !' },
    { when: [19, 19], text: 'Cette nuit la mer brille. Si tu cours dedans, tu fais des étoiles.' },
    { when: [28, 28], text: 'J’ai mis Le Têtu dans la barque. Il connaît le chemin.' },
    { text: 'Les goélands plongent si tu as du poisson. Lève la pelle, ils détestent.' },
    { text: 'Des fois, un coffre a des pattes. Je dis ça, je dis rien.' },
    { text: 'Quand je serai grand je serai marée haute.' },
  ],
  josse: [
    { when: [5, 5], text: 'J’ai vu un aileron sur le sable, à l’est de la cale. Une bête échouée. Creuse autour d’elle, qu’elle garde la peau mouillée.' },
    { when: [28, 28], text: 'La barque est prête. Le reste, c’est toi.' },
    { text: 'Trempée, tu as froid. Froide, tu ralentis. Lente, tu te trempes. Voilà. C’est tout ce que je sais.' },
    { text: 'Un refuge, on y met sa hotte à l’abri. Ce qui est au sec est à toi.' },
    { text: 'L’eau arrive toujours d’abord par les chenaux. Traverse-les tôt.' },
  ],
  anselme: [
    { when: [22, 27], text: 'Je vois la muraille depuis le clocher. Je la vois très bien. J’aurais préféré douter.' },
    { when: [28, 28], text: 'Je n’ai pas de prière pour ça. J’ai donc aidé à porter.' },
    { text: 'La cloche de cette chapelle n’a jamais sonné. C’est la tradition. Ne me demandez pas laquelle.' },
    { text: 'Port-Sourd. On dit que nos ancêtres étaient sourds. On dit aussi qu’ils faisaient semblant.' },
  ],
};

/** Indications de Gwenolé quand on ne sait plus quoi faire. */
export function hint(s: State): string {
  if (!s.bells.includes('cadette')) return s.day < 3 ? 'Apprends la Grève, d’abord. Bran aura du travail pour toi dans un jour ou deux.' : 'Parle à Bran de la Mare au Diable, à l’ouest du Gois. Une tranchée au sud, vers le chenal.';
  if (!s.bells.includes('dormeuse')) return s.day < 12 ? 'Il y a une cloche dans la forêt de laminaires. Vers la douzième marée, son fond sera à sec.' : 'Le Dormeur fonce droit devant lui, au sud-ouest de la forêt. Creuse-lui un trou, et attire-le.';
  if (!s.bells.includes('noyee')) return s.tools.includes('pompe') ? 'L’Espérance, au sud-est du Cimetière. Entre par la brèche et pose la pompe dans la cale.' : 'Il te faudra la pompe de Bran, pour L’Espérance. Trouve du laiton.';
  if (!s.bells.includes('chanteuse')) return 'Les Orgues, tout à l’ouest. Un, trois, deux, cinq, quatre.';
  if (!s.bells.includes('reine')) return s.day < 24 ? 'La dernière est dans Ys. Vers la vingt-quatrième marée, la ville sera à sec.' : 'Ys. Les leviers, dans l’ordre : une marque, puis deux, puis trois. La nef se videra.';
  if (!s.flags.battant) return 'Tu as les cinq. Reviens me parler, avant le dernier jour.';
  return 'Tout est prêt. Repose-toi. On ne se repose jamais assez la veille.';
}
