import type React from 'react';

export interface MutationGlyphProps {
  id: string;
  size?: number;
  className?: string;
}

const STROKE_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const
};

/**
 * Engraved Maquette vector glyph for every Accelerator mutation ID,
 * plus the 'synergy' crest and a clean geometric fallback.
 */
export const MutationGlyph: React.FC<MutationGlyphProps> = ({ id, size = 18, className }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {renderMutationGlyphPaths(id)}
    </svg>
  );
};

function renderMutationGlyphPaths(id: string): React.ReactNode {
  switch (id) {
    case 'hyper_spin':
      return (
        <>
          <path d="M5 7l5 5-5 5" {...STROKE_PROPS} />
          <path d="M12 7l5 5-5 5" {...STROKE_PROPS} />
          <circle cx="19.5" cy="12" r="1.4" fill="currentColor" />
        </>
      );
    case 'broglie_wake':
      return (
        <>
          <path d="M4 16c2.5-4 5.5 4 8 0s5.5 4 8 0" {...STROKE_PROPS} />
          <path d="M5 10h14" {...STROKE_PROPS} />
          <path d="M7 7h10" {...STROKE_PROPS} strokeOpacity="0.55" />
        </>
      );
    case 'phase_dash':
      return (
        <>
          <circle cx="9.5" cy="12" r="5" {...STROKE_PROPS} strokeDasharray="3 2.5" />
          <circle cx="14.5" cy="12" r="5" {...STROKE_PROPS} />
        </>
      );
    case 'double_quantum':
      return (
        <>
          <circle cx="8" cy="12" r="4" {...STROKE_PROPS} />
          <circle cx="16" cy="12" r="4" {...STROKE_PROPS} />
          <path d="M12 12h0" {...STROKE_PROPS} />
        </>
      );
    case 'relative_gravity':
      return (
        <>
          <path d="M12 19V6" {...STROKE_PROPS} />
          <path d="M8 10l4-4 4 4" {...STROKE_PROPS} />
          <path d="M5 19h14" {...STROKE_PROPS} />
        </>
      );
    case 'infinite_tunnel':
      return (
        <>
          <path d="M9 5v14" {...STROKE_PROPS} />
          <path d="M15 5v14" {...STROKE_PROPS} />
          <path d="M4 12h16" {...STROKE_PROPS} strokeDasharray="2.5 2" />
          <path d="M17.5 9.5L20 12l-2.5 2.5" {...STROKE_PROPS} />
        </>
      );
    case 'reflex_dilation':
      return (
        <>
          <circle cx="12" cy="12" r="7.5" {...STROKE_PROPS} />
          <path d="M12 7.5V12l3.5 2" {...STROKE_PROPS} />
          <path d="M9 2.5h6" {...STROKE_PROPS} />
        </>
      );
    case 'particle_magnet':
      return (
        <>
          <path d="M7 6v7a5 5 0 0010 0V6" {...STROKE_PROPS} />
          <path d="M5 6h4" {...STROKE_PROPS} />
          <path d="M15 6h4" {...STROKE_PROPS} />
          <circle cx="12" cy="11" r="1.5" fill="currentColor" />
        </>
      );
    case 'quantum_shield':
      return (
        <>
          <path
            d="M12 3.5l7 2.8v5.4c0 4.2-2.9 7.6-7 8.8-4.1-1.2-7-4.6-7-8.8V6.3l7-2.8z"
            {...STROKE_PROPS}
          />
          <path d="M12 8v8M8.5 12h7" {...STROKE_PROPS} strokeOpacity="0.65" />
        </>
      );
    case 'coyote_overclock':
      return (
        <>
          <path d="M4 15h9" {...STROKE_PROPS} />
          <path d="M13 15c2.5 0 4.5-4.5 7-7" {...STROKE_PROPS} strokeDasharray="2.5 2" />
          <circle cx="20" cy="8" r="1.6" fill="currentColor" />
        </>
      );
    case 'coherence_prism':
      return (
        <>
          <path d="M12 4l8 14H4L12 4z" {...STROKE_PROPS} />
          <path d="M12 4v14" {...STROKE_PROPS} strokeOpacity="0.45" />
          <circle cx="12" cy="13.5" r="2" fill="currentColor" />
        </>
      );
    case 'extra_life':
      return (
        <>
          <circle cx="12" cy="12" r="7.5" {...STROKE_PROPS} />
          <path d="M12 8v8M8 12h8" {...STROKE_PROPS} />
        </>
      );
    case 'phonon_rebound':
      return (
        <>
          <path d="M5 18l5-10 4 6 5-9" {...STROKE_PROPS} />
          <path d="M4 19h16" {...STROKE_PROPS} strokeOpacity="0.45" />
        </>
      );
    case 'tachyon_dive':
      return (
        <>
          <path d="M12 4v13" {...STROKE_PROPS} />
          <path d="M7.5 12.5L12 17l4.5-4.5" {...STROKE_PROPS} />
          <path d="M6 20h12" {...STROKE_PROPS} />
        </>
      );
    case 'tachyon_overdrive':
      return (
        <>
          <path d="M4 8l6 4-6 4" {...STROKE_PROPS} />
          <path d="M11 8l6 4-6 4" {...STROKE_PROPS} />
          <path d="M19.5 6.5v7.5" {...STROKE_PROPS} />
          <circle cx="19.5" cy="17.5" r="1.2" fill="currentColor" />
        </>
      );
    case 'antimatter_surge':
      return (
        <>
          <circle cx="12" cy="12" r="6" {...STROKE_PROPS} />
          <path d="M5 5l14 14" {...STROKE_PROPS} />
          <path d="M19 5l-4 4" {...STROKE_PROPS} />
        </>
      );
    case 'singularity_core':
      return (
        <>
          <circle cx="12" cy="12" r="3" fill="currentColor" />
          <ellipse
            cx="12"
            cy="12"
            rx="8.5"
            ry="3.5"
            transform="rotate(-24 12 12)"
            {...STROKE_PROPS}
          />
          <ellipse
            cx="12"
            cy="12"
            rx="8.5"
            ry="3.5"
            transform="rotate(24 12 12)"
            {...STROKE_PROPS}
            strokeOpacity="0.55"
          />
        </>
      );
    case 'relativistic_overclock':
      return (
        <>
          <circle cx="12" cy="12" r="7.5" {...STROKE_PROPS} strokeDasharray="3 2" />
          <path d="M12 7v5l3 3" {...STROKE_PROPS} />
          <path d="M4 12h2M18 12h2" {...STROKE_PROPS} />
        </>
      );
    case 'synergy':
      return (
        <>
          <path
            d="M12 3.5l2.4 5.6 5.6 2.9-5.6 2.9L12 20.5l-2.4-5.6L4 12l5.6-2.9L12 3.5z"
            {...STROKE_PROPS}
          />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
        </>
      );
    default:
      return (
        <>
          <polygon points="12,4 20,12 12,20 4,12" {...STROKE_PROPS} />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
        </>
      );
  }
}

/**
 * Matching Canvas 2D vector renderer for lithograph cards (AcceleratorCardGenerator).
 * Keeps zero ASCII brackets on exported PNG cards.
 */
export function drawMutationGlyphCanvas(
  ctx: CanvasRenderingContext2D,
  id: string,
  cx: number,
  cy: number,
  size: number,
  color = '#1F2733'
): void {
  const s = size / 24;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const beginStroke = () => ctx.beginPath();

  switch (id) {
    case 'hyper_spin':
    case 'tachyon_overdrive':
      beginStroke();
      ctx.moveTo(5, 7);
      ctx.lineTo(10, 12);
      ctx.lineTo(5, 17);
      ctx.moveTo(12, 7);
      ctx.lineTo(17, 12);
      ctx.lineTo(12, 17);
      ctx.stroke();
      beginStroke();
      ctx.arc(19.5, 12, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'broglie_wake':
      beginStroke();
      ctx.moveTo(4, 16);
      ctx.bezierCurveTo(6.5, 12, 9.5, 20, 12, 16);
      ctx.bezierCurveTo(14.5, 12, 17.5, 20, 20, 16);
      ctx.moveTo(5, 10);
      ctx.lineTo(19, 10);
      ctx.stroke();
      break;
    case 'phase_dash':
    case 'double_quantum':
      beginStroke();
      ctx.arc(8.5, 12, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      beginStroke();
      ctx.arc(15.5, 12, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'relative_gravity':
      beginStroke();
      ctx.moveTo(12, 19);
      ctx.lineTo(12, 6);
      ctx.moveTo(8, 10);
      ctx.lineTo(12, 6);
      ctx.lineTo(16, 10);
      ctx.moveTo(5, 19);
      ctx.lineTo(19, 19);
      ctx.stroke();
      break;
    case 'infinite_tunnel':
      beginStroke();
      ctx.moveTo(9, 5);
      ctx.lineTo(9, 19);
      ctx.moveTo(15, 5);
      ctx.lineTo(15, 19);
      ctx.moveTo(4, 12);
      ctx.lineTo(20, 12);
      ctx.stroke();
      break;
    case 'reflex_dilation':
    case 'relativistic_overclock':
      beginStroke();
      ctx.arc(12, 12, 7.2, 0, Math.PI * 2);
      ctx.moveTo(12, 7.5);
      ctx.lineTo(12, 12);
      ctx.lineTo(15.5, 14);
      ctx.stroke();
      break;
    case 'quantum_shield':
      beginStroke();
      ctx.moveTo(12, 3.5);
      ctx.lineTo(19, 6.3);
      ctx.lineTo(19, 11.7);
      ctx.quadraticCurveTo(19, 17, 12, 20.5);
      ctx.quadraticCurveTo(5, 17, 5, 11.7);
      ctx.lineTo(5, 6.3);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'singularity_core':
      beginStroke();
      ctx.arc(12, 12, 3, 0, Math.PI * 2);
      ctx.fill();
      beginStroke();
      ctx.ellipse(12, 12, 8.5, 3.5, -0.42, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'synergy':
      beginStroke();
      ctx.moveTo(12, 3.5);
      ctx.lineTo(14.4, 9.1);
      ctx.lineTo(20, 12);
      ctx.lineTo(14.4, 14.9);
      ctx.lineTo(12, 20.5);
      ctx.lineTo(9.6, 14.9);
      ctx.lineTo(4, 12);
      ctx.lineTo(9.6, 9.1);
      ctx.closePath();
      ctx.stroke();
      beginStroke();
      ctx.arc(12, 12, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      beginStroke();
      ctx.moveTo(12, 4);
      ctx.lineTo(20, 12);
      ctx.lineTo(12, 20);
      ctx.lineTo(4, 12);
      ctx.closePath();
      ctx.stroke();
      beginStroke();
      ctx.arc(12, 12, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  ctx.restore();
}

export default MutationGlyph;
