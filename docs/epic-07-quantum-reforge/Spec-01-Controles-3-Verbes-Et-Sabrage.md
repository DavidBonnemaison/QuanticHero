# Spec-01 : Contrôles 3-Verbes, Action Quantique Unique & Sabrage Mécanique

## 1. Contexte & Objectif

`src/scenes/GameScene.ts` accumule aujourd'hui plus de 15 raccourcis/interactions (`WASD`, `Space`, `Tab`, `X`, `E`, `Shift`, `1/2/3`, `R`, `Shift+R`, `F`, `Q`, `C`, clic clone, appui long pinning, clic HUD phase). Cette surcharge nuit à la nervosité du jeu, particulièrement en **mode portrait tactile mobile**.

Cette spécification :
1. Unifie toutes les compétences actives derrière **1 seule Action Quantique Contextuelle** (`triggerQuantumAction()` → bouton pouce `[⚡]`, Double-Tap 1 pouce, `E` / `Shift` clavier).
2. Retire les mécaniques qui cassent le flow (`Quantum Pinning` et switch de phase manuel `Q` / clic HUD).
3. Ajoute les **5 primitives physiques légères** nécessaires aux twists malins des 30 Salles Portrait (Vague 3).

---

## 2. Périmètre de Fichiers

- `src/types/index.ts` (extension optionnelle non-cassante de `LevelData`, `Spike`, `Platform`)
- `src/physics/constants.ts` & `src/physics/stepHeroPhysics.ts`
- `src/physics/matterStates.ts` (retrait de `QuantumPinning` actif ou dépréciation propre)
- `src/input/MobileTouchController.ts`
- `src/scenes/GameScene.ts`
- `src/scenes/systems/QuantumSystems.ts` & `src/scenes/systems/MatterAndFieldController.ts`
- Tests associés (`src/scenes/GameScene.test.ts`, `src/physics/__tests__/*.test.ts`, `src/input/__tests__/MobileTouchController.test.ts`)

---

## 3. Spécifications Détaillées

### 3.1 Règle des 3 Verbes + 1 Action Quantique Contextuelle
Créer un résolveur pur `resolveContextualQuantumAction(ctx)` retournant l'action unique active dans la salle courante (priorité déterministe) :

| Condition de la salle | Action résolue | Glyphe mobile | Comportement |
| :--- | :--- | :---: | :--- |
| `levelData.timeLoop` présent | `rewind` | `⟲` | Déclenche `triggerTimeLoopRewind()` (enregistre l'écho et relance la boucle). |
| `hasWavefunctionMechanics()` (plateformes/piques superposés) | `observe` | `◉` | Déclenche `triggerActiveObservation()` (effondre la fonction d'onde dans le cône / la salle). |
| `hasCondenseAbility` (orbe `condense` collectée) | `condense` | `◈` | Déclenche `tryCrystallizeBroglieTrail()` (solidifie une plateforme sous le héros). |
| `heroes.length > 1 && !isEntangled` ou `isSuperQuanta` | `clone_switch` | `⇄` | Si `isSuperQuanta`, déclenche `tryInFlightFission()` ; sinon appelle `cycleFocusNext()`. |
| Aucune des conditions ci-dessus | `none` | *(masqué)* | Aucun bouton affiché, écran 100 % épuré. |

- **Parité Tactile & Clavier 1:1** :
  - **Mobile portrait** : appui sur le bouton pouce unique `[⚡]` OU **Double-Tap** sur la zone de jeu appelle `triggerQuantumAction()`.
  - **Clavier** : `E` et `Shift` appellent `triggerQuantumAction()`. `R` déclenche `quickRespawn()` (et `Shift+R` fait un full reset en Chrono-Loop). `Tab` et `1/2/3` restent tolérés en alias optionnels pour le switch de clone.
  - **Retrait de `Space` surchargé** : `Space` sert uniquement à **Sauter** (et avancer sur l'écran de victoire). Il ne déclenche plus `condense` ni `fission`.

### 3.2 Sabrage des Mécaniques Hors-Flow
1. **Suppression de `Quantum Pinning`** :
   - Retirer le binding clavier `F`, la logique `activePinPointerWorld` / `findPinnablePlatformAtPoint` dans `GameScene.ts` et `MatterAndFieldController.ts`, et le rendu `quantumPinGraphics`.
   - Les plateformes de phase et decay obéissent uniquement à la physique du niveau.
2. **Suppression du Switch de Phase Manuel** :
   - Retirer le binding clavier `Q` et le clic interactif sur `phaseIndicatorText` dans `HudController.ts`.
   - **Règle stricte** : la phase (`cyan ↔ magenta`) ne bascule **que** via une action physique du personnage (saut, ou rebond mural si `phaseOnWallBounce: true`).

### 3.3 Ajout des 5 Primitives de Twists (100 % optionnelles dans `LevelData`)
1. **`phaseOnWallBounce?: boolean`** sur `LevelData` :
   - Quand `true`, chaque rebond sur un mur `kind: 'wall'` appelle `togglePhasePlatforms()` (en plus ou à la place du saut si combiné à `disableJumpPhaseShift?: boolean`).
2. **`phase?: PlatformPhase`** sur `Spike` :
   - Les piques peuvent porter `phase: 'cyan' | 'magenta'`. Quand leur phase ne correspond pas à `currentPhase`, ils sont **intangibles** (alpha `0.18`, contour en pointillés, collider désactivé) ; quand elle correspond, ils sont **mortels** (alpha `1.0`, glow vif).
3. **`tunnelVertical?: boolean`** sur `LevelData` (ou support natif dès que `hero.tunnelCharges > 0 && hero.isDiving`) :
   - Lorsqu'un héros possède une charge `tunnel` et effectue un **Dive** (`vy * upsideDown >= PHYSICS.DIVE_VY * 0.85`) contre une plateforme fine (`height <= 40 px`), il traverse la plateforme verticalement vers le bas en consommant 1 charge de tunnel et en conservant sa vitesse !
4. **`crackedMinVy?: number`** sur `Platform` (quand `cracked: true`) :
   - Permet d'exiger une vitesse verticale minimale (ex. `700 px/s`, atteignable via `screenWrap: 'vertical'` ou haute chute) pour briser la plateforme `cracked` ; sinon le héros rebondit/atterrit normalement sans la casser.
5. **`surfableGhost?: boolean`** sur `LevelData` :
   - Permet au héros de rebondir sur la tête de l'`authorGhost` (même mécanique physique que le *Ghost Surfing* sur écho Chrono-Loop : impulsion `PHYSICS.GHOST_SURF_VY = -520 px/s` + événement `hero:ghost_surf`).

---

## 4. Gardes-Fous

- Ne **jamais** casser la physique déterministe partagée dans `stepHeroPhysics.ts` : les tests `framerateInvariance.test.ts` et `simulatorParity.test.ts` doivent rester 100 % verts.
- Toutes les nouvelles propriétés de `LevelData`, `Platform` et `Spike` sont optionnelles (`?`) pour garantir la rétrocompatibilité totale avec les niveaux existants, Molécules, Chrono-Loop et Schrödinger Labs.
- Mettre à jour immédiatement tout test unitaire qui testait `Quantum Pinning` (`F`) ou le switch de phase manuel (`Q` / clic HUD) afin de laisser la suite `npm test` 100 % verte avant la Spec-02.

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] `resolveContextualQuantumAction()` est implémenté, exporté et couvert par des tests unitaires couvrant les 5 états (`rewind`, `observe`, `condense`, `clone_switch`, `none`).
- [ ] Les touches `E` et `Shift` et le geste Double-Tap invoquent `triggerQuantumAction()` de manière unifiée.
- [ ] `F` (Quantum Pinning) et `Q` (switch phase manuel) ne déclenchent plus aucun effet en jeu.
- [ ] Un `Spike` avec `phase: 'magenta'` ne tue pas le héros en phase `cyan`, et devient mortel dès que la phase bascule en `magenta` (test unitaire dédié).
- [ ] Un héros avec `tunnelCharges >= 1` qui fait un Dive sur une plateforme `height <= 40` la traverse vers le bas et consomme sa charge (test unitaire dédié).
- [ ] Une plateforme `cracked: true, crackedMinVy: 700` résiste à un atterrissage normal (`vy < 700`) et se brise à `vy >= 700` (test unitaire dédié).
- [ ] `phaseOnWallBounce: true` commute la phase lors d'un rebond mural (test unitaire dédié).
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` et `npm run build` passent à 100 %.
