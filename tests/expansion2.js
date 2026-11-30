// Build 9 checks: every new weapon (base and evolved), every fusion, every girl's transformation, girl unlocks.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const OUT = process.env.OUT || '/tmp/';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1])); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + require('path').resolve(__dirname, '../index.html')); await pg.waitForTimeout(400);
  const NEW = ['prism', 'geode', 'echo', 'spikes', 'cane', 'gumball', 'cotton', 'sprinkle', 'watch', 'saw', 'steam', 'punch', 'foxfire', 'talisman', 'lanternlight', 'moonblade'];
  for (const evo of [false, true]) for (let k = 0; k < NEW.length; k += 6) {
    const batch = NEW.slice(k, k + 6);
    const r = await pg.evaluate(([batch, evo, k]) => {
      window.__god = true; selStage = (k / 6) % 5; selNight = 1; charIdx = 0; startGame();
      P.weapons = batch.map(id => ({ id, lvl: 5, cd: 0, evo })); P.pas = { lens: 2, hourglass: 2, spring: 2, foxtail: 2, sugar: 2, lantern: 2 }; recalc();
      __sg.step(900, 1 / 30); return { batch: batch.join(','), evo, state, kills, T: Math.round(T) };
    }, [batch, evo, k]);
    console.log(JSON.stringify(r));
    await pg.waitForTimeout(100); await pg.screenshot({ path: OUT + 'w2-' + (evo ? 'e' : 'b') + k + '.png' });
  }
  // fusions
  const fr = await pg.evaluate(() => {
    const out = [];
    for (const f of FUSIONS) {
      window.__god = true; selStage = 0; startGame();
      P.weapons = [{ id: f.a, lvl: 5, evo: true, cd: 0 }, { id: f.b, lvl: 5, evo: true, cd: 0 }];
      P.xp = P.need; __sg.step(1);   // level-up offers the fusion first
      const offered = choices[0] && choices[0].t === 'fuse' && choices[0].id === f.id;
      __sg.step(300, 1 / 30);
      out.push({ f: f.id, offered, fused: P.weapons.some(w => w.id === 'fusion_' + f.id), slots: P.weapons.length, kills });
    }
    return out;
  });
  console.log(JSON.stringify(fr));
  await pg.screenshot({ path: OUT + 'w2-fusion.png' });
  // transformations for all girls
  const tr = await pg.evaluate(() => {
    const out = []; for (const ch of CHARS) girlInfo(ch.id).stars = Math.max(1, girlInfo(ch.id).stars);
    for (let i = 0; i < CHARS.length; i++) {
      window.__god = false; selStage = i % 5; charIdx = i; startGame();
      __sg.step(200, 1 / 30); P.meter = METER; render();
      const btn = !document.getElementById('tbtn').classList.contains('hidden');
      startTransform(); const st = state; __sg.step(100, 1 / 30);
      out.push({ girl: CHARS[i].name, btn, cinematic: st === 'evolve', trans: Math.round(P.trans), hurtMul: hurtMul() });
    }
    return out;
  });
  console.log(JSON.stringify(tr));
  await pg.screenshot({ path: OUT + 'w2-trans.png' });
  // unlock via settleRun
  const un = await pg.evaluate(() => { SAVE = freshSave(); const o = settleRun({ win: true, stage: 1, night: 1, time: 620, kills: 3000, coins: 100, bosses: 2, evos: 3, evoIds: [], fusionIds: [], hpFrac: 0.8, girl: 'stella' }); return { unlocks: o.unlocks, dust: o.dust, stars: o.stars }; });
  console.log(JSON.stringify(un));
  await pg.evaluate(() => { toMenu(); selStage = 0; showScreen('menu'); }); await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + 'w2-girls.png', fullPage: true });
  console.log(JSON.stringify({ errCount: errs.length, errs: errs.slice(0, 6) }));
  await b.close();
})();
