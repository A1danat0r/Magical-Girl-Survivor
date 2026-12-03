// Expansion smoke test: hub flow, every stage on Night 1 and Night 3, results and saving. Simulated phone.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const OUT = process.env.OUT || '/tmp/';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1])); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await require('./seed').seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(300);   // Build 15: past the first wish
  await pg.screenshot({ path: OUT + 'x-hub.png' });
  await pg.tap('#goPlay'); await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + 'x-stages.png' });
  await pg.tap('.stage[data-i="0"]'); await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + 'x-girls.png' });
  await pg.tap('#start'); await pg.waitForTimeout(300);
  for (const night of [1, 3]) for (let s = 0; s < 10; s++) {   // Build 15: ten stages
    const r = await pg.evaluate(([s, night]) => {
      SAVE.maxNight = Math.max(SAVE.maxNight, night); selStage = s; selNight = night; charIdx = s % CHARS.length; startGame();
      window.__god = true;
      for (let i = 0; i < 40 && state !== 'end'; i++) __sg.step(500, 1 / 30);
      const res = { stage: STAGES[s].name, night, state, T: Math.round(T), lvl: P.lvl, coins, bossKills, enemies: enemies.length, title: document.getElementById('endTitle').textContent };
      return res;
    }, [s, night]);
    console.log(JSON.stringify(r));
    if (night === 1) await pg.screenshot({ path: OUT + 'x-stage' + s + '.png' });
  }
  // mid-run screenshots for each stage
  for (let s = 0; s < 10; s++) {
    await pg.evaluate(s => { selStage = s; selNight = 2; startGame(); window.__god = true; __sg.step(1500, 1 / 30); }, s);
    await pg.waitForTimeout(150); await pg.screenshot({ path: OUT + 'x-mid' + s + '.png' });
  }
  await pg.evaluate(() => toMenu());
  const save = await pg.evaluate(() => ({ dust: SAVE.stardust, maxNight: SAVE.maxNight, frontier: SAVE.frontier, stars: totalStars(), stored: !!localStorage.getItem(SAVE_KEY) }));
  await pg.tap('#goGarden'); await pg.waitForTimeout(150); await pg.tap('.bloom[data-f="rose"]').catch(() => {}); await pg.screenshot({ path: OUT + 'x-garden.png' });
  const rose = await pg.evaluate(() => fl('rose'));
  console.log(JSON.stringify({ save, rose, errs: errs.slice(0, 8), errCount: errs.length }));
  await b.close();
})();
