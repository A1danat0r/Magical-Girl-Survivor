const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const OUT = (process.env.OUT || '/tmp/');
const { seedPastFirstWish } = require('./seed');   // Build 15: a cleared save now opens the first wish; seed one past it
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const ci of [0, 4]) {
    const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(e.message + ' ' + e.stack)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html'));
    if (ci === 0) await pg.screenshot({ path: OUT + 'a-menu.png' });
    await pg.evaluate(() => { for (const ch of CHARS) girlInfo(ch.id).stars = Math.max(1, girlInfo(ch.id).stars); selStage = 0; selNight = 1; showScreen('menu'); });   // all girls owned for this check
    await pg.evaluate(() => { girlsFrom = 'stages'; girlView = 0; renderGirls(); });   // Build 14: choose on the Girls screen, start from the stages
    await pg.tap(`.ch[data-i="${ci}"]`); await pg.tap('#choose1'); await pg.waitForTimeout(200); await pg.tap('#start', { timeout: 5000 });
    const dirs = ['d', 's', 'a', 'w'];
    for (let k = 0; k < 24; k++) {
      const key = dirs[k % 4]; await pg.keyboard.down(key);
      await pg.evaluate(() => __sg.step(900)); await pg.keyboard.up(key);
      const st = await pg.evaluate(() => ({ end: document.getElementById('endTitle').textContent, boss: __sg.enemies.filter(e=>e.boss).map(e=>e.type+Math.round(e.hp)).join(), s: __sg.state, T: __sg.T | 0, lvl: __sg.P && __sg.P.lvl, hp: __sg.P && Math.round(__sg.P.hp), w: __sg.P && __sg.P.weapons.map(w => w.id + w.lvl + (w.evo ? '*' : '')).join(' '), pas: __sg.P && JSON.stringify(__sg.P.pas) }));
      console.log(ci, JSON.stringify(st));
      if (st.s === 'end') break;
    }
    await pg.screenshot({ path: OUT + 'b-end-' + ci + '.png' });
    await ctx.close();
  }
  const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }); const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(e.message));
  await seedPastFirstWish(pg, 'file://' + require('path').resolve(__dirname, '../index.html'));
  await pg.screenshot({ path: OUT + 'c-land-menu.png' });
  await pg.evaluate(() => { selStage = 0; selNight = 1; showScreen('menu'); $('start').click(); }); await pg.evaluate(() => { __sg.step(300); __sg.P.xp = __sg.P.need; __sg.step(1); }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: OUT + 'c-land-level.png' });
  console.log('ERRORS:', errs.length ? errs.join('\n') : 'none'); await b.close();
})();
