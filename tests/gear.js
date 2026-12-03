// Gear checks (updated for Build 11): gear screen, Gear Pod pulls, equip, upgrade, merge, gear bonuses in a run.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const OUT = process.env.OUT || '/tmp/';
const { seedPastFirstWish } = require('./seed');   // Build 15: a cleared save now opens the first wish; seed one past it
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  await seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html'));
  await pg.tap('#goGear'); await pg.waitForTimeout(200);
  const r = await pg.evaluate(() => {
    SAVE.stardust = 5000; SAVE.petals = 30; const drops = doPull('gear', 3).map(resultText);
    for (let i = 0; i < 3; i++) addGear('wand', 2);
    const before = GEAR().inv.length, it = GEAR().inv.find(i => i.slot === 'wand' && i.rar === 2), nu = doMerge(it);
    gearSel = nu.id; renderGear();
    return { drops, before, after: GEAR().inv.length, merged: nu && gearName(nu), worn: gearName(equipped('wand')), bonus: gearBonus() };
  });
  console.log(JSON.stringify(r));
  await pg.tap('#gearDetail button[data-act="up"]'); await pg.waitForTimeout(150);
  await pg.screenshot({ path: OUT + 'g-gear.png', fullPage: true });
  const lvl = await pg.evaluate(() => equipped('wand').lvl);
  const run = await pg.evaluate(() => { toMenu(); selStage = 0; selNight = 1; charIdx = 0; window.__god = true; startGame(); const m = P.meta; __sg.step(1800, 1 / 30); return { meta: m, gearWand: P.gearWand, kills, state }; });
  console.log(JSON.stringify({ lvl, run, errCount: errs.length, errs: errs.slice(0, 5) }));
  await b.close();
})();
