# Étape 1 & 2 — Cinq concepts, un choix

## 1. ESTRAN — *La mer retient son souffle*
1. **Genre** : exploration contre la montre, puzzle hydraulique, vie de village
2. **Univers** : Port-Sourd, îlot breton imaginaire où la mer se retire chaque jour un peu plus loin… sans que personne sache pourquoi
3. **Direction artistique** : top-down 384×216, palette indexée « faïence et ciré jaune », eau calculée pixel par pixel sur un vrai relief
4. **Boucle** : lire l'almanach des marées → descendre sur le fond marin → creuser, vider, fouiller → remonter avant l'eau → vendre, réparer, écouter le village
5. **Mécanique originale** : la marée est une *simulation*. Chaque coup de pelle modifie le relief ; une tranchée vide une mare, une digue retarde la mer
6. **Progression** : par la connaissance (carte, almanach) et par les outils ; les zones s'ouvrent avec le coefficient, pas avec un niveau
7. **Durée** : 28 marées d'environ 7 min + le village ≈ 4 h
8. **Rejouabilité** : 4 fins, collections, « Nouvelle lunaison »
9. **Difficulté de développement** : moyenne (une simulation, une grande carte, pas de combat classique)

## 2. MARGINALIA
1. **Genre** : tactique au tour par tour
2. **Univers** : un escargot-chevalier dans les marges d'un manuscrit enluminé
3. **DA** : parchemin, encre, or ; sprites « enluminure » 24×24
4. **Boucle** : traverser une page, recopier des lettres, gagner la page suivante
5. **Mécanique originale** : les mots du texte sont le terrain ; raturer « feu » éteint l'incendie
6. **Progression** : alphabet de lettres copiées
7. **Durée** : 3 h — 8. **Rejouabilité** : faible (énigmes) — 9. **Difficulté** : élevée (écriture combinatoire)

## 3. DERNIÈRE LEVÉE
1. **Genre** : tri postal, enquête narrative
2. **Univers** : le bureau de poste où arrivent les lettres des morts
3. **DA** : intérieurs sépia, cachets de cire, une seule couleur par défunt
4. **Boucle** : trier, ouvrir (ou non), livrer
5. **Mécanique originale** : lire une lettre change ce qu'elle contient
6. **Progression** : tampons, casiers, confiance — 7. **Durée** : 3 h — 8. **Rejouabilité** : moyenne — 9. **Difficulté** : moyenne, mais tout repose sur le volume de texte

## 4. TRANSHUMANCE 9
1. **Genre** : automatisation nomade
2. **Univers** : une usine à pattes traverse une planète-prairie, suivie d'un troupeau de machines
3. **DA** : side-scrolling pastel, silhouettes d'engrenages
4. **Boucle** : brouter des ressources, réagencer l'usine, éviter l'hiver qui la poursuit
5. **Mécanique originale** : les machines se reproduisent et héritent de leurs réglages
6. **Progression** : génétique d'ateliers — 7. **Durée** : 5 h+ — 8. **Rejouabilité** : forte — 9. **Difficulté** : très élevée (équilibrage systémique)

## 5. CONTREPOINT
1. **Genre** : plateforme-puzzle musicale
2. **Univers** : une cathédrale où chaque habitant est une voix
3. **DA** : 1-bit + une couleur d'accent, vitraux
4. **Boucle** : enregistrer une phrase, la rejouer en canon pour ouvrir des chemins
5. **Mécanique originale** : vos doubles jouent votre partition avec un temps de retard
6. **Progression** : nouvelles voix — 7. **Durée** : 3 h — 8. **Rejouabilité** : faible — 9. **Difficulté** : élevée (chaque salle est à inventer)

## Comparaison (sur 10)

| Critère | Estran | Marginalia | Dernière levée | Transhumance 9 | Contrepoint |
|---|---|---|---|---|---|
| Originalité | 9 | 9 | 8 | 8 | 7 |
| Fun immédiat | 8 | 6 | 5 | 6 | 7 |
| Profondeur | 8 | 8 | 6 | 9 | 7 |
| Faisabilité | 8 | 5 | 8 | 3 | 5 |
| Potentiel visuel | 9 | 9 | 7 | 7 | 8 |
| Richesse du gameplay | 8 | 7 | 5 | 9 | 6 |
| Capacité à maintenir l'intérêt | 9 | 6 | 6 | 8 | 6 |
| **Total** | **59** | **50** | **45** | **50** | **46** |

## Choix : ESTRAN

- **Une seule règle fait tout le jeu.** L'eau monte et descend sur un relief que l'on peut creuser. L'horloge, le danger, la carte, les énigmes et le scénario en découlent.
- **La durée est structurelle.** Un cycle lunaire compte 28 jours. Les coefficients créent de grandes sorties et des jours calmes, donc un rythme, sans remplissage.
- **La menace n'est pas un ennemi à taper.** C'est une ligne bleue qui avance.
- **C'est vérifiable.** On peut prouver par le calcul que chaque objet est accessible, et à partir de quel jour.
