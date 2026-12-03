# Spec-09 : Validation E2E Mobile Portrait (`390×844`) & Parité CI Complète

## 1. Contexte & Objectif

Cette dernière spécification constitue le **verrou de qualité final** de l'Epic 07. Elle garantit que l'ensemble de la refonte Mobile-First Portrait fonctionne de bout en bout dans un vrai navigateur headless (Puppeteer) en viewport smartphone portrait (`390×844`) et desktop (`1280×800`), sans aucune régression sur les fonctionnalités existantes ni sur la CI.

---

## 2. Périmètre de Fichiers

- `scripts/test-e2e.js` (ajout du scénario complet Mobile Portrait `390×844`)
- `tests/epic07Integrity.test.ts` *(nouveau test d'intégration global couvrant les 30 salles, les 3 objectifs, les contrôles 3-verbes et la parité portrait)*
- Documentation / `README.md` (mise à jour concise reflétant la Campagne Portrait 30 Salles, les contrôles 3-verbes + `[⚡]` et Particle Accelerator Express)

---

## 3. Spécifications Détaillées

### 3.1 Scénario E2E Mobile Portrait (`390×844`, `hasTouch: true`) dans `scripts/test-e2e.js`
Ajouter un bloc de vérification automatisé en émulation mobile portrait (`viewport: { width: 390, height: 844, isMobile: true, hasTouch: true }`) :
1. **Menu Principal (`/`)** :
   - Vérifie zéro erreur console et zéro erreur de page (`pageerror`).
   - Vérifie zéro overflow horizontal (`document.documentElement.scrollWidth <= window.innerWidth`).
   - Vérifie la présence visible des 3 piliers : Campagne, Particle Accelerator, Daily Isotope.
2. **Démarrage Zéro-Friction → Salle 01 (`H`)** :
   - Tape sur le bouton principal Campagne → vérifie la navigation directe vers `/game` (et NON `/explanation`).
   - Vérifie que le canvas Phaser est monté (`canvas.width > 0`, `canvas.height > 0`), que le jeu répond aux gestes tactiles / clavier et que la Modale Pause `[≡]` s'ouvre et se referme proprement.
3. **Tableau Périodique & Vue Chapitres (`/levels`)** :
   - Vérifie zéro overflow horizontal en portrait `390×844`.
   - Vérifie la présence des 6 Chapitres (30 salles portrait) et le basculement vers le Tableau Périodique 118 éléments.
4. **Particle Accelerator Express (`/accelerator`)** :
   - Lance une run, vérifie zéro overflow horizontal et le rendu propre en portrait.

### 3.2 Test d'Intégrité Globale (`tests/epic07Integrity.test.ts`)
Suite Vitest rapide vérifiant en un seul endroit les invariants transverses de l'Epic 07 :
- Les 30 Salles Portrait (`PORTRAIT_CAMPAIGN_LEVELS`) ont des IDs uniques, 6 chapitres complets de 5 salles, `roomCameraMode === 'fit'`, un `quantumChallenge` bilingue FR/EN, et passent toutes les vérifications de bornes et de sécurité spawn/porte.
- Les 6 Smart Archetypes (`phase_remote`, `living_floor`, `perpetual_metronome`, `midair_assist`, `conservation_cage`, `pauli`) sont présents dans la campagne principale.
- Les contrôles retirés (`Quantum Pinning` / `F`, switch phase manuel / `Q`) ne sont plus actifs dans `GameScene`.
- Le générateur Express de *Particle Accelerator* respecte le contrat `540×900` + `fit`.

### 3.3 Parité CI Complète (Gate Bloquant)
Exécuter et valider **à 100 % sans erreur ni warning bloquant** :
1. `npx tsc --noEmit`
2. `npm run lint`
3. `npm test` (toute la suite Vitest, pas uniquement les nouveaux tests)
4. `npm run build`
5. `npm run test:e2e`

---

## 4. Gardes-Fous

- **Zéro test ignoré ou skippé** : aucun `test.skip`, `it.skip` ou filtre ad hoc masquant une vraie erreur console/réseau.
- **Zéro régression Desktop** : les vérifications E2E desktop existantes dans `scripts/test-e2e.js` doivent continuer de passer à côté des nouvelles vérifications portrait `390×844`.
- **Timeout maîtrisé** : les tests E2E et Vitest doivent rester rapides et déterministes (zéro flakiness liée à des délais arbitraires).

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] `scripts/test-e2e.js` exécute le parcours complet Mobile Portrait `390×844` (Menu → Campagne Salle 01 → Pause → Tableau Périodique/Chapitres → Particle Accelerator) avec `0` erreur console et `0` overflow horizontal.
- [ ] `tests/epic07Integrity.test.ts` valide l'intégralité des invariants transverses de l'Epic 07.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` et `npm run test:e2e` passent tous à 100 % avec code de sortie `0`.
- [ ] `README.md` est mis à jour pour refléter la Campagne Portrait 30 Salles, les contrôles 3-verbes + `[⚡]` et le mode Particle Accelerator Express.
