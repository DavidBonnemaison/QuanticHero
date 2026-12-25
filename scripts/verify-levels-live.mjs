#!/usr/bin/env node
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME_PATH = '/usr/bin/google-chrome';
const DEFAULT_PORT = 4179;
const DEFAULT_OUT = '.artifacts/level-previews';
const DEFAULT_LEVELS = [3];

function parseArgs(argv) {
  let levels = [...DEFAULT_LEVELS];
  let port = DEFAULT_PORT;
  let outDir = DEFAULT_OUT;
  let playtest = true;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--levels' && i + 1 < argv.length) {
      levels = argv[++i]
        .split(',')
        .map((s) => Number.parseInt(s.trim(), 10))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 118);
    } else if (arg === '--port' && i + 1 < argv.length) {
      port = Number.parseInt(argv[++i], 10);
    } else if (arg === '--out' && i + 1 < argv.length) {
      outDir = argv[++i];
    } else if (arg === '--no-playtest') {
      playtest = false;
    }
  }
  return { levels, port, outDir, playtest };
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for Vite preview at ${url}`);
}

function startPreviewServer(port) {
  const child = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true
    }
  );
  return child;
}

function killPreviewServer(child) {
  if (!child || child.killed) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      // already gone
    }
  }
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function getHeroState(page) {
  return page.evaluate(() => {
    const game = window.game;
    const scene = game?.scene?.getScene?.('Game');
    const hero = scene?.heroes?.[0];
    if (!hero || !hero.body) return null;
    const bodyText = document.body?.innerText ?? '';
    const won =
      Boolean(scene.levelCompleteOverlay?.visible) ||
      /ELEMENT SYNTHESIZED|ÉLÉMENT SYNTHÉTISÉ|SYNTHESIZED/i.test(bodyText);
    return {
      x: hero.x,
      y: hero.y,
      vx: hero.body.velocity?.x ?? 0,
      vy: hero.body.velocity?.y ?? 0,
      grounded: Boolean(hero.body.blocked?.down || hero.body.touching?.down),
      recoilTimer: hero.recoilTimer ?? 0,
      recoilVx: hero.recoilVx ?? 0,
      won
    };
  });
}

async function playtestLevel3(page, outDir) {
  console.log('  [Playtest Z=3] Starting live Phaser climb (plaque-free)...');
  let reachedMid = false;
  let reachedSummit = false;
  let dir = 1; // 1 = right, -1 = left
  let activeKey = null;
  let spaceHeld = false;

  const setDir = async (nextDir) => {
    const nextKey = nextDir > 0 ? 'ArrowRight' : nextDir < 0 ? 'ArrowLeft' : null;
    if (activeKey === nextKey) return;
    if (activeKey) await page.keyboard.up(activeKey);
    if (nextKey) await page.keyboard.down(nextKey);
    activeKey = nextKey;
  };

  const setSpace = async (hold) => {
    if (spaceHeld === hold) return;
    if (hold) await page.keyboard.down('Space');
    else await page.keyboard.up('Space');
    spaceHeld = hold;
  };

  const startMs = Date.now();
  const maxMs = 28000;
  let ticks = 0;

  try {
    while (Date.now() - startMs < maxMs) {
      ticks++;
      const s = await getHeroState(page);
      if (!s) {
        await sleep(50);
        continue;
      }

      if (s.won) {
        reachedSummit = true;
        console.log(
          `  [Playtest Z=3] ✓ VICTORY! Reached summit portal (${Math.round(s.x)}, ${Math.round(s.y)}) in ${Date.now() - startMs}ms`
        );
        await sleep(450);
        await page.screenshot({ path: path.join(outDir, 'level3_summit.png') });
        break;
      }

      // Detect Mid Checkpoint Terrace arrival (0..222, y=760 -> hero center y=728)
      if (!reachedMid && s.y <= 740 && s.x <= 220 && s.grounded) {
        reachedMid = true;
        console.log(
          `  [Playtest Z=3] ✓ Mid Checkpoint Terrace reached (${Math.round(s.x)}, ${Math.round(s.y)})`
        );
        await setDir(0);
        await setSpace(false);
        await sleep(250);
        await page.screenshot({ path: path.join(outDir, 'level3_mid.png') });
        dir = 1;
      }

      // Always guard recoil with recoilTimer > 0 (never bare recoilVx < 0!)
      if (s.recoilTimer > 0 && s.recoilVx !== 0) {
        dir = s.recoilVx > 0 ? 1 : -1;
      }

      if (!reachedMid) {
        // Lower Neon Chimney: inner shaft x=222..394, exit left onto Mid Terrace (y=760)
        if (s.y + 32 <= 764) {
          dir = -1;
          await setDir(-1);
          await setSpace(false);
        } else if (s.grounded && s.x < 258) {
          dir = 1;
          await setDir(1);
          await setSpace(false);
        } else if (s.grounded && s.x >= 258) {
          dir = 1;
          await setDir(1);
          await setSpace(true);
        } else {
          await setDir(dir);
          await setSpace(s.vy < 0);
        }
      } else {
        // Upper Neon Chimney: inner shaft x=192..364, exit right onto Summit Deck (386..576, y=270)
        if (s.y + 32 <= 278) {
          dir = 1;
          await setDir(1);
          await setSpace(false);
        } else if (s.grounded && s.x < 186) {
          dir = 1;
          await setDir(1);
          await setSpace(false);
        } else if (s.grounded && s.x >= 186) {
          dir = 1;
          await setDir(1);
          await setSpace(true);
        } else {
          await setDir(dir);
          await setSpace(s.vy < 0);
        }
      }

      if (ticks % 20 === 0) {
        console.log(
          `    t=${Date.now() - startMs}ms pos=(${Math.round(s.x)},${Math.round(s.y)}) vy=${Math.round(s.vy)} g=${s.grounded ? 1 : 0} mid=${reachedMid ? 1 : 0} dir=${dir}`
        );
      }
      await sleep(30);
    }
  } finally {
    await setDir(0);
    await setSpace(false);
  }

  if (!reachedMid) {
    throw new Error('Level 3 live playtest failed to reach Mid Checkpoint Terrace');
  }
  if (!reachedSummit) {
    const finalState = await getHeroState(page);
    await page.screenshot({ path: path.join(outDir, 'level3_summit.png') });
    throw new Error(
      `Level 3 live playtest failed to trigger victory portal (final=${JSON.stringify(finalState)})`
    );
  }
}

async function main() {
  const { levels, port, outDir, playtest } = parseArgs(process.argv.slice(2));
  const distIndex = path.resolve(process.cwd(), 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    console.error('Error: dist/index.html not found. Run `npm run build` first.');
    process.exit(1);
  }
  if (levels.length === 0) {
    console.error('Error: No valid levels specified.');
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const baseUrl = `http://127.0.0.1:${port}`;
  const previewProc = startPreviewServer(port);

  const onSignal = () => {
    killPreviewServer(previewProc);
    process.exit(130);
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  let browser = null;
  const pageErrors = [];
  const consoleErrors = [];

  try {
    console.log(`Starting Vite preview on ${baseUrl}...`);
    await waitForServer(baseUrl, 15000);

    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist'
      ]
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // Hydrate Zustand persist store cleanly before setting currentLevel
    await page.goto(`${baseUrl}/levels?god=1`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('[data-testid="periodic-table-root"]', { timeout: 15000 });
    await sleep(350);

    for (const z of levels) {
      console.log(`Verifying Level Z=${z} live...`);
      await page.evaluate((levelId) => {
        const raw = localStorage.getItem('qtmhro');
        const parsed = raw ? JSON.parse(raw) : { state: {}, version: 5 };
        parsed.state = { ...(parsed.state ?? {}), currentLevel: levelId };
        localStorage.setItem('qtmhro', JSON.stringify(parsed));
      }, z);

      await page.goto(`${baseUrl}/game?god=1`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('canvas', { timeout: 15000 });
      await page.waitForFunction(
        () => {
          const s = window.game?.scene?.getScene?.('Game');
          return Boolean(s?.heroes?.[0]?.body);
        },
        { timeout: 15000 }
      );
      await sleep(900);

      const shotPath = path.join(outDir, `level${z}_mobile.png`);
      await page.screenshot({ path: shotPath });
      console.log(`  Captured ${shotPath}`);

      if (z === 3 && playtest) {
        await playtestLevel3(page, outDir);
      }
    }

    if (pageErrors.length > 0 || consoleErrors.length > 0) {
      console.error('Runtime errors detected during live verification:');
      for (const e of pageErrors) console.error('  [pageerror]', e);
      for (const e of consoleErrors) console.error('  [console.error]', e);
      process.exit(1);
    }

    console.log(`\n✓ Live Phaser verification PASSED for levels: ${levels.join(', ')}`);
  } finally {
    await browser?.close();
    killPreviewServer(previewProc);
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  }
}

main().catch((err) => {
  console.error('\n✗ Live Phaser verification FAILED:', err);
  process.exit(1);
});
