const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await require('./seed').seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(400);   // Build 15: past the first wish
  const r = await pg.evaluate(() => {
    lightFx = true; let maxDiff = 0, diffPx = 0;
    // 1) cached blit == direct drawing, across many camera positions (menu camera scrolls with realT)
    for (let k = 0; k < 60; k++) {
      realT = k * 3.7; render();
      const A = ctx.getImageData(0, 0, cv.width, cv.height).data;
      const Tx = Math.round(DPR * (W / 2 - camX * Z)), Ty = Math.round(DPR * (H / 2 - camY * Z));
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#143a31'; ctx.fillRect(0, 0, W, H);
      ctx.setTransform(DPR * Z, 0, 0, DPR * Z, Tx, Ty); drawGround(ctx, camX, camY, W / Z / 2 + 200, H / Z / 2 + 200);
      const B = ctx.getImageData(0, 0, cv.width, cv.height).data;
      for (let i = 0; i < A.length; i += 4) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); if (d > maxDiff) maxDiff = d; if (d > 6) diffPx++; }
    }
    // 2) cost of the floor per frame: old way (redraw) vs new way (one blit)
    const t0 = performance.now();
    for (let i = 0; i < 100; i++) { ctx.setTransform(DPR * Z, 0, 0, DPR * Z, 0, 0); drawGround(ctx, i * 3, 0, W / Z / 2 + 60, H / Z / 2 + 60); }
    ctx.getImageData(0, 0, 1, 1);
    const t1 = performance.now();
    for (let i = 0; i < 100; i++) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(gcv, -GM + (i % 5), -GM); }
    ctx.getImageData(0, 0, 1, 1);
    const t2 = performance.now();
    lightFx = false;
    return { build: __sg.build, cachedVsDirectMaxDiff: maxDiff, pixelsDiffering: diffPx, redrawMsPerFrame: ((t1 - t0) / 100).toFixed(2), blitMsPerFrame: ((t2 - t1) / 100).toFixed(2) };
  });
  // 3) touch-drag gameplay with repaint count
  await pg.evaluate(() => { charIdx = 2; selStage = 0; selNight = 1; startGame(); });   // Build 15: start Noctia directly (the old girl-card tap is gone)
  const cdp = await ctx.newCDPSession(pg);
  const before = await pg.evaluate(() => __sg.groundPaints);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 600 }] });
  for (let i = 0; i < 120; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200 + 60 * Math.cos(i / 20), y: 600 + 60 * Math.sin(i / 20) }] }); await pg.waitForTimeout(25); }
  const after = await pg.evaluate(() => ({ paints: __sg.groundPaints, T: __sg.T.toFixed(1), x: Math.round(__sg.P.x), y: Math.round(__sg.P.y) }));
  await pg.screenshot({ path: (process.env.OUT || '/tmp/') + 'd-touch.png' });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await pg.tap('#pbtn'); await pg.waitForTimeout(200);
  const perf = await pg.textContent('#perf');
  await pg.screenshot({ path: (process.env.OUT || '/tmp/') + 'e-pause.png' });
  console.log(JSON.stringify({ r, touchRun: { repaints: after.paints - before, ...after }, perf, errs }, null, 1));
  await b.close();
})();
