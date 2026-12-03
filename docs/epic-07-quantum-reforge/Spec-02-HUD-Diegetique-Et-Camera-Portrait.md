# Spec-02 : HUD Diégétique, Menu Pause `[≡]` & Caméra Fit-Portrait

## 1. Contexte & Objectif

En mode mobile portrait (`390×844 px`), la barre supérieure actuelle (`HudController.ts`) empile jusqu'à 10 éléments texte (`◄`, `RST`, `SND`, `HAP`, `FX`, `SKIN`, `GHOST`, `PHASE`, `DILATION`, `LOOP`…), ce qui encombre le haut de l'écran et donne un rendu « outil de debug ». De plus, cliquer sur « New Game » affiche encore l'écran texte bloquant `Explanation.tsx`.

Cette spécification transforme l'interface en jeu en un **HUD arcade minimaliste et diégétique**, et introduit la **Caméra Fit-Portrait (`1 Écran = 1 Twist`)**.

---

## 2. Périmètre de Fichiers

- `src/scenes/systems/HudController.ts` & `src/scenes/systems/HudOverlayRenderer.ts`
- `src/scenes/systems/CameraDirector.ts`
- `src/scenes/HeroRenderer.ts` (anneaux/auras diégétiques autour du héros)
- `src/components/Menu.tsx` (bypass `Explanation.tsx` sur New Game)
- `src/scenes/systems/HudController.test.ts` & `src/scenes/systems/CameraDirector.test.ts`

---

## 3. Spécifications Détaillées

### 3.1 Top Bar Minimale & Modale Pause `[≡]`
1. **Barre supérieure ultra-épurée (`height: 44 px`, fond translucide `#070b14` alpha `0.65`)** :
   - **Gauche** : bouton unique `[≡]` (`44×44 px` zone tactile) ouvrant une **Modale Pause** dans le canvas (ou overlay) qui met la physique en pause (`physics.world.pause()`) et regroupe proprement :
     - Reprendre (`RESUME`)
     - Recommencer (`RESTART`)
     - Bascules `SOUND`, `HAPTICS`, `FX`, `GHOST (OPTIMAL / BEST / SWARM / OFF)`, `SKIN`
     - Retour au Menu / Tableau Périodique
   - **Centre** : titre ultra-compact de l'élément (`H · 01`) + **3 micro-icônes d'objectifs** (Clear / Or / Défi Quantique) mises à jour en direct (alimentées par `Spec-04`, par défaut grisées/neutres si non défini).
   - **Droite** : **Chrono** (`00.00s`) + **Split Delta** (`-0.24s` vert / `+0.41s` rouge) juste en dessous.
2. **Suppression de la Row 2 encombrée** : plus aucun bouton texte `SND`, `HAP`, `FX`, `GHOST`, `PHASE`, `DILATION` permanent en haut de l'écran pendant le run.

### 3.2 Zone Pouce Portrait (`Thumb Zone`, bas d'écran)
Respecter une marge basse safe-area (`bottomMargin = 28 px`) :
- **Coin bas-droit (`x = camW - 44, y = camH - 52`)** : **Bouton Action Quantique Contextuelle `[⚡]`** (`64×64 px` zone tactile, cercle néon semi-transparent `alpha: 0.85` avec glyphe `⇄` / `◉` / `⟲` / `◈` selon `resolveContextualQuantumAction()`). **Complètement masqué** si l'action vaut `none`.
- **Coin bas-gauche (`x = 40, y = camH - 48`)** : **Bouton Restart rapide `[↻]`** (`52×52 px` zone tactile, `alpha: 0.45`) pour un reset instantané `< 150 ms` sans lâcher la prise en main portrait.

### 3.3 États 100 % Diégétiques (Dans le Monde)
1. **Phase active (`cyan` / `magenta`)** : si `hasPhasePlatforms`, dessiner un **anneau orbital fin** autour du héros actif (Cyan `#00e5ff` ou Magenta `#ff00e5`) qui pulse brièvement à chaque inversion de phase.
2. **Charges de Tunnel & Dilatation Temporelle** : dessiner un **arc circulaire** autour du héros (cyan brillant pour `tunnelCharges > 0`, ambre décroissant pour le timer de `timeDilation`).
3. **Jauge de Cohérence (`x1 → x2 → x3 → HYPER`)** : remplacer les gros textes par un **fin liseré lumineux (2–3 px)** le long des bords gauche et droit de l'écran dont l'intensité et la couleur évoluent avec le palier (`x2` cyan, `x3` magenta, `HYPER` or pulsant), accompagné d'un micro-badge discret `HYPER` près du chrono uniquement au palier max.

### 3.4 Caméra Fit-Portrait (`roomCameraMode: 'fit' | 'follow'`)
Ajouter `roomCameraMode?: 'fit' | 'follow'` dans `LevelData` (`src/types/index.ts`) :
- Lorsque `roomCameraMode === 'fit'` :
  - Calculer le zoom exact pour afficher **100 % de la salle** dans le viewport disponible (`availW = camW`, `availH = camH - 48`) avec une marge de confort de `16 px` :
    `fitZoom = Math.min((availW - 16) / level.width, (availH - 16) / level.height)`
  - Appliquer un plancher de lisibilité `MIN_FIT_ZOOM = 0.56` : si `fitZoom >= MIN_FIT_ZOOM`, centrer la caméra sur `(level.width / 2, level.height / 2)` sans scrolling (le joueur voit le départ, le twist et la porte d'un seul coup d'œil !).
  - Si l'écran est très petit (`fitZoom < MIN_FIT_ZOOM`), basculer automatiquement sur un suivi fluide (`follow`) à `zoom = MIN_FIT_ZOOM` borné à la salle.
  - Sur **desktop paysage** (`width > height`), la salle portrait est centrée horizontalement avec le fond orbital de Bohr qui remplit élégamment les marges latérales.

### 3.5 Démarrage Zéro-Friction (Bypass `Explanation.tsx`)
- Dans `src/components/Menu.tsx`, `startFreshGame()` navigue directement vers `/game` (au lieu de `/explanation`).
- Au lancement d'un niveau possédant un `discoveryBox`, afficher un **indice visuel non-bloquant de 2.5 secondes** (2 étapes courtes en bas du cadre supérieur, fade-out automatique dès le premier mouvement ou après 2.5 s) sans jamais geler le contrôle du héros.

---

## 4. Gardes-Fous

- L'ouverture de la Modale Pause `[≡]` doit **geler le chrono** (`dilatedElapsedMs` / `startTime`) afin qu'ouvrir les options ne pénalise jamais un speedrun.
- Aucun clic sur `[≡]`, `[⚡]`, `[↻]` ou la Modale Pause ne doit fuiter vers le `MobileTouchController` (`ctx.uiPointerConsumed = true` systématique).
- Respecter strictement `reducedEffects` (désactiver les pulsations de bordure Cohérence si `reducedEffects === true`).

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] En viewport mobile portrait `390×844`, la barre supérieure ne contient que `[≡]`, l'identifiant/objectifs compacts et le chrono/split, sans aucun chevauchement de texte.
- [ ] Cliquer/taper sur `[≡]` met le jeu en pause, gèle le timer, affiche toutes les options (`SOUND`, `HAPTICS`, `FX`, `GHOST`, `SKIN`, `RESTART`, `EXIT`) et reprend proprement sans saut de timer.
- [ ] Le bouton `[⚡]` s'affiche uniquement quand `resolveContextualQuantumAction() !== 'none'` avec une zone tactile `≥ 60×60 px`, et se masque complètement sinon.
- [ ] Sur un niveau avec `roomCameraMode: 'fit'` (`540×900 px`), `CameraDirector` cadre la salle entière sans scrolling sur `390×844` et `1280×800` (test unitaire dans `CameraDirector.test.ts`).
- [ ] Cliquer « New Game » dans `Menu.tsx` lance directement `/game` (pas de mur de texte `Explanation.tsx`).
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` et `npm run build` passent à 100 %.
