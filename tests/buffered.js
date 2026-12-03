// Buffered drawing must produce the same picture as direct drawing, in play and in the pause menu.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await require('./seed').seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(300);   // Build 15: past the first wish
  await pg.evaluate(() => { charIdx = 0; selStage = 0; selNight = 1; startGame(); });   // Build 15: start directly (the old Start button is on the stage screen now)
  const r = await pg.evaluate(() => {
    __sg.P.hp = __sg.P.maxHp = 1e9; __sg.step(600, 1 / 30);       // 20 s of play: enemies, effects
    state = 'end'; lightFx = true;                                 // freeze so both renders see one scene
    const grab = on => { buffered = on; realT = 123; render(); return screenCtx.getImageData(0, 0, cv.width, cv.height).data; };
    const a = grab(false), b2 = grab(true); let diff = 0;
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b2[i]) > 2) diff++;
    buffered = false; state = 'play'; return { differingValues: diff, size: [cv.width, cv.height] };
  });
  await pg.evaluate(() => { buffered = true; }); await pg.waitForTimeout(500);
  await pg.tap('#pbtn'); await pg.waitForTimeout(200);
  const labels = await pg.evaluate(() => [document.getElementById('buf').textContent, document.getElementById('perf').textContent]);
  await pg.screenshot({ path: '/tmp/sg_pause7.png' });
  console.log(JSON.stringify({ r, labels, errs })); await b.close();
})();
