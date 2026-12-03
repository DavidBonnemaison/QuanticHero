# Spec-08 : Particle Accelerator Express (Salles Portrait 5–8 s & Draft Ergonomique)

## 1. Contexte & Objectif

Le mode roguelite *Particle Accelerator* (`src/roguelite/`) dispose déjà d'un excellent système de 14 mutations et 6 synergies (`mutations.ts`), mais il génère encore des chambres héritées du format couloir long, peu adaptées à un rythme arcade rapide sur téléphone en mode portrait.

Cette spécification transforme *Particle Accelerator* en un **mode arcade infini ultra-nerveux** (façon *Downwell* / *WarioWare* speedrun) taillé pour le portrait mobile :
- **Salles express de 5 à 8 secondes** (`540×900 px`, `roomCameraMode: 'fit'`).
- **Draft de mutations pensé pour le pouce** (2 grandes cartes empilées verticalement en portrait, badges de synergie lumineux).
- **Enchaînement instantané** sans temps mort entre deux chambres.

---

## 2. Périmètre de Fichiers

- `src/roguelite/AcceleratorRunManager.ts` & `src/roguelite/AcceleratorRunManager.test.ts`
- `src/roguelite/portraitRoomGenerator.ts` *(nouveau générateur déterministe de salles portrait express 540×900)*
- `src/roguelite/portraitRoomGenerator.test.ts` *(nouveau)*
- `src/components/AcceleratorMode.tsx`, `src/components/AcceleratorMode.module.css`, `src/components/AcceleratorMode.test.tsx`

---

## 3. Spécifications Détaillées

### 3.1 Générateur de Salles Express Portrait (`portraitRoomGenerator.ts`)
Créer un générateur déterministe (PRNG Mulberry32 basé sur `seed + roomIndex`) qui assemble des **salles portrait compactes (`540×900 px`, `roomCameraMode: 'fit'`)** réalisables en **5 à 8 secondes** :
- **5 gabarits verticaux/diagonaux variés** (rotation pondérée selon `roomIndex` pour éviter 2 gabarits identiques d'affilée) :
  1. `vertical_zigzag` : 4 plateformes montantes alternées + 1 mur néon.
  2. `phase_sprint` : 4 plateformes alternées `cyan`/`magenta` + piques en phase (`roomIndex >= 2`).
  3. `tunnel_vault` : 1 mur fin (`60 px`) avec orbe `tunnel` ou `speed` + saut vers la porte.
  4. `wormhole_slingshot` : 1 paire de wormholes reliant bas et haut + plateforme de réception (`roomIndex >= 3`).
  5. `matter_bounce` : bassin `liquid` ou trampoline `plasma` + plateformes `cryo` / `decayMs` (`roomIndex >= 4`).
- **Montée en intensité progressive** :
  - `roomIndex 0–2` : salles fluides, piques légers, focus vitesse et prise en main.
  - `roomIndex 3–6` : combinaison de 2 mécaniques (ex. `phase` + `decayMs`, `wormhole` + `wall`).
  - `roomIndex 7+` : haute intensité (plateformes plus étroites, piques en phase, `decayMs` rapide `450–650 ms`).
- **Invariants garantis à 100 %** :
  - `width === 540`, `height === 900`, `roomCameraMode === 'fit'`.
  - Chaque saut entre plateformes consécutives respecte les bornes balistiques de `src/generator/kinematics.ts` (`dy >= -130`, `dx <= 260`).
  - Zéro chevauchement entre spawn, porte et piques.

### 3.2 Intégration dans `AcceleratorRunManager.ts`
- Remplacer la génération de chambre longue par `generatePortraitAcceleratorRoom(seed, roomIndex, z)` tout en conservant le déterminisme complet par `seed` (les runs partagés ou rejoués sur la même seed produisent exactement les mêmes salles et les mêmes drafts).
- Maintenir le suivi des vies (*Quanta of Life*), des mutations actives, des synergies débloquées, du score de run et de la persistance du meilleur record `acceleratorBest`.

### 3.3 UI Portrait du Draft de Mutations (`AcceleratorMode.tsx` & `.module.css`)
- **En mode portrait (`width <= 768 px`)** :
  - Bandeau de run compact tout en haut (1 seule ligne : `Z=XX · ROOM N · ♥♥♥ · FLOW`).
  - **Écran de Draft** : afficher les **2 cartes de mutation empilées verticalement**, pleine largeur (`max-width: 360 px`, `min-height: 112 px` chacune), directement dans la zone du pouce, avec :
    - Badge de rareté coloré (`COMMON` cyan / `RARE` violet / `EXOTIC` or).
    - **Badge « SYNERGY ! » pulsant** si `findPotentialSynergies(activeMutations, candidate.id).length > 0`, indiquant exactement le bonus de synergie débloqué.
    - Sélection en **1 seul tap** qui ferme le draft et lance immédiatement la chambre suivante (`< 200 ms`).

---

## 4. Gardes-Fous

- **Zéro raccourci trivial** : le spawn et la porte doivent toujours être séparés d'au moins `450 px` en distance euclidienne (ex. départ en bas `y ≈ 780`, porte en haut `y ≈ 150`, ou inversement).
- **Déterminisme absolu** : deux appels à `generatePortraitAcceleratorRoom(1337, 4, 12)` retournent des objets strictement identiques.
- **Zéro overflow mobile** : tester le layout du draft et de l'écran de fin de run à `390×844`.

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] `portraitRoomGenerator.ts` génère 5 gabarits distincts en `540×900` avec `roomCameraMode: 'fit'`, déterministes par seed, sans jamais répéter le même gabarit sur deux salles consécutives.
- [ ] `portraitRoomGenerator.test.ts` valide 50 seeds × 10 salles (= 500 salles) : 100 % respectent les bornes `540×900`, distance spawn-porte `≥ 450 px`, zéro chevauchement spawn/piques, zéro NaN.
- [ ] `AcceleratorMode.tsx` affiche le draft en 2 cartes empilées ergonomiques en portrait avec mise en évidence des synergies potentielles et transition immédiate au tap.
- [ ] `AcceleratorRunManager.test.ts` et `AcceleratorMode.test.tsx` passent à 100 %.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` et `npm run build` passent à 100 %.
