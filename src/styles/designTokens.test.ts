import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('DA V1 Wave 1 — Self-Hosted Typography & Maquette Épurée Design Tokens', () => {
  it('uses light alabaster #F3EFE6 theme-color and zero Google Fonts in index.html and vite.config.js', () => {
    const indexHtml = readRepoFile('index.html');
    const viteConfig = readRepoFile('vite.config.js');

    expect(indexHtml).not.toContain('fonts.googleapis.com');
    expect(indexHtml).not.toContain('fonts.gstatic.com');
    expect(indexHtml).not.toContain('VT323');
    expect(indexHtml).toContain('content="#F3EFE6"');
    expect(indexHtml).toContain('background: #F3EFE6');
    expect(indexHtml).toContain('color: #1F2733');
    expect(indexHtml).toContain("'Inter'");

    expect(viteConfig).not.toContain('fonts.googleapis.com');
    expect(viteConfig).not.toContain('fonts.gstatic.com');
    expect(viteConfig).toContain("theme_color: '#F3EFE6'");
    expect(viteConfig).toContain("background_color: '#F3EFE6'");
  });

  it('imports self-hosted Space Grotesk, Inter, JetBrains Mono, and centralized tokens in src/main.tsx', () => {
    const mainTsx = readRepoFile('src/main.tsx');
    expect(mainTsx).not.toContain('@fontsource/silkscreen');
    expect(mainTsx).toContain('@fontsource/space-grotesk/500.css');
    expect(mainTsx).toContain('@fontsource/space-grotesk/600.css');
    expect(mainTsx).toContain('@fontsource/space-grotesk/700.css');
    expect(mainTsx).toContain('@fontsource/inter/400.css');
    expect(mainTsx).toContain('@fontsource/inter/500.css');
    expect(mainTsx).toContain('@fontsource/inter/600.css');
    expect(mainTsx).toContain('@fontsource/inter/700.css');
    expect(mainTsx).toContain('@fontsource/jetbrains-mono/');
    expect(mainTsx).toContain('./styles/tokens.css');
  });

  it('defines canonical light Maquette Épurée tokens and dynamic atom hue variables in src/styles/tokens.css', () => {
    const tokensCss = readRepoFile('src/styles/tokens.css');
    expect(tokensCss).toMatch(/--font-display:\s*['"]Space Grotesk['"]/);
    expect(tokensCss).toMatch(/--font-ui:\s*['"]Inter['"]/);
    expect(tokensCss).toMatch(/--font-mono:\s*['"]JetBrains Mono['"]/);

    expect(tokensCss).toMatch(/--bg-alabaster:\s*#F3EFE6/i);
    expect(tokensCss).toMatch(/--bg-block-s:\s*#F3EFE6/i);
    expect(tokensCss).toMatch(/--bg-block-p:\s*#ECEFF2/i);
    expect(tokensCss).toMatch(/--bg-block-d:\s*#EFE8DA/i);
    expect(tokensCss).toMatch(/--bg-block-f:\s*#E6E8EC/i);

    expect(tokensCss).toMatch(/--surface-card:\s*#F6F3EC/i);
    expect(tokensCss).toMatch(/--surface-stone:\s*#E3DDD0/i);
    expect(tokensCss).toMatch(/--surface-tile:\s*#E7E2D7/i);
    expect(tokensCss).toMatch(/--surface-cavity:\s*#E4DFD4/i);
    expect(tokensCss).toMatch(/--surface-slate:\s*#2F3A4D/i);

    expect(tokensCss).toMatch(/--text-primary:\s*#1F2733/i);
    expect(tokensCss).toMatch(/--text-secondary:\s*#596270/i);
    expect(tokensCss).toMatch(/--text-muted-engraved:\s*#8C877B/i);
    expect(tokensCss).toMatch(/--text-on-slate:\s*#F6F3EC/i);

    expect(tokensCss).toMatch(/--color-danger:\s*#C94B32/i);
    expect(tokensCss).toMatch(/--color-danger-shadow:\s*#9E3520/i);
    expect(tokensCss).toMatch(/--color-danger-edge:\s*#E26A50/i);
    expect(tokensCss).toMatch(/--color-cyan:\s*#52C4D6/i);
    expect(tokensCss).toMatch(/--color-cyan-shadow:\s*#379CB0/i);
    expect(tokensCss).toMatch(/--color-cyan-hero-b:\s*#43B3C6/i);
    expect(tokensCss).toMatch(/--color-ochre:\s*#D9A13B/i);
    expect(tokensCss).toMatch(/--color-ochre-shadow:\s*#B07D20/i);
    expect(tokensCss).toMatch(/--color-sage:\s*#2E8B6E/i);
    expect(tokensCss).toMatch(/--color-plum:\s*#7E4E88/i);
    expect(tokensCss).toMatch(/--color-indigo-lab:\s*#5D5499/i);

    expect(tokensCss).toContain('--radius-chamfer: 4px');
    expect(tokensCss).toContain('--radius-tight: 3px');
    expect(tokensCss).toContain('--shadow-extrude-sm:');
    expect(tokensCss).toContain('--shadow-extrude-md:');
    expect(tokensCss).toContain('--shadow-inset-cavity:');
    expect(tokensCss).toContain('--bevel-highlight:');
    expect(tokensCss).toContain('--ease-crisp: cubic-bezier(0.22, 1, 0.36, 1)');
    expect(tokensCss).toContain('--duration-press: 70ms');
    expect(tokensCss).toContain('--duration-phase: 110ms');
    expect(tokensCss).toContain('--duration-screen: 160ms');
    expect(tokensCss).toMatch(/--atom-hue:\s*#52C4D6/i);
    expect(tokensCss).toMatch(/--atom-anti-hue:\s*#D9A13B/i);
    expect(tokensCss).toContain('background-color: var(--bg-alabaster)');
  });

  it('uses tabular-nums on chrono, timer, and score CSS modules, zero VT323/Orbitron, and relocated ShareModal CSS', () => {
    expect(fs.existsSync(path.join(ROOT, 'src/components/Editor'))).toBe(false);

    const cssFiles = [
      'src/components/Menu.module.css',
      'src/components/LevelSelection.module.css',
      'src/components/LevelFinished.module.css',
      'src/components/QuantumModesHub.module.css',
      'src/components/AcceleratorMode.module.css',
      'src/components/PeriodicTable.module.css',
      'src/components/MoleculeCodex.module.css',
      'src/components/Explanation.module.css',
      'src/components/ShareModal.module.css'
    ];

    for (const file of cssFiles) {
      const css = readRepoFile(file);
      expect(css, `${file} should not reference VT323`).not.toContain('VT323');
      expect(css, `${file} should not reference Orbitron`).not.toContain('Orbitron');
    }

    for (const chronoFile of [
      'src/components/Menu.module.css',
      'src/components/LevelSelection.module.css',
      'src/components/LevelFinished.module.css',
      'src/components/QuantumModesHub.module.css',
      'src/components/AcceleratorMode.module.css'
    ]) {
      expect(
        readRepoFile(chronoFile),
        `${chronoFile} should enforce font-variant-numeric: tabular-nums`
      ).toContain('font-variant-numeric: tabular-nums');
    }
  });

  it('preserves Menu.tsx accessibility/E2E contract (no modern emojis)', () => {
    const menuTsx = readRepoFile('src/components/Menu.tsx');
    const forbiddenEmojis = ['🔊', '🔇', '📳', '📴', '✨', '⚡', '👻', '📤', '✏️', '📱'];
    for (const emoji of forbiddenEmojis) {
      expect(menuTsx).not.toContain(emoji);
    }
  });
});
