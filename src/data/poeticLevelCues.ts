import type { LevelDiagramKind } from '../store/hudBridge';
import type { LevelData } from '../types';

interface LocalizedCue {
  en: string;
  fr: string;
}

/**
 * Bespoke poetic cues for the opening arc (Z=1..15), Noble Gases (2, 10, 18, 36, 54, 86, 118),
 * and the Iron climax (Z=26). Zero technical jargon (no px, ms, hitbox, velocity, or beat labels).
 */
const BESPOKE_CUES: Record<number, LocalizedCue> = {
  1: {
    en: 'A single spark wakes on warm stone — let the arc carry you across the silence.',
    fr: 'Une seule étincelle s’éveille sur la pierre chaude — laisse l’élan traverser le silence.'
  },
  2: {
    en: 'Light as held breath: drift over warm currents and bounce freely across the sky.',
    fr: 'Léger comme un souffle retenu : glisse sur les courants chauds et rebondis dans le ciel.'
  },
  3: {
    en: 'Between two tall walls, rise like smoke by trading one footstep for the next.',
    fr: 'Entre deux hauts murs, élève-toi comme une fumée en appuyant un bond sur l’autre.'
  },
  4: {
    en: 'Frost sharpens every stride — gather speed down the pale slope and leap wide.',
    fr: 'Le givre affine chaque foulée — prends ton élan sur la pente pâle et franchis le large.'
  },
  5: {
    en: 'One light holds the threshold open while its twin steps through the doorway.',
    fr: 'Une lueur maintient le seuil ouvert tandis que son double franchit la porte.'
  },
  6: {
    en: 'What divides can reunite — draw two halves together into a single golden ember.',
    fr: 'Ce qui se divise peut se réunir — rassemble les deux moitiés en une braise dorée.'
  },
  7: {
    en: 'Each leap turns the page between two colors; step only where the world answers.',
    fr: 'Chaque bond tourne la page entre deux teintes ; pose le pied là où le monde répond.'
  },
  8: {
    en: 'Even thorns fade when out of tune — walk softly through what is no longer solid.',
    fr: 'Même les épines s’effacent à contre-temps — traverse doucement ce qui n’est plus solide.'
  },
  9: {
    en: 'Silence is the surest bridge over ice — trust the glide before you leave the floor.',
    fr: 'Le silence est le pont le plus sûr sur la glace — fie-toi à la glisse sans rompre l’équilibre.'
  },
  10: {
    en: 'Here every wall swaps the light and every brass dial throws you toward the horizon.',
    fr: 'Ici chaque mur inverse la lumière et chaque cadran de laiton te lance vers l’horizon.'
  },
  11: {
    en: 'A fleeting spark warms the ledge — dance forward before the floor forgets you.',
    fr: 'Une étincelle furtive éveille la corniche — avance avant que le sol ne t’oublie.'
  },
  12: {
    en: 'Pass through the pale veil intact, carrying your stride cleanly out the other side.',
    fr: 'Traverse le voile pâle sans faiblir, en emportant ton élan intact de l’autre côté.'
  },
  13: {
    en: 'Brushed silver holds its poise — trace light arcs from terrace to terrace.',
    fr: 'L’argent brossé garde sa grâce — dessine des arcs légers de terrasse en terrasse.'
  },
  14: {
    en: 'Sand turned to crystal reflects every jump; listen for the quiet rhythm of the stone.',
    fr: 'Le sable devenu cristal reflète chaque saut ; écoute la cadence calme de la pierre.'
  },
  15: {
    en: 'Glow lingers where you dare to pass — link each brief lantern before it dims.',
    fr: 'La lueur persiste là où tu oses passer — relie chaque lanterne avant qu’elle ne s’éteigne.'
  },
  18: {
    en: 'An open sky folded in a ring — fall with trust and let the air carry you home.',
    fr: 'Un ciel ouvert replié en anneau — tombe avec confiance et laisse l’air te ramener.'
  },
  26: {
    en: 'At the heart of the forge, stillness falls for a breath before the vault gives way.',
    fr: 'Au cœur de la forge, tout se tait le temps d’un souffle avant que la voûte ne cède.'
  },
  36: {
    en: 'Two reflections move as one across calm glass — guide both home without hurry.',
    fr: 'Deux reflets bougent d’un même pas sur le verre calme — guide-les ensemble sans hâte.'
  },
  54: {
    en: 'No thorns remain in this hall of lanterns — only arcs, echoes, and effortless flight.',
    fr: 'Aucune épine dans cette salle de lanternes — seulement des courbes, des échos et le vol.'
  },
  86: {
    en: 'Time bends gently behind you as bridges bloom and fade beneath each graceful step.',
    fr: 'Le temps se courbe derrière toi tandis que les ponts naissent et s’effacent sous tes pas.'
  },
  118: {
    en: 'Seven materials, one constellation — carry every echo of the table into the final light.',
    fr: 'Sept matières, une constellation — porte chaque écho du tableau vers la lumière finale.'
  }
};

const DIAGRAM_CUES: Record<LevelDiagramKind, LocalizedCue> = {
  chimney: {
    en: 'Two walls face each other like an echo — climb between them one crisp kick at a time.',
    fr: 'Deux murs se répondent en écho — grimpe entre eux d’un rebond précis à l’autre.'
  },
  clone_gate: {
    en: 'Leave one quiet silhouette to hold the seal while the other passes freely ahead.',
    fr: 'Laisse une silhouette calme tenir le sceau tandis que l’autre passe librement.'
  },
  fusion: {
    en: 'Bring twin sparks back together to awaken a brighter, steadier passage.',
    fr: 'Rapproche les deux étincelles jumelles pour éveiller un passage plus clair.'
  },
  bumper: {
    en: 'Trust the brass dial — meet its compass needle and ride the arc it draws.',
    fr: 'Fais confiance au cadran de laiton — effleure son aiguille et suis l’arc tracé.'
  },
  phase: {
    en: 'Two worlds share the same room — step lightly as light alternates between them.',
    fr: 'Deux mondes partagent la même salle — avance avec justesse au rythme de la lumière.'
  },
  cryo: {
    en: 'Cold marble remembers every stride — let the glide carry you farther than a leap.',
    fr: 'Le marbre froid garde chaque élan — laisse la glisse te porter plus loin qu’un bond.'
  },
  gas_plasma: {
    en: 'Lean into rising currents and glowing springs — let height come without forcing it.',
    fr: 'Appuie-toi sur les souffles ascendants et les ressorts dorés sans forcer le geste.'
  },
  tunnel: {
    en: 'What looks closed may yield to grace — slip softly through the veil with full stride.',
    fr: 'Ce qui semble clos s’ouvre avec grâce — glisse doucement à travers le voile.'
  },
  decay: {
    en: 'These bridges bloom only for a heartbeat — keep moving like ink on warm paper.',
    fr: 'Ces ponts n’existent qu’un battement — avance avec la légèreté d’un trait d’encre.'
  },
  entanglement: {
    en: 'Twin paths mirror each other across the frame — watch both horizons as you move.',
    fr: 'Deux chemins se répondent en miroir — veille sur les deux horizons à la fois.'
  },
  resonance: {
    en: 'Follow the curve of orbit and time — let the room’s pulse carry your next leap.',
    fr: 'Suis la courbe des orbites et du temps — laisse la cadence guider ton prochain bond.'
  },
  momentum: {
    en: 'Follow the quiet curve from ledge to ledge and keep the spark in effortless motion.',
    fr: 'Suis la courbe paisible de corniche en corniche sans rompre l’élan.'
  }
};

function hasVerticalChimney(z: number, levelData: LevelData | null | undefined): boolean {
  if (z === 3) return true;
  const walls = (levelData?.platforms ?? []).filter(
    (p) => p.kind === 'wall' && (p.height ?? 0) >= 120
  );
  if (walls.length < 2) return false;
  for (let i = 0; i < walls.length; i++) {
    for (let j = i + 1; j < walls.length; j++) {
      const a = walls[i];
      const b = walls[j];
      const dx = Math.abs(a.x - b.x);
      const overlapY = Math.min(a.y + (a.height ?? 0), b.y + (b.height ?? 0)) - Math.max(a.y, b.y);
      if (dx >= 48 && dx <= 320 && overlapY >= 90) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Resolves the exact architectural SVG schematic matching a level's real geometry and mechanics.
 */
export function resolveLevelDiagramKind(
  z: number,
  levelData: LevelData | null | undefined
): LevelDiagramKind {
  if (levelData?.allowCloneFusion) return 'fusion';
  if (
    (levelData?.pressurePlates?.length ?? 0) > 0 ||
    (levelData?.gates?.length ?? 0) > 0 ||
    levelData?.particles?.some((p) => p.type === 'duplicate')
  ) {
    return 'clone_gate';
  }
  if (hasVerticalChimney(z, levelData)) return 'chimney';
  if ((levelData?.directionalBumpers?.length ?? 0) > 0) return 'bumper';
  if (levelData?.entanglement) return 'entanglement';
  if (levelData?.platforms?.some((p) => Boolean(p.phase))) return 'phase';
  if (levelData?.particles?.some((p) => p.type === 'tunnel')) return 'tunnel';
  if (levelData?.platforms?.some((p) => p.matterState === 'cryo')) return 'cryo';
  if (levelData?.platforms?.some((p) => p.matterState === 'gas' || p.matterState === 'plasma')) {
    return 'gas_plasma';
  }
  if (levelData?.platforms?.some((p) => (p.decayMs ?? 0) > 0 || Boolean(p.cracked))) {
    return 'decay';
  }
  if (
    (levelData?.wormholes?.length ?? 0) > 0 ||
    (levelData?.gravityWells?.length ?? 0) > 0 ||
    (levelData?.localGravityZones?.length ?? 0) > 0 ||
    Boolean(levelData?.timeLoop) ||
    (levelData?.rhythmLasers?.length ?? 0) > 0
  ) {
    return 'resonance';
  }
  return 'momentum';
}

/**
 * Returns a single poetic, jargon-free cue for the ThumbDeck drafting plate in EN or FR.
 */
export function getPoeticLevelCue(
  z: number,
  levelData: LevelData | null | undefined,
  locale: 'en' | 'fr' = 'en'
): string {
  const safeZ = Number.isFinite(z) ? Math.round(z) : 0;
  const bespoke = BESPOKE_CUES[safeZ];
  if (bespoke) {
    return locale === 'fr' ? bespoke.fr : bespoke.en;
  }
  const kind = resolveLevelDiagramKind(safeZ, levelData);
  const fallback = DIAGRAM_CUES[kind];
  return locale === 'fr' ? fallback.fr : fallback.en;
}
