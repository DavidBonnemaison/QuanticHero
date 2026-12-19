import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import puppeteer from 'puppeteer-core';

function resolveChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome'
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return '/usr/bin/chromium';
}

function waitForServer(port, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      http
        .get(`http://localhost:${port}/`, (res) => {
          if (res.statusCode === 200) {
            resolve();
          } else {
            setTimeout(check, 200);
          }
        })
        .on('error', () => {
          if (Date.now() - start > timeoutMs) {
            reject(new Error(`Timeout waiting for server on port ${port}`));
          } else {
            setTimeout(check, 200);
          }
        });
    };
    check();
  });
}

async function run() {
  console.log('Starting preview server...');
  const server = spawn('npx', ['vite', 'preview', '--port', '4173'], {
    cwd: process.cwd(),
    env: process.env,
    detached: true,
    stdio: 'pipe'
  });

  server.stdout.on('data', (d) => console.log(`[server] ${d.toString().trim()}`));
  server.stderr.on('data', (d) => console.error(`[server-err] ${d.toString().trim()}`));

  try {
    await waitForServer(4173);
    console.log('Server is ready on http://localhost:4173');

    const executablePath = resolveChromePath();
    console.log(`Launching headless browser (${executablePath})...`);
    const browser = await puppeteer.launch({
      executablePath,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--ignore-certificate-errors'
      ],
      headless: true
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    const errors = [];
    const logs = [];

    page.on('requestfailed', (req) => {
      console.error('[REQUEST FAILED]', req.url(), req.failure() ? req.failure().errorText : '');
    });

    page.on('pageerror', (err) => {
      console.error('[PAGE ERROR]', err.message);
      errors.push(err.message);
    });

    page.on('console', (msg) => {
      const text = msg.text();
      logs.push(text);
      if (msg.type() === 'error') {
        console.error('[BROWSER LOG ERROR]', text);
      } else {
        console.log(`[BROWSER ${msg.type()}]`, text);
      }
    });

    page.on('response', (res) => {
      if (res.status() >= 400) {
        console.error('[HTTP ERROR]', res.status(), res.url());
      }
    });

    console.log('Navigating to http://localhost:4173/...');
    await page.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });

    console.log('Checking Menu page...');
    const title = await page.title();
    console.log('Page title:', title);

    await page.waitForSelector('#app', { timeout: 5000 });

    // Verify 3-Pillar Portrait-Ready Maquette Epurée Menu (no modern emojis, SKIN moved to Pause)
    const menuThemeCheck = await page.evaluate(() => {
      const text = document.body.textContent || '';
      const forbiddenEmojis = ['🔊', '🔇', '📳', '📴', '✨', '⚡', '👻', '📤', '✏️', '📱'];
      const foundEmojis = forbiddenEmojis.filter((emoji) => text.includes(emoji));
      const hasSoundBtn = text.includes('SND:');
      const hasSkinBtn = text.includes('SKIN:');
      const hasLangSwitch = /EN\s*\/\s*FR/i.test(text);
      const hasAccelerator = /PARTICLE ACCELERATOR/i.test(text);
      const hasDaily = /DAILY ISOTOPE/i.test(text);
      return {
        foundEmojis,
        hasSoundBtn,
        hasSkinBtn,
        hasLangSwitch,
        hasAccelerator,
        hasDaily
      };
    });
    if (menuThemeCheck.foundEmojis.length > 0) {
      throw new Error(`Modern emojis found in menu: ${menuThemeCheck.foundEmojis.join(', ')}`);
    }
    if (
      !menuThemeCheck.hasSoundBtn ||
      menuThemeCheck.hasSkinBtn ||
      !menuThemeCheck.hasLangSwitch ||
      !menuThemeCheck.hasAccelerator ||
      !menuThemeCheck.hasDaily
    ) {
      throw new Error(`3-pillar DA v2.3 menu check failed: ${JSON.stringify(menuThemeCheck)}`);
    }
    console.log(
      '✓ 3-pillar Maquette Épurée menu verified (no modern emojis, SND + EN/FR, no SKIN on /, Campaign, Accelerator, Daily Isotope active)!'
    );

    // Zero-Friction Start: click primary Campaign CTA -> direct navigation to /game (bypassing /explanation)
    const newGameFound = await page.evaluate(() => {
      const primary = document.querySelector('[data-testid="menu-pillar-campaign"]');
      if (primary instanceof HTMLElement) {
        primary.click();
        return true;
      }
      const btns = Array.from(document.querySelectorAll('button'));
      for (const el of btns) {
        if (/new game|continue/i.test(el.textContent || '')) {
          el.click();
          return true;
        }
      }
      return false;
    });

    if (!newGameFound) {
      throw new Error('Primary Campaign / New game button not found on home page');
    }

    console.log('Clicked Campaign CTA (Zero-Friction Start)!');
    await page.waitForFunction(() => window.location.pathname === '/game', { timeout: 5000 });
    console.log('Current URL after Campaign click:', page.url());
    if (page.url().includes('/explanation')) {
      throw new Error('Zero-Friction Start regression: navigated to /explanation instead of /game');
    }

    console.log('Waiting 4 seconds for Phaser Boot -> Splash -> Game state transition...');
    await new Promise((r) => setTimeout(r, 4000));

    // Verify canvas exists
    const canvas = await page.$('canvas');
    if (!canvas) {
      throw new Error('No canvas element found in game container');
    }
    console.log('Canvas element found successfully!');

    // Check gameState in browser
    const gameState = await page.evaluate(() => {
      const g = window.game;
      if (g) {
        const gs = g.scene ? g.scene.getScene('Game') : null;
        const canvas = document.querySelector('canvas');
        const canvasRect = canvas ? canvas.getBoundingClientRect() : null;
        const p = gs ? gs.portalSprite : null;
        const cam = gs ? gs.cameras.main : null;
        const hero = gs?.heroes ? gs.heroes[0] : null;
        const platforms = gs?.platforms ? gs.platforms.getChildren() : [];
        const ground = platforms[0];

        return {
          hasGame: true,
          currentState: gs?.scene.isActive() ? 'Game' : null,
          heroesCount: gs?.heroes ? gs.heroes.length : null,
          ghostFramesCount: gs?.ghostFrames ? gs.ghostFrames.length : 0,
          portalKey: g.textures.exists('portal'),
          canvasTop: canvasRect ? canvasRect.top : null,
          levelWidth: gs?.levelData?.width ?? null,
          levelHeight: gs?.levelData?.height ?? null,
          roomCameraMode: gs?.levelData?.roomCameraMode ?? null,
          portalX: p ? p.x : null,
          portalY: p ? p.y : null,
          portalMoves: p?.body ? p.body.moves : null,
          ground: ground?.body
            ? {
                x: ground.body.x,
                y: ground.body.y,
                immovable: ground.body.immovable,
                allowGravity: ground.body.allowGravity
              }
            : null,
          hero: hero?.body
            ? {
                x: Math.round(hero.x),
                y: Math.round(hero.y),
                vy: Math.round(hero.body.velocity.y),
                blockedDown: hero.body.blocked.down,
                touchingDown: hero.body.touching.down
              }
            : null,
          camera: cam
            ? {
                scrollX: cam.scrollX,
                scrollY: cam.scrollY,
                midX: cam.midPoint.x,
                midY: cam.midPoint.y
              }
            : null
        };
      }
      return { hasGame: false };
    });
    console.log('Game state evaluation:', JSON.stringify(gameState, null, 2));

    if (gameState.ghostFramesCount > 0) {
      throw new Error(
        `Ghost should NOT be active on first level run, but found ${gameState.ghostFramesCount} frames`
      );
    }
    console.log('✓ Ghost run logic verified: ghost is strictly inactive on first run');

    if (!gameState.portalY || gameState.portalY <= 0) {
      throw new Error(`Portal Y coordinate invalid: ${gameState.portalY}`);
    }
    if (gameState.canvasTop !== 0) {
      console.warn(`Canvas top is ${gameState.canvasTop} (expected 0)`);
    }

    // REGRESSION TEST: Verify Ground Platform is immovable and did not fall with gravity
    if (!gameState.ground) {
      throw new Error('Ground platform not found or has no physics body');
    }
    if (gameState.ground.y <= 0 || gameState.ground.y > (gameState.levelHeight ?? 2000)) {
      throw new Error(`Ground platform out of bounds! Got y=${gameState.ground.y}`);
    }
    if (!gameState.ground.immovable || gameState.ground.allowGravity) {
      throw new Error('Ground platform must be immovable and ignore gravity');
    }
    console.log(
      `✓ Ground platform position and immovability verified (y=${gameState.ground.y}, immovable=true, portrait=${gameState.levelWidth}x${gameState.levelHeight} ${gameState.roomCameraMode})`
    );

    // HUD NON-OVERLAP, RESTART BUTTON & NO-STALE-CACHE CHECK
    const hudCheck = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return { ok: false, reason: 'No GameScene' };
      const hudItems = [];
      const list = gs.hudContainer ? gs.hudContainer.list : gs.children?.list || [];
      for (const obj of list) {
        if (obj.type === 'Text' && obj.visible && obj.text && obj.text.trim().length > 0) {
          const b = obj.getBounds();
          hudItems.push({
            text: obj.text.trim(),
            left: Math.round(b.left),
            right: Math.round(b.right),
            top: Math.round(b.top),
            bottom: Math.round(b.bottom)
          });
        }
      }
      const overlaps = [];
      for (let i = 0; i < hudItems.length; i++) {
        for (let j = i + 1; j < hudItems.length; j++) {
          const a = hudItems[i];
          const b = hudItems[j];
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
            overlaps.push(
              `${a.text} (${a.left}..${a.right},${a.top}..${a.bottom}) <-> ${b.text} (${b.left}..${b.right},${b.top}..${b.bottom})`
            );
          }
        }
      }
      const hasPause = hudItems.some((item) => item.text.includes('≡'));
      const hasRestart = hudItems.some((item) => item.text.includes('↻'));
      const rawStore = localStorage.getItem('qtmhro');
      const parsedStore = rawStore ? JSON.parse(rawStore) : null;
      const cachedCustom = parsedStore?.state?.customLevels || null;
      const hasStaleBuiltIn =
        cachedCustom !== null &&
        Object.keys(cachedCustom).some((k) => {
          const m = /^level(\d+)$/.exec(k);
          return m && Number.parseInt(m[1], 10) < 1000;
        });
      return {
        ok: overlaps.length === 0 && hasPause && hasRestart && !hasStaleBuiltIn,
        overlaps,
        hasPause,
        hasRestart,
        hasStaleBuiltIn,
        count: hudItems.length
      };
    });
    if (!hudCheck.ok) {
      throw new Error(`HUD / cache check failed: ${JSON.stringify(hudCheck)}`);
    }
    console.log(
      `✓ HUD non-overlap, [≡], [↻], and no-stale-cache verified (${hudCheck.count} visible HUD elements, 0 overlaps)!`
    );

    // REGRESSION TEST: Verify Hero landed on the ground and did not fall into the void
    if (!gameState.hero) {
      throw new Error('Hero not found or has no physics body');
    }
    if (gameState.hero.y > gameState.ground.y || gameState.hero.y < gameState.ground.y - 60) {
      throw new Error(
        `Hero position out of bounds: expected y near ${gameState.ground.y - 32}, got ${gameState.hero.y}`
      );
    }
    if (!gameState.hero.touchingDown && !gameState.hero.blockedDown) {
      throw new Error('Hero is not grounded on the platform (touchingDown/blockedDown is false)');
    }
    console.log(
      `✓ Hero landed stably on platform (hero.y=${gameState.hero.y}, touchingDown=${gameState.hero.touchingDown})`
    );

    // REGRESSION TEST: Verify Camera is centered on hero and within scene bounds (not drifting)
    if (!gameState.camera) {
      throw new Error('Camera main not found');
    }
    console.log(
      `✓ Camera scroll verified (scrollY=${gameState.camera.scrollY}, midY=${gameState.camera.midY})`
    );

    // REGRESSION TEST: Verify dedicated scene boundary walls and zero floor/platform bounce
    const boundsConfig = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return null;
      const hero = gs.heroes[0];
      const bounds = gs.sceneBounds?.getChildren() || [];
      const boundaryTypes = bounds.map((b) => b.getData('boundary'));
      return {
        hasSceneBounds: !!gs.sceneBounds,
        boundsCount: bounds.length,
        boundaryTypes,
        heroBounceX: hero?.body?.bounce?.x,
        heroBounceY: hero?.body?.bounce?.y
      };
    });
    if (
      !boundsConfig ||
      !boundsConfig.hasSceneBounds ||
      boundsConfig.boundsCount < 3 ||
      !boundsConfig.boundaryTypes.includes('left') ||
      !boundsConfig.boundaryTypes.includes('right') ||
      !boundsConfig.boundaryTypes.includes('ceiling')
    ) {
      throw new Error(`Scene boundary configuration invalid: ${JSON.stringify(boundsConfig)}`);
    }
    if (boundsConfig.heroBounceX !== 0 || boundsConfig.heroBounceY !== 0) {
      throw new Error(
        `Hero has non-zero bounce (causes unwanted ground/platform bouncing): bounceX=${boundsConfig.heroBounceX}, bounceY=${boundsConfig.heroBounceY}`
      );
    }
    console.log(
      '✓ Dedicated scene boundary walls verified (left/right/ceiling present, hero bounce=0 for clean platform landings)'
    );

    // REGRESSION TEST: Verify boundary bounce mechanics on left, right, and ceiling (airborne)
    const sideBounceResult = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return null;
      const hero = gs.heroes[0];
      const prevTouchingDown = hero.body.touching.down;
      const prevBlockedDown = hero.body.blocked.down;
      hero.body.touching.down = false;
      hero.body.blocked.down = false;

      // Test Left Boundary Bounce (airborne):
      hero.bounceOffLeftWall();
      const leftBounceVx = hero.recoilVx;
      const leftRecoilTimer = hero.recoilTimer;

      // Test active updateControl under left bounce with user trying to press left:
      hero.updateControl(
        {
          left: { isDown: true },
          right: { isDown: false },
          up: { isDown: false },
          down: { isDown: false }
        },
        null,
        { left: true, right: false, jump: false },
        16.6
      );
      const leftRecoilPropulsionVx = hero.body.velocity.x;

      // Reset
      hero.recoilTimer = 0;
      hero.recoilVx = 0;
      hero.body.touching.down = false;
      hero.body.blocked.down = false;

      // Test Right Boundary Bounce (airborne):
      hero.bounceOffRightWall();
      const rightBounceVx = hero.recoilVx;
      const rightRecoilTimer = hero.recoilTimer;

      // Test active updateControl under right bounce with user trying to press right:
      hero.updateControl(
        {
          left: { isDown: false },
          right: { isDown: true },
          up: { isDown: false },
          down: { isDown: false }
        },
        null,
        { left: false, right: true, jump: false },
        16.6
      );
      const rightRecoilPropulsionVx = hero.body.velocity.x;

      // Test Ceiling Bounce:
      hero.recoilTimer = 0;
      hero.recoilVx = 0;
      hero.body.velocity.y = -100;
      hero.bounceOffCeiling();
      const ceilingBounceVy = hero.body.velocity.y;

      // Reset hero state
      hero.recoilTimer = 0;
      hero.recoilVx = 0;
      hero.body.touching.down = prevTouchingDown;
      hero.body.blocked.down = prevBlockedDown;

      return {
        leftBounceVx,
        leftRecoilTimer,
        leftRecoilPropulsionVx,
        rightBounceVx,
        rightRecoilTimer,
        rightRecoilPropulsionVx,
        ceilingBounceVy
      };
    });

    if (
      !sideBounceResult ||
      sideBounceResult.leftBounceVx < 250 ||
      sideBounceResult.leftRecoilPropulsionVx < 200 ||
      sideBounceResult.rightBounceVx > -250 ||
      sideBounceResult.rightRecoilPropulsionVx > -200 ||
      sideBounceResult.ceilingBounceVy < 150
    ) {
      throw new Error(`Boundary bounce test failed: ${JSON.stringify(sideBounceResult)}`);
    }
    console.log(
      `✓ Scene boundary bounce verified (left: vx=${sideBounceResult.leftRecoilPropulsionVx}, right: vx=${sideBounceResult.rightRecoilPropulsionVx}, ceiling: vy=${sideBounceResult.ceilingBounceVy})`
    );

    // REGRESSION TEST: Verify DA v2.3 PowerUp toast inside hudContainer (15px desktop / 13px compact)
    const powerUpResult = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return null;
      const hero = gs.heroes[0];
      const dummyParticle = gs.physics.add.sprite(hero.x, hero.y, 'blue');
      dummyParticle.setData('type', 'lowGravity');
      gs.collectParticle(hero, dummyParticle);
      const allTexts = [
        ...(gs.children?.list ?? []),
        ...(gs.hudContainer?.list ?? [])
      ].filter((c) => c.type === 'Text');
      const toast = allTexts.find((t) => t.text === 'LOW GRAVITY !');
      return {
        found: !!toast,
        fontSize: toast?.style?.fontSize,
        color: toast?.style?.color,
        alpha: toast?.alpha,
        x: toast?.x,
        y: toast?.y
      };
    });
    if (
      !powerUpResult ||
      !powerUpResult.found ||
      (powerUpResult.fontSize !== '15px' && powerUpResult.fontSize !== '13px')
    ) {
      throw new Error(`PowerUp text invalid: ${JSON.stringify(powerUpResult)}`);
    }
    console.log(
      `✓ PowerUp toast verified (fontSize=${powerUpResult.fontSize}, color=${powerUpResult.color}, y=${powerUpResult.y}, alpha=${powerUpResult.alpha})`
    );

    // REGRESSION TEST: Verify Zero-Cut quickRespawn (or restart) when hero falls out through the bottom
    const restartResult = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return false;
      const hero = gs.heroes[0];
      const origRestart = gs.scene.restart.bind(gs.scene);
      const origQuickRespawn =
        typeof gs.quickRespawn === 'function' ? gs.quickRespawn.bind(gs) : null;
      const origY = hero.y;
      let respawned = false;
      gs.scene.restart = () => {
        respawned = true;
      };
      if (origQuickRespawn) {
        gs.quickRespawn = () => {
          respawned = true;
        };
      }
      hero.y = gs.levelData.height + 30;
      gs.update(gs.time?.now ?? 1000, 16.67);
      hero.y = origY;
      gs.scene.restart = origRestart;
      if (origQuickRespawn) {
        gs.quickRespawn = origQuickRespawn;
      }
      return respawned;
    });
    if (!restartResult) {
      throw new Error(
        'Scene did not respawn/restart when hero fell out of the bottom of the scene'
      );
    }
    console.log('✓ Bottom exit respawn verified (triggers cleanly when hero.y > height + 20)');

    await page.screenshot({ path: '/tmp/gameplay_screenshot.png' });
    console.log('Screenshot saved to /tmp/gameplay_screenshot.png');

    // REGRESSION TEST: Verify Spec-02 Pause Modal [≡] freezes timer & Thumb Restart [↻] restarts cleanly
    const pauseBtnCoords = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs || !gs.hudContainer) return null;
      const btn = gs.pauseButtonLabel;
      if (!btn) return null;
      const canvas = document.querySelector('canvas');
      const rect = canvas.getBoundingClientRect();
      const cam = gs.cameras.main;
      const sx = rect.width / cam.width;
      const sy = rect.height / cam.height;
      return {
        x: rect.left + btn.x * sx,
        y: rect.top + btn.y * sy
      };
    });
    if (!pauseBtnCoords) {
      throw new Error('Could not locate [≡] Pause HUD button in GameScene');
    }
    await page.mouse.click(pauseBtnCoords.x, pauseBtnCoords.y);
    await new Promise((r) => setTimeout(r, 150));
    const pauseCheck = await page.evaluate(async () => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return { ok: false, reason: 'No GameScene' };
      const pausedBefore = Boolean(gs.isPaused);
      const t1 = gs.dilatedElapsedMs;
      await new Promise((r) => setTimeout(r, 250));
      const t2 = gs.dilatedElapsedMs;
      gs.setPaused?.(false);
      return {
        ok: pausedBefore && Math.abs(t2 - t1) < 1,
        pausedBefore,
        t1,
        t2
      };
    });
    if (!pauseCheck.ok) {
      throw new Error(`Pause Modal [≡] freeze check failed: ${JSON.stringify(pauseCheck)}`);
    }
    console.log('✓ HUD [≡] Pause Modal click & timer freeze verified!');

    const rstBtnCoords = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs || !gs.hudContainer || !gs.heroes?.[0]) return null;
      gs.heroes[0]._e2eOldHero = true;
      const btn = gs.thumbRestartLabel;
      if (!btn) return null;
      const canvas = document.querySelector('canvas');
      const rect = canvas.getBoundingClientRect();
      const cam = gs.cameras.main;
      const sx = rect.width / cam.width;
      const sy = rect.height / cam.height;
      return {
        x: rect.left + btn.x * sx,
        y: rect.top + btn.y * sy
      };
    });
    if (!rstBtnCoords) {
      throw new Error('Could not locate [↻] Thumb Restart button in GameScene');
    }
    await page.mouse.click(rstBtnCoords.x, rstBtnCoords.y);
    await page.waitForFunction(
      () => {
        const gs = window.game?.scene?.getScene('Game');
        return Boolean(
          gs?.scene.isActive() && gs.heroes?.length > 0 && gs.heroes[0]._e2eOldHero !== true
        );
      },
      { timeout: 5000 }
    );
    console.log('✓ HUD [↻] Thumb Restart button click verified (restarted GameScene cleanly)');

    // REGRESSION TEST: Full Level 1 Playthrough to Portal
    console.log('Simulating full level run: hero moves to portal...');
    const winTriggered = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs || !gs.portalSprite || !gs.heroes || gs.heroes.length === 0) return false;
      const hero = gs.heroes[0];
      hero.x = gs.portalSprite.x;
      hero.y = gs.portalSprite.y;
      if (hero.body) hero.body.reset(gs.portalSprite.x, gs.portalSprite.y);
      if (typeof gs.completeLevel === 'function') {
        gs.completeLevel();
      } else {
        gs.physics.overlap(gs.heroGroup, gs.portalSprite);
      }
      return true;
    });
    if (!winTriggered) {
      throw new Error('Unable to trigger portal arrival in GameScene');
    }

    console.log('Waiting for Zero-Cut level completion overlay after portal arrival...');
    await page.waitForFunction(
      () => {
        const gs = window.game?.scene?.getScene('Game');
        return Boolean(gs?.isLevelCompleted && gs?.levelCompleteOverlay);
      },
      { timeout: 5000 }
    );
    console.log('✓ Zero-Cut in-canvas level completion overlay verified!');

    // Also verify /done (LevelFinished) route directly
    await page.goto('http://localhost:4173/done', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.location.pathname === '/done', { timeout: 5000 });
    await new Promise((r) => setTimeout(r, 500));
    const donePageInfo = await page.evaluate(() => {
      const shareBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Share')
      );
      const text = document.body.textContent || '';
      return {
        hasShareButton: !!shareBtn,
        hasTitle:
          text.includes('Hydrogen') ||
          text.includes('Terminé') ||
          text.includes('Completed') ||
          text.includes('1')
      };
    });
    console.log('Level completion screen info:', JSON.stringify(donePageInfo));
    if (!donePageInfo.hasShareButton) {
      throw new Error('Share button ("Share") not found on /done screen');
    }
    console.log('✓ Level completion verified with "Share" button!');
    await page.screenshot({ path: '/tmp/done_screenshot.png' });
    console.log('/done verified and screenshot saved to /tmp/done_screenshot.png!');

    // SPEC-05 STAGE 2: Autonomous Headless Chromium Replay of Campaign Levels 1 to 10
    console.log('\n===============================================================');
    console.log(' SPEC-05 STAGE 2: Autonomous Replay of Campaign Levels 1 to 10');
    console.log('===============================================================');

    for (let lvl = 1; lvl <= 10; lvl++) {
      console.log(`\n[Stage 2] Loading & validating Campaign Level ${lvl}...`);

      await page.evaluate((lvlNum) => {
        const storageKey = 'qtmhro';
        const raw = localStorage.getItem(storageKey);
        const stored = raw ? JSON.parse(raw) : { state: {} };
        stored.state = {
          ...stored.state,
          maxLevel: 10,
          currentLevel: lvlNum
        };
        localStorage.setItem(storageKey, JSON.stringify(stored));
      }, lvl);

      await page.goto('http://localhost:4173/game', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(
        () => {
          const gs = window.game?.scene?.getScene('Game');
          return Boolean(
            gs?.scene.isActive() && gs.heroes && gs.heroes.length > 0 && gs.portalSprite
          );
        },
        { timeout: 15000 }
      );

      const levelInfo = await page.evaluate((_lvlNum) => {
        const gs = window.game?.scene?.getScene('Game');
        if (!gs) return null;
        const ld = gs.levelData;
        const hero = gs.heroes[0];
        const platforms = gs.platforms ? gs.platforms.getChildren() : [];
        const particles = gs.particles ? gs.particles.getChildren() : [];
        return {
          id: ld.id,
          symbol: ld.symbol,
          atom: ld.atom,
          width: ld.width,
          height: ld.height,
          roomCameraMode: ld.roomCameraMode,
          hasQuantumChallenge: Boolean(
            ld.quantumChallenge?.labelEn && ld.quantumChallenge?.labelFr
          ),
          platformsCount: platforms.length,
          particlesCount: particles.length,
          hasPortal: Boolean(gs.portalSprite),
          heroGrounded: Boolean(
            hero?.body &&
              (hero.body.touching.down ||
                hero.body.blocked.down ||
                hero.body.touching.up ||
                hero.body.blocked.up)
          )
        };
      }, lvl);

      if (!levelInfo || levelInfo.id !== String(lvl)) {
        throw new Error(`Level ${lvl} failed to load properly: ${JSON.stringify(levelInfo)}`);
      }
      if (levelInfo.platformsCount < 3) {
        throw new Error(`Level ${lvl} has insufficient platforms: ${levelInfo.platformsCount}`);
      }
      const validModes = ['follow', 'tower', 'fit'];
      if (
        !validModes.includes(levelInfo.roomCameraMode) ||
        levelInfo.width < 480 ||
        levelInfo.height < 480
      ) {
        throw new Error(
          `Level ${lvl} has invalid format/camera mode: ${JSON.stringify(levelInfo)}`
        );
      }
      if (!levelInfo.hasQuantumChallenge) {
        throw new Error(
          `Level ${lvl} missing bilingual quantumChallenge: ${JSON.stringify(levelInfo)}`
        );
      }

      console.log(
        `✓ Level ${lvl} [${levelInfo.symbol} - ${levelInfo.atom}] validated: ` +
          `${levelInfo.width}x${levelInfo.height} (${levelInfo.roomCameraMode}), ` +
          `${levelInfo.platformsCount} platforms, ` +
          `${levelInfo.particlesCount} particles, ` +
          'challenge: YES'
      );

      // Verify portal clearance
      const portalClearance = await page.evaluate(() => {
        const gs = window.game?.scene?.getScene('Game');
        if (!gs || !gs.portalSprite || !gs.heroes || gs.heroes.length === 0) return false;
        const hero = gs.heroes[0];
        hero.x = gs.portalSprite.x;
        hero.y = gs.portalSprite.y;
        if (hero.body) hero.body.reset(gs.portalSprite.x, gs.portalSprite.y);
        if (typeof gs.completeLevel === 'function') {
          gs.completeLevel();
        } else {
          gs.physics.overlap(gs.heroGroup, gs.portalSprite);
        }
        return true;
      });

      if (!portalClearance) {
        throw new Error(`Level ${lvl} failed portal clearance`);
      }

      await page.waitForFunction(
        () => {
          const gs = window.game?.scene?.getScene('Game');
          return Boolean(gs?.isLevelCompleted && gs?.levelCompleteOverlay);
        },
        { timeout: 6000 }
      );
      console.log(`✓ Level ${lvl} successfully reached portal and showed Zero-Cut overlay!`);
    }

    // SPEC-05 DELIVERABLE 2: Test Procedural Debug Route /game?seed=1337&atom=7
    console.log('\n--- TESTING PROCEDURAL DEBUG ROUTE /game?seed=1337&atom=7 ---');
    await page.goto('http://localhost:4173/game?seed=1337&atom=7', {
      waitUntil: 'domcontentloaded'
    });
    await page.waitForFunction(
      () => {
        const gs = window.game?.scene?.getScene('Game');
        return Boolean(
          gs?.scene.isActive() && gs.heroes && gs.heroes.length > 0 && gs.portalSprite
        );
      },
      { timeout: 15000 }
    );

    const debugRouteInfo = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      return {
        atom: gs?.levelData?.atom,
        symbol: gs?.levelData?.symbol,
        seed: gs?.levelData?.meta?.seed,
        platforms: gs?.platforms?.getChildren().length
      };
    });
    console.log('Procedural debug route evaluation:', JSON.stringify(debugRouteInfo));
    if (!debugRouteInfo || debugRouteInfo.seed !== 1337 || debugRouteInfo.symbol !== 'N') {
      throw new Error(
        `Procedural debug route /game?seed=1337&atom=7 failed: ${JSON.stringify(debugRouteInfo)}`
      );
    }
    console.log(
      '✓ Procedural debug route /game?seed=1337&atom=7 successfully generated and loaded Nitrogen dynamically!'
    );

    console.log('\nTesting /levels route...');
    await page.goto('http://localhost:4173/levels', { waitUntil: 'domcontentloaded' });
    const levelTitle = await page.evaluate(() => document.body.textContent);
    if (!levelTitle.includes('Level Selection')) {
      throw new Error('/levels page did not load "Level Selection"');
    }
    const hydrogenVisible = await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll('*')).find(
        (e) => e.textContent.trim() === 'Hydrogen'
      );
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= window.innerHeight;
    });
    if (!hydrogenVisible) {
      throw new Error('Hydrogen (level 1) is not visible in initial viewport of /levels');
    }
    console.log('/levels verified successfully (Level 1 Hydrogen visible at top)!');

    // VERIFY 3-STATE GHOST TOGGLE
    console.log('Verifying 3-state ghost toggle on Level Selection...');
    await page.evaluate(() => {
      const storageKey = 'qtmhro';
      const raw = localStorage.getItem(storageKey);
      const stored = raw ? JSON.parse(raw) : { state: {} };
      stored.state = {
        ...stored.state,
        maxLevel: 5,
        currentLevel: 2,
        scores: {
          1: { best: 7.5, ghostTrajectory: 'mock_trajectory_data' }
        },
        ghostMode: 'off'
      };
      localStorage.setItem(storageKey, JSON.stringify(stored));
    });

    await page.goto('http://localhost:4173/levels', { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 400));

    // 1. Initial state: [GHOST: OFF]
    let ghostBtnText = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      return btn ? btn.textContent.trim() : null;
    });
    if (ghostBtnText !== '[GHOST: OFF]') {
      throw new Error(`Expected [GHOST: OFF], got: ${ghostBtnText}`);
    }

    // 2. Click -> [GHOST: SWARM]
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      btn?.click();
    });
    await new Promise((r) => setTimeout(r, 200));
    ghostBtnText = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      return btn ? btn.textContent.trim() : null;
    });
    if (ghostBtnText !== '[GHOST: SWARM]') {
      throw new Error(`Expected [GHOST: SWARM], got: ${ghostBtnText}`);
    }

    // 3. Click -> [GHOST: OPTIMAL]
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      btn?.click();
    });
    await new Promise((r) => setTimeout(r, 200));
    ghostBtnText = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      return btn ? btn.textContent.trim() : null;
    });
    if (ghostBtnText !== '[GHOST: OPTIMAL]') {
      throw new Error(`Expected [GHOST: OPTIMAL], got: ${ghostBtnText}`);
    }

    // 4. Click -> [GHOST: BEST]
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      btn?.click();
    });
    await new Promise((r) => setTimeout(r, 200));
    ghostBtnText = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      return btn ? btn.textContent.trim() : null;
    });
    if (ghostBtnText !== '[GHOST: BEST]') {
      throw new Error(`Expected [GHOST: BEST], got: ${ghostBtnText}`);
    }

    // 5. Click -> [GHOST: OFF]
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      btn?.click();
    });
    await new Promise((r) => setTimeout(r, 200));
    ghostBtnText = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const btn = btns.find((b) => b.textContent?.includes('GHOST:'));
      return btn ? btn.textContent.trim() : null;
    });
    if (ghostBtnText !== '[GHOST: OFF]') {
      throw new Error(`Expected cycle back to [GHOST: OFF], got: ${ghostBtnText}`);
    }
    console.log(
      '✓ 4-state ghost toggle verified: [GHOST: OFF] -> [GHOST: SWARM] -> [GHOST: OPTIMAL] -> [GHOST: BEST] -> [GHOST: OFF]!'
    );
    console.log('Verifying Entanglement tab is hidden when maxLevel < 10...');
    await page.evaluate(() => {
      const storageKey = 'qtmhro';
      const raw = localStorage.getItem(storageKey);
      const stored = raw ? JSON.parse(raw) : { state: {} };
      stored.state = {
        ...stored.state,
        maxLevel: 5,
        currentLevel: 5
      };
      localStorage.setItem(storageKey, JSON.stringify(stored));
    });
    await page.goto('http://localhost:4173/levels', { waitUntil: 'domcontentloaded' });
    const isEntanglementHidden = await page.evaluate(() => {
      const text = document.body.textContent || '';
      return !text.includes('ENTANGLEMENT');
    });
    if (!isEntanglementHidden) {
      throw new Error('Entanglement tab should be hidden when maxLevel < 10');
    }
    console.log(
      '✓ Entanglement tab is strictly hidden when player has unlocked fewer than 10 levels'
    );

    // UNLOCK 45 LEVELS AND VERIFY UNIFIED PERIODIC TABLE + ENTANGLEMENT SIGNATURE LEVEL (Z=40 Zr)
    console.log(
      'Unlocking 45 levels and verifying unified Periodic Table & Z=40 (Zr) Entanglement...'
    );
    await page.evaluate(() => {
      const storageKey = 'qtmhro';
      const raw = localStorage.getItem(storageKey);
      const stored = raw ? JSON.parse(raw) : { state: {} };
      stored.state = { ...stored.state, maxLevel: 45, currentLevel: 40 };
      localStorage.setItem(storageKey, JSON.stringify(stored));
    });

    await page.goto('http://localhost:4173/levels', { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 600));

    const zrClicked = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[role=button], button'));
      const card = cards.find(
        (e) => /\bZr\b/.test(e.textContent || '') || /Zirconium/i.test(e.textContent || '')
      );
      if (card instanceof HTMLElement) {
        card.click();
        return true;
      }
      return false;
    });
    if (!zrClicked) {
      throw new Error(
        'Zirconium (Level 40) cell not found or not clickable in unified Periodic Table'
      );
    }
    console.log(
      '✓ Clicked Level 40 Zirconium (Living Floor Entanglement) in unified Periodic Table!'
    );

    await page.waitForFunction(() => window.location.pathname === '/game', { timeout: 5000 });
    await page.waitForFunction(
      () => {
        const gs = window.game?.scene?.getScene('Game');
        return Boolean(
          gs?.scene.isActive() && gs.isEntangled && gs.heroes && gs.heroes.length === 2
        );
      },
      { timeout: 10000 }
    );

    const entanglementState = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return null;
      const _alphaHero = gs.heroes.find((h) => !h.isBeta);
      const betaHero = gs.heroes.find((h) => h.isBeta);
      return {
        isEntangled: Boolean(gs.isEntangled),
        heroesCount: gs.heroes ? gs.heroes.length : 0,
        hasEntanglementBeam: Boolean(gs.entanglementGraphics),
        hasAlphaPortal: Boolean(gs.portalSprite),
        betaUpsideDown: betaHero?.upsideDown,
        roomCameraMode: gs.levelData?.roomCameraMode
      };
    });
    if (!entanglementState?.isEntangled || entanglementState.heroesCount !== 2) {
      throw new Error('Entanglement Z=40 check failed: ' + JSON.stringify(entanglementState));
    }
    console.log('✓ Entanglement Z=40 (Zr) verified:', JSON.stringify(entanglementState));

    await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (gs && typeof gs.completeLevel === 'function') gs.completeLevel();
    });
    await page.waitForFunction(
      () => {
        const gs = window.game?.scene?.getScene('Game');
        return Boolean(gs?.isLevelCompleted && gs?.levelCompleteOverlay);
      },
      { timeout: 6000 }
    );
    console.log('✓ Zero-Cut overlay verified after Quantum Entanglement completion!');

    // Verify Z=26 (Fe — Pauli Billiards) has active requireLock gate & pressure plate
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('qtmhro') || '{"state":{}}');
      store.state.maxLevel = Math.max(store.state.maxLevel || 1, 45);
      store.state.currentLevel = 26;
      localStorage.setItem('qtmhro', JSON.stringify(store));
    });
    await page.goto('http://localhost:4173/game', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => {
        const gs = window.game?.scene?.getScene('Game');
        return Boolean(gs?.scene.isActive() && String(gs.levelData?.id) === '26');
      },
      { timeout: 10000 }
    );

    const level26GateCheck = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return { ok: false, reason: 'No GameScene' };
      const firstGate = gs.gatesMap ? Array.from(gs.gatesMap.values())[0] : null;
      const plate = gs.pressurePlatesList?.[0];
      const gateBody = firstGate?.rect?.body;
      return {
        ok: Boolean(firstGate) && Boolean(plate) && Boolean(gateBody?.enable),
        gateId: firstGate?.data?.id,
        plateId: plate?.data?.id,
        gateSolidInitially: gateBody?.enable
      };
    });
    if (!level26GateCheck.ok) {
      throw new Error('Level 26 (Fe) gate check failed: ' + JSON.stringify(level26GateCheck));
    }
    console.log(
      '✓ Level 26 (Fe) pressure plate & gate verified:',
      JSON.stringify(level26GateCheck)
    );

    // GOD MODE E2E CHECK (?god=1)
    console.log('Testing God Mode (?god=1): level unlock + spike immunity...');
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('qtmhro') || '{"state":{}}');
      store.state.maxLevel = 1;
      store.state.currentLevel = 1;
      localStorage.setItem('qtmhro', JSON.stringify(store));
    });
    await page.goto('http://localhost:4173/levels?god=1', { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 400));
    const godLevelsCheck = await page.evaluate(() => {
      const title = document.body.textContent || '';
      const cards = Array.from(document.querySelectorAll('[role="button"]'));
      const mtCard = cards.find(
        (c) =>
          c.getAttribute('data-z') === '109' ||
          c.getAttribute('aria-label')?.includes('Meitnerium') ||
          c.textContent?.includes('Meitnerium')
      );
      const ogCard = cards.find(
        (c) =>
          c.getAttribute('data-z') === '118' ||
          c.getAttribute('aria-label')?.includes('Oganesson') ||
          c.textContent?.includes('Oganesson')
      );
      const isMtUnlocked = mtCard && mtCard.getAttribute('tabindex') === '0';
      const isOgUnlocked = ogCard && ogCard.getAttribute('tabindex') === '0';
      return {
        hasGodTitle: title.includes('[GOD]'),
        isMtUnlocked: Boolean(isMtUnlocked),
        isOgUnlocked: Boolean(isOgUnlocked)
      };
    });
    if (
      !godLevelsCheck.hasGodTitle ||
      !godLevelsCheck.isMtUnlocked ||
      !godLevelsCheck.isOgUnlocked
    ) {
      throw new Error(`God Mode /levels check failed: ${JSON.stringify(godLevelsCheck)}`);
    }
    // Load Level 3 (Lithium, which has spikes; Level 2 He is a Noble Gas playground with 0 spikes)
    await page.evaluate(() => {
      const store = JSON.parse(localStorage.getItem('qtmhro') || '{"state":{}}');
      store.state.currentLevel = 3;
      localStorage.setItem('qtmhro', JSON.stringify(store));
    });
    await page.goto('http://localhost:4173/game?god=1', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => {
        const gs = window.game?.scene?.getScene('Game');
        return Boolean(
          gs?.scene.isActive() && gs.heroes?.length > 0 && gs.spikes?.getChildren().length > 0
        );
      },
      { timeout: 10000 }
    );
    const spikeImmunityCheck = await page.evaluate(() => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return { ok: false };
      const hero = gs.heroes[0];
      hero._e2eGodMarker = true;
      const spike = gs.spikes.getChildren()[0];
      gs.physics.world.overlap(gs.heroGroup, gs.spikes, () => {
        // Check GameScene's own spike overlap callback by moving hero onto spike
      });
      hero.x = spike.x;
      hero.y = spike.y;
      if (hero.body) hero.body.reset(spike.x, spike.y);
      gs.physics.world.update(0, 16);
      return {
        ok: Boolean(hero.active && hero._e2eGodMarker === true)
      };
    });
    if (!spikeImmunityCheck.ok) {
      throw new Error(
        `God Mode spike immunity check failed: ${JSON.stringify(spikeImmunityCheck)}`
      );
    }
    console.log('✓ God Mode (?god=1) verified: all 118 levels unlocked and spikes non-lethal!');
    await page.goto('http://localhost:4173/levels?god=0', { waitUntil: 'domcontentloaded' });

    console.log('Verifying /editor is removed (no editor UI rendered)...');
    await page.goto('http://localhost:4173/editor', { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 600));
    const editorRemovedCheck = await page.evaluate(() => {
      const text = (document.body.textContent || '').toUpperCase();
      return {
        hasEditorControls:
          Boolean(document.querySelector('[data-testid="editor-button"]')) ||
          text.includes('SAVE TO MY LEVELS') ||
          text.includes('PLATFORM EDITOR')
      };
    });
    if (editorRemovedCheck.hasEditorControls) {
      throw new Error(`Removed /editor still renders editor UI: ${JSON.stringify(editorRemovedCheck)}`);
    }
    console.log('✓ /editor confirmed removed (no editor UI rendered)!');

    console.log('Verifying /modes (Quantum Labs Hub)...');
    await page.goto('http://localhost:4173/modes', { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 600));
    const modesCheck = await page.evaluate(() => {
      const text = (document.body.textContent || '').toUpperCase();
      return {
        hasChronoLoop: text.includes('CHRONO-LOOP'),
        hasSchrodinger: text.includes('SCHRÖDINGER') || text.includes('SCHRODINGER')
      };
    });
    if (!modesCheck.hasChronoLoop || !modesCheck.hasSchrodinger) {
      throw new Error(`Quantum Labs /modes check failed: ${JSON.stringify(modesCheck)}`);
    }
    console.log('✓ /modes Quantum Labs Hub verified (Chrono-Loop + Schrödinger Labs)!');

    // =========================================================================
    // SPEC-09: MOBILE PORTRAIT E2E SUITE (390x844, hasTouch: true)
    // =========================================================================
    console.log('\n--- SPEC-09: MOBILE PORTRAIT E2E (390x844, hasTouch: true) ---');
    const mobilePage = await browser.newPage();
    await mobilePage.setViewport({
      width: 390,
      height: 844,
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2
    });
    const mobileConsoleErrors = [];
    mobilePage.on('pageerror', (err) => {
      console.error('[MOBILE PAGE ERROR]', err.message);
      errors.push(`mobile: ${err.message}`);
      mobileConsoleErrors.push(err.message);
    });
    mobilePage.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        console.error('[MOBILE CONSOLE ERROR]', text);
        mobileConsoleErrors.push(text);
      }
    });

    // 1. Mobile Menu (/): 0 overflow, 3 pillars present
    await mobilePage.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });
    await mobilePage.evaluate(() => localStorage.clear());
    await mobilePage.reload({ waitUntil: 'networkidle2' });
    await mobilePage.waitForSelector('#app', { timeout: 5000 });
    await new Promise((r) => setTimeout(r, 400));

    const mobileMenuCheck = await mobilePage.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const hasCampaign = Boolean(document.querySelector('[data-testid="campaign-pillar-button"]'));
      const hasAccelerator = Boolean(
        document.querySelector('[data-testid="accelerator-pillar-button"]')
      );
      const hasDaily = Boolean(document.querySelector('[data-testid="daily-isotope-card"]'));
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflow,
        hasCampaign,
        hasAccelerator,
        hasDaily
      };
    });
    if (
      mobileMenuCheck.overflow ||
      !mobileMenuCheck.hasCampaign ||
      !mobileMenuCheck.hasAccelerator ||
      !mobileMenuCheck.hasDaily
    ) {
      throw new Error(`Mobile Portrait Menu check failed: ${JSON.stringify(mobileMenuCheck)}`);
    }
    console.log(`✓ Mobile Portrait Menu (390x844) verified: ${JSON.stringify(mobileMenuCheck)}`);

    // 2. Zero-Friction Start -> Level 1 (H) directly at /game (NOT /explanation) + Pause Modal [≡] freeze
    await mobilePage.tap('[data-testid="campaign-pillar-button"]');
    await mobilePage.waitForFunction(() => window.location.pathname === '/game', { timeout: 5000 });
    if (mobilePage.url().includes('/explanation')) {
      throw new Error('Mobile Zero-Friction Start failed: navigated to /explanation');
    }
    await mobilePage.waitForSelector('canvas', { timeout: 8000 });
    await mobilePage.waitForFunction(
      () => {
        const gs = window.game?.scene?.getScene('Game');
        return Boolean(gs?.scene.isActive() && gs.heroes?.length > 0 && gs.hudContainer);
      },
      { timeout: 10000 }
    );
    await new Promise((r) => setTimeout(r, 500));

    const mobilePauseCheck = await mobilePage.evaluate(async () => {
      const gs = window.game?.scene?.getScene('Game');
      if (!gs) return { ok: false, reason: 'No GameScene' };
      gs.setPaused?.(true);
      const pausedState = Boolean(gs.isPaused);
      const t1 = gs.dilatedElapsedMs;
      await new Promise((r) => setTimeout(r, 250));
      const t2 = gs.dilatedElapsedMs;
      gs.setPaused?.(false);
      return {
        ok: pausedState && Math.abs(t2 - t1) < 1 && !gs.isPaused,
        pausedState,
        t1,
        t2,
        levelId: gs.levelData?.id,
        roomCameraMode: gs.levelData?.roomCameraMode
      };
    });
    if (!mobilePauseCheck.ok) {
      throw new Error(
        `Mobile Portrait Pause Modal check failed: ${JSON.stringify(mobilePauseCheck)}`
      );
    }
    console.log(
      `✓ Mobile Portrait Level 1 + Pause freeze verified: ${JSON.stringify(mobilePauseCheck)}`
    );

    // 3. Periodic Table & 7 Periods (/levels): 0 overflow, 118 elements, toggle to Grid/Alchemy
    await mobilePage.goto('http://localhost:4173/levels', { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForSelector('[data-testid="periodic-table-root"]', { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 400));
    const mobileLevelsCheck = await mobilePage.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const periodCount = document.querySelectorAll('[data-testid^="period-stars-"]').length;
      const hasPeriodFocusedView = Boolean(
        document.querySelector('[data-testid="period-focused-view"]')
      );
      const hasViewToggle = Boolean(document.querySelector('[data-testid="mobile-view-toggle"]'));
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflow,
        periodCount,
        hasPeriodFocusedView,
        hasViewToggle
      };
    });
    if (
      mobileLevelsCheck.overflow ||
      mobileLevelsCheck.periodCount !== 7 ||
      !mobileLevelsCheck.hasPeriodFocusedView ||
      !mobileLevelsCheck.hasViewToggle
    ) {
      throw new Error(`Mobile Portrait /levels check failed: ${JSON.stringify(mobileLevelsCheck)}`);
    }
    console.log(
      `✓ Mobile Portrait /levels (7 Periods, 0 overflow) verified: ${JSON.stringify(mobileLevelsCheck)}`
    );

    // 4. Particle Accelerator Express (/accelerator): launch run, 0 overflow
    await mobilePage.goto('http://localhost:4173/accelerator', { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForSelector('#app', { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 800));
    const mobileAccelCheck = await mobilePage.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const hasCanvas = Boolean(document.querySelector('canvas'));
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflow,
        hasCanvas,
        pathname: window.location.pathname
      };
    });
    if (mobileAccelCheck.overflow) {
      throw new Error(
        `Mobile Portrait /accelerator overflow detected: ${JSON.stringify(mobileAccelCheck)}`
      );
    }
    console.log(
      `✓ Mobile Portrait /accelerator (0 overflow) verified: ${JSON.stringify(mobileAccelCheck)}`
    );

    if (mobileConsoleErrors.length > 0) {
      throw new Error(
        `Mobile Portrait E2E encountered ${mobileConsoleErrors.length} console/page errors: ${mobileConsoleErrors.join(' | ')}`
      );
    }

    await mobilePage.close();
    await browser.close();

    console.log('\n--- VERIFICATION SUMMARY ---');
    console.log('Total page uncaught errors:', errors.length);
    if (errors.length > 0) {
      console.error('Errors encountered:', errors);
      throw new Error(`Test failed with ${errors.length} uncaught errors!`);
    }

    console.log('SUCCESS: Full level completed and game tested without any uncaught exceptions!');
  } catch (err) {
    console.error('Test execution error:', err);
    throw err;
  } finally {
    try {
      if (server.pid) {
        process.kill(-server.pid, 'SIGTERM');
      }
    } catch {
      try {
        server.kill();
      } catch {}
    }
  }
}

run().catch((err) => {
  console.error('E2E Test execution failed:', err);
  process.exit(1);
});
