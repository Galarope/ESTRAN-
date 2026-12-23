/**
 * Les 30 reliques. `how` : comment on la trouve.
 *  sol = visible ; enfoui = sous le sable (conque + pelle) ; mare = au fond de l'eau ; coffre = dans une épave.
 * Positions en cases ; le jeu cherche la case valide la plus proche.
 */
export interface Relic { name: string; x: number; y: number; how: 'sol' | 'enfoui' | 'mare' | 'coffre'; text: string }
export const RELICS: Relic[] = [
  { name: 'Cadenas sans porte', x: 44, y: 40, how: 'enfoui', text: 'Il est fermé. On ne saura jamais ce qu’il gardait, seulement qu’on y tenait.' },
  { name: 'Bouton de nacre', x: 101, y: 45, how: 'sol', text: 'Un bouton de gilet du dimanche. Gravé derrière, minuscule : « Ys ».' },
  { name: 'Poupée au bras rose', x: 126, y: 58, how: 'enfoui', text: 'Une poupée de corail. Quelqu’un lui a cousu un petit gilet de sauvetage.' },
  { name: 'Clé à deux pannetons', x: 40, y: 58, how: 'enfoui', text: 'Une moitié ouvre, l’autre ferme. Il fallait être deux pour entrer dans la ville.' },
  { name: 'Boucle de sonneur', x: 108, y: 76, how: 'enfoui', text: 'La ceinture qu’on portait pour ne pas s’envoler avec la corde des cloches.' },
  { name: 'Cuillère d’étain', x: 88, y: 60, how: 'sol', text: 'Sur le manche : « Repas des cinq cloches ». On mangeait après avoir sonné, jamais avant.' },
  { name: 'Nom de navire', x: 128, y: 104, how: 'sol', text: 'Une planche peinte : L’ESPÉRANCE. Le bateau du frère de Bran. Il est donc passé par ici.' },
  { name: 'Boussole têtue', x: 132, y: 80, how: 'mare', text: 'Elle n’indique pas le nord. Elle indique le Gosier.' },
  { name: 'Pipe de Yann', x: 118, y: 131, how: 'coffre', text: 'Bruyère et argent, initiales Y. B. Il l’avait posée bien à plat, comme on pose ses affaires avant de se coucher.' },
  { name: 'Médaillon vide', x: 48, y: 88, how: 'enfoui', text: 'La photographie a fondu. Il reste une phrase : « Elle répond toujours. » Qui, elle ?' },
  { name: 'Fer du dernier cheval', x: 80, y: 92, how: 'enfoui', text: 'Le Gois était une route. On allait à Ys en carriole, un jour sur deux.' },
  { name: 'Masque de craie', x: 30, y: 118, how: 'enfoui', text: 'On le mettait pour imiter la mer, au carnaval. Il a la bouche grande ouverte : elle inspire.' },
  { name: 'Nasse d’Ys', x: 66, y: 126, how: 'mare', text: 'Tressée si fin que les poissons devaient s’y sentir chez eux.' },
  { name: 'Chandelier de la nef', x: 94, y: 107, how: 'coffre', text: 'Trouvé dans une cale. Il porte la marque de la cathédrale d’Ys. L’Espérance n’est pas venue pêcher : elle est venue se servir.' },
  { name: 'Carreau bleu', x: 46, y: 140, how: 'enfoui', text: 'Un pavement avec six cloches dessinées. Cinq en bas, dans la ville. Une en haut, sur un rocher.' },
  { name: 'Compte-marée', x: 72, y: 136, how: 'sol', text: 'Un sablier de douze heures et vingt-cinq minutes. Exactement une respiration.' },
  { name: 'Sceau du port', x: 126, y: 112, how: 'coffre', text: 'Le sceau que Port-Sourd utilise encore. Autour : « Rocher de la Sixième, faubourg d’Ys ».' },
  { name: 'Ciseaux de voilier', x: 134, y: 126, how: 'coffre', text: 'Les filins des cloches ont été coupés net, avec ça. La nuit, sans doute. Sans bruit, sûrement.' },
  { name: 'Pendule des profondeurs', x: 90, y: 134, how: 'enfoui', text: 'Il oscille cinq fois, puis attend. Toujours la même attente. Comme pour une réponse.' },
  { name: 'Registre du haut-fond', x: 106, y: 142, how: 'coffre', text: 'Dernière entrée, il y a trois siècles : « La Sixième n’a pas répondu. La mer s’en va. Dahut fait fermer les portes. »' },
  { name: 'Miroir d’eau', x: 32, y: 156, how: 'enfoui', text: 'Il retarde. On s’y voit tel qu’on était à la marée précédente.' },
  { name: 'Couronne de la sonneuse', x: 108, y: 184, how: 'coffre', text: 'Légère, un peu ridicule, en laiton de cloche. Dahut n’était pas princesse. C’était un métier.' },
  { name: 'Lampe de rue', x: 100, y: 164, how: 'mare', text: 'Elle brûle de l’eau de mer. Quand la mer sera partie pour de bon, elle s’éteindra.' },
  { name: 'Nécessaire d’écriture', x: 122, y: 160, how: 'enfoui', text: 'L’encre est encore liquide. Une lettre commencée : « À ceux du rocher : pourquoi avez-vous ôté le battant ? »' },
  { name: 'Le Têtu, bateau jouet', x: 66, y: 74, how: 'mare', text: 'Coque bleue, voile en mouchoir. Sur la quille, au canif : PÉPIN.' },
  { name: 'Rosace de poche', x: 78, y: 180, how: 'enfoui', text: 'Un modèle réduit de la grande rosace. Par temps clair, elle projette la carte des canaux.' },
  { name: 'Flûte des Orgues', x: 60, y: 168, how: 'sol', text: 'Taillée dans une colonne. Cinq trous, cinq notes, une berceuse.' },
  { name: 'Cœur brodé', x: 116, y: 192, how: 'enfoui', text: '« Que ceux d’en haut dorment. » Brodé la nuit où la ville a fermé ses portes de l’intérieur, pour casser la vague.' },
  { name: 'Horloge sans aiguilles', x: 74, y: 190, how: 'sol', text: 'À Ys, on ne demandait pas l’heure. On écoutait.' },
  { name: 'Anneau du seuil', x: 120, y: 203, how: 'mare', text: 'L’anneau de la grande porte. Il y a des marques de doigts, côté ville.' },
];

/** Les 12 pages du journal de Yann, second de L'Espérance, il y a quarante ans. */
export interface Bottle { x: number; y: number; text: string }
export const BOTTLES: Bottle[] = [
  { x: 60, y: 42, text: 'Page 1. — Moi, Yann, second de L’Espérance. J’écris parce que le capitaine a défendu qu’on parle.' },
  { x: 118, y: 50, text: 'Page 2. — On a trouvé une ville sous la quille. Un monsieur de la capitale paie pour ses cloches. Au poids.' },
  { x: 36, y: 70, text: 'Page 3. — Remonté la première. Petite, jaune, gaie. Elle a tinté toute la nuit sans qu’on la touche.' },
  { x: 100, y: 88, text: 'Page 4. — La mer est plus basse qu’hier. Le capitaine dit que c’est le coefficient. Il n’a pas regardé l’almanach. Moi, si.' },
  { x: 70, y: 100, text: 'Page 5. — Quatre cloches à bord. Le navire est lourd et l’équipage parle tout bas. On a perdu la petite en route, vers le Gois.' },
  { x: 40, y: 112, text: 'Page 6. — La verte est tombée du palan dans les algues. J’ai vu quelque chose de rond s’en coiffer et s’enfuir avec.' },
  { x: 112, y: 112, text: 'Page 7. — La cinquième refuse de monter. Celle de la cathédrale. Trois câbles cassés. J’ai vu une femme au fond. Elle tenait la corde.' },
  { x: 130, y: 138, text: 'Page 8. — La mer s’est arrêtée. Plus de ressac. J’ai compris : elle ne se retire pas, elle inspire.' },
  { x: 90, y: 150, text: 'Page 9. — J’ai jeté la bleue par-dessus bord, près des colonnes, pour alléger. Elle a chanté en coulant. Les colonnes ont répondu.' },
  { x: 28, y: 164, text: 'Page 10. — Le capitaine a voulu rentrer. La vague était petite, celle-là. Un soupir. Elle a suffi pour nous.' },
  { x: 124, y: 168, text: 'Page 11. — Si quelqu’un lit : remettez-les à leur place. Au Gosier, sur les cinq socles. Et sonnez dans l’ordre de la comptine.' },
  { x: 82, y: 202, text: 'Page 12. — Bran, petit frère. J’ai laissé ma pipe à bord pour être sûr de revenir la chercher. Prends-en soin.' },
];
