const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  await pg.goto('file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(400);
  const r = await pg.evaluate(() => {
    lightFx = true; let worst = 0, changed = 0; const where = [];
    for (let k = 0; k < 40; k++) {
      realT = k * 5.3; render(); const A = ctx.getImageData(0, 0, cv.width, cv.height).data;
      // force a repaint centred on a different spot, then show the same camera again
      paintGround(camX + 137, camY - 91); render(); const B = ctx.getImageData(0, 0, cv.width, cv.height).data;
      for (let i = 0; i < A.length; i += 4) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); if (d > 6) { changed++; if (where.length < 5) where.push([(i / 4) % cv.width, Math.floor(i / 4 / cv.width), d]); } worst = Math.max(worst, d); }
    }
    return { worst, changedPixelsOver40Repaints: changed, where, canvas: [cv.width, cv.height] };
  });
  console.log(JSON.stringify(r)); await b.close();
})();
