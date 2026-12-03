# Spec-07 : Navigation Unifiée Mobile-First & Tableau Périodique 3-Étoiles

## 1. Contexte & Objectif

Aujourd'hui, le joueur doit naviguer entre des sous-menus fragmentés (`Campaign`, `Periodic Table`, `Quantum Modes` avec Chrono-Loop / Schrödinger / Accelerator, `Daily Isotope`). En mode **mobile portrait**, le menu doit être **immédiatement lisible, hiérarchisé et jouable au pouce**.

Cette spécification unifie la navigation autour de **3 piliers clairs** sur le menu principal et met en valeur les **30 Salles Portrait** + leurs **3 objectifs** dans le Tableau Périodique, sans rien supprimer de l'existant.

---

## 2. Périmètre de Fichiers

- `src/components/Menu.tsx`, `src/components/Menu.module.css`, `src/components/Menu.test.tsx`
- `src/components/LevelSelection.tsx`, `src/components/LevelSelection.module.css`, `src/components/LevelSelection.test.tsx`
- `src/components/PeriodicTable.tsx`, `src/components/PeriodicTable.module.css`
- `src/i18n/strings.ts` (libellés FR/EN des chapitres & nouveaux boutons)
- `src/tools/levelProgression.ts` (helpers de progression sur les 30 salles de Campagne Portrait + déblocage progressif)

---

## 3. Spécifications Détaillées

### 3.1 Menu Principal Portrait en 3 Piliers (`Menu.tsx`)
Organiser le menu principal verticalement pour une tenue à une main en `390×844` (zéro défilement horizontal, boutons `min-height: 54 px`) :
1. **Pilier 1 (CTA Principal, accent néon cyan)** : **CAMPAGNE (`CONTINUE CH.X — H` ou `PLAY — CHAPTER 1`)**
   - Affiche la progression globale en étoiles (`★ 18 / 90`) et lance directement la salle portrait courante dans `/game` (sans écran texte intermédiaire).
2. **Pilier 2 (CTA Secondaire fort, accent or/magenta)** : **PARTICLE ACCELERATOR** *(promu au 1er rang depuis `/modes` !)*
   - Affiche le meilleur record (`MAX Z · ROOMS`) et lance `/accelerator`.
3. **Pilier 3 (Carte compacte quotidienne)** : **DAILY ISOTOPE**
   - Conserve la streak, le compte à rebours UTC et le statut du jour.
4. **Barre secondaire compacte (2 boutons côte à côte)** :
   - **`PERIODIC TABLE`** (`/levels`) — accès aux 6 Chapitres Portrait, au Tableau Périodique 118 éléments et à l'Alchimie Moléculaire.
   - **`LABS & EDITOR`** (`/modes` ou `/editor` accessibles proprement).
5. **Top controls allégés** : regrouper les réglages rapides (`SND`, `SKIN`, `EN/FR`) proprement sans jamais déborder à `360–390 px` de large.

### 3.2 Sélecteur de Niveaux & Tableau Périodique Enrichi (`LevelSelection.tsx`, `PeriodicTable.tsx`)
1. **Vue par défaut sur mobile portrait (`< 768 px`)** : **Vue Chapitres (6 Chapitres × 5 Salles Portrait)** :
   - Chaque chapitre affiche son nom, sa mécanique signature, son compteur d'étoiles (`★ X/15`) et ses 5 cartes de salle compactes avec :
     - Symbole chimique (`H`, `F`, `Mg`…), titre court, et **3 icônes d'objectifs** (`● Clear` / `★ Or` / `◆ Défi`).
2. **Onglet Tableau Périodique (118 éléments + Alchimie)** :
   - Les **30 éléments de la Campagne Portrait** apparaissent comme **Nœuds Principaux** (bordure lumineuse + micro-étoiles `0..3`), cliquables pour lancer directement leur Salle Portrait.
   - Les **88 autres éléments** restent accessibles sous l'étiquette **Isotope Trials** (niveaux procéduraux existants), et l'onglet/mode **Alchimie Moléculaire** (12 molécules secrètes) reste 100 % fonctionnel.
   - Les filtres existants (`all`, `incomplete`, `no_gold`, `noble_gases`) + nouveau filtre **`campaign`** (les 30 salles principales) fonctionnent sans erreur.

### 3.3 Rétrocompatibilité des Routes
- La route `/modes` (`QuantumModesHub.tsx`) reste accessible (accès rapide aux modes bonus Chrono-Loop / Schrödinger / Accelerator) pour ne casser aucun lien ni test existant.

---

## 4. Gardes-Fous

- **Zéro overflow horizontal à `360 px` et `390 px` de large** sur `Menu.tsx`, `LevelSelection.tsx` et `PeriodicTable.tsx`.
- **Conserver tous les `data-testid` existants** utilisés par les tests unitaires et E2E (ou mettre à jour explicitement les tests de composants concernés).
- **Préserver l'Alchimie Moléculaire** (drag & drop / tap-to-combine sur le Tableau Périodique).

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] `Menu.tsx` affiche en premier plan les 3 piliers : Campagne (avec progression d'étoiles), Particle Accelerator (lancement direct vers `/accelerator`), et Daily Isotope, le tout sans overflow à `390×844`.
- [ ] `LevelSelection.tsx` propose la vue **6 Chapitres Portrait (30 salles)** avec affichage des 3 objectifs (`Clear / Or / Défi`) par salle, ainsi que l'accès au **Tableau Périodique 118 éléments** et à l'**Alchimie Moléculaire**.
- [ ] Cliquer sur une salle portrait lance bien la Salle Portrait correspondante dans `GameScene` (et cliquer sur un isotope hors-campagne lance son Isotope Trial sans erreur).
- [ ] Tous les tests de `Menu.test.tsx`, `LevelSelection.test.tsx` et `MoleculeCodex.test.tsx` passent à 100 %.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` et `npm run build` passent à 100 %.
