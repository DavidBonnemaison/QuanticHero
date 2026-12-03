# Spec-03 : Juice Viscéral (Hit-Stop, Micro-Shake) & Synesthésie de Flow

## 1. Contexte & Objectif

Un platformer nerveux ne se juge pas seulement à ses courbes de vitesse, mais au **retour sensoriel immédiat** de chaque impact. Quantic Hero dispose déjà d'un excellent synthétiseur WebAudio par famille chimique (`SoundManager.ts`) et d'un système de Cohérence (`CoherenceSystem`).

Cette spécification couple les deux pour créer un **feedback viscéral** façon *Celeste* / *Neon White* / *Rez* :
1. **Hit-Stop (`25–40 ms`) + Micro-Shake directionnel + Burst Particles** sur chaque action impactante.
2. **Escalade harmonique des SFX** liée à la chaîne d'actions en Cohérence.
3. **Mixage adaptatif en 4 couches musicales** selon le palier `x1 → x2 → x3 → HYPER`.

---

## 2. Périmètre de Fichiers

- `src/scenes/systems/JuiceController.ts` *(nouveau module dédié)*
- `src/scenes/systems/JuiceController.test.ts` *(nouveau)*
- `src/audio/SoundManager.ts` & `src/audio/SoundManager.test.ts`
- `src/tools/gameEvents.ts` (événements typés additionnels si nécessaires : `platform:shatter`, `liquid:bounce`, `plasma:bounce`)
- Câblage minimal dans `src/scenes/GameScene.ts` (instantiation et `update` de `JuiceController`)

---

## 3. Spécifications Détaillées

### 3.1 `JuiceController` (Hit-Stop & Micro-Shake Directionnel)
Créer `src/scenes/systems/JuiceController.ts` abonné à `gameEvents` :

| Événement | Durée Hit-Stop | Shake (intensité / durée) | Effet visuel |
| :--- | :---: | :---: | :--- |
| `pauli:blast` | `40 ms` | `0.012 / 140 ms` (radial) | Onde de choc circulaire + 14 éclats |
| `tunnel:use` | `28 ms` | `0.006 / 80 ms` (axe vitesse) | Traînée spectrale cyan à travers le mur |
| `hero:wormhole` | `25 ms` | `0.007 / 90 ms` (direction sortie) | Flash anneau à l'entrée et à la sortie |
| `platform:shatter` (cracked) | `35 ms` | `0.010 / 120 ms` (vertical) | 10 débris pixelisés projetés vers le bas |
| `liquid:bounce` / `plasma:bounce` | `25 ms` | `0.006 / 80 ms` (vertical) | Gerbe de 8 gouttelettes / étincelles |
| `hero:death` | `45 ms` | `0.014 / 150 ms` | Flash bref + éclatement vers Death Echo |

- **Implémentation propre du Hit-Stop** :
  - Pendant `hitStopRemainingMs > 0`, geler le pas physique de la frame (`GameScene.update` décrémente `hitStopRemainingMs` et saute le step physique/timer sans geler les effets de caméra ni bloquer le respawn).
  - **Sécurité anti-blocage** : `hitStopRemainingMs` est strictement borné à `[0, 60 ms]` max et remis à `0` immédiatement sur `quickRespawn()` ou fin de niveau.
  - **Accessibilité** : si `useGameStore.getState().reducedEffects === true`, désactiver le camera shake et réduire les particules à 0, tout en conservant un léger hit-stop (`15 ms` max) ou 0 selon préférence.

### 3.2 Escalade Harmonique des SFX en Flow (`SoundManager.ts`)
- Maintenir un compteur `flowComboStep` (0 à 11) qui s'incrémente à chaque événement de Cohérence (`hero:wavedash`, `hero:wall_bounce`, `phase:shift`, `tunnel:use`, `hero:wormhole`, `hero:ghost_surf`, `pauli:blast`) tant que la Cohérence > 0, et se réinitialise à `0` sur `hero:death`, `quickRespawn` ou décohérence (`raw === 0`).
- Lorsqu'un SFX d'action est joué, calculer sa fréquence à partir du degré `flowComboStep % scaleSemitones.length` (plus octave `+12` au-delà d'un tour complet) dans la gamme musicale de la **famille chimique de l'élément actif** (`FAMILY_MUSICAL_PROFILES`).
- Résultat : enchaîner 6 mouvements fluides joue une **phrase musicale ascendante juste** dans la tonalité exacte de l'élément !

### 3.3 Mixage Musical Adaptatif en 4 Couches (`x1 → HYPER`)
Dans la boucle BGM WebAudio de `SoundManager.ts`, piloter le gain lissé (`linearRampToValueAtTime`, `180 ms`) de 4 couches selon le palier `CoherenceTier` reçu via `coherence:changed` :
- **`x1`** : Basse + pulse rythmique discret (gain arpège `0.15`, percussions `0.0`, lead `0.0`).
- **`x2`** : + Arpège complet (gain arpège `0.75`, percussions `0.35`, lead `0.0`).
- **`x3`** : + Percussions complètes (hi-hat / snare synthé, gain percussions `0.85`, lead `0.35`).
- **`HYPER`** : + Synthé Lead harmonique plein + filtre passe-bas ouvert (`+400 Hz`, gain lead `0.90`).
- Sur `decoherence: true` (mort), effectuer un bref effet *filter sweep* descendant (`200 ms`) avant de revenir au mix `x1`.

---

## 4. Gardes-Fous

- **Zéro impact sur le déterminisme physique** : le hit-stop suspend l'avance du jeu mais ne modifie jamais `delta` passé à `stepHeroPhysics` ni le simulateur headless.
- **Zéro erreur WebAudio** : toutes les méthodes de `SoundManager` doivent rester 100 % sûres en environnement headless / jsdom (tests Vitest) et quand `isMuted === true` ou `AudioContext` est suspendu.
- Ne pas dépasser le plafond de gain global (limiter/compressor actif) pour éviter toute saturation audio.

---

## 5. Critères d'Acceptation Stricts (AC)

- [ ] `JuiceController` déclenche un hit-stop borné (`25–45 ms`) sur `pauli:blast`, `tunnel:use`, `hero:wormhole`, `platform:shatter` et `hero:death`, et le remet à `0` sur `quickRespawn` (tests unitaires dédiés).
- [ ] Lorsque `reducedEffects === true`, aucun `camera.shake` n'est appelé.
- [ ] `SoundManager` calcule une fréquence strictement croissante dans `scaleSemitones` de la famille chimique active à chaque action consécutive de flow, et réinitialise `flowComboStep` à `0` sur mort / décohérence (test unitaire dans `SoundManager.test.ts`).
- [ ] Les gains des 4 couches BGM évoluent de manière vérifiable selon `CoherenceTier` (`x1`, `x2`, `x3`, `HYPER`) (test unitaire).
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test` et `npm run build` passent à 100 %.
