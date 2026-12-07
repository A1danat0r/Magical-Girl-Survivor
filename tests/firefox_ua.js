// With a Firefox user agent, buffered drawing should switch on by itself and a run should play cleanly.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 7'], userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:132.0) Gecko/132.0 Firefox/132.0' });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await require('./seed').seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(300);   // Build 15: past the first wish
  await pg.evaluate(() => { charIdx = 0; selStage = 0; selNight = 1; startGame(); });   // Build 15: start directly (the old Start button is on the stage screen now)
  await pg.keyboard.down('d'); await pg.evaluate(() => __sg.step(1800, 1 / 30)); await pg.keyboard.up('d');
  const r = await pg.evaluate(() => ({ buffered, state: __sg.state, T: Math.round(__sg.T), lvl: __sg.P && __sg.P.lvl }));
  await pg.waitForTimeout(400); await pg.screenshot({ path: '/tmp/sg_ff.png' });
  await pg.tap('#pbtn').catch(() => {}); await pg.waitForTimeout(200);
  const label = await pg.textContent('#buf');
  console.log(JSON.stringify({ r, label, errs })); await b.close();
})();
