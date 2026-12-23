# Architecture

## Pourquoi pas Phaser
L'image du jeu dépend, pixel par pixel, de la hauteur du sable et du niveau de l'eau. Phaser dessine des sprites et n'aurait servi que de fenêtre. Le rendu est donc maison : une image indexée calculée en mémoire, puis copiée dans un canvas.

Ce choix a deux effets utiles. Le jeu n'a aucune dépendance à l'exécution. Et il tourne sans navigateur, ce qui permet à un robot de le jouer en entier pendant les tests.

## Dossiers
| Dossier | Rôle |
|---|---|
| `src/core/` | mathématiques, hasard à graine, commandes |
| `src/gfx/` | palette, surface indexée, police, sprites, rendu |
| `src/world/` | relief et eau (`terrain.ts`), construction de la carte (`mapgen.ts`) |
| `src/data/` | contenu : marées, objets, quêtes, reliques, cloches, fins |
| `src/game/` | pile d'écrans, état, sauvegardes, scène de jeu, joueur |
| `src/game/ents/` | tout ce qui vit ou se ramasse |
| `src/ui/` | dialogues, affichage en jeu, menus |
| `src/audio/` | partitions et synthèse |
| `tools/` | robot, simulation, planches, essai navigateur |
| `tests/` | tests automatiques |

## Principes
- **Une pile d'écrans** (`engine.ts`). Seul l'écran du dessus reçoit les commandes ; un menu met donc le jeu en pause.
- **Pas fixe** de 1/60 s, quel que soit l'écran.
- **Entrées et son abstraits** : `Input` ne connaît pas le DOM, `SILENT` remplace le son.

## Eau
`computeSills` calcule pour chaque case le seuil d'évacuation vers la mer, par inondation à file de priorité. L'eau d'une case se rapproche du plus haut entre ce seuil et le niveau de la mer. Creuser abaisse un seuil, une digue le relève, une vanne ouverte supprime un mur.

## Sauvegardes
- Trois emplacements dans `localStorage`, préfixe `estran.`.
- Sauvegarde automatique au réveil, au départ, régulièrement en mer, à la pause et quand l'onglet est masqué.
- Position, trous creusés, vannes et hotte sont conservés en pleine sortie.
- Numéro de version, migration, réparation des valeurs absurdes.
- Copie de secours, écrasée seulement par une sauvegarde lisible.
- Stockage interdit ou plein : le jeu continue. Si le navigateur l'interdit, la partie n'est gardée qu'en mémoire.
