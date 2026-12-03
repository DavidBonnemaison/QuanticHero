# Spec-05 : Campagne Portrait Faite Main — Chapitres 1 à 3 (15 Salles)

## 1. Contexte & Objectif

Les 118 niveaux procéduraux actuels souffrent d'un sentiment répétitif (couloirs gauche → droite de 3 000 px, 1 seule zone de piques au sol, `level1.json` plat).

Cette spécification crée les **15 premières Salles Portrait faites main** (Chapitres 1 à 3), chacune conçue selon la règle **« 1 Écran Portrait = 1 Twist Malin »** :
- Dimensions compactes portrait : **`width: 520–660 px`**, **`height: 880–1120 px`**, **`roomCameraMode: 'fit'`**.
- Durée d'un run optimal : **5 à 14 secondes**.
- Progression *Kishōtenketsu* par chapitre (5 salles) : **Intro pure → Développement → Twist inattendu → Variation nerveuse → Épreuve signature**.
- Chaque salle possède ses vraies couleurs spectroscopiques (`spectroscopy.ts`), un `parTimeMs`, un `parJumps`, et un `quantumChallenge` unique (`Spec-04`).

---

## 2. Périmètre de Fichiers

- `src/data/campaignPortrait/types.ts` *(nouveau : métadonnées de chapitre & entrée de campagne)*
- `src/data/campaignPortrait/chapters1to3.ts` *(nouveau : les 15 salles portrait)*
- `src/data/campaignPortrait/chapters1to3.test.ts` *(nouveau : validation géométrique, bornes, accessibilité, zéro chevauchement spawn/piques, intégrité des défis)*

---

## 3. Catalogue Exact des 15 Salles Portrait (Chapitres 1 à 3)

### Chapitre 1 — Éveil Cinétique (Mouvement, Wall-Bounce, Dive & Fission)
1. **Salle 01 — `H` (Hydrogène, Z=1) — « Premier Élan »**
   - *Idée* : Escalier ascendant nerveux en zigzag portrait (`540×920`), aucun texte bloquant, 1 premier wave-dash optionnel vers la porte en haut. Accroche en 5 secondes.
   - *Défi Quantique* : `max_jumps` (`target: 4`) — « Atteindre le sommet en ≤ 4 sauts ».
2. **Salle 02 — `He` (Hélium, Z=2) — « Ascendance Gazeuse »** *(Gaz Noble sans mort)*
   - *Idée* : Terrain de jeu fluide vertical (`540×960`, `spikes: []`, `noblePlayground: true`) mêlant colonnes `gas` et murs `wall` pour découvrir le flow vertical sans frustration.
   - *Défi Quantique* : `hyper_finish` — « Franchir la porte en état HYPER ».
3. **Salle 03 — `Li` (Lithium, Z=3) — « Cheminée Néon »**
   - *Idée* : Ascension verticale rapide (`520×1040`) entre 2 murs `wall` néon ponctués de piques décalés sur les parois : rythme gauche-droite nerveux.
   - *Défi Quantique* : `no_ground_after_first_jump` — « Ne plus toucher aucun sol après le 1er saut ».
4. **Salle 04 — `Be` (Béryllium, Z=4) — « Chute Chirurgicale »**
   - *Idée* : Descente en slalom (`560×1040`) à travers des fentes étroites entourées de piques où le **Dive (`↓` / Flick-Down)** et le **Wave-Dash** d'atterrissage font gagner 4 secondes.
   - *Défi Quantique* : `max_jumps` (`target: 2`) — « Finir en ≤ 2 sauts ».
5. **Salle 05 — `C` (Carbone, Z=6) — « Fusée Super-Quanta »**
   - *Idée* : Salle verticale (`560×1020`, `allowCloneFusion: true`) avec 1 particule `duplicate` : fusionner les 2 clones en Super-Quanta (`1.32×` saut) puis se scinder en plein vol (`[⚡]` / `E`) pour atteindre la corniche haute.
   - *Défi Quantique* : `max_switches` (`target: 2`) — « Réussir en ≤ 2 actions quantiques ».

### Chapitre 2 — Symphonie de Phase (Cyan ↔ Magenta)
6. **Salle 06 — `O` (Oxygène, Z=8) — « Battement de Phase »**
   - *Idée* : Intro pure en zigzag montant (`540×940`) où chaque saut alterne plateformes `cyan` et `magenta` parfaitement rythmées.
   - *Défi Quantique* : `hyper_finish` — « Franchir la porte en état HYPER ».
7. **Salle 07 — `F` (Fluor, Z=9) — « Interdiction de Sauter »**
   - *Idée* : Twist génial (`560×980`) : tu démarres tout en haut ; toutes les plateformes de descente sont `cyan` (actives au départ) et bordées de pistes `cryo` glissantes. **Sauter fait disparaître tout le sol !** Il faut traverser uniquement par chute, glisse Cryo et Dive.
   - *Défi Quantique* : `zero_jumps` — « Finir avec 0 saut ».
8. **Salle 08 — `Ne` (Néon, Z=10) — « Le Mur Métronome »**
   - *Idée* : Salle `phaseOnWallBounce: true` (`560×1000`) : des murs néon inversent la phase au rebond ! Il faut parfois rebondir volontairement sur un mur latéral pour matérialiser la plateforme suivante en plein vol.
   - *Défi Quantique* : `no_ground_after_first_jump` — « Zéro atterrissage solide après le 1er saut ».
9. **Salle 09 — `Na` (Sodium, Z=11) — « Piques Fantômes »**
   - *Idée* : Introduction des **Piques en Phase** (`Spike.phase: 'magenta'`, `560×960`) : des couloirs tapissés de piques Magenta que tu traverses tranquillement en courant en phase Cyan, puis un gouffre t'oblige à sauter pile au bon pixel.
   - *Défi Quantique* : `max_jumps` (`target: 3`) — « Finir en ≤ 3 sauts ».
10. **Salle 10 — `Mg` (Magnésium, Z=12) — « Le Télécommandeur de Phase »** *(Vrai Smart Archetype `phase_remote` en portrait !)*
    - *Idée* : Version authentique et compacte (`640×920`) : Héros A est dans un couloir bas **au plafond tapissé de piques** au-dessus d'un pont alterné Cyan/Magenta (sauter = mort instantanée). Clone B est dans une loge sécurisée au-dessus/à côté : tu switches sur B (`[⚡]`) pour sauter en rythme et commuter le pont sous A !
    - *Défi Quantique* : `max_switches` (`target: 4`) — « Finir en ≤ 4 changements de clone ».

### Chapitre 3 — Tunnel, Tore & Gravité
11. **Salle 11 — `Al` (Aluminium, Z=13) — « Conservation d'Impulsion »**
    - *Idée* : Rampe `cryo` + orbe `tunnel` face à un mur fin (`60 px`) suivi d'un large gouffre (`600×920`). Traverser le mur à l'arrêt = chute ; faire **Dive → Wave-Dash → Tunnel à pleine vitesse** te projette de l'autre côté.
    - *Défi Quantique* : `max_jumps` (`target: 2`) — « Finir en ≤ 2 sauts ».
12. **Salle 12 — `Si` (Silicium, Z=14) — « Le Mur Double »**
    - *Idée* : Deux murs fins (`60 px`) séparés par une fente de `56 px` abritant une 2e orbe `tunnel` en l'air au-dessus de piques (`600×940`). Tu traverses le 1er mur, attrapes la recharge en vol et traverses le 2e dans le même élan.
    - *Défi Quantique* : `hyper_finish` — « Franchir la porte en état HYPER ».
13. **Salle 13 — `P` (Phosphore, Z=15) — « Tunnel Vertical »**
    - *Idée* : Salle en 3 étages empilés (`540×1020`, `tunnelVertical: true`) séparés par des planchers fins (`24 px`). Ramasser une orbe `tunnel` et faire un **Dive** perce le plancher vers l'étage inférieur à pleine vitesse !
    - *Défi Quantique* : `max_jumps` (`target: 2`) — « Finir en ≤ 2 sauts ».
14. **Salle 14 — `Cl` (Chlore, Z=17) — « La Porte derrière le Dos »**
    - *Idée* : `screenWrap: 'horizontal'` (`540×900`) : la porte est à `70 px` à ta gauche derrière un mur plein infranchissable. Tu pars à droite, franchis 2 obstacles rapides, traverses le bord droit et surgis par la gauche directement dans la porte !
    - *Défi Quantique* : `max_jumps` (`target: 3`) — « Finir en ≤ 3 sauts ».
15. **Salle 15 — `Ar` (Argon, Z=18) — « Chute Infinie Brise-Glace »**
    - *Idée* : `screenWrap: 'vertical'` (`540×960`) : la porte est enfermée sous un plancher `cracked: true, crackedMinVy: 700`. Une chute simple ne suffit pas à le casser : tu dois te jeter dans le vide vertical, passer par le wrap bas → haut en Dive pour dépasser `700 px/s` et fracasser le plancher au 2e passage !
    - *Défi Quantique* : `zero_jumps` — « Briser le plancher sans jamais sauter ».

---

## 4. Gardes-Fous

- **Lisibilité portrait obligatoire** : aucune salle ne doit dépasser `680 px` de large ni `1160 px` de haut ; toutes doivent déclarer `roomCameraMode: 'fit'`.
- **Zéro piège injuste** : la position de spawn du joueur ne doit jamais chevaucher un pique ni être dans le vide sans plateforme sous elle (sauf mécanique voulue), et la porte doit être atteignable selon les constantes physiques de `src/physics/constants.ts` (hauteur de saut max ~145 px, portée horizontale ~320 px).
- **Couleurs authentiques** : utiliser `getElementSpectroscopy(z)` pour `hue` et `antiHue` afin de préserver la cohérence visuelle et musicale par famille chimique.
- **Zéro conflit avec Spec-06** : écrire uniquement dans `src/data/campaignPortrait/types.ts`, `chapters1to3.ts` et `chapters1to3.test.ts`.

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] Les 15 salles des Chapitres 1 à 3 sont définies dans `src/data/campaignPortrait/chapters1to3.ts` avec des IDs uniques (`portrait-01` à `portrait-15`), leur numéro atomique `z`, `roomCameraMode: 'fit'`, `parTimeMs`, `parJumps` et `quantumChallenge`.
- [ ] Un test automatisé `chapters1to3.test.ts` valide pour les 15 salles :
  - `width <= 680` et `height <= 1160`
  - Spawn sur/au-dessus d'une plateforme sûre sans chevauchement de piques
  - Porte dans les bornes `[24, width-24] × [24, height-24]` sans chevauchement de piques
  - Présence d'un `quantumChallenge` valide avec libellés FR et EN non vides
  - Chaque salle utilise bien la mécanique signature annoncée (ex. Salle 07 `zero_jumps` + `cyan`, Salle 10 `phase_remote` avec piques plafond, Salle 15 `screenWrap: 'vertical'` + `crackedMinVy`).
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` et `npm run build` passent à 100 %.
