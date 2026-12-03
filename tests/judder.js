const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await require('./seed').seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(400);   // Build 15: past the first wish
  await pg.evaluate(() => { charIdx = 2; selStage = 0; selNight = 1; startGame(); });   // Build 15: start Noctia directly (the old girl-card tap is gone)
  const r = await pg.evaluate(() => {
    const P = __sg.P; P.hp = P.maxHp = 1e9;
    // Judder: walk right with uneven phone-like frame times; track where a fixed world point lands on screen.
    keys.d = true; const speeds = []; let lastSx = null;
    const dts = [1 / 120, 1 / 40, 1 / 90, 1 / 60, 1 / 45, 1 / 120];
    for (let i = 0; i < 240; i++) {
      const dt = dts[i % dts.length]; realT += dt; shake = Math.max(0, shake - 30 * dt); update(dt); render();
      const sx = W / 2 + (500 - camX) * Z;
      if (lastSx !== null && i > 60) speeds.push((lastSx - sx) / dt);
      lastSx = sx;
    }
    keys.d = false;
    const mean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
    const sd = Math.sqrt(speeds.reduce((a, b) => a + (b - mean) ** 2, 0) / speeds.length);
    // Evolved comets (Meteor Shower) shake time
    P.weapons = [{ id: 'comets', lvl: 5, cd: 0, evo: true }, { id: 'grimoire', lvl: 5, cd: 0, evo: true }];
    let on = 0; for (let i = 0; i < 1200; i++) { realT += 1 / 60; shake = Math.max(0, shake - 30 / 60); update(1 / 60); render(); if (shake > 0.5) on++; }
    return { scrollSpeedMean: mean.toFixed(0), scrollSpeedJitterPct: (sd / Math.abs(mean) * 100).toFixed(0) + '%', evolvedShakeFrames: (on / 12).toFixed(0) + '%' };
  });
  console.log(JSON.stringify({ r, errs })); await b.close();
})();
