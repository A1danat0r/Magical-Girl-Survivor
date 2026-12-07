const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(400);
  await pg.evaluate(() => { charIdx = 2; selStage = 0; selNight = 1; startGame(); });   // Build 15: start Noctia directly (the old girl-card tap is gone)
  // 1) Screen shake: Noctia + hammer + comets, levelled, 20 simulated seconds at 60fps
  const shakeFrac = await pg.evaluate(() => {
    const P = __sg.P; P.hp = P.maxHp = 1e9; P.bRegen = 0;
    P.weapons = [{ id: 'grimoire', lvl: 5, cd: 0 }, { id: 'hammer', lvl: 5, cd: 0 }, { id: 'comets', lvl: 5, cd: 0 }];
    let n = 0, on = 0, jumps = 0;
    for (let i = 0; i < 1200; i++) { __sg.step(1, 1 / 60); n++; if (shake > 0.01) on++; }
    return { framesShaking: (on / n * 100).toFixed(0) + '%' };
  });
  // 2) Ground popping: draw only the forest floor, move the camera exactly 6 device pixels, compare with the shifted previous frame
  const pop = await pg.evaluate(() => {
    const cw = cv.width, ch = cv.height, sh = 6, res = [];
    const frame = (cx) => { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#143a31'; ctx.fillRect(0, 0, W, H);
      ctx.setTransform(DPR * Z, 0, 0, DPR * Z, Math.round(DPR * (W / 2 - cx * Z)), Math.round(DPR * (H / 2 - 0 * Z)));
      drawGround(cx, 0, W / Z / 2 + 60, H / Z / 2 + 60); return ctx.getImageData(0, 0, cw, ch).data; };
    const savedT = realT; let worst = 0, bad = 0;
    for (let k = 0; k < 120; k++) {
      realT = 0;  // freeze mushroom pulse
      const x0 = k * sh / (Z * DPR), a = frame(x0), b2 = frame(x0 + sh / (Z * DPR));
      let cnt = 0;
      for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw - sh; x += 2) {
        const i = (y * cw + x + sh) * 4, j = (y * cw + x) * 4;
        if (Math.abs(a[i] - b2[j]) + Math.abs(a[i + 1] - b2[j + 1]) + Math.abs(a[i + 2] - b2[j + 2]) > 12) cnt++;
      }
      worst = Math.max(worst, cnt); if (cnt > 200) bad++;
    }
    realT = savedT; return { worstChangedPixels: worst, framesWithPopping: bad + '/120' };
  });
  console.log(JSON.stringify({ shakeFrac, pop, errs }));
  await b.close();
})();
