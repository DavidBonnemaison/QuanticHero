// QuantumHero Spectroscopy Database
// Complete physical and spectroscopic database of all 118 elements of the Periodic Table

export type PeriodicBlock = 's' | 'p' | 'd' | 'f';

export interface PeriodicPosition {
  group: number; // 1..18 (Lanthanides 57-71 & Actinides 89-103 have IUPAC group 3)
  period: number; // 1..7
  block: PeriodicBlock; // 's' | 'p' | 'd' | 'f'
  gridRow: number; // 1..7 for main grid, 9 for Lanthanides (57-71), 10 for Actinides (89-103)
  gridColumn: number; // 1..18 (4..18 for Lanthanides/Actinides)
  isLanthanide: boolean;
  isActinide: boolean;
}

/**
 * Computes the exact IUPAC periodic table position (group, period, block)
 * and CSS grid placement (18 columns × 10 rows, with Lanthanides on row 9
 * and Actinides on row 10) for atomic number Z (1..118).
 */
export function getPeriodicPosition(z: number): PeriodicPosition {
  const clampedZ = Math.max(1, Math.min(118, Math.round(z)));

  // Period 1
  if (clampedZ === 1) {
    return {
      group: 1,
      period: 1,
      block: 's',
      gridRow: 1,
      gridColumn: 1,
      isLanthanide: false,
      isActinide: false
    };
  }
  if (clampedZ === 2) {
    return {
      group: 18,
      period: 1,
      block: 's',
      gridRow: 1,
      gridColumn: 18,
      isLanthanide: false,
      isActinide: false
    };
  }

  // Period 2 (Z = 3..10)
  if (clampedZ <= 10) {
    const isS = clampedZ <= 4;
    const col = isS ? clampedZ - 2 : clampedZ + 8;
    return {
      group: col,
      period: 2,
      block: isS ? 's' : 'p',
      gridRow: 2,
      gridColumn: col,
      isLanthanide: false,
      isActinide: false
    };
  }

  // Period 3 (Z = 11..18)
  if (clampedZ <= 18) {
    const isS = clampedZ <= 12;
    const col = isS ? clampedZ - 10 : clampedZ;
    return {
      group: col,
      period: 3,
      block: isS ? 's' : 'p',
      gridRow: 3,
      gridColumn: col,
      isLanthanide: false,
      isActinide: false
    };
  }

  // Period 4 (Z = 19..36)
  if (clampedZ <= 36) {
    const col = clampedZ - 18;
    const block: PeriodicBlock = col <= 2 ? 's' : col <= 12 ? 'd' : 'p';
    return {
      group: col,
      period: 4,
      block,
      gridRow: 4,
      gridColumn: col,
      isLanthanide: false,
      isActinide: false
    };
  }

  // Period 5 (Z = 37..54)
  if (clampedZ <= 54) {
    const col = clampedZ - 36;
    const block: PeriodicBlock = col <= 2 ? 's' : col <= 12 ? 'd' : 'p';
    return {
      group: col,
      period: 5,
      block,
      gridRow: 5,
      gridColumn: col,
      isLanthanide: false,
      isActinide: false
    };
  }

  // Period 6 (Z = 55..86)
  if (clampedZ <= 86) {
    if (clampedZ <= 56) {
      const col = clampedZ - 54;
      return {
        group: col,
        period: 6,
        block: 's',
        gridRow: 6,
        gridColumn: col,
        isLanthanide: false,
        isActinide: false
      };
    }
    if (clampedZ <= 71) {
      // Lanthanides (57..71): detached on gridRow 9, cols 4..18
      return {
        group: 3,
        period: 6,
        block: 'f',
        gridRow: 9,
        gridColumn: 4 + (clampedZ - 57),
        isLanthanide: true,
        isActinide: false
      };
    }
    const col = clampedZ - 68;
    const block: PeriodicBlock = col <= 12 ? 'd' : 'p';
    return {
      group: col,
      period: 6,
      block,
      gridRow: 6,
      gridColumn: col,
      isLanthanide: false,
      isActinide: false
    };
  }

  // Period 7 (Z = 87..118)
  if (clampedZ <= 88) {
    const col = clampedZ - 86;
    return {
      group: col,
      period: 7,
      block: 's',
      gridRow: 7,
      gridColumn: col,
      isLanthanide: false,
      isActinide: false
    };
  }
  if (clampedZ <= 103) {
    // Actinides (89..103): detached on gridRow 10, cols 4..18
    return {
      group: 3,
      period: 7,
      block: 'f',
      gridRow: 10,
      gridColumn: 4 + (clampedZ - 89),
      isLanthanide: false,
      isActinide: true
    };
  }
  const col = clampedZ - 100;
  const block: PeriodicBlock = col <= 12 ? 'd' : 'p';
  return {
    group: col,
    period: 7,
    block,
    gridRow: 7,
    gridColumn: col,
    isLanthanide: false,
    isActinide: false
  };
}

interface RawElementSpectroscopy {
  z: number;
  symbol: string;
  name: string; // Nom anglais de l'élément (Hydrogen, Helium, etc.)
  act: 1 | 2 | 3 | 4; // Acte cosmique (1: 1-6, 2: 7-26, 3: 27-82, 4: 83-118)
  hue: string; // Teinte sombre de fond cosmique
  antiHue: string; // Couleur éclatante néon / particules / contraste
  spectralLineNm?: number; // Raie d'émission optique dominante (en nm) si connue
  description: string; // Brève description scientifique de la signature optique
}

export interface ElementSpectroscopy extends RawElementSpectroscopy {
  group: number; // 1..18 (IUPAC)
  period: number; // 1..7
  block: PeriodicBlock; // 's' | 'p' | 'd' | 'f'
}

const RAW_SPECTROSCOPY_DATABASE: RawElementSpectroscopy[] = [
  {
    z: 1,
    symbol: 'H',
    name: 'Hydrogen',
    act: 1,
    hue: '#0a1128',
    antiHue: '#e63946',
    spectralLineNm: 656.3,
    description:
      'Prominent Balmer H-alpha red emission line at 656.3 nm illuminating interstellar nebulae.'
  },
  {
    z: 2,
    symbol: 'He',
    name: 'Helium',
    act: 1,
    hue: '#1c1900',
    antiHue: '#ffd166',
    spectralLineNm: 587.6,
    description:
      'Famous solar D3 yellow emission line at 587.6 nm first discovered in the solar chromosphere.'
  },
  {
    z: 3,
    symbol: 'Li',
    name: 'Lithium',
    act: 1,
    hue: '#20080e',
    antiHue: '#ff4d6d',
    spectralLineNm: 670.8,
    description:
      'Intense carmine-red atomic resonance doublet at 670.8 nm from alkali flame excitation.'
  },
  {
    z: 4,
    symbol: 'Be',
    name: 'Beryllium',
    act: 1,
    hue: '#0f1416',
    antiHue: '#70e000',
    description: 'Metallic emerald-green spark discharge signature from divalent beryllium ions.'
  },
  {
    z: 5,
    symbol: 'B',
    name: 'Boron',
    act: 1,
    hue: '#061a14',
    antiHue: '#38b000',
    description: 'Vivid green atomic flame emission from thermal suboxide transitions.'
  },
  {
    z: 6,
    symbol: 'C',
    name: 'Carbon',
    act: 1,
    hue: '#111116',
    antiHue: '#00f5d4',
    description: 'Graphite continuum absorption with diamond-sharp optical Swan band transitions.'
  },
  {
    z: 7,
    symbol: 'N',
    name: 'Nitrogen',
    act: 2,
    hue: '#0b132b',
    antiHue: '#48cae4',
    description:
      'Deep midnight-blue auroral Vegard-Kaplan band emissions from ionized atmospheric nitrogen.'
  },
  {
    z: 8,
    symbol: 'O',
    name: 'Oxygen',
    act: 2,
    hue: '#032b1a',
    antiHue: '#52b788',
    spectralLineNm: 557.7,
    description:
      'Forbidden auroral green emission line at 557.7 nm produced by excited metastable atomic oxygen.'
  },
  {
    z: 9,
    symbol: 'F',
    name: 'Fluorine',
    act: 2,
    hue: '#261a00',
    antiHue: '#fee440',
    description: 'Piercing halogen amber-yellow gas discharge lines in the near-optical spectrum.'
  },
  {
    z: 10,
    symbol: 'Ne',
    name: 'Neon',
    act: 2,
    hue: '#2b0b00',
    antiHue: '#ff5400',
    spectralLineNm: 585.2,
    description:
      'Iconic fiery red-orange high-voltage glow discharge spectrum with intense lines near 585-640 nm.'
  },
  {
    z: 11,
    symbol: 'Na',
    name: 'Sodium',
    act: 2,
    hue: '#231700',
    antiHue: '#ffbe0b',
    spectralLineNm: 589,
    description: 'Brilliant yellow sodium D doublet resonance lines at 589.0 nm and 589.6 nm.'
  },
  {
    z: 12,
    symbol: 'Mg',
    name: 'Magnesium',
    act: 2,
    hue: '#0e141a',
    antiHue: '#90e0ef',
    spectralLineNm: 518.4,
    description: 'Dazzling silver-white pyrotechnic emission with prominent green triplet b-lines.'
  },
  {
    z: 13,
    symbol: 'Al',
    name: 'Aluminium',
    act: 2,
    hue: '#101728',
    antiHue: '#93c5fd',
    spectralLineNm: 396.2,
    description: 'Near-ultraviolet doublet resonance lines reflecting a bright silvery luster.'
  },
  {
    z: 14,
    symbol: 'Si',
    name: 'Silicon',
    act: 2,
    hue: '#0c1b2a',
    antiHue: '#38bdf8',
    description: 'Semiconductor crystalline optical bandgap reflectance with violet plasma glow.'
  },
  {
    z: 15,
    symbol: 'P',
    name: 'Phosphorus',
    act: 2,
    hue: '#240816',
    antiHue: '#f43f5e',
    spectralLineNm: 525,
    description:
      'Eerie chemiluminescent green-white glow and deep crimson molecular band signatures.'
  },
  {
    z: 16,
    symbol: 'S',
    name: 'Sulfur',
    act: 2,
    hue: '#1e1c05',
    antiHue: '#facc15',
    description: 'Brimstone yellow flame emission with distinct blue-violet molecular dimer bands.'
  },
  {
    z: 17,
    symbol: 'Cl',
    name: 'Chlorine',
    act: 2,
    hue: '#072418',
    antiHue: '#4ade80',
    description:
      'Pale yellow-green diatomic halogen absorption continuum and ionic green spark lines.'
  },
  {
    z: 18,
    symbol: 'Ar',
    name: 'Argon',
    act: 2,
    hue: '#140a28',
    antiHue: '#c084fc',
    spectralLineNm: 811.5,
    description:
      'Deep lilac-violet and sky-blue glow discharge dominated by intense near-infrared lines.'
  },
  {
    z: 19,
    symbol: 'K',
    name: 'Potassium',
    act: 2,
    hue: '#1b0d2e',
    antiHue: '#e879f9',
    spectralLineNm: 766.5,
    description: 'Characteristic lilac-violet flame emission doublet at 766.5 nm and 769.9 nm.'
  },
  {
    z: 20,
    symbol: 'Ca',
    name: 'Calcium',
    act: 2,
    hue: '#1e1005',
    antiHue: '#fb923c',
    spectralLineNm: 422.7,
    description: 'Brick-red flame color with historic solar Fraunhofer H and K lines in violet.'
  },
  {
    z: 21,
    symbol: 'Sc',
    name: 'Scandium',
    act: 2,
    hue: '#0d1824',
    antiHue: '#67e8f9',
    description:
      'High-intensity halide arc discharge with vibrant multi-wavelength blue-green lines.'
  },
  {
    z: 22,
    symbol: 'Ti',
    name: 'Titanium',
    act: 2,
    hue: '#121929',
    antiHue: '#a5f3fc',
    description:
      'Dense forest of spark lines across blue-violet indicative of refractory aerospace alloys.'
  },
  {
    z: 23,
    symbol: 'V',
    name: 'Vanadium',
    act: 2,
    hue: '#081c1c',
    antiHue: '#2dd4bf',
    description:
      'Multichromatic oxidation states yielding radiant turquoise and emerald emission spectra.'
  },
  {
    z: 24,
    symbol: 'Cr',
    name: 'Chromium',
    act: 2,
    hue: '#1c0915',
    antiHue: '#fb7185',
    spectralLineNm: 694.3,
    description:
      'Deep ruby laser fluorescence line at 694.3 nm and brilliant blue-violet atomic triplets.'
  },
  {
    z: 25,
    symbol: 'Mn',
    name: 'Manganese',
    act: 2,
    hue: '#1c0f2a',
    antiHue: '#e879f9',
    spectralLineNm: 403.1,
    description:
      'Characteristic violet atomic triplet lines and radiant permanganate absorption bands.'
  },
  {
    z: 26,
    symbol: 'Fe',
    name: 'Iron',
    act: 2,
    hue: '#1a1110',
    antiHue: '#e63946',
    spectralLineNm: 527,
    description:
      'Stellar core nucleosynthesis peak with thousands of ember-red and Fraunhofer absorption lines.'
  },
  {
    z: 27,
    symbol: 'Co',
    name: 'Cobalt',
    act: 3,
    hue: '#06132a',
    antiHue: '#3b82f6',
    description:
      'Vibrant cobalt-blue chromatic luminescence and sharp blue-violet atomic multiplets.'
  },
  {
    z: 28,
    symbol: 'Ni',
    name: 'Nickel',
    act: 3,
    hue: '#081c15',
    antiHue: '#34d399',
    description: 'Supernova Ni-56 decay cascade and deep emerald-green spark lines.'
  },
  {
    z: 29,
    symbol: 'Cu',
    name: 'Copper',
    act: 3,
    hue: '#041f19',
    antiHue: '#22c55e',
    spectralLineNm: 510.5,
    description:
      'Vivid green-turquoise flame test emission with green copper-vapor laser transitions at 510.5 nm.'
  },
  {
    z: 30,
    symbol: 'Zn',
    name: 'Zinc',
    act: 3,
    hue: '#0c1626',
    antiHue: '#60a5fa',
    spectralLineNm: 481.1,
    description: 'Electric bluish-green atomic spark lines at 468.0 nm, 472.2 nm, and 481.1 nm.'
  },
  {
    z: 31,
    symbol: 'Ga',
    name: 'Gallium',
    act: 3,
    hue: '#140d2b',
    antiHue: '#a78bfa',
    spectralLineNm: 417.2,
    description: 'Deep violet resonance doublet lines at 403.3 nm and 417.2 nm.'
  },
  {
    z: 32,
    symbol: 'Ge',
    name: 'Germanium',
    act: 3,
    hue: '#0a1d28',
    antiHue: '#22d3ee',
    description:
      'Semiconducting crystal infrared transmittance with sharp ultraviolet-blue spark lines.'
  },
  {
    z: 33,
    symbol: 'As',
    name: 'Arsenic',
    act: 3,
    hue: '#1c1f0d',
    antiHue: '#a3e635',
    description: 'Pale ghost-blue/lime arsenic vapor luminescence with ultraviolet atomic lines.'
  },
  {
    z: 34,
    symbol: 'Se',
    name: 'Selenium',
    act: 3,
    hue: '#24081c',
    antiHue: '#f472b6',
    description: 'Azure flame emission and photoconductive deep red optical band absorption.'
  },
  {
    z: 35,
    symbol: 'Br',
    name: 'Bromine',
    act: 3,
    hue: '#240909',
    antiHue: '#f87171',
    description:
      'Fuming reddish-brown diatomic molecular absorption with sharp red-orange discharge lines.'
  },
  {
    z: 36,
    symbol: 'Kr',
    name: 'Krypton',
    act: 3,
    hue: '#150f2b',
    antiHue: '#818cf8',
    spectralLineNm: 557,
    description:
      'Brilliant whitish-green and violet glow discharge, historic standard of the optical meter.'
  },
  {
    z: 37,
    symbol: 'Rb',
    name: 'Rubidium',
    act: 3,
    hue: '#260618',
    antiHue: '#e11d48',
    spectralLineNm: 780,
    description:
      'Rich dark-red alkali spectral lines discovered spectroscopically by Bunsen and Kirchhoff.'
  },
  {
    z: 38,
    symbol: 'Sr',
    name: 'Strontium',
    act: 3,
    hue: '#260505',
    antiHue: '#ef4444',
    spectralLineNm: 460.7,
    description: 'Piercing crimson-scarlet flame test lines and blue atomic transition at 460.7 nm.'
  },
  {
    z: 39,
    symbol: 'Y',
    name: 'Yttrium',
    act: 3,
    hue: '#0d1a29',
    antiHue: '#38bdf8',
    description: 'Phosphor activator lines in red CRT and laser crystal YAG hosts.'
  },
  {
    z: 40,
    symbol: 'Zr',
    name: 'Zirconium',
    act: 3,
    hue: '#12182b',
    antiHue: '#60a5fa',
    description: 'Luminous optical refractory transitions in S-type red giant star atmospheres.'
  },
  {
    z: 41,
    symbol: 'Nb',
    name: 'Niobium',
    act: 3,
    hue: '#0a1d20',
    antiHue: '#2dd4bf',
    description:
      'Superconducting radio-frequency cavity glow and iridescent anodic oxidation fringes.'
  },
  {
    z: 42,
    symbol: 'Mo',
    name: 'Molybdenum',
    act: 3,
    hue: '#0e1c18',
    antiHue: '#34d399',
    description: 'Dense refractory emission spectrum with characteristic yellow-orange triplets.'
  },
  {
    z: 43,
    symbol: 'Tc',
    name: 'Technetium',
    act: 3,
    hue: '#20082b',
    antiHue: '#c084fc',
    description:
      'First artificial element; its stellar absorption lines proved ongoing cosmic nucleosynthesis.'
  },
  {
    z: 44,
    symbol: 'Ru',
    name: 'Ruthenium',
    act: 3,
    hue: '#1d102e',
    antiHue: '#e879f9',
    description: 'Solar cell dye sensitizer luminescent charge-transfer transitions.'
  },
  {
    z: 45,
    symbol: 'Rh',
    name: 'Rhodium',
    act: 3,
    hue: '#0e1a2c',
    antiHue: '#93c5fd',
    description:
      'High-reflectance noble metal optical lines with dazzling white-blue specular highlights.'
  },
  {
    z: 46,
    symbol: 'Pd',
    name: 'Palladium',
    act: 3,
    hue: '#111827',
    antiHue: '#cbd5e1',
    description: 'Catalytic hydrogen sponge with silver-white metallic absorption lines.'
  },
  {
    z: 47,
    symbol: 'Ag',
    name: 'Silver',
    act: 3,
    hue: '#0f172a',
    antiHue: '#f1f5f9',
    spectralLineNm: 328.1,
    description:
      'Highest optical reflectivity of any element with intense resonance lines in near-UV.'
  },
  {
    z: 48,
    symbol: 'Cd',
    name: 'Cadmium',
    act: 3,
    hue: '#0d1c29',
    antiHue: '#38bdf8',
    spectralLineNm: 643.8,
    description:
      'Fundamental historic red wavelength standard at 643.8 nm and blue-green helium-cadmium laser.'
  },
  {
    z: 49,
    symbol: 'In',
    name: 'Indium',
    act: 3,
    hue: '#0b0f30',
    antiHue: '#6366f1',
    spectralLineNm: 451.1,
    description:
      'Brilliant indigo-blue atomic emission line at 451.1 nm giving the element its name.'
  },
  {
    z: 50,
    symbol: 'Sn',
    name: 'Tin',
    act: 3,
    hue: '#121826',
    antiHue: '#94a3b8',
    description: 'Extreme-ultraviolet plasma droplet emission driving modern lithography.'
  },
  {
    z: 51,
    symbol: 'Sb',
    name: 'Antimony',
    act: 3,
    hue: '#111b29',
    antiHue: '#67e8f9',
    description: 'Silvery-blue brittle metalloid spark emission with sharp UV-blue lines.'
  },
  {
    z: 52,
    symbol: 'Te',
    name: 'Tellurium',
    act: 3,
    hue: '#0b1d1f',
    antiHue: '#2dd4bf',
    description: 'Greenish-blue flame luminescence and infrared optical semiconductor behavior.'
  },
  {
    z: 53,
    symbol: 'I',
    name: 'Iodine',
    act: 3,
    hue: '#200730',
    antiHue: '#c084fc',
    description: 'Luminous deep violet vapor absorption bands and laser calibration iodine cells.'
  },
  {
    z: 54,
    symbol: 'Xe',
    name: 'Xenon',
    act: 3,
    hue: '#091c30',
    antiHue: '#60a5fa',
    description:
      'Brilliant sky-blue arc flash spectrum closely approximating natural solar daylight.'
  },
  {
    z: 55,
    symbol: 'Cs',
    name: 'Caesium',
    act: 3,
    hue: '#03071e',
    antiHue: '#3a86ff',
    spectralLineNm: 455.5,
    description:
      'Distinctive sky-blue double resonance lines at 455.5 nm and 459.3 nm defining atomic clocks.'
  },
  {
    z: 56,
    symbol: 'Ba',
    name: 'Barium',
    act: 3,
    hue: '#062413',
    antiHue: '#4ade80',
    spectralLineNm: 455.4,
    description: 'Vivid apple-green pyrotechnic flame signature and ionic Fraunhofer barium line.'
  },
  {
    z: 57,
    symbol: 'La',
    name: 'Lanthanum',
    act: 3,
    hue: '#10172d',
    antiHue: '#818cf8',
    description: 'Carbon-arc studio lighting spectrum and lanthanide series gateway.'
  },
  {
    z: 58,
    symbol: 'Ce',
    name: 'Cerium',
    act: 3,
    hue: '#1f1606',
    antiHue: '#f59e0b',
    description: 'Pyrophoric incandescent sparks and ultraviolet solar absorbing cut-off filters.'
  },
  {
    z: 59,
    symbol: 'Pr',
    name: 'Praseodymium',
    act: 3,
    hue: '#082115',
    antiHue: '#10b981',
    description: 'Apple-green didymium optical filtration glass lines with sharp 589 nm cutoff.'
  },
  {
    z: 60,
    symbol: 'Nd',
    name: 'Neodymium',
    act: 3,
    hue: '#240821',
    antiHue: '#ec4899',
    spectralLineNm: 1064,
    description: 'Pivotal 1064 nm Nd:YAG infrared laser line with vivid purple-pink transmission.'
  },
  {
    z: 61,
    symbol: 'Pm',
    name: 'Promethium',
    act: 3,
    hue: '#1f0d2b',
    antiHue: '#d946ef',
    description: 'Radioactive blue-green radioluminescent phosphor excitation glow.'
  },
  {
    z: 62,
    symbol: 'Sm',
    name: 'Samarium',
    act: 3,
    hue: '#241008',
    antiHue: '#f97316',
    description: 'Sharp orange-red optical fluorescence bands in divalent fluorite crystals.'
  },
  {
    z: 63,
    symbol: 'Eu',
    name: 'Europium',
    act: 3,
    hue: '#26060c',
    antiHue: '#f43f5e',
    spectralLineNm: 611,
    description:
      'World-standard bright red phosphor line at 611 nm in televisions and euro banknotes.'
  },
  {
    z: 64,
    symbol: 'Gd',
    name: 'Gadolinium',
    act: 3,
    hue: '#13182b',
    antiHue: '#93c5fd',
    description: 'Narrow ultraviolet phosphorescence transitions and MRI magnetic contrast.'
  },
  {
    z: 65,
    symbol: 'Tb',
    name: 'Terbium',
    act: 3,
    hue: '#072412',
    antiHue: '#22c55e',
    spectralLineNm: 543,
    description: 'Pure green phosphor emission line at 543 nm essential for tricolor lighting.'
  },
  {
    z: 66,
    symbol: 'Dy',
    name: 'Dysprosium',
    act: 3,
    hue: '#1d1c07',
    antiHue: '#facc15',
    description: 'High-intensity metal-halide discharge white arc spectra.'
  },
  {
    z: 67,
    symbol: 'Ho',
    name: 'Holmium',
    act: 3,
    hue: '#241306',
    antiHue: '#fb923c',
    description: 'Extremely sharp calibration absorption peaks spanning the visible and near-IR.'
  },
  {
    z: 68,
    symbol: 'Er',
    name: 'Erbium',
    act: 3,
    hue: '#24081c',
    antiHue: '#f472b6',
    spectralLineNm: 1550,
    description:
      '1550 nm telecommunication fiber optical amplifier emission band and pink glass tint.'
  },
  {
    z: 69,
    symbol: 'Tm',
    name: 'Thulium',
    act: 3,
    hue: '#0b162e',
    antiHue: '#60a5fa',
    description: 'Bright blue atomic upconversion emissions and surgical holmium-thulium lasers.'
  },
  {
    z: 70,
    symbol: 'Yb',
    name: 'Ytterbium',
    act: 3,
    hue: '#121b2b',
    antiHue: '#38bdf8',
    spectralLineNm: 1030,
    description:
      'High-power 1030 nm industrial fiber laser line and optical atomic clock lattice transitions.'
  },
  {
    z: 71,
    symbol: 'Lu',
    name: 'Lutetium',
    act: 3,
    hue: '#19112e',
    antiHue: '#a78bfa',
    description:
      'Final lanthanide element with dense ultraviolet cerium-co-doped scintillator lines.'
  },
  {
    z: 72,
    symbol: 'Hf',
    name: 'Hafnium',
    act: 3,
    hue: '#0e1c2b',
    antiHue: '#22d3ee',
    description: 'High-k dielectric oxide transmission with brilliant spark multiplets.'
  },
  {
    z: 73,
    symbol: 'Ta',
    name: 'Tantalum',
    act: 3,
    hue: '#091f24',
    antiHue: '#2dd4bf',
    description: 'Iridescent interference thin-film oxide hues in microcapacitors.'
  },
  {
    z: 74,
    symbol: 'W',
    name: 'Tungsten',
    act: 3,
    hue: '#241a05',
    antiHue: '#fde047',
    description: 'Continuous blackbody thermal incandescent white-hot emission at 3400 K.'
  },
  {
    z: 75,
    symbol: 'Re',
    name: 'Rhenium',
    act: 3,
    hue: '#1c1329',
    antiHue: '#c084fc',
    description: 'Rare supernova byproduct with catalytic multiline optical transitions.'
  },
  {
    z: 76,
    symbol: 'Os',
    name: 'Osmium',
    act: 3,
    hue: '#081a29',
    antiHue: '#38bdf8',
    description: 'Densest natural element, showing a subtle bluish-white specular luster.'
  },
  {
    z: 77,
    symbol: 'Ir',
    name: 'Iridium',
    act: 3,
    hue: '#201809',
    antiHue: '#facc15',
    description: 'Chicxulub asteroid impact layer biomarker; vibrant rainbow oxidation lines.'
  },
  {
    z: 78,
    symbol: 'Pt',
    name: 'Platinum',
    act: 3,
    hue: '#111827',
    antiHue: '#e2e8f0',
    description: 'Inert noble metal standard with crisp UV-optical spark lines.'
  },
  {
    z: 79,
    symbol: 'Au',
    name: 'Gold',
    act: 3,
    hue: '#1c1500',
    antiHue: '#ffb703',
    spectralLineNm: 583.7,
    description: 'Lustrous golden hue created by relativistic contraction of outer s-orbitals.'
  },
  {
    z: 80,
    symbol: 'Hg',
    name: 'Mercury',
    act: 3,
    hue: '#062024',
    antiHue: '#2dd4bf',
    spectralLineNm: 546.1,
    description:
      'Primary green mercury vapor line at 546.1 nm and triplet lines at 435.8 and 404.7 nm.'
  },
  {
    z: 81,
    symbol: 'Tl',
    name: 'Thallium',
    act: 3,
    hue: '#072412',
    antiHue: '#22c55e',
    spectralLineNm: 535,
    description:
      'Intense emerald-green atomic line at 535.0 nm named after Greek thallos (green shoot).'
  },
  {
    z: 82,
    symbol: 'Pb',
    name: 'Lead',
    act: 3,
    hue: '#111827',
    antiHue: '#94a3b8',
    spectralLineNm: 405.8,
    description:
      'Final stable endpoint of cosmic radioactive decay chains, showing soft bluish-gray lines.'
  },
  {
    z: 83,
    symbol: 'Bi',
    name: 'Bismuth',
    act: 4,
    hue: '#170d2b',
    antiHue: '#d946ef',
    description: 'Iridescent rainbow thin-film oxide wave interference on cooling stepped crystals.'
  },
  {
    z: 84,
    symbol: 'Po',
    name: 'Polonium',
    act: 4,
    hue: '#26081d',
    antiHue: '#f43f5e',
    description:
      'Eerie blue radioluminescent glow caused by intense alpha ionization of surrounding air.'
  },
  {
    z: 85,
    symbol: 'At',
    name: 'Astatine',
    act: 4,
    hue: '#260710',
    antiHue: '#fb7185',
    description: 'Ultra-rare semi-metallic halogen showing dark radioactive vapor absorption.'
  },
  {
    z: 86,
    symbol: 'Rn',
    name: 'Radon',
    act: 4,
    hue: '#170829',
    antiHue: '#a855f7',
    description:
      'Radioactive noble gas glowing with a brilliant yellow-orange discharge below freezing.'
  },
  {
    z: 87,
    symbol: 'Fr',
    name: 'Francium',
    act: 4,
    hue: '#2b0615',
    antiHue: '#f43f5e',
    spectralLineNm: 718,
    description: 'Fleeting alkali optical resonance lines probed in laser magneto-optical traps.'
  },
  {
    z: 88,
    symbol: 'Ra',
    name: 'Radium',
    act: 4,
    hue: '#062615',
    antiHue: '#22c55e',
    spectralLineNm: 482.6,
    description: 'Historic faint blue-green radioluminescent glow discovered by Marie Curie.'
  },
  {
    z: 89,
    symbol: 'Ac',
    name: 'Actinium',
    act: 4,
    hue: '#0b1c30',
    antiHue: '#38bdf8',
    description:
      'High-energy actinide emitting an ethereal pale blue radioluminescent aura in the dark.'
  },
  {
    z: 90,
    symbol: 'Th',
    name: 'Thorium',
    act: 4,
    hue: '#121b2b',
    antiHue: '#60a5fa',
    description: 'Dazzling white incandescent glow in gas mantles and nuclear fuel transitions.'
  },
  {
    z: 91,
    symbol: 'Pa',
    name: 'Protactinium',
    act: 4,
    hue: '#200e30',
    antiHue: '#c084fc',
    description: 'Complex dense actinide spark lines with bright orange-red emission components.'
  },
  {
    z: 92,
    symbol: 'U',
    name: 'Uranium',
    act: 4,
    hue: '#062412',
    antiHue: '#39ff14',
    description: 'Signature radioactive neon green-yellow fluorescence of uranyl ions under UV.'
  },
  {
    z: 93,
    symbol: 'Np',
    name: 'Neptunium',
    act: 4,
    hue: '#091d29',
    antiHue: '#06b6d4',
    description:
      'First synthetic transuranic element, displaying silvery-cyan atomic spark transitions.'
  },
  {
    z: 94,
    symbol: 'Pu',
    name: 'Plutonium',
    act: 4,
    hue: '#260a0a',
    antiHue: '#f97316',
    description: 'Self-heating pyrophoric red-orange thermal glow fueled by intense alpha decay.'
  },
  {
    z: 95,
    symbol: 'Am',
    name: 'Americium',
    act: 4,
    hue: '#240822',
    antiHue: '#ec4899',
    description: 'Smoke-detector alpha emitter producing distinct ruby-pink fluorescence lines.'
  },
  {
    z: 96,
    symbol: 'Cm',
    name: 'Curium',
    act: 4,
    hue: '#1f0a2e',
    antiHue: '#a855f7',
    description:
      'Intense purple radioluminescent air glow surrounding macroscopic metallic spheres.'
  },
  {
    z: 97,
    symbol: 'Bk',
    name: 'Berkelium',
    act: 4,
    hue: '#141a29',
    antiHue: '#38bdf8',
    description: 'Synchrotron-produced transuranic element with distinctive green emission bands.'
  },
  {
    z: 98,
    symbol: 'Cf',
    name: 'Californium',
    act: 4,
    hue: '#241208',
    antiHue: '#fb923c',
    description: 'Prolific neutron emitter radiating strong amber-orange optical transitions.'
  },
  {
    z: 99,
    symbol: 'Es',
    name: 'Einsteinium',
    act: 4,
    hue: '#0b2426',
    antiHue: '#2dd4bf',
    description:
      'First identified in thermonuclear fallout; glows with a self-excited ghostly cyan hue.'
  },
  {
    z: 100,
    symbol: 'Fm',
    name: 'Fermium',
    act: 4,
    hue: '#1b0a2e',
    antiHue: '#c084fc',
    description:
      'Heaviest element synthesizable via neutron capture; intense violet spark spectrum.'
  },
  {
    z: 101,
    symbol: 'Md',
    name: 'Mendelevium',
    act: 4,
    hue: '#260718',
    antiHue: '#f43f5e',
    description: 'First element produced one atom at a time; exotic divalent gas phase lines.'
  },
  {
    z: 102,
    symbol: 'No',
    name: 'Nobelium',
    act: 4,
    hue: '#0e182b',
    antiHue: '#60a5fa',
    spectralLineNm: 351,
    description: 'Laser spectroscopy in gas cells revealed prominent 351 nm resonance transition.'
  },
  {
    z: 103,
    symbol: 'Lr',
    name: 'Lawrencium',
    act: 4,
    hue: '#1e112b',
    antiHue: '#a78bfa',
    description: 'Final actinide, proving anomalous relativistic 7p valence orbital stabilization.'
  },
  {
    z: 104,
    symbol: 'Rf',
    name: 'Rutherfordium',
    act: 4,
    hue: '#091e2b',
    antiHue: '#22d3ee',
    description:
      'Pioneering superheavy transactinide defying non-relativistic electron configurations.'
  },
  {
    z: 105,
    symbol: 'Db',
    name: 'Dubnium',
    act: 4,
    hue: '#0a2124',
    antiHue: '#2dd4bf',
    description:
      'Synthesized at Dubna and Berkeley; exhibits relativistic tantalum-like spark lines.'
  },
  {
    z: 106,
    symbol: 'Sg',
    name: 'Seaborgium',
    act: 4,
    hue: '#0d241d',
    antiHue: '#34d399',
    description: 'Volatile superheavy hexacarbonyl with predicted green laser excitation lines.'
  },
  {
    z: 107,
    symbol: 'Bh',
    name: 'Bohrium',
    act: 4,
    hue: '#1f0d2b',
    antiHue: '#d946ef',
    description:
      'Relativistic quantum chemistry signature confirming Group 7 oxychloride transitions.'
  },
  {
    z: 108,
    symbol: 'Hs',
    name: 'Hassium',
    act: 4,
    hue: '#081c2e',
    antiHue: '#38bdf8',
    description: 'Superheavy tetroxide former showing blue-shifted relativistic core orbitals.'
  },
  {
    z: 109,
    symbol: 'Mt',
    name: 'Meitnerium',
    act: 4,
    hue: '#20160a',
    antiHue: '#fbbf24',
    description: 'Named in honor of Lise Meitner; relativistic noble metal electron transitions.'
  },
  {
    z: 110,
    symbol: 'Ds',
    name: 'Darmstadtium',
    act: 4,
    hue: '#111827',
    antiHue: '#94a3b8',
    description: 'Superheavy Group 10 metal with strong relativistic contraction of the 8s shell.'
  },
  {
    z: 111,
    symbol: 'Rg',
    name: 'Roentgenium',
    act: 4,
    hue: '#241a06',
    antiHue: '#f59e0b',
    description: 'Predicted to display a deep golden relativistic reflection spectrum akin to Au.'
  },
  {
    z: 112,
    symbol: 'Cn',
    name: 'Copernicium',
    act: 4,
    hue: '#072024',
    antiHue: '#2dd4bf',
    description:
      'Relativistically stabilized closed-shell superheavy volatile metal akin to noble gases.'
  },
  {
    z: 113,
    symbol: 'Nh',
    name: 'Nihonium',
    act: 4,
    hue: '#160d2b',
    antiHue: '#818cf8',
    description: 'First element discovered in Asia (RIKEN); extreme spin-orbit 7p1/2 splitting.'
  },
  {
    z: 114,
    symbol: 'Fl',
    name: 'Flerovium',
    act: 4,
    hue: '#0a1d2e',
    antiHue: '#60a5fa',
    description:
      'Heart of the Island of Stability, displaying high volatility and inert gas behavior.'
  },
  {
    z: 115,
    symbol: 'Mc',
    name: 'Moscovium',
    act: 4,
    hue: '#1e0c2b',
    antiHue: '#c084fc',
    description: 'Rapidly decaying transactinide with strong relativistic quantum spin dynamics.'
  },
  {
    z: 116,
    symbol: 'Lv',
    name: 'Livermorium',
    act: 4,
    hue: '#24081c',
    antiHue: '#f43f5e',
    description: 'Chalcogen titan synthesized via curium-calcium heavy-ion fusion reactions.'
  },
  {
    z: 117,
    symbol: 'Ts',
    name: 'Tennessine',
    act: 4,
    hue: '#240711',
    antiHue: '#fb7185',
    description:
      'Relativistic superheavy halogen predicted to exhibit metallic semiconductor bands.'
  },
  {
    z: 118,
    symbol: 'Og',
    name: 'Oganesson',
    act: 4,
    hue: '#16082e',
    antiHue: '#a855f7',
    description:
      'Terminal element of the periodic table; extreme quantum electrodynamic Thomas-Fermi electron smear.'
  }
];

export const SPECTROSCOPY_DATABASE: ElementSpectroscopy[] = RAW_SPECTROSCOPY_DATABASE.map((el) => {
  const pos = getPeriodicPosition(el.z);
  return {
    ...el,
    group: pos.group,
    period: pos.period,
    block: pos.block
  };
});

export const SPECTROSCOPY_BY_Z: Record<number, ElementSpectroscopy> = Object.fromEntries(
  SPECTROSCOPY_DATABASE.map((el) => [el.z, el])
);

export const SPECTROSCOPY_BY_SYMBOL: Record<string, ElementSpectroscopy> = Object.fromEntries(
  SPECTROSCOPY_DATABASE.map((el) => [el.symbol.toLowerCase(), el])
);

/**
 * Retrieves the spectroscopic signature and palette for an element by atomic number (Z),
 * symbol, or element name.
 */
export function getElementSpectroscopy(zOrSymbol: number | string): ElementSpectroscopy {
  if (typeof zOrSymbol === 'number') {
    const el = SPECTROSCOPY_BY_Z[zOrSymbol];
    if (el) return el;
  } else if (typeof zOrSymbol === 'string') {
    const parsed = Number.parseInt(zOrSymbol, 10);
    if (!Number.isNaN(parsed) && SPECTROSCOPY_BY_Z[parsed]) {
      return SPECTROSCOPY_BY_Z[parsed];
    }
    const clean = zOrSymbol.trim().toLowerCase();
    const bySym = SPECTROSCOPY_BY_SYMBOL[clean];
    if (bySym) return bySym;
    const byName = SPECTROSCOPY_DATABASE.find((e) => e.name.toLowerCase() === clean);
    if (byName) return byName;
  }
  // Fallback to Hydrogen if unmapped
  return SPECTROSCOPY_DATABASE[0];
}

export type ChemicalFamily =
  | 'noble_gas'
  | 'alkali_alkaline_earth'
  | 'transition_metal'
  | 'nonmetal_halogen'
  | 'lanthanide_actinide'
  | 'metalloid'
  | 'post_transition';

export const NOBLE_GAS_NUMBERS = [2, 10, 18, 36, 54, 86, 118] as const;

const NOBLE_GASES = new Set<number>(NOBLE_GAS_NUMBERS);

export function isNobleGas(z: number): boolean {
  return NOBLE_GASES.has(Math.round(z));
}
const ALKALI_AND_ALKALINE_EARTH = new Set([3, 4, 11, 12, 19, 20, 37, 38, 55, 56, 87, 88]);
const METALLOIDS = new Set([5, 14, 32, 33, 51, 52, 84]);
const NONMETALS_AND_HALOGENS = new Set([1, 6, 7, 8, 9, 15, 16, 17, 34, 35, 53, 85, 117]);
const POST_TRANSITION_METALS = new Set([13, 31, 49, 50, 81, 82, 83, 113, 114, 115, 116]);

/**
 * Classifies an atomic number Z (1..118) into one of the 7 chemical families
 * used for musical synesthesia and visual theming.
 */
export function getChemicalFamily(z: number): ChemicalFamily {
  const clampedZ = Math.max(1, Math.min(118, Math.round(z)));
  if (NOBLE_GASES.has(clampedZ)) return 'noble_gas';
  if (ALKALI_AND_ALKALINE_EARTH.has(clampedZ)) return 'alkali_alkaline_earth';
  if ((clampedZ >= 57 && clampedZ <= 71) || (clampedZ >= 89 && clampedZ <= 103)) {
    return 'lanthanide_actinide';
  }
  if (NONMETALS_AND_HALOGENS.has(clampedZ)) return 'nonmetal_halogen';
  if (METALLOIDS.has(clampedZ)) return 'metalloid';
  if (POST_TRANSITION_METALS.has(clampedZ)) return 'post_transition';
  return 'transition_metal';
}

// Standard atomic weights (u) for Z = 1..118
const ATOMIC_MASSES: readonly string[] = [
  '1.008',
  '4.0026',
  '6.94',
  '9.0122',
  '10.81',
  '12.011',
  '14.007',
  '15.999',
  '18.998',
  '20.180',
  '22.990',
  '24.305',
  '26.982',
  '28.085',
  '30.974',
  '32.06',
  '35.45',
  '39.948',
  '39.098',
  '40.078',
  '44.956',
  '47.867',
  '50.942',
  '51.996',
  '54.938',
  '55.845',
  '58.933',
  '58.693',
  '63.546',
  '65.38',
  '69.723',
  '72.630',
  '74.922',
  '78.971',
  '79.904',
  '83.798',
  '85.468',
  '87.62',
  '88.906',
  '91.224',
  '92.906',
  '95.95',
  '[98]',
  '101.07',
  '102.91',
  '106.42',
  '107.87',
  '112.41',
  '114.82',
  '118.71',
  '121.76',
  '127.60',
  '126.90',
  '131.29',
  '132.91',
  '137.33',
  '138.91',
  '140.12',
  '140.91',
  '144.24',
  '[145]',
  '150.36',
  '151.96',
  '157.25',
  '158.93',
  '162.50',
  '164.93',
  '167.26',
  '168.93',
  '173.05',
  '174.97',
  '178.49',
  '180.95',
  '183.84',
  '186.21',
  '190.23',
  '192.22',
  '195.08',
  '196.97',
  '200.59',
  '204.38',
  '207.2',
  '208.98',
  '[209]',
  '[210]',
  '[222]',
  '[223]',
  '[226]',
  '[227]',
  '232.04',
  '231.04',
  '238.03',
  '[237]',
  '[244]',
  '[243]',
  '[247]',
  '[247]',
  '[251]',
  '[252]',
  '[257]',
  '[258]',
  '[259]',
  '[266]',
  '[267]',
  '[268]',
  '[269]',
  '[270]',
  '[277]',
  '[278]',
  '[281]',
  '[282]',
  '[285]',
  '[286]',
  '[289]',
  '[290]',
  '[293]',
  '[294]',
  '[294]'
];

/**
 * Returns the standard atomic mass string (in u) for atomic number Z (1..118).
 */
export function getAtomicMass(z: number): string {
  const idx = Math.max(1, Math.min(118, Math.round(z))) - 1;
  return ATOMIC_MASSES[idx] ?? '1.008';
}

function wavelengthNmToHex(nm: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    b = 1;
  } else if (nm >= 440 && nm < 490) {
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm >= 490 && nm < 510) {
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
  } else if (nm >= 580 && nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
  } else if (nm >= 645 && nm <= 780) {
    r = 1;
  } else {
    // Near UV / IR fallback
    r = nm < 380 ? 0.6 : 0.85;
    b = nm < 380 ? 1.0 : 0.2;
  }

  const toHex = (c: number) =>
    Math.round(Math.max(0, Math.min(1, c)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Returns an array of hex colors representing the spectral emission lines
 * for an element Z, used for Bohr orbital rings and visual synesthesia.
 */
export function getSpectralLineColors(z: number): string[] {
  const el = getElementSpectroscopy(z);
  const colors: string[] = [el.antiHue];
  if (typeof el.spectralLineNm === 'number') {
    colors.push(wavelengthNmToHex(el.spectralLineNm));
  }
  // Add harmonic complementary spectral shifts derived from Z
  const secondaryNm = 410 + ((el.z * 37) % 260);
  const tertiaryNm = 430 + ((el.z * 73) % 240);
  colors.push(wavelengthNmToHex(secondaryNm));
  colors.push(wavelengthNmToHex(tertiaryNm));
  return colors;
}

// --- DA V1 (Maquette Épurée) Procedural Visual System ---

export type VisualChemicalFamily =
  | 'reactive_nonmetal'
  | 'noble_gas'
  | 'alkali_metal'
  | 'alkaline_earth'
  | 'metalloid'
  | 'halogen'
  | 'transition_metal'
  | 'post_transition'
  | 'lanthanide_actinide';

export interface VisualFamilyPalette {
  family: VisualChemicalFamily;
  primary: string;
  secondary: string;
  cavity: string;
}

export const VISUAL_FAMILY_PALETTES: Record<VisualChemicalFamily, VisualFamilyPalette> = {
  reactive_nonmetal: {
    family: 'reactive_nonmetal',
    primary: '#2B3544',
    secondary: '#D9D4C8',
    cavity: '#D8E2E6'
  },
  noble_gas: {
    family: 'noble_gas',
    primary: '#2F3A4D',
    secondary: '#DDD7CA',
    cavity: '#D9E5E8'
  },
  alkali_metal: {
    family: 'alkali_metal',
    primary: '#3D3A4B',
    secondary: '#DCD5CC',
    cavity: '#DFDCE6'
  },
  alkaline_earth: {
    family: 'alkaline_earth',
    primary: '#3B4239',
    secondary: '#DED9CC',
    cavity: '#DCE3DA'
  },
  metalloid: {
    family: 'metalloid',
    primary: '#364147',
    secondary: '#CFCBC2',
    cavity: '#D6E0E2'
  },
  halogen: {
    family: 'halogen',
    primary: '#2A4246',
    secondary: '#D6DBD5',
    cavity: '#D3E4E3'
  },
  transition_metal: {
    family: 'transition_metal',
    primary: '#2E4442',
    secondary: '#D4BC8B',
    cavity: '#DCE3DC'
  },
  post_transition: {
    family: 'post_transition',
    primary: '#3E434A',
    secondary: '#D5D6D8',
    cavity: '#DCE0E4'
  },
  lanthanide_actinide: {
    family: 'lanthanide_actinide',
    primary: '#333748',
    secondary: '#CBC6D0',
    cavity: '#DDDCE6'
  }
};

const VISUAL_REACTIVE_NONMETALS = new Set([1, 6, 7, 8, 15, 16, 34]);
const VISUAL_ALKALI_METALS = new Set([3, 11, 19, 37, 55, 87]);
const VISUAL_ALKALINE_EARTH = new Set([4, 12, 20, 38, 56, 88]);
const VISUAL_METALLOIDS = new Set([5, 14, 32, 33, 51, 52, 84]);
const VISUAL_HALOGENS = new Set([9, 17, 35, 53, 85, 117]);
const VISUAL_POST_TRANSITION = new Set([13, 31, 49, 50, 81, 82, 83, 113, 114, 115, 116]);

/**
 * Maps any atomic number Z (1..118) cleanly into one of the 9 visual families
 * defined in Section 5.2 (without altering the 7 audio ChemicalFamily groups).
 */
export function getVisualChemicalFamily(z: number): VisualChemicalFamily {
  const clampedZ = Math.max(1, Math.min(118, Math.round(z)));
  if (NOBLE_GASES.has(clampedZ)) return 'noble_gas';
  if (VISUAL_REACTIVE_NONMETALS.has(clampedZ)) return 'reactive_nonmetal';
  if (VISUAL_ALKALI_METALS.has(clampedZ)) return 'alkali_metal';
  if (VISUAL_ALKALINE_EARTH.has(clampedZ)) return 'alkaline_earth';
  if (VISUAL_METALLOIDS.has(clampedZ)) return 'metalloid';
  if (VISUAL_HALOGENS.has(clampedZ)) return 'halogen';
  if (VISUAL_POST_TRANSITION.has(clampedZ)) return 'post_transition';
  if ((clampedZ >= 57 && clampedZ <= 71) || (clampedZ >= 89 && clampedZ <= 103)) {
    return 'lanthanide_actinide';
  }
  return 'transition_metal';
}

export function getVisualPalette(z: number): VisualFamilyPalette {
  return VISUAL_FAMILY_PALETTES[getVisualChemicalFamily(z)];
}

export const BLOCK_Z0_BACKGROUNDS: Record<PeriodicBlock, { hex: string; name: string }> = {
  s: { hex: '#F3EFE6', name: 'Albâtre crème chaud' },
  p: { hex: '#ECEFF2', name: 'Craie perle fraîche' },
  d: { hex: '#EFE8DA', name: 'Lin sable chaud' },
  f: { hex: '#E6E8EC', name: 'Brume minérale pâle' }
};

export function getBlockBackground(z: number): string {
  const pos = getPeriodicPosition(z);
  return BLOCK_Z0_BACKGROUNDS[pos.block].hex;
}

export interface SpectralLine {
  nm: number;
  position: number;
  color: string;
}

const KEY_OPTICAL_LINES: Record<number, readonly number[]> = {
  1: [397.0, 410.2, 434.0, 486.1, 656.3], // H Balmer
  2: [447.1, 471.3, 501.6, 587.6, 667.8, 706.5], // He
  3: [413.3, 460.3, 497.2, 610.4, 670.8], // Li
  6: [426.7, 473.7, 516.5, 563.6, 657.8], // C
  7: [399.5, 427.8, 500.5, 568.0, 648.2], // N
  8: [436.8, 495.9, 500.7, 557.7, 630.0, 636.4], // O
  10: [540.1, 585.2, 614.3, 633.4, 640.2, 650.7, 703.2], // Ne
  11: [466.9, 498.3, 568.8, 589.0, 616.1], // Na
  12: [448.1, 470.3, 518.4, 552.8, 571.1], // Mg
  26: [404.6, 438.4, 495.8, 516.9, 527.0, 532.8, 649.5], // Fe
  29: [427.5, 465.1, 510.5, 515.3, 521.8, 578.2], // Cu
  36: [431.9, 450.2, 557.0, 587.1, 645.6], // Kr
  54: [450.1, 467.1, 484.3, 529.2, 541.9, 687.2], // Xe
  79: [406.5, 479.3, 523.0, 583.7, 627.8], // Au
  80: [404.7, 435.8, 491.6, 546.1, 577.0, 615.0], // Hg
  92: [409.0, 424.2, 434.2, 468.9, 502.7, 549.3, 591.5] // U
};

function rgbToHslPercent(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) {
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h /= 6;
  }

  return [h * 360, s * 100, l * 100];
}

function hslPercentToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(1, s / 100));
  const ln = Math.max(0, Math.min(1, l / 100));

  if (sn === 0) {
    const gray = Math.round(ln * 255);
    return [gray, gray, gray];
  }

  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255)
  ];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const channel = (c: number): number => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

const ALABASTER_BG_LUMINANCE = relativeLuminance(0xf3, 0xef, 0xe6);

function contrastOnLightBackground(r: number, g: number, b: number): number {
  const lum = relativeLuminance(r, g, b);
  return (ALABASTER_BG_LUMINANCE + 0.05) / (lum + 0.05);
}

function calibrateWavelengthColor(nm: number): string {
  const rawHex = wavelengthNmToHex(nm);
  const r0 = Number.parseInt(rawHex.slice(1, 3), 16);
  const g0 = Number.parseInt(rawHex.slice(3, 5), 16);
  const b0 = Number.parseInt(rawHex.slice(5, 7), 16);

  const [h, s0, l0] = rgbToHslPercent(r0, g0, b0);
  // Keep inside [48, 78]% and [28, 52]% with quantization margin
  const s = Math.max(50, Math.min(76, s0));
  let l = Math.max(30, Math.min(50, l0));

  let [r, g, b] = hslPercentToRgb(h, s, l);
  // Guarantee >= 3.2:1 WCAG contrast on #F3EFE6 (and therefore #F6F3EC)
  while (contrastOnLightBackground(r, g, b) < 3.25 && l > 28.5) {
    l = Math.max(28.5, l - 1);
    [r, g, b] = hslPercentToRgb(h, s, l);
  }

  const toHex = (c: number) => c.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Returns 4 to 8 calibrated optical spectral lines (380..750 nm) for an element Z,
 * clamped to S in [48, 78]% and L in [28, 52]% with >= 3.2:1 contrast on light surfaces.
 */
export function getCalibratedSpectralLines(z: number): SpectralLine[] {
  const clampedZ = Math.max(1, Math.min(118, Math.round(z)));
  const el = getElementSpectroscopy(clampedZ);
  const nms: number[] = [];

  const pushUniqueNm = (candidate: number) => {
    const rounded = Math.round(candidate * 10) / 10;
    if (nms.every((existing) => Math.abs(existing - rounded) >= 4.0)) {
      nms.push(rounded);
    }
  };

  const curated = KEY_OPTICAL_LINES[clampedZ];
  if (curated) {
    for (const lineNm of curated) {
      pushUniqueNm(lineNm);
    }
  }

  if (
    typeof el.spectralLineNm === 'number' &&
    el.spectralLineNm >= 380 &&
    el.spectralLineNm <= 750
  ) {
    pushUniqueNm(el.spectralLineNm);
  }

  const targetCount = Math.min(8, Math.max(4, Math.max(nms.length, 4 + (clampedZ % 4))));
  let seed = clampedZ * 1103515245 + 12345;
  let attempts = 0;
  while (nms.length < targetCount && attempts < 64) {
    attempts++;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const candidate = 390 + (seed % 311); // 390..700 nm
    if (nms.every((existing) => Math.abs(existing - candidate) >= 12)) {
      nms.push(candidate);
    }
  }

  nms.sort((a, b) => a - b);
  return nms.slice(0, 8).map((nm) => ({
    nm,
    position: Math.max(0, Math.min(1, (nm - 380) / (750 - 380))),
    color: calibrateWavelengthColor(nm)
  }));
}

export interface ElementAtmospherePalette {
  z: number;
  family: VisualChemicalFamily;
  block: PeriodicBlock;
  z0Hex: string;
  z0GradientTopHex: string;
  z0GradientBotHex: string;
  primaryBlockHex: string;
  secondaryBlockHex: string;
  cavityHex: string;
  dominantAccentHex: string;
  accentSpectralHexes: string[];
}

function rgbTupleToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (c: number) => clampByte(c).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hslTupleToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslPercentToRgb(h, s, l);
  return rgbTupleToHex(r, g, b);
}

function contrastBetweenRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number]
): number {
  const la = relativeLuminance(a[0], a[1], a[2]);
  const lb = relativeLuminance(b[0], b[1], b[2]);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function avoidInvariantPaletteCollisions(
  hex: string,
  fallbackHue: number,
  sat: number,
  light: number
): string {
  const forbidden = new Set(['#C94B32', '#52C4D6', '#D9A13B']);
  if (!forbidden.has(hex.toUpperCase())) return hex;
  return hslTupleToHex((fallbackHue + 17) % 360, sat, light);
}

const atmosphereCache = new Map<number, ElementAtmospherePalette>();

/**
 * Computes an unmistakable per-element spectroscopic studio palette while preserving
 * high readability, bright 2.5D ceramic volumes, and invariant semantic hues (#C94B32/#52C4D6/#D9A13B).
 */
export function getElementAtmospherePalette(z: number): ElementAtmospherePalette {
  const clampedZ = Math.max(1, Math.min(118, Math.round(z)));
  const cached = atmosphereCache.get(clampedZ);
  if (cached) return cached;

  const el = getElementSpectroscopy(clampedZ);
  const pos = getPeriodicPosition(clampedZ);
  const family = getVisualChemicalFamily(clampedZ);
  const spectralLines = getCalibratedSpectralLines(clampedZ);
  const accentSpectralHexes = spectralLines.map((l) => l.color);

  const rawAnti = el.antiHue;
  const ar = Number.parseInt(rawAnti.slice(1, 3), 16);
  const ag = Number.parseInt(rawAnti.slice(3, 5), 16);
  const ab = Number.parseInt(rawAnti.slice(5, 7), 16);
  const [antiH, antiS] = rgbToHslPercent(ar, ag, ab);

  let specHue = antiH;
  if (antiS < 14) {
    const firstHex = spectralLines[0]?.color;
    if (firstHex) {
      const fr = Number.parseInt(firstHex.slice(1, 3), 16);
      const fg = Number.parseInt(firstHex.slice(3, 5), 16);
      const fb = Number.parseInt(firstHex.slice(5, 7), 16);
      specHue = rgbToHslPercent(fr, fg, fb)[0];
    } else {
      specHue = (clampedZ * 47) % 360;
    }
  }

  // Softly tinted architectural studio Z0 backdrop driven by true spectroscopic hue
  const z0MicroShift = ((clampedZ % 5) - 2) * 5;
  const z0Hue = (specHue + z0MicroShift + 360) % 360;
  const z0Sat = 22 + ((clampedZ * 5) % 13); // [22, 34]%
  const z0Light = 86 + (clampedZ % 4); // [86, 89]%
  const z0Rgb = hslPercentToRgb(z0Hue, z0Sat, z0Light);
  const z0Hex = rgbTupleToHex(z0Rgb[0], z0Rgb[1], z0Rgb[2]);
  const z0GradientTopHex = hslTupleToHex(
    z0Hue,
    Math.max(18, z0Sat - 4),
    Math.min(93.5, z0Light + 2.8)
  );
  const z0GradientBotHex = hslTupleToHex(
    z0Hue,
    Math.min(38, z0Sat + 4),
    Math.max(81, z0Light - 3.6)
  );

  // Rich mineral ceramic primary block (rotates out of danger red-orange range [345..28])
  const primHue = specHue >= 345 || specHue <= 28 ? (specHue + 215) % 360 : specHue;
  const primSat = 32 + ((clampedZ * 7) % 17); // [32, 48]%
  let primLight = 24 + (clampedZ % 7); // [24, 30]%
  let primRgb = hslPercentToRgb(primHue, primSat, primLight);
  while (contrastBetweenRgb(z0Rgb, primRgb) < 5.6 && primLight > 18) {
    primLight = Math.max(18, primLight - 1);
    primRgb = hslPercentToRgb(primHue, primSat, primLight);
  }
  const primaryBlockHex = avoidInvariantPaletteCollisions(
    rgbTupleToHex(primRgb[0], primRgb[1], primRgb[2]),
    primHue,
    primSat,
    primLight
  );

  // Medium-tone stone ceramic secondary block (>= 20% L darker than Z0, never washes out)
  let secHue = (primHue + 34 + (clampedZ % 3) * 10) % 360;
  if (secHue >= 345 || secHue <= 24) {
    secHue = (secHue + 44) % 360;
  }
  const secSat = 23 + ((clampedZ * 3) % 13); // [23, 35]%
  const secLight = Math.min(65, Math.max(58, z0Light - 24 - (clampedZ % 3)));
  const secondaryBlockHex = avoidInvariantPaletteCollisions(
    hslTupleToHex(secHue, secSat, secLight),
    secHue,
    secSat,
    secLight
  );

  // Recessed Z2 pocket tint (8% darker than Z0, slightly cooler shift)
  const cavHue = (z0Hue + 12) % 360;
  const cavSat = Math.min(40, z0Sat + 6);
  const cavLight = Math.max(74, z0Light - 8);
  const cavityHex = avoidInvariantPaletteCollisions(
    hslTupleToHex(cavHue, cavSat, cavLight),
    cavHue,
    cavSat,
    cavLight
  );

  // Dominant spectral accent line (prefer calibrated non-danger emission line)
  const nonDangerLine = spectralLines.find((line) => {
    const lr = Number.parseInt(line.color.slice(1, 3), 16);
    const lg = Number.parseInt(line.color.slice(3, 5), 16);
    const lb = Number.parseInt(line.color.slice(5, 7), 16);
    const lh = rgbToHslPercent(lr, lg, lb)[0];
    return lh > 26 && lh < 340;
  });
  const dominantAccentHex = (
    nonDangerLine?.color ??
    spectralLines[0]?.color ??
    '#2B9EB3'
  ).toUpperCase();

  const palette: ElementAtmospherePalette = {
    z: clampedZ,
    family,
    block: pos.block,
    z0Hex,
    z0GradientTopHex,
    z0GradientBotHex,
    primaryBlockHex,
    secondaryBlockHex,
    cavityHex,
    dominantAccentHex,
    accentSpectralHexes
  };
  atmosphereCache.set(clampedZ, palette);
  return palette;
}
