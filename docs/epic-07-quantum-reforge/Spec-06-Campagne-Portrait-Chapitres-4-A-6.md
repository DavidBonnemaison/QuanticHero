# Spec-06 : Campagne Portrait Faite Main — Chapitres 4 à 6 (15 Salles) & Registre Unifié

## 1. Contexte & Objectif

Cette spécification complète la Campagne Portrait avec les **15 dernières Salles faites main** (Chapitres 4 à 6), qui intègrent directement au cœur du jeu les **Smart Archetypes** authentiques, les **Trous de Ver**, la **Tentation Inversée**, les **Chrono-Loops** et les **Schrödinger Labs**, culminant en une **Apothéose Quantique** mémorable. Elle crée également le registre unifié `src/data/campaignPortrait/index.ts` et le branche dans `src/data/levels.ts`.

---

## 2. Périmètre de Fichiers

- `src/data/campaignPortrait/chapters4to6.ts` *(nouveau : les 15 salles portrait)*
- `src/data/campaignPortrait/index.ts` *(nouveau : agrégateur des 30 salles + 6 chapitres + helpers de lookup par `index` ou par `z`)*
- `src/data/campaignPortrait/chapters4to6.test.ts` *(nouveau : tests de validation géométrique et d'intégrité des 30 salles)*
- `src/data/levels.ts` (ajout du loader pour la campagne portrait tout en conservant le chargement des 118 isotopes pour les *Isotope Trials*)

---

## 3. Catalogue Exact des 15 Salles Portrait (Chapitres 4 à 6)

### Chapitre 4 — Clones, Pauli & Intrication
16. **Salle 16 — `K` (Potassium, Z=19) — « Le Plancher Vivant »** *(Vrai Smart Archetype `living_floor` en portrait !)*
    - *Idée* : Alpha (`+g`) et Beta (`-g`) dans une chambre `640×880` (`entanglement: { mode: 'inverted_gravity', allowHeroCollision: true, portalMode: 'dual' }`) au-dessus d'un gouffre sans sol ni plafond central : ils se percutent pied-contre-pied à mi-hauteur et marchent l'un sur l'autre jusqu'aux deux portails !
    - *Défi Quantique* : `max_jumps` (`target: 2`) — « Traverser en ≤ 2 sauts ».
17. **Salle 17 — `Fe` (Fer, Z=26) — « Billard de Pauli »**
    - *Idée* : Un gouffre piqué sépare la zone de départ d'une plaque `requireLock` ouvrant la porte haute (`600×960`). Tu clones un double immobile, ramasses `pauli` et **dives juste derrière lui** : l'onde de répulsion catapulse le clone sur la plaque lointaine pendant que le recul te renvoie vers la porte.
    - *Défi Quantique* : `max_switches` (`target: 1`) — « Finir en ≤ 1 changement de clone ».
18. **Salle 18 — `Cu` (Cuivre, Z=29) — « Le Métronome Perpétuel »** *(Vrai Smart Archetype `perpetual_metronome`)*
    - *Idée* : Une plaque `requireLock` repose sur une plateforme `decayMs: 650` encadrée par 2 murs `wall` (`620×960`). Lancer un clone entre les deux murs le fait rebondir en boucle, maintenant la porte ouverte sans jamais faire s'effondrer le sol.
    - *Défi Quantique* : `max_switches` (`target: 2`) — « Finir en ≤ 2 changements de clone ».
19. **Salle 19 — `Br` (Brome, Z=35) — « La Passe Décisive »** *(Vrai Smart Archetype `midair_assist`)*
    - *Idée* : Une plaque suspendue en plein vide (`autoSwitchOnTrigger: true`) dans une salle `620×960`. Héros 1 saute dans le vide pour la toucher à l'apex ; le focus bascule automatiquement sur Clone 2 posté devant la porte qui vient de s'ouvrir.
    - *Défi Quantique* : `max_jumps` (`target: 3`) — « Finir en ≤ 3 sauts ».
20. **Salle 20 — `Kr` (Krypton, Z=36) — « Plongeon Mercure & Plasma »** *(Gaz Noble fluide)*
    - *Idée* : Salle portrait sans piques (`560×1040`, `noblePlayground: true`) : enchaîner Dive dans bassin `liquid` → éjection haute → rebond sur plafond `plasma` → Dive dans le bassin suivant.
    - *Défi Quantique* : `hyper_finish` — « Franchir la porte en état HYPER ».

### Chapitre 5 — Trous de Ver & Tentation Inversée
21. **Salle 21 — `Zr` (Zirconium, Z=40) — « Le Canon Gravitationnel »**
    - *Idée* : Façon *Portal* en 2D portrait (`580×1020`) : un wormhole au sol renvoie vers un wormhole au plafond pour accumuler la vitesse de chute, puis une légère déviation en l'air t'envoie dans un wormhole latéral qui t'éjecte à travers toute la salle jusqu'à la porte haute.
    - *Défi Quantique* : `max_jumps` (`target: 1`) — « Finir en ≤ 1 saut ».
22. **Salle 22 — `Ag` (Argent, Z=47) — « Ne Touche Pas au Bonus »** *(Vrai Smart Archetype `conservation_cage`)*
    - *Idée* : La porte est entourée de barreaux dorés `ephemeral: true` que tu dissous en les effleurant (`600×940`). Le chemin est jonché d'orbes `speed` / `lowGravity` très tentantes (`restoresEphemeral: true`) : en ramasser une seule referme la cage ! Slalom d'esquive pur.
    - *Défi Quantique* : `no_particles` — « Ne collecter aucune particule ».
23. **Salle 23 — `Sn` (Étain, Z=50) — « Pont d'Onde de Broglie »**
    - *Idée* : Ascension au-dessus d'un grand vide (`560×1040`) avec orbe `condense` : sauter, appuyer sur `[⚡]` (`◈`) au sommet du saut pour solidifier ton propre sillage sous tes pieds et rebondir vers l'étage suivant.
    - *Défi Quantique* : `max_jumps` (`target: 4`) — « Finir en ≤ 4 sauts ».
24. **Salle 24 — `Cs` (Césium, Z=55) — « Demi-Vie Critique »**
    - *Idée* : Chaîne de plateformes instables (`decayMs: 360`) trop rapides à vitesse normale (`600×980`). Ramasser `timeDilation` ralentit leur désintégration à `0.25×` pendant que tu fonces à pleine vitesse.
    - *Défi Quantique* : `no_ground_after_first_jump` — « Ne jamais s'arrêter sur un sol stable après le 1er saut ».
25. **Salle 25 — `Hg` (Mercure, Z=80) — « L'Échelle des Portails »**
    - *Idée* : Chaîne verticale de 3 paires de wormholes + 1 bassin `liquid` (`580×1060`) où chaque sortie de portail t'aligne sur un Dive ou un mur néon.
    - *Défi Quantique* : `hyper_finish` — « Franchir la porte en état HYPER ».

### Chapitre 6 — Temps, Schrödinger & Apothéose
26. **Salle 26 — `W` (Tungstène, Z=74) — « L'Écho Coopératif »** *(Chrono-Loop intégré)*
    - *Idée* : `timeLoop: { cycleMs: 7000, maxEchoes: 1 }` (`600×920`). Boucle 1 : tu maintiens la plaque `requireLock` en bas. Appui sur `[⚡]` (`⟲`) → Boucle 2 : ton écho tient la porte ouverte pendant que tu fonces à l'étage supérieur.
    - *Défi Quantique* : `max_loops` (`target: 1`) — « Réussir en 1 seule boucle ».
27. **Salle 27 — `Au` (Or, Z=79) — « Surf Temporel »** *(Chrono-Loop + Ghost Surfing)*
    - *Idée* : `timeLoop: { cycleMs: 6500, maxEchoes: 1 }` (`580×980`). Boucle 1 : place-toi sur la corniche centrale et saute. Boucle 2 : rebondis sur la tête de ton propre écho en plein vol (*Ghost Surf*) pour atteindre la porte inaccessible !
    - *Défi Quantique* : `max_loops` (`target: 1`) — « Réussir en 1 seule boucle ».
28. **Salle 28 — `Ra` (Radium, Z=88) — « Relais Temporel »** *(Chrono-Loop + Dilatation)*
    - *Idée* : `timeLoop: { cycleMs: 7500, maxEchoes: 1 }` (`600×980`). Boucle 1 : tu vas ramasser l'orbe `timeDilation` à gauche à `t = 2s`. Boucle 2 : tu fonces à droite sur les plateformes `decayMs: 350` en profitant du ralenti déclenché par ton écho !
    - *Défi Quantique* : `max_loops` (`target: 1`) — « Réussir en 1 seule boucle ».
29. **Salle 29 — `U` (Uranium, Z=92) — « Le Phare Aveugle »** *(Schrödinger + ObserverBeam)*
    - *Idée* : Un faisceau `ObserverBeam` balaye lentement la salle (`600×980`). Des piques superposés sont intangibles dans l'ombre et mortels sous le phare ; un pont superposé doit être figé via `[⚡]` (`◉`) quand il dépasse 50 % pour franchir le gouffre.
    - *Défi Quantique* : `max_observations` (`target: 2`) — « Finir en ≤ 2 observations ».
30. **Salle 30 — `Og` (Oganesson, Z=118) — « Apothéose Quantique »** *(Finale Signature)*
    - *Idée* : Grande salle portrait (`640×1120`, `surfableGhost: true`) qui combine en un enchaînement fluide de 12 secondes les piliers du jeu : départ en Phase Cyan/Magenta → Tunnel à pleine vitesse → Wormhole vertical → **rebond final sur l'écho/fantôme** pour plonger dans le portail final.
    - *Défi Quantique* : `hyper_finish` — « Terminer l'Apothéose en état HYPER ».

---

## 4. Gardes-Fous

- **Chrono-Loop + Relais Temporel (Salle 28)** : vérifier dans `TimeLoopSystem.ts` que lorsqu'un écho passe sur une particule `timeDilation` (ou un déclencheur dédié), l'effet de dilatation s'applique bien à la salle. Si ce n'est pas encore géré, ajouter ce petit hook propre dans `TimeLoopSystem.ts` avec test unitaire !
- **Compatibilité `levels.ts`** : exporter `PORTRAIT_CAMPAIGN_LEVELS` (30 entrées ordonnées `1..30`) et `PORTRAIT_CHAPTERS` (6 chapitres de 5 salles), tout en gardant `loadLevel(z)` opérationnel pour les 118 éléments existants (utilisés par *Isotope Trials* et la rétrocompatibilité).
- **Zéro duplication** : `chapters1to3.ts` et `chapters4to6.ts` partagent exactement les mêmes types dans `src/data/campaignPortrait/types.ts`.

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] Les 15 salles des Chapitres 4 à 6 sont définies dans `src/data/campaignPortrait/chapters4to6.ts` et agrégées dans `src/data/campaignPortrait/index.ts` (total exact : **30 salles**, **6 chapitres**, 30 éléments uniques).
- [ ] `chapters4to6.test.ts` valide les 30 salles : dimensions portrait (`width <= 680`, `height <= 1160`), `roomCameraMode: 'fit'`, spawn sûr, porte dans les bornes, `quantumChallenge` complet FR/EN, et cohérence des mécaniques (`entanglement`, `wormholes`, `timeLoop`, `observerBeams`, `surfableGhost`, `ephemeral`).
- [ ] Les 6 Smart Archetypes (`living_floor`, `phase_remote`, `perpetual_metronome`, `midair_assist`, `pauli_trampoline`/`pauli`, `conservation_cage`) sont réellement jouables dans la campagne principale (et plus seulement dans `archetypes.ts`).
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` et `npm run build` passent à 100 %.
