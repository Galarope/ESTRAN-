# ESTRAN — La mer retient son souffle

Jeu d'exploration et d'énigmes hydrauliques en pixel art, pour navigateur.

À Port-Sourd, la mer se retire chaque jour un peu plus loin. Nolwenn, en ciré jaune, descend sur le fond découvert, creuse, draine, ramasse, et rentre avant que l'eau ne remonte. Il y a vingt-huit marées. L'almanach n'en compte pas une de plus.

## Jouer

```
npm install        # une seule fois (Node 24 ou plus récent)
npm run dev        # puis ouvrir l'adresse affichée
```

Version à distribuer :

```
npm run build
```

Le jeu entier tient dans `dist/index.html`. Un double-clic suffit pour y jouer.
Pour itch.io : compresser ce fichier en `.zip`, choisir « HTML », cocher « This file will be played in the browser », taille conseillée 1152 × 648, plein écran autorisé.

## Commandes

| Action | Clavier (AZERTY) | Souris | Manette |
|---|---|---|---|
| Marcher | ZQSD ou flèches | | stick ou croix |
| Parler, ramasser, valider | E, Espace, Entrée | clic (menus) | A |
| Utiliser l'outil | X ou J | clic gauche | X |
| Déposer du sable | C ou K | clic droit | B |
| Choisir un outil | 1 à 4, R, F | molette | gâchettes hautes |
| Hotte, carte, carnet | Tab, M, L | | Y, Select |
| Pause | Échap ou P | | Start |

Les touches suivent leur position physique : sur un clavier QWERTY, on marche avec WASD.
Le jeu demande un clavier ou une manette. Il n'est pas jouable au doigt.

## Vérifier

| Commande | Effet |
|---|---|
| `npm test` | 40 tests : eau, monde, espèces, sauvegardes, contenu, menus, cloches, fins |
| `npm run sim -- 7` | un robot joue les 28 jours aux commandes (graine 7), environ 1 minute |
| `npm run sim -- 5 promeneur` | le même, sans chercher les cloches |
| `npm run build && npm run nav` | essai du jeu compilé dans Chrome |
| `npm run ecrans`, `npm run scenes -- a` (ou b, c) | planches d'images dans `shots/` |

## Documents

- [Les cinq concepts et le choix](docs/01-CONCEPTS.md)
- [Game design](docs/02-GDD.md)
- [Direction artistique](docs/03-DIRECTION-ARTISTIQUE.md)
- [Architecture](docs/04-ARCHITECTURE.md)
- [Équilibrage et essais](docs/05-EQUILIBRAGE.md)
- [Crédits et licences](CREDITS.md)
