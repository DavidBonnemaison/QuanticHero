# 00 - Epic 07 : Quantum Reforge (Mobile-First Portrait) — Overview & Roadmap d'Orchestration

## 1. Vision Produit & Pivot Stratégique

**Quantic Hero — Epic 07 (« Quantum Reforge »)** transforme le jeu en un platformer-puzzle quantique **Mobile-First en mode Portrait** (`390×844` à `500×1000 px`, jouable à 1 ou 2 pouces, avec parité clavier 1:1), **nerveux, lisible en 1 seconde, malin et non répétitif**.

Cette refonte conserve les forces prouvées du moteur (physique déterministe *Toy Factor*, boucle *Zero-Cut* `< 150 ms`, *Death Echoes*, *Coherence/HYPER*, audio WebAudio par famille chimique, Tableau Périodique & Alchimie) et tranche dans tout ce qui dilue l'expérience :

- **Fini les couloirs procéduraux de 3 000 px** : place à **30 Salles Portrait « 1 Écran = 1 Twist »** conçues à la main sur **6 Chapitres**, chacune avec sa personnalité, son idée maline et son défi quantique unique.
- **Fini les 15 touches / boutons** : **3 verbes universels** (Bouger, Sauter/Dive, **1 seule Action Quantique Contextuelle `[⚡]`**) + suppression des mécaniques hors-flow (`Quantum Pinning`, switch de phase manuel).
- **Fini la fragmentation** : *Chrono-Loop*, *Schrödinger Labs* et les *6 Smart Archetypes* intègrent directement la campagne principale ; le *Particle Accelerator* (roguelite en salles express de 5–8 s) devient un pilier du menu principal.

---

## 2. Arbitrages & Résolution des Contradictions

Pour permettre une exécution 100 % autonome via `/orchestrate-epic` sans ambiguïté bloquante, toutes les tensions de design sont arbitrées ici :

| Tension potentielle | Arbitrage retenu (Source de Vérité) |
| :--- | :--- |
| **Portrait Mobile (`9:16`) vs Salles « 1 Écran = 1 Twist »** | Les 30 salles de campagne sont dimensionnées en **portrait compact** (`520–680 px` de large × `860–1160 px` de haut) avec un mode caméra dédié `roomCameraMode: 'fit'` : toute la salle (départ, twist, sortie) tient en **1 écran portrait** avec un zoom minimum lisible `≥ 0.56`. Sur desktop, la chambre portrait est centrée dans un cadre entouré de l'arrière-plan orbital de Bohr. |
| **Tableau Périodique (118 éléments) vs Campagne Curatée (30 salles)** | Les **30 Salles Portrait** forment la **Campagne Principale** (6 Chapitres × 5 éléments iconiques : `H` → `Og`). Le Tableau Périodique conserve ses 118 éléments : les 30 éléments de Campagne brillent comme **Nœuds Principaux** (avec leurs 3 objectifs), les 12 Molécules restent synthétisables par Alchimie, et les 88 autres isotopes restent accessibles en mode **Isotope Trials** (niveaux procéduraux existants). Zéro perte de contenu, zéro régression de sauvegarde. |
| **Suppression de `Quantum Pinning` & Switch Phase Manuel vs Tests existants** | `Quantum Pinning` (`F` / appui long sur plateforme) et le switch de phase manuel (`Q` / clic sur badge HUD) sont **retirés du gameplay actif** pour préserver le flow et l'intégrité des puzzles de phase. Les tests unitaires associés sont mis à jour dès la `Spec-01` afin que `npm test` reste 100 % vert à chaque vague. |
| **1 Touche Quantique (`[⚡]` / `E` / `Shift`) vs Multi-mécaniques** | Un niveau n'expose qu'une seule action quantique active à la fois via un bouton pouce unique `[⚡]` (`60×60 px`, coin bas-droit) dont le glyphe s'adapte automatiquement : `⇄` (Switch/Fission Clone), `◉` (Observer Schrödinger), `⟲` (Rewind Chrono-Loop), `◈` (Condenser Broglie). Masqué si le niveau n'utilise aucune action active. Double-Tap reste le raccourci 1 pouce universel. |
| **Screen-Wrap Horizontal vs Vertical en Portrait** | Les deux fonctionnent remarquablement bien en portrait : le wrap horizontal (`540 px`) crée des boucles tactiques ultra-rapides en 1 s ; le wrap vertical (`960 px`) permet d'accélérer en chute libre infinie pour briser les sols `cracked`. |
| **Onboarding Zéro-Texte vs Explication des mécaniques** | L'écran bloquant `Explanation.tsx` est contourné sur « New Game » : le joueur arrive directement dans la Salle 1 (`H`) avec un repère visuel diégétique non-bloquant (`2.5 s`). |

---

## 3. Catalogue des 9 Spécifications (Stories) & Ordonnancement par Vagues

| ID | Spécification | Vague | Parallélisable ? | Complexité | Résumé |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **01** | `Spec-01-Controles-3-Verbes-Et-Sabrage` | Vague 1 (Cœur & Contrôles) | Non (Base types & physique) | M | Règle des 3 verbes + 1 Action Quantique Contextuelle (`[⚡]` / `E` / `Shift`), suppression `Quantum Pinning` & switch phase manuel, ajout des primitives de twists (`phaseOnWallBounce`, `Spike.phase`, `tunnelVertical`, `crackedMinVy`, `surfableGhost`). |
| **02** | `Spec-02-HUD-Diegetique-Et-Camera-Portrait` | Vague 1 (Cœur & Contrôles) | Séquentiel après 01 | M | HUD minimal portrait (`[≡]` Pause/Options + Chrono + 3 micro-objectifs), états 100 % diégétiques (aura phase, anneau charge, bordure Cohérence), caméra `roomCameraMode: 'fit'` portrait, zone pouce safe-area, suppression mur de texte `Explanation.tsx` au démarrage. |
| **03** | `Spec-03-Juice-HitStop-Et-Synesthesie-Flow` | Vague 2 (Juice & Rétention) | **Oui** (avec Spec-04) | M | `JuiceController` (hit-stop `25–40 ms` + micro-shake directionnel + burst particles sur impacts clés) + escalade harmonique des SFX et couches musicales WebAudio liées à la Cohérence (`x1 → HYPER`). |
| **04** | `Spec-04-Trois-Objectifs-Et-Defis-Quantiques` | Vague 2 (Juice & Rétention) | **Oui** (avec Spec-03) | M | Système de **3 Objectifs par niveau** (Clear, Médaille Or, Défi Quantique unique vérifié en temps réel), persistance `useGameStore`, affichage dans `LevelFinished` et pastilles diégétiques en jeu. |
| **05** | `Spec-05-Campagne-Portrait-Chapitres-1-A-3` | Vague 3 (Campagne Portrait) | **Oui** (avec Spec-06) | L | Création des **15 premières Salles Portrait faites main** (Chapitres 1 à 3 : Cinétique, Phase, Tunnel & Tore) + tests de géométrie & validité automatisés. |
| **06** | `Spec-06-Campagne-Portrait-Chapitres-4-A-6` | Vague 3 (Campagne Portrait) | **Oui** (avec Spec-05) | L | Création des **15 dernières Salles Portrait faites main** (Chapitres 4 à 6 : Clones/Pauli/Intrication, Wormholes/Tentation, Chrono-Loop/Schrödinger/Apothéose) + enregistrement dans le registre de campagne. |
| **07** | `Spec-07-Navigation-Unifiee-Et-Tableau-Periodique` | Vague 4 (Unification UI & Modes) | **Oui** (avec Spec-08) | M | Refonte du `Menu.tsx` en 3 piliers portrait (Campagne, Particle Accelerator, Daily Isotope), mise en avant des 30 Nœuds Principaux + 3 étoiles dans `PeriodicTable.tsx`, accès conservé aux 88 Isotope Trials & Molécules. |
| **08** | `Spec-08-Particle-Accelerator-Express-Portrait` | Vague 4 (Unification UI & Modes) | **Oui** (avec Spec-07) | M | Passage du mode roguelite *Particle Accelerator* en **salles portrait express de 5–8 s** (`540×900 px`), draft de 2 cartes empilées ergonomiques au pouce avec badges de synergie et transitions instantanées. |
| **09** | `Spec-09-Validation-Portrait-E2E-Et-Parite-CI` | Vague 5 (Assurance Qualité) | Non (Gate final) | S | Suite E2E mobile portrait (`390×844`) dans `scripts/test-e2e.js`, validation des 30 salles (zéro erreur console, zéro overflow horizontal, spawn/piques/porte sains), parité CI complète (`tsc`, `lint`, `test`, `build`, `test:e2e`). |

---

## 4. Graphe de Dépendances (DAG)

```text
[VAGUE 1 : CŒUR, CONTRÔLES 3-VERBES & CADRAGE PORTRAIT]
   Spec-01 (Contrôles 3-Verbes, Primitives Twists & Sabrage)
      │
      ▼
   Spec-02 (HUD Diégétique, Menu Pause [≡] & Caméra Fit-Portrait)
      │
      ├─────────────────────────────────────────┐
      ▼                                         ▼
[VAGUE 2 : JUICE & RÉTENTION] (Parallèle)
   Spec-03 (JuiceController + Synesthésie)   Spec-04 (3 Objectifs & Défis Quantiques)
      │                                         │
      └────────────────────┬────────────────────┘
                           │
      ┌────────────────────┴────────────────────┐
      ▼                                         ▼
[VAGUE 3 : 30 SALLES PORTRAIT FAITES MAIN] (Parallèle)
   Spec-05 (Chapitres 1–3 : 15 Salles)       Spec-06 (Chapitres 4–6 : 15 Salles)
      │                                         │
      └────────────────────┬────────────────────┘
                           │
      ┌────────────────────┴────────────────────┐
      ▼                                         ▼
[VAGUE 4 : UNIFICATION UI & ACCELERATOR EXPRESS] (Parallèle)
   Spec-07 (Menu 3 Piliers & PeriodicTable)  Spec-08 (Particle Accelerator Express)
      │                                         │
      └────────────────────┬────────────────────┘
                           ▼
[VAGUE 5 : GATE FINAL E2E PORTRAIT & PARITÉ CI]
   Spec-09 (E2E Mobile 390×844, Audit 30 Salles & Parité CI 100%)
```

---

## 5. Gardes-Fous d'Orchestration (Exécution Autonome en Un Coup)

Ces règles sont **bloquantes** entre chaque Vague lors de l'exécution via `/orchestrate-epic` :

1. **Branche dédiée obligatoire** : toute l'implémentation de l'Epic s'effectue sur `epic/07-quantum-reforge-mobile-first` (jamais sur `master`). Un commit atomique propre par Spec (`feat(spec-XX): ...`).
2. **Isolation de fichiers en parallèle** :
   - En Vague 2, `Spec-03` touche uniquement `src/scenes/systems/JuiceController.ts`, `src/audio/SoundManager.ts` et les hooks visuels/audio ; `Spec-04` touche `src/mechanics/quantumChallenges.ts`, `src/store/index.ts` et `src/components/LevelFinished.tsx`.
   - En Vague 3, `Spec-05` écrit dans `src/data/campaignPortrait/chapters1to3.ts` et `Spec-06` écrit dans `src/data/campaignPortrait/chapters4to6.ts` ; l'index agrégateur `src/data/campaignPortrait/index.ts` est câblé sans conflit.
   - En Vague 4, `Spec-07` touche `src/components/Menu*`, `src/components/PeriodicTable*`, `src/components/LevelSelection*` ; `Spec-08` touche `src/roguelite/*` et `src/components/AcceleratorMode*`.
3. **Gate inter-vagues obligatoire** : avant de démarrer la Vague `N+1`, exécuter et valider **0 erreur** sur :
   - `npx tsc --noEmit`
   - `npm run lint`
   - `npm test`
   - `npm run build`
4. **Règle d'or Mobile Portrait (`390×844`)** : aucune UI React ou bouton HUD canvas ne doit provoquer de scroll horizontal (`scrollWidth ≤ clientWidth`), ni chevaucher la zone de jeu active, ni avoir une cible tactile inférieure à `48×48 px` (cible principale `[⚡]` ≥ `60×60 px`).
5. **Zéro régression de sauvegarde** : la persistance `localStorage` (`qtmhro`) reste rétrocompatible : les anciens scores (`scores[z]`) et streaks quotidiens existants sont préservés sans erreur de parsing.
6. **Audit indépendant `verify-epic` obligatoire en fin d'Epic** : vérification complète des 9 Specs, screenshots réels en viewport mobile portrait `390×844` et desktop `1280×800`, et parité CI 100 % verte avant ouverture de la PR finale.

---

## 6. Critères d'Acceptation Globaux de l'Epic

- [ ] Toutes les commandes de parité CI passent à 100 % : `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`.
- [ ] En mode mobile portrait (`390×844`), le joueur peut démarrer une partie, franchir les 3 premiers niveaux et jouer au *Particle Accelerator* uniquement au pouce (ruban glissant + flick + bouton `[⚡]` + `[↻]`), sans aucun texte bloquant ni débordement d'écran.
- [ ] Les 30 Salles Portrait (6 Chapitres) sont jouables, uniques, lisibles en 1 écran (`roomCameraMode: 'fit'`), chacune dotée d'un Défi Quantique vérifié et d'une géométrie validée automatiquement.
- [ ] `Quantum Pinning` et le switch de phase manuel (`Q` / clic HUD) sont retirés du gameplay actif.
- [ ] Hit-stop, micro-shake directionnel et escalade musicale WebAudio réagissent en temps réel au flow (`Coherence x1 → HYPER`) tout en respectant `reducedEffects` et `isMuted`.
- [ ] Le Tableau Périodique (118 éléments + Alchimie Moléculaire), le Daily Isotope, l'Éditeur et le partage QR/URL continuent de fonctionner sans régression.
