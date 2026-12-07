// Does the static forest stay pixel-stable on screen as the camera moves? Takes real device-pixel
// screenshots of two frames 8 canvas pixels apart and compares them aligned by the expected shift,
// ignoring the player (centre) and HUD (top). Old build: canvas drawn at 2x then stretched to the
// phone's 2.625x, so edges resample differently each frame. Simulated Pixel 7, not a real phone.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  await require('./seed').seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(300);   // Build 15: past the first wish
  await pg.evaluate(() => { charIdx = 0; selStage = 0; selNight = 1; startGame(); });   // Build 15: start directly (the old Start button is on the stage screen now) await pg.waitForTimeout(100);
  const info = await pg.evaluate(() => { state = 'end'; lightFx = true; enemies = []; gems = []; bullets = []; zones = []; parts = []; fx = []; pickups = []; banner = null;
    document.getElementById('end').classList.add('hidden'); return { DPR, dev: devicePixelRatio, canvasW: cv.width, deviceW: Math.round(W * devicePixelRatio) }; });
  const shot = async (k) => { await pg.evaluate(k => { __sg.P.x = 1000 + k / (Z * DPR); __sg.P.y = 500; }, k); await pg.waitForTimeout(150); return (await pg.screenshot()).toString('base64'); };
  const A = await shot(0), B = await shot(8);
  const r = await pg.evaluate(async ([A, B, shift]) => {
    const load = s => new Promise(res => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); res(x.getImageData(0, 0, i.width, i.height)); }; i.src = 'data:image/png;base64,' + s; });
    const a = await load(A), b = await load(B), w = a.width, h = a.height;
    let best = null;
    for (const s of [Math.floor(shift), Math.ceil(shift)]) {
      let diff = 0, n = 0, bad = 0;
      for (let y = 160; y < h - 20; y += 1) for (let x = 20; x < w - 40; x += 1) {
        if (Math.abs(x - w / 2) < 140 && Math.abs(y - h / 2) < 140) continue;
        const i = (y * w + x + s) * 4, j = (y * w + x) * 4;
        const d = Math.abs(a.data[i] - b.data[j]) + Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2]);
        diff += d; n++; if (d > 24) bad++;
      }
      const res = { shift: s, meanDiff: +(diff / n).toFixed(3), pixelsVisiblyDifferent: bad };
      if (!best || res.meanDiff < best.meanDiff) best = res;
    }
    return best;
  }, [A, B, 8 * info.dev / info.DPR]);
  console.log(JSON.stringify({ info, expectedShiftDevicePx: 8 * info.dev / info.DPR, staticSceneryComparison: r }));
  await b.close();
})();
