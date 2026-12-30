import type React from 'react';
import type { LevelDiagramKind } from '../store/hudBridge';

export interface ThumbDeckDiagramProps {
  kind: LevelDiagramKind;
  className?: string;
}

/**
 * 26 crisp architectural drafting SVGs (alabaster / slate / brass / cyan / plum)
 * matching every mechanic across the 118-level campaign.
 */
export const ThumbDeckDiagram: React.FC<ThumbDeckDiagramProps> = ({ kind, className }) => {
  return (
    <svg className={className} viewBox="0 0 180 56" aria-hidden="true" focusable="false">
      <line x1="12" y1="48" x2="168" y2="48" stroke="rgba(47, 58, 77, 0.14)" strokeWidth="1" />

      {kind === 'chimney' && (
        <>
          <rect x="64" y="6" width="8" height="42" rx="1" fill="rgba(47, 58, 77, 0.34)" />
          <rect x="108" y="6" width="8" height="42" rx="1" fill="rgba(47, 58, 77, 0.34)" />
          <rect x="52" y="44" width="76" height="4" rx="1" fill="rgba(47, 58, 77, 0.22)" />
          <path
            d="M72 42 L106 32 L74 22 L106 12"
            fill="none"
            stroke="rgba(184, 150, 82, 0.78)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="72" cy="42" r="2.8" fill="rgba(47, 58, 77, 0.65)" />
          <circle cx="106" cy="32" r="2" fill="rgba(184, 150, 82, 0.85)" />
          <circle cx="74" cy="22" r="2" fill="rgba(184, 150, 82, 0.85)" />
          <circle
            cx="108"
            cy="8"
            r="3.8"
            fill="none"
            stroke="rgba(36, 142, 163, 0.85)"
            strokeWidth="1.4"
          />
        </>
      )}

      {kind === 'clone_gate' && (
        <>
          <rect x="18" y="41" width="144" height="5" rx="1" fill="rgba(47, 58, 77, 0.2)" />
          <rect x="34" y="38" width="24" height="3" rx="1" fill="rgba(36, 142, 163, 0.72)" />
          <circle
            cx="46"
            cy="32"
            r="4.2"
            fill="rgba(246, 243, 236, 0.95)"
            stroke="rgba(47, 58, 77, 0.7)"
            strokeWidth="1.3"
          />
          <path
            d="M46 41 L46 46 L112 46 L112 24"
            fill="none"
            stroke="rgba(184, 150, 82, 0.68)"
            strokeWidth="1.2"
            strokeDasharray="2.5 2.5"
          />
          <rect
            x="109"
            y="10"
            width="6"
            height="18"
            rx="1"
            fill="none"
            stroke="rgba(184, 150, 82, 0.75)"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
          <path
            d="M78 33 L106 33 Q122 33 138 30"
            fill="none"
            stroke="rgba(36, 142, 163, 0.65)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx="78" cy="33" r="4.2" fill="rgba(47, 58, 77, 0.8)" />
          <circle
            cx="144"
            cy="28"
            r="4.5"
            fill="none"
            stroke="rgba(36, 142, 163, 0.88)"
            strokeWidth="1.5"
          />
        </>
      )}

      {kind === 'fusion' && (
        <>
          <circle cx="44" cy="28" r="4.5" fill="rgba(47, 58, 77, 0.58)" />
          <circle cx="136" cy="28" r="4.5" fill="rgba(36, 142, 163, 0.72)" />
          <path
            d="M50 28 L79 28 M130 28 L101 28"
            fill="none"
            stroke="rgba(184, 150, 82, 0.72)"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <circle
            cx="90"
            cy="28"
            r="9"
            fill="rgba(217, 161, 59, 0.22)"
            stroke="rgba(217, 161, 59, 0.85)"
            strokeWidth="1.4"
          />
          <circle cx="90" cy="28" r="4.2" fill="rgba(217, 161, 59, 0.9)" />
        </>
      )}

      {kind === 'bumper' && (
        <>
          <line
            x1="20"
            y1="42"
            x2="68"
            y2="34"
            stroke="rgba(47, 58, 77, 0.28)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <circle
            cx="78"
            cy="32"
            r="11"
            fill="rgba(246, 243, 236, 0.8)"
            stroke="rgba(184, 150, 82, 0.85)"
            strokeWidth="1.4"
          />
          <circle
            cx="78"
            cy="32"
            r="7.5"
            fill="none"
            stroke="rgba(184, 150, 82, 0.45)"
            strokeWidth="0.9"
          />
          <path
            d="M74 36 L83 27 M78 27 L83 27 L83 32"
            fill="none"
            stroke="rgba(47, 58, 77, 0.72)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M89 24 Q122 6 154 22"
            fill="none"
            stroke="rgba(184, 150, 82, 0.55)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <rect x="136" y="24" width="30" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
        </>
      )}

      {kind === 'gravity_well' && (
        <>
          <circle
            cx="90"
            cy="27"
            r="21"
            fill="none"
            stroke="rgba(47, 58, 77, 0.14)"
            strokeWidth="1"
          />
          <circle
            cx="90"
            cy="27"
            r="14"
            fill="none"
            stroke="rgba(184, 150, 82, 0.45)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <circle
            cx="90"
            cy="27"
            r="7"
            fill="rgba(47, 58, 77, 0.16)"
            stroke="rgba(47, 58, 77, 0.55)"
            strokeWidth="1.2"
          />
          <circle cx="90" cy="27" r="2.6" fill="rgba(47, 58, 77, 0.8)" />
          <path
            d="M22 38 Q56 40 76 16 Q96 -2 122 18 Q138 30 156 16"
            fill="none"
            stroke="rgba(36, 142, 163, 0.74)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <circle cx="26" cy="38" r="3" fill="rgba(47, 58, 77, 0.65)" />
          <circle
            cx="156"
            cy="16"
            r="3.8"
            fill="none"
            stroke="rgba(217, 161, 59, 0.85)"
            strokeWidth="1.4"
          />
        </>
      )}

      {kind === 'local_gravity' && (
        <>
          <rect
            x="60"
            y="8"
            width="60"
            height="36"
            rx="4"
            fill="rgba(36, 142, 163, 0.08)"
            stroke="rgba(36, 142, 163, 0.35)"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <path
            d="M78 36 L78 16 M74 20 L78 16 L82 20 M102 36 L102 16 M98 20 L102 16 L106 20"
            fill="none"
            stroke="rgba(36, 142, 163, 0.68)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 38 Q56 38 74 20 Q92 10 116 18 L156 18"
            fill="none"
            stroke="rgba(184, 150, 82, 0.7)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx="24" cy="38" r="3.2" fill="rgba(47, 58, 77, 0.6)" />
        </>
      )}

      {kind === 'wormhole' && (
        <>
          <ellipse
            cx="42"
            cy="28"
            rx="7"
            ry="13"
            fill="rgba(36, 142, 163, 0.16)"
            stroke="rgba(36, 142, 163, 0.78)"
            strokeWidth="1.4"
          />
          <ellipse
            cx="138"
            cy="28"
            rx="7"
            ry="13"
            fill="rgba(217, 161, 59, 0.18)"
            stroke="rgba(184, 150, 82, 0.85)"
            strokeWidth="1.4"
          />
          <path
            d="M16 30 L38 30 M142 26 L164 26"
            fill="none"
            stroke="rgba(47, 58, 77, 0.52)"
            strokeWidth="1.4"
            strokeDasharray="2.5 2.5"
          />
          <path
            d="M49 22 Q90 6 131 22"
            fill="none"
            stroke="rgba(184, 150, 82, 0.52)"
            strokeWidth="1.1"
            strokeDasharray="2 3"
          />
          <circle cx="26" cy="30" r="3.2" fill="rgba(47, 58, 77, 0.65)" />
        </>
      )}

      {kind === 'time_loop' && (
        <>
          <circle
            cx="90"
            cy="26"
            r="16"
            fill="none"
            stroke="rgba(184, 150, 82, 0.68)"
            strokeWidth="1.3"
          />
          <path
            d="M78 15 L74 14 L76 19"
            fill="none"
            stroke="rgba(184, 150, 82, 0.88)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M90 26 L90 17 M90 26 L97 29"
            fill="none"
            stroke="rgba(47, 58, 77, 0.72)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="90" cy="26" r="2.2" fill="rgba(47, 58, 77, 0.75)" />
          <circle
            cx="54"
            cy="28"
            r="4"
            fill="none"
            stroke="rgba(36, 142, 163, 0.58)"
            strokeWidth="1.2"
            strokeDasharray="2 1.8"
          />
          <circle cx="126" cy="28" r="4" fill="rgba(47, 58, 77, 0.65)" />
        </>
      )}

      {kind === 'cosmic_clone' && (
        <>
          <path
            d="M22 36 Q56 12 90 26 T156 18"
            fill="none"
            stroke="rgba(126, 78, 136, 0.42)"
            strokeWidth="1.3"
            strokeDasharray="3 2.5"
          />
          <circle
            cx="56"
            cy="22"
            r="4.5"
            fill="rgba(126, 78, 136, 0.24)"
            stroke="rgba(126, 78, 136, 0.78)"
            strokeWidth="1.3"
          />
          <circle cx="112" cy="24" r="4.5" fill="rgba(47, 58, 77, 0.8)" />
          <path
            d="M62 22 L106 24"
            fill="none"
            stroke="rgba(184, 150, 82, 0.58)"
            strokeWidth="1.1"
            strokeDasharray="2 2.5"
          />
        </>
      )}

      {kind === 'rhythm_laser' && (
        <>
          <rect x="20" y="39" width="140" height="4" rx="1" fill="rgba(47, 58, 77, 0.2)" />
          <line x1="64" y1="8" x2="64" y2="39" stroke="rgba(201, 75, 50, 0.68)" strokeWidth="2" />
          <line
            x1="116"
            y1="8"
            x2="116"
            y2="39"
            stroke="rgba(201, 75, 50, 0.35)"
            strokeWidth="1.3"
            strokeDasharray="3 3"
          />
          <circle cx="64" cy="8" r="2.6" fill="rgba(47, 58, 77, 0.65)" />
          <circle cx="116" cy="8" r="2.6" fill="rgba(47, 58, 77, 0.45)" />
          <path
            d="M32 34 L56 34 Q90 34 116 34 L148 34"
            fill="none"
            stroke="rgba(36, 142, 163, 0.62)"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <circle cx="38" cy="34" r="3.4" fill="rgba(47, 58, 77, 0.7)" />
          <path
            d="M82 14 L86 14 L88 9 L91 19 L93 14 L98 14"
            fill="none"
            stroke="rgba(184, 150, 82, 0.8)"
            strokeWidth="1.2"
          />
        </>
      )}

      {kind === 'collapse' && (
        <>
          <rect x="24" y="10" width="132" height="5" rx="1" fill="rgba(201, 75, 50, 0.42)" />
          <path
            d="M52 17 L52 26 M48 22 L52 26 L56 22 M90 17 L90 29 M86 25 L90 29 L94 25 M128 17 L128 26 M124 22 L128 26 L132 22"
            fill="none"
            stroke="rgba(201, 75, 50, 0.6)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M32 41 L148 41"
            fill="none"
            stroke="rgba(47, 58, 77, 0.55)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <circle cx="64" cy="40" r="3.6" fill="rgba(47, 58, 77, 0.76)" />
          <circle
            cx="150"
            cy="39"
            r="4.2"
            fill="none"
            stroke="rgba(36, 142, 163, 0.85)"
            strokeWidth="1.4"
          />
        </>
      )}

      {kind === 'screen_wrap' && (
        <>
          <line
            x1="22"
            y1="8"
            x2="22"
            y2="46"
            stroke="rgba(36, 142, 163, 0.5)"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <line
            x1="158"
            y1="8"
            x2="158"
            y2="46"
            stroke="rgba(36, 142, 163, 0.5)"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <path
            d="M126 28 L156 28 M24 28 L64 28"
            fill="none"
            stroke="rgba(184, 150, 82, 0.75)"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <path
            d="M150 24 L156 28 L150 32 M58 24 L64 28 L58 32"
            fill="none"
            stroke="rgba(184, 150, 82, 0.88)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="118"
            cy="28"
            r="3.8"
            fill="none"
            stroke="rgba(47, 58, 77, 0.45)"
            strokeWidth="1.2"
            strokeDasharray="2 1.8"
          />
          <circle cx="72" cy="28" r="3.8" fill="rgba(47, 58, 77, 0.75)" />
        </>
      )}

      {kind === 'pauli' && (
        <>
          <circle
            cx="90"
            cy="27"
            r="16"
            fill="rgba(217, 161, 59, 0.14)"
            stroke="rgba(184, 150, 82, 0.78)"
            strokeWidth="1.3"
          />
          <path
            d="M74 27 L52 27 M57 23 L52 27 L57 31 M106 27 L128 27 M123 23 L128 27 L123 31"
            fill="none"
            stroke="rgba(47, 58, 77, 0.7)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="27" r="4" fill="rgba(47, 58, 77, 0.72)" />
        </>
      )}

      {kind === 'broglie' && (
        <>
          <path
            d="M20 34 Q36 22 52 34 T84 34 T116 34 T148 34"
            fill="none"
            stroke="rgba(36, 142, 163, 0.55)"
            strokeWidth="1.4"
          />
          <rect x="64" y="29" width="52" height="6" rx="1.5" fill="rgba(36, 142, 163, 0.45)" />
          <circle cx="90" cy="21" r="3.8" fill="rgba(47, 58, 77, 0.74)" />
          <path
            d="M44 26 Q66 12 86 21"
            fill="none"
            stroke="rgba(184, 150, 82, 0.68)"
            strokeWidth="1.3"
            strokeDasharray="3 2"
          />
        </>
      )}

      {kind === 'phase_spikes' && (
        <>
          <rect x="20" y="38" width="140" height="5" rx="1" fill="rgba(47, 58, 77, 0.2)" />
          <polygon
            points="58,38 66,24 74,38"
            fill="rgba(36, 142, 163, 0.42)"
            stroke="rgba(36, 142, 163, 0.8)"
            strokeWidth="1"
          />
          <polygon
            points="104,38 112,24 120,38"
            fill="none"
            stroke="rgba(126, 78, 136, 0.65)"
            strokeWidth="1.2"
            strokeDasharray="2.5 2"
          />
          <path
            d="M36 33 Q66 10 96 30 L138 30"
            fill="none"
            stroke="rgba(184, 150, 82, 0.7)"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <circle cx="112" cy="31" r="3.4" fill="rgba(47, 58, 77, 0.74)" />
        </>
      )}

      {kind === 'phase' && (
        <>
          <rect x="18" y="34" width="48" height="6" rx="1" fill="rgba(36, 142, 163, 0.48)" />
          <rect
            x="114"
            y="34"
            width="48"
            height="6"
            rx="1"
            fill="none"
            stroke="rgba(126, 78, 136, 0.58)"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />
          <path
            d="M44 30 Q90 8 136 30"
            fill="none"
            stroke="rgba(47, 58, 77, 0.4)"
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          <circle cx="90" cy="18" r="4.5" fill="rgba(217, 161, 59, 0.72)" />
        </>
      )}

      {kind === 'time_dilation' && (
        <>
          <path
            d="M24 28 L52 28 M62 28 L82 28 M92 28 L106 28 M116 28 L126 28 M136 28 L142 28"
            fill="none"
            stroke="rgba(36, 142, 163, 0.65)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="90"
            cy="28"
            r="16"
            fill="rgba(36, 142, 163, 0.08)"
            stroke="rgba(36, 142, 163, 0.45)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <circle cx="90" cy="28" r="3.8" fill="rgba(47, 58, 77, 0.72)" />
          <circle
            cx="154"
            cy="28"
            r="4"
            fill="none"
            stroke="rgba(184, 150, 82, 0.85)"
            strokeWidth="1.4"
          />
        </>
      )}

      {kind === 'liquid' && (
        <>
          <path
            d="M24 32 Q42 26 60 32 T96 32 T132 32 T156 32 L156 44 L24 44 Z"
            fill="rgba(36, 142, 163, 0.18)"
            stroke="rgba(36, 142, 163, 0.65)"
            strokeWidth="1.3"
          />
          <path
            d="M42 26 Q72 40 94 26 Q114 14 142 22"
            fill="none"
            stroke="rgba(184, 150, 82, 0.74)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx="94" cy="26" r="3.6" fill="rgba(47, 58, 77, 0.72)" />
        </>
      )}

      {kind === 'plasma' && (
        <>
          <rect x="48" y="38" width="44" height="5" rx="1.5" fill="rgba(217, 161, 59, 0.72)" />
          <path
            d="M22 22 Q44 36 70 36 Q98 6 144 18"
            fill="none"
            stroke="rgba(184, 150, 82, 0.74)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <rect x="128" y="20" width="32" height="5" rx="1" fill="rgba(47, 58, 77, 0.28)" />
          <circle cx="70" cy="33" r="3.4" fill="rgba(47, 58, 77, 0.74)" />
        </>
      )}

      {kind === 'gas' && (
        <>
          <path
            d="M66 44 Q60 32 68 20 Q72 14 66 8 M88 44 Q94 30 86 18 Q82 12 88 8 M110 44 Q104 32 112 20 Q116 14 110 8"
            fill="none"
            stroke="rgba(36, 142, 163, 0.56)"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="88" cy="24" r="3.8" fill="rgba(47, 58, 77, 0.65)" />
          <rect x="130" y="16" width="30" height="5" rx="1" fill="rgba(47, 58, 77, 0.26)" />
        </>
      )}

      {kind === 'moving' && (
        <>
          <path
            d="M52 34 L128 34"
            fill="none"
            stroke="rgba(184, 150, 82, 0.45)"
            strokeWidth="1.1"
            strokeDasharray="2 2.5"
          />
          <rect x="64" y="31" width="44" height="6" rx="1" fill="rgba(47, 58, 77, 0.42)" />
          <path
            d="M56 30 L50 34 L56 38 M124 30 L130 34 L124 38"
            fill="none"
            stroke="rgba(184, 150, 82, 0.8)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="86" cy="25" r="3.6" fill="rgba(47, 58, 77, 0.72)" />
        </>
      )}

      {kind === 'tunnel' && (
        <>
          <rect
            x="80"
            y="10"
            width="16"
            height="36"
            rx="1"
            fill="rgba(47, 58, 77, 0.16)"
            stroke="rgba(47, 58, 77, 0.35)"
            strokeWidth="1.2"
          />
          <path
            d="M20 28 Q50 18 80 28 L96 28 Q126 38 156 28"
            fill="none"
            stroke="rgba(36, 142, 163, 0.6)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <circle cx="52" cy="24" r="3.5" fill="rgba(47, 58, 77, 0.55)" />
          <circle
            cx="152"
            cy="28"
            r="4.5"
            fill="none"
            stroke="rgba(217, 161, 59, 0.8)"
            strokeWidth="1.4"
          />
        </>
      )}

      {kind === 'cryo' && (
        <>
          <polygon
            points="18,18 98,38 98,44 18,24"
            fill="rgba(82, 196, 214, 0.36)"
            stroke="rgba(36, 142, 163, 0.7)"
            strokeWidth="1.1"
          />
          <path
            d="M28 16 L84 30 Q120 34 152 18"
            fill="none"
            stroke="rgba(36, 142, 163, 0.72)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <circle cx="34" cy="15" r="3.4" fill="rgba(47, 58, 77, 0.62)" />
          <rect x="134" y="22" width="28" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
        </>
      )}

      {kind === 'decay' && (
        <>
          <rect x="20" y="34" width="34" height="5" rx="1" fill="rgba(47, 58, 77, 0.42)" />
          <rect
            x="72"
            y="29"
            width="34"
            height="5"
            rx="1"
            fill="rgba(184, 150, 82, 0.28)"
            stroke="rgba(184, 150, 82, 0.7)"
            strokeWidth="1.1"
            strokeDasharray="3 2"
          />
          <rect
            x="124"
            y="24"
            width="34"
            height="5"
            rx="1"
            fill="none"
            stroke="rgba(47, 58, 77, 0.28)"
            strokeWidth="1.1"
            strokeDasharray="2 3"
          />
          <path
            d="M36 30 Q62 12 88 24 T140 18"
            fill="none"
            stroke="rgba(184, 150, 82, 0.62)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx="36" cy="28" r="3.2" fill="rgba(47, 58, 77, 0.58)" />
        </>
      )}

      {kind === 'entanglement' && (
        <>
          <path
            d="M22 28 C52 8, 78 48, 108 28 C132 12, 150 38, 160 28"
            fill="none"
            stroke="rgba(36, 142, 163, 0.5)"
            strokeWidth="1.3"
          />
          <path
            d="M22 28 C52 48, 78 8, 108 28 C132 44, 150 18, 160 28"
            fill="none"
            stroke="rgba(184, 150, 82, 0.55)"
            strokeWidth="1.3"
            strokeDasharray="3 2"
          />
          <circle cx="90" cy="28" r="4" fill="rgba(47, 58, 77, 0.45)" />
        </>
      )}

      {kind === 'momentum' && (
        <>
          <rect x="18" y="38" width="42" height="5" rx="1" fill="rgba(47, 58, 77, 0.28)" />
          <rect x="74" y="29" width="42" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
          <rect x="130" y="20" width="34" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
          <path
            d="M36 34 Q60 12 88 26 T146 16"
            fill="none"
            stroke="rgba(184, 150, 82, 0.62)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx="36" cy="33" r="3.5" fill="rgba(47, 58, 77, 0.58)" />
          <circle
            cx="147"
            cy="14"
            r="4"
            fill="none"
            stroke="rgba(36, 142, 163, 0.75)"
            strokeWidth="1.4"
          />
        </>
      )}
    </svg>
  );
};
