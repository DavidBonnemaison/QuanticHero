# Spec-04 : Système des 3 Objectifs & Défis Quantiques Uniques

## 1. Contexte & Objectif

Pour créer l'effet addictif *« encore un essai ! »* (façon *Neon White* / *Trials*), chaque niveau de la campagne doit offrir **2 couches de plaisir** :
1. **Découverte / Eurêka** : comprendre le twist et atteindre la porte (**Objectif 1 : Clear**).
2. **Maîtrise / Optimisation** : battre le temps cible (**Objectif 2 : Médaille Or**) ET réussir le **Défi Quantique unique** du niveau (**Objectif 3 : Défi Malin**), qui force souvent à regarder la salle sous un angle totalement nouveau.

---

## 2. Périmètre de Fichiers

- `src/types/index.ts` (ajout de `QuantumChallengeSpec`, `QuantumChallengeKind`, champs optionnels sur `ScoreItem`)
- `src/mechanics/quantumChallenges.ts` *(nouveau module pur)*
- `src/mechanics/quantumChallenges.test.ts` *(nouveau)*
- `src/store/index.ts` & `src/store/index.test.ts` (persistance non-cassante de `challengeCleared?: boolean` et `objectivesCount?: number`)
- `src/scenes/systems/RespawnTransitionController.ts` (évaluation du défi à la fin du niveau + reset à chaque `quickRespawn`)
- `src/scenes/systems/HudOverlayRenderer.ts` & `src/components/LevelFinished.tsx` (affichage des 3 étoiles/objectifs)
- `src/i18n/strings.ts` (libellés FR/EN des défis)

---

## 3. Spécifications Détaillées

### 3.1 Modèle `QuantumChallengeSpec` (`src/types/index.ts`)
Ajouter un type discriminant strict et pur :

```ts
export type QuantumChallengeKind =
  | 'max_jumps'
  | 'zero_jumps'
  | 'hyper_finish'
  | 'no_particles'
  | 'no_ground_after_first_jump'
  | 'max_loops'
  | 'max_observations'
  | 'max_switches';

export interface QuantumChallengeSpec {
  kind: QuantumChallengeKind;
  target?: number;
  labelEn: string;
  labelFr: string;
}
```

Ajouter `quantumChallenge?: QuantumChallengeSpec` sur `LevelData`.

### 3.2 Évaluateur Pur `QuantumChallengeTracker` (`src/mechanics/quantumChallenges.ts`)
Créer un tracker déterministe sans dépendance Phaser :
- Suit pendant le run courant :
  - `jumps: number`
  - `particlesCollected: number`
  - `landingsAfterFirstJump: number` (nombre d'atterrissages sur une plateforme solide après le 1er saut ; les wall-bounces, liquides, plasmas et wormholes ne comptent pas comme « toucher le sol »)
  - `loopsUsed: number`
  - `observationsUsed: number`
  - `switchesUsed: number`
  - `reachedHyperAtFinish: boolean`
- Méthodes :
  - `reset()` — appelé à chaque `quickRespawn()` et chargement de niveau.
  - `getLiveStatus(spec, currentTier)` → `'pending' | 'active' | 'failed' | 'succeeded'` :
    - Ex : pour `zero_jumps`, passe immédiatement à `'failed'` dès `jumps > 0` ; pour `no_particles`, dès `particlesCollected > 0` ; pour `hyper_finish`, passe à `'succeeded'` quand `currentTier === 'HYPER'`.
  - `evaluateAtFinish(spec, finalTier)` → `boolean` (verdict final au passage du portail).

### 3.3 Feedback Diégétique en Jeu & Écran de Fin
1. **En jeu (Top Bar minimale de `Spec-02`)** :
   - Les 3 micro-icônes d'objectifs affichent l'état en direct :
     - Icône 1 (`●`) : Clear (allumée si déjà complété dans le store).
     - Icône 2 (`★` Or) : reste dorée tant que `elapsedMs ≤ parTimeMs`, s'éteint si le temps Or est dépassé.
     - Icône 3 (`◆` Défi) : cyan/or si `'active' | 'succeeded'`, rouge/grisée discrète dès qu'elle passe à `'failed'` (avec un micro-flash discret pour prévenir le joueur s'il veut appuyer sur `[↻]` immédiatement).
2. **Overlay de Fin de Niveau (`HudOverlayRenderer.ts` & `LevelFinished.tsx`)** :
   - Affiche clairement les **3 lignes d'objectifs** avec check animé + l'intitulé FR/EN du Défi Quantique (ex. : `◆ DÉFI : Finir sans jamais sauter (0 saut)`).
   - Affiche 2 gros boutons ergonomiques portrait en bas : **`NEXT ▸`** (principal) et **`RETRY ↻`** (secondaire, pour tenter tout de suite l'Or ou le Défi).

### 3.4 Persistance Rétrocompatible (`src/store/index.ts`)
- Étendre `ScoreItem` avec `challengeCleared?: boolean` (et calcul dérivé des étoiles `0..3` : `cleared + (medal === 'gold') + challengeCleared`).
- Les 3 objectifs sont **cumulatifs entre runs** : un joueur peut d'abord obtenir la Médaille Or sur un run, puis réussir le Défi Quantique sur un second run sans perdre sa Médaille Or (`challengeCleared = prev.challengeCleared || nextChallengeCleared`).

---

## 4. Gardes-Fous

- **Cumul non-destructif** : réussir un nouveau temps plus lent qui valide le Défi Quantique ne doit **jamais** écraser le meilleur temps ni la médaille Or précédente.
- **Zéro faux positif** : un niveau sans `quantumChallenge` n'affiche que 2 icônes (Clear + Or) et ne plante pas.
- **Mobile Portrait** : les libellés de défi dans l'overlay de fin doivent tenir sur ≤ 2 lignes à `390 px` de large sans déborder.

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] `QuantumChallengeTracker` évalue correctement les 8 types de défis (`max_jumps`, `zero_jumps`, `hyper_finish`, `no_particles`, `no_ground_after_first_jump`, `max_loops`, `max_observations`, `max_switches`) via une suite de tests unitaires exhaustive.
- [ ] Un `quickRespawn()` remet à zéro tous les compteurs du tracker sans résidu du run précédent.
- [ ] `useGameStore` persiste `challengeCleared` de manière cumulative (ne régresse jamais de `true` à `false` lors d'un run ultérieur) et reste compatible avec d'anciennes sauvegardes sans ce champ.
- [ ] L'écran de fin de niveau affiche les 3 objectifs et le libellé localisé (FR/EN) du Défi Quantique sans overflow à `390×844`.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` et `npm run build` passent à 100 %.
