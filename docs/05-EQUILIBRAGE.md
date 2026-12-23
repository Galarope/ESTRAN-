# Équilibrage et essais

## Méthode
Un robot (`tools/bot.ts`) joue avec les mêmes touches qu'un joueur : il parle, creuse, pompe, combat, porte les cloches et rentre avant la mer. Il connaît l'emplacement de tout. Ses achats et ses ventes suivent les règles du jeu sans passer par les écrans, que des tests séparés vérifient.

Une partie complète se simule en une minute environ. La graine fixe le contenu des marées, mais les créatures gardent une part de hasard : deux parties de même graine diffèrent un peu.

## Résultats de la version actuelle
| Partie | Fin | Cloches | Reliques | Quêtes | Espèces | Refuges | Sols restants | Temps en mer |
|---|---|---|---|---|---|---|---|---|
| graine 3 | La Réponse | 5 | 30 | 22 | 22 | 5 | 2992 | 1 h 33 |
| graine 21 | La Réponse | 5 | 30 | 22 | 21 | 5 | 2600 | 1 h 34 |
| graine 42 | La Réponse | 5 | 30 | 22 | 21 | 5 | 3090 | 1 h 40 |
| graine 99 | La Réponse | 5 | 30 | 22 | 21 | 5 | 2439 | 1 h 32 |
| graine 5, promeneur | Les Barques | 0 | 30 | 16 | 21 | 5 | 2946 | 1 h 49 |

Les deux autres fins, Le Long Souffle et Port-Muet, sont jouées par les tests.

## Durée : ce qui est mesuré, ce qui est estimé
- **Mesuré.** Une sortie dure au plus 7 min 20 au réglage normal, soit 3 h 25 pour 28 marées jouées jusqu'au bout. Le robot, qui sait tout et rentre tôt, passe environ 1 h 35 en mer. Le jeu compte près de 6 400 mots.
- **Estimé.** Une première partie devrait prendre de 3 à 4 h 30, village compris. Aucun joueur humain ne l'a encore chronométrée.

## Corrections issues des essais
| Constat | Correction |
|---|---|
| La Mare au Diable ne pouvait pas se vider | bord sud redessiné, tranchée possible |
| La cale de L'Espérance fuyait, la pompe ne servait à rien | coque étanche aux diagonales |
| Partir d'un refuge lointain déposait en eau profonde | la barque attend que le refuge se découvre, la sortie s'allonge d'autant |
| L'alliance restait impossible à prendre au scaphandre | règle de plongée unifiée |
| Le Dormeur se battait avec une seule fosse | la fosse s'effondre, il en faut trois |
| Appuyer sur Entrée au réveil faisait sauter une journée | choix prudent par défaut, impossible le premier jour |
| Trop d'argent en fin de partie | quatre améliorations tardives, prix relevés |

## Limites connues
- Il reste de l'argent inutilisé en fin de partie quand on vend tout.
- Le jeu n'a été essayé que dans Chrome, sous Windows.
- La musique a été contrôlée par sa partition et son démarrage, pas à l'oreille.
- Pas de commandes tactiles. Le jeu est en français seulement.
