// Do crowded enemies vibrate? Player stands still in a swarm; count how often each enemy's on-screen
// motion reverses direction between frames (a reversal every frame = visible jitter). Simulated phone.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  await require('./seed').seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(300);   // Build 15: past the first wish
  await pg.evaluate(() => { charIdx = 0; selStage = 0; selNight = 1; startGame(); });   // Build 15: start directly (the old Start button is on the stage screen now)
  const r = await pg.evaluate(() => {
    const P = __sg.P; P.hp = P.maxHp = 1e9; P.weapons = []; enemies.length = 0;
    for (let i = 0; i < 120; i++) { const a = Math.random() * TAU, d = rand(60, 300); spawn(pick(['bat', 'slime', 'bat']), P.x + Math.cos(a) * d, P.y + Math.sin(a) * d); }
    for (let i = 0; i < 180; i++) update(1 / 60);            // let the crowd settle around her
    const prev = new Map(), vel = new Map(), dprev = new Map(), dvel = new Map(), fprev = new Map(); let rev = 0, samples = 0, bigStep = 0, drev = 0, flips = 0;
    for (let f = 0; f < 120; f++) {
      update(1 / 60);
      for (const e of enemies) {
        const p = prev.get(e);
        if (p) { const vx = e.x - p[0], vy = e.y - p[1], v = vel.get(e);
          if (v) { samples++; if (vx * v[0] + vy * v[1] < 0 && Math.hypot(vx, vy) > 0.3) rev++; if (Math.hypot(vx, vy) > 4) bigStep++; }
          vel.set(e, [vx, vy]); }
        prev.set(e, [e.x, e.y]);
        const dx0 = e.rx ?? e.x, dy0 = e.ry ?? e.y, dp = dprev.get(e);   // where it is drawn
        if (dp) { const vx = dx0 - dp[0], vy = dy0 - dp[1], v = dvel.get(e); if (v && vx * v[0] + vy * v[1] < 0 && Math.hypot(vx, vy) > 0.3) drev++; dvel.set(e, [vx, vy]); }
        dprev.set(e, [dx0, dy0]);
        const face = e.face ?? (e.x > P.x ? -1 : 1), fp = fprev.get(e); if (fp !== undefined && fp !== face) flips++; fprev.set(e, face);
      }
    }
    return { enemies: enemies.length, reversalsPerEnemyFramePct: (rev / samples * 100).toFixed(1) + '%', jumpsOver4px: bigStep, drawnReversalsPct: (drev / samples * 100).toFixed(1) + '%', eyeFlipsPer100EnemyFrames: (flips / samples * 100).toFixed(1) };
  });
  console.log(JSON.stringify(r)); await b.close();
})();
