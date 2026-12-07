// Build 11 checks (Wish Petals update): new-game and migrated saves, petals from runs, both pods,
// odds and pity, shards and stars, full-character and duplicate results, signature upgrades for all ten
// girls (with evolutions and fusions), gear pulls, merge and upgrade, the equipment screen, the summon
// animation, skip, reload mid-animation and reduced motion. Screenshots go to OUT.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish } = require('./seed');   // Build 15: a cleared save now opens the first wish; seed one past it
const OUT = process.env.OUT || '/tmp/';
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  const load = async () => { await pg.goto(URL); await pg.waitForTimeout(400); };
  await load(); await pg.evaluate(() => localStorage.clear()); await load();

  // 1. New game: 20 petals, and (Build 15) no girl until the first wish instead of Stella alone
  let r = await pg.evaluate(() => ({ owned: CHARS.filter(c => owned(c.id)).map(c => c.id), petals: SAVE.petals, origin: SAVE.origin, v: SAVE.v, fw: SAVE.fw }));
  ok('new game has no girl yet and waits for the first wish', r.owned.length === 0 && r.fw === 1 && r.v === 2 && r.origin === 'new' && r.petals === 20, r);
  await pg.screenshot({ path: OUT + 'w-hub.png' });

  // 2. Migration of a version 1 save, non-destructive
  await pg.evaluate(() => localStorage.setItem('mgs-save-v1', JSON.stringify({ v: 1, stardust: 1234, flowers: { rose: 2 }, talents: {}, girls: { ivy: { lvl: 6, xp: 3 }, gemma: { lvl: 2, xp: 0 } },
    unlocked: { gemma: 1 }, maxNight: 2, frontier: 1, stars: { '1-0': 3 }, records: { bestNight: 2, bestStage: 1, fastest: {}, mostKills: 900, runs: 9, clears: 6 }, book: { evo: { arrows: 1 }, fusion: {} },
    gear: { inv: [{ id: 1, slot: 'wand', rar: 3, lvl: 4 }], eq: { wand: 1 }, next: 2, starter: 1 }, daily: null, twistSeed: 5 })));
  await load();
  r = await pg.evaluate(() => ({ owned: CHARS.filter(c => owned(c.id)).map(c => c.id), ivy: SAVE.girls.ivy, petals: SAVE.petals, dust: SAVE.stardust, gear: SAVE.gear.inv.length, origin: SAVE.origin,
    backup: JSON.parse(localStorage.getItem('mgs-save-v1-backup') || '{}').v, stored: JSON.parse(localStorage.getItem('mgs-save-v1')).v, night: SAVE.maxNight }));
  ok('v1 save migrates: 6 girls kept, levels to shards, Stardust kept, backup kept; its set-less gear becomes Stardust (Build 13: 80 + 960 upgrade refund)', r.owned.length === 6 && r.owned.includes('gemma') && r.ivy.shards === 15 && r.dust === 1234 + 1040 && r.gear === 0 && r.petals === 50 && r.backup === 1 && r.stored === 2 && r.night === 2, r);
  await pg.tap('#goSettings'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => $('saveOrigin').textContent); ok('settings explain the upgrade', /upgraded/.test(r), r.slice(0, 60));
  // old backup codes still load
  r = await pg.evaluate(() => { const code = btoa(JSON.stringify({ v: 1, stardust: 7, unlocked: { lumi: 1 }, girls: {} })); importCode(code); return { owned: CHARS.filter(c => owned(c.id)).length, lumi: owned('lumi') }; });
  ok('v1 backup code imports and migrates', r.owned === 6 && r.lumi, r);

  // 3. Fresh again for the economy
  await seedPastFirstWish(pg, URL);
  r = await pg.evaluate(() => { const before = SAVE.gear.inv.length, o = settleRun({ win: true, stage: 0, night: 1, time: 630, kills: 800, coins: 5, bosses: 2, evos: 2, evoIds: [], fusionIds: [], hpFrac: 0.8, girl: 'stella' });
    return { petals: o.petals, lines: o.petalLines, total: SAVE.petals, gear: SAVE.gear.inv.length - before }; });
  const daily = (r.lines.find(l => l[0] === 'Daily wish') || [0, 0])[1] + (r.lines.find(l => l[0] === 'Missions') || [0, 0])[1];   // missions (Build 13) can land on this run, depending on the date
  ok('a Night 1 clear pays petals (2 bosses, clear, time, 3 new stars) and no gear', r.petals - daily === 43 && r.total - daily === 63 && r.gear === 0, r);
  r = await pg.evaluate(() => settleRun({ win: false, stage: 2, night: 4, time: 320, kills: 300, coins: 0, bosses: 1, evos: 0, evoIds: [], fusionIds: [], hpFrac: 0, girl: 'stella' }).petalLines);
  ok('a Night 4 loss after one boss still pays 16 boss petals', r.find(l => l[0] === 'Bosses')[1] === 16, r);

  // 4. Pulls: costs, odds over many pulls, pity, ×10 guarantee
  r = await pg.evaluate(() => {
    const snap = JSON.stringify(SAVE); SAVE.petals = 30; const a = doPull('char', 1), p1 = SAVE.petals, no = (SAVE.petals = 5, doPull('gear', 1));
    SAVE = JSON.parse(snap); SAVE.petals = 1e7;
    const n = 100000, c = [0, 0, 0, 0, 0, 0], g = [0, 0, 0, 0, 0, 0]; let full = 0, maxGap = 0, gap = 0, tenOk = true;
    for (let i = 0; i < n; i++) { const x = pullChar(false); c[x.rar]++; if (x.full) { full++; maxGap = Math.max(maxGap, gap); gap = 0; } else gap++; }
    for (let i = 0; i < n; i++) g[pullGear(false).rar]++;
    for (let i = 0; i < 300; i++) { const res = doPull(i % 2 ? 'gear' : 'char', 10); if (!res.some(x => x.rar >= (i % 2 ? 2 : 3))) tenOk = false; }
    const out = { single: a.length, p1, refused: no === null, charRates: c.map(v => +(v / n * 100).toFixed(2)), gearRates: g.map(v => +(v / n * 100).toFixed(2)), fullPer1000: +(full / n * 1000).toFixed(2), maxGap, tenOk, full: CHARS.every(ch => shardsToMax(ch.id) === 0), dust: SAVE.stardust };
    SAVE = JSON.parse(snap); writeSave(); return out;
  });
  ok('single wish costs 10; too few petals is refused', r.single === 1 && r.p1 === 20 && r.refused, r);
  ok('character odds hold, full character pity never exceeded', r.maxGap < 90 && r.fullPer1000 > 6 && r.fullPer1000 < 16, { rates: r.charRates, full: r.fullPer1000, gap: r.maxGap });
  ok('gear odds hold', Math.abs(r.gearRates[0] - 50) < 2 && r.gearRates[3] + r.gearRates[4] + r.gearRates[5] > 5, r.gearRates);
  ok('every ×10 has its guarantee', r.tenOk);
  ok('massive pulling banks every shard 10 stars need, then overflows to Stardust (no dead end)', r.full && r.dust > 0, { dust: r.dust });

  // 5. Early unlock pace: how many Night 1 clears until the wished-for girl joins (average of 2000 sims)
  r = await pg.evaluate(() => {
    const snap = JSON.stringify(SAVE); let runs = 0, to5 = 0;
    for (let k = 0; k < 2000; k++) { SAVE = freshSave(); SAVE.focus = 'momo'; let n = 0;
      while (!owned('momo')) { n++; SAVE.petals += 43; while (SAVE.petals >= 10) doPull('char', 1); } runs += n;
      let m = n; while (girlInfo('momo').stars < 5) { m++; SAVE.petals += 43; while (SAVE.petals >= 10) doPull('char', 1); while (canStarUp('momo')) starUp('momo'); } to5 += m; }
    SAVE = JSON.parse(snap); writeSave(); return { avgRunsToUnlock: runs / 2000, avgRunsTo5: to5 / 2000 };
  });
  ok('first wished-for girl joins within a few runs; 5 stars stays smooth', r.avgRunsToUnlock <= 2.5 && r.avgRunsTo5 <= 8, r);

  // 6. Full character, duplicate, star up, star costs
  r = await pg.evaluate(() => {
    SAVE.petals = 100; SAVE.focus = 'yuzu'; SAVE.pity.char = 89; const a = doPull('char', 1)[0];
    SAVE.pity.char = 89; const d = doPull('char', 1)[0];   // yuzu now owned; next full goes to a still-locked girl
    for (const ch of CHARS) girlInfo(ch.id).stars = Math.max(1, girlInfo(ch.id).stars);
    SAVE.pity.char = 89; const dup = doPull('char', 1)[0];
    const g = girlInfo('stella'); g.shards = 1000; const costs = []; while (canStarUp('stella')) { const before = g.shards; starUp('stella'); costs.push(before - g.shards); }
    return { a, d, dup, costs, stars: g.stars, left: g.shards };
  });
  ok('full character brings the locked wished-for girl with 20 bonus shards', r.a.full && r.a.girl === 'yuzu' && r.a.isNew && r.a.shards === 20, r.a);
  ok('next full character picks another locked girl', r.d.full && r.d.isNew && r.d.girl !== 'yuzu', r.d);
  ok('full character duplicate becomes 40 shards', r.dup.full && !r.dup.isNew && r.dup.shards === 40, r.dup);
  ok('star costs 8,10,12,15 then 40,70,120,200,320', r.costs.join() === '8,10,12,15,40,70,120,200,320' && r.stars === 10, r.costs);

  // 7. Signature upgrades: every girl at 1, 5, 7 and 10 stars runs a minute of play with no errors,
  //    and at 10 stars produces her signature effects; another girl with the same weapon does not.
  const sig = [];
  for (const [i, id] of ['stella', 'ivy', 'noctia', 'tinka', 'momo', 'gemma', 'coco', 'ada', 'yuzu', 'lumi'].entries()) for (const st of [1, 5, 7, 10]) {
    const e0 = errs.length;
    const x = await pg.evaluate(([id, st]) => {
      girlInfo(id).stars = st; charIdx = CHARS.findIndex(c => c.id === id); selStage = 4; selNight = 1; window.__god = true; toMenu(); startGame();
      P.weapons[0].lvl = 5; T = 200; let subs = 0, extra = 0;
      for (let k = 0; k < 60; k++) { __sg.step(30, 1 / 30); subs += bullets.filter(b => b.sub).length + zones.filter(z => z.sub || z.seek || z.onEnd).length + strikes.filter(s => s.sub).length + beams.filter(m => m.root || m.spin === 5.2).length; }
      return { t: P.sigT, subs, state, kills };
    }, [id, st]);
    sig.push([id, st, x.t, x.subs, errs.length - e0]);
  }
  console.log(JSON.stringify(sig));
  ok('all ten girls run at 1/5/7/10 stars with no errors', sig.every(s => s[4] === 0));
  ok('tiers set at 5/7/10', sig.every(s => s[2] === (s[1] >= 10 ? 3 : s[1] >= 7 ? 2 : s[1] >= 5 ? 1 : 0)));
  r = await pg.evaluate(() => {   // Ivy at 10 stars carrying Starlight Arrows: plain arrows only
    girlInfo('ivy').stars = 10; charIdx = 1; toMenu(); SAVE.gear.eqBy = {}; startGame();   // no gear: a Shooting Star set (Build 13 starter kit) also changes arrows
    P.weapons.push({ id: 'arrows', lvl: 5, cd: 0 }); T = 200; __sg.step(300, 1 / 30);
    return bullets.filter(b => b.kind === 'arrow' && (b.sub || b.onHit)).length; });
  ok('a signature does not apply to the same weapon in another girl\'s hands', r === 0, r);
  r = await pg.evaluate(() => {   // Stella 10 stars: evolved arrows, then fused with evolved comets (Starfall Requiem)
    girlInfo('stella').stars = 10; charIdx = 0; toMenu(); startGame(); P.weapons = [{ id: 'arrows', lvl: 5, evo: true, cd: 0 }, { id: 'comets', lvl: 5, evo: true, cd: 0 }]; T = 200;
    __sg.step(200, 1 / 30); const evoSubs = bullets.filter(b => b.sub).length + strikes.filter(s => s.sub).length;
    if (!P.weapons.some(w => w.fused)) doFuse('starfall'); __sg.step(400, 1 / 30); return { evoSubs, fused: P.weapons.some(w => w.fused), fuseSubs: bullets.filter(b => b.sub).length + strikes.filter(s => s.sub).length, state };
  });
  ok('signatures keep working after evolution and inside a fusion', r.evoSubs > 0 && r.fused && r.fuseSubs > 0, r);
  await pg.evaluate(() => { girlInfo('momo').stars = 10; charIdx = 4; toMenu(); startGame(); T = 200; P.weapons[0].lvl = 5; __sg.step(400, 1 / 30); });
  await pg.screenshot({ path: OUT + 'w-run-momo10.png' });
  await pg.evaluate(() => { girlInfo('gemma').stars = 10; charIdx = 5; toMenu(); startGame(); T = 200; P.weapons[0].lvl = 5; __sg.step(400, 1 / 30); });
  await pg.screenshot({ path: OUT + 'w-run-gemma10.png' });
  await pg.evaluate(() => { window.__god = false; toMenu(); });

  // 8. Girl select shows stars and signature list
  await pg.evaluate(() => { charIdx = 0; showScreen('menu'); }); await pg.waitForTimeout(150);
  await pg.screenshot({ path: OUT + 'w-girls.png', fullPage: true });

  // 9. Gear: pulls, auto-wear, merge, upgrade, equipment screen
  r = await pg.evaluate(() => { const M = missions(); for (const m of M.daily.concat(M.weekly)) m.done = true; M.bonus = true;   // keep mission petals out of the count
    SAVE.petals = 500; SAVE.stardust = 5000; const res = doPull('gear', 10); for (let i = 0; i < 3; i++) addGear('ribbon', 1);
    const it = GEAR().inv.find(i => i.slot === 'ribbon' && i.rar === 1), nu = doMerge(it); return { n: res.length, petals: SAVE.petals, merged: nu && gearName(nu) }; });
  ok('gear ×10 costs 100 and merge still works', r.n === 10 && r.petals === 400 && /Rare Ribbon/.test(r.merged), r);
  // Build 15 has no starter kit, so random pulls can leave the bag without a wand: add a common one for the steps below.
  await pg.evaluate(() => { if (!GEAR().inv.some(i => i.slot === 'wand')) addGear('wand', 0, 'arrows'); });
  await pg.evaluate(() => showScreen('hub')); await pg.tap('#goGear'); await pg.waitForTimeout(300);
  await pg.tap('.slot[data-slot="wand"]'); await pg.waitForTimeout(100);
  const tiles = await pg.$$('#gearInv .it'); if (tiles.length > 1) await tiles[tiles.length - 1].tap(); await pg.waitForTimeout(150);
  await pg.screenshot({ path: OUT + 'w-equip.png' });
  r = await pg.evaluate(() => ({ cmp: $('gearDetail').textContent.replace(/\s+/g, ' ').slice(0, 600), lvl: GEAR().inv.find(i => i.id === gearSel).lvl }));
  await pg.tap('#gearDetail button[data-act="up"]'); await pg.waitForTimeout(100);
  const lvl2 = await pg.evaluate(() => GEAR().inv.find(i => i.id === gearSel).lvl);
  ok('equipment screen compares and upgrades', /Worn|wearing/.test(r.cmp) && lvl2 === r.lvl + 1, { cmp: r.cmp, lvl: r.lvl, lvl2 });
  await pg.tap('#gearDetail button[data-act="equip"]').catch(() => {}); await pg.waitForTimeout(100);
  await pg.tap('#gearTabs button[data-filter="brooch"]'); await pg.waitForTimeout(100);
  await pg.screenshot({ path: OUT + 'w-equip-brooch.png' });

  // 10. Summon animation, skip, reload safety
  await pg.evaluate(() => { SAVE.petals = 300; SAVE.pity.charEpic = 0; showScreen('summon'); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: OUT + 'w-pods.png', fullPage: true });
  await pg.tap('[data-pull="char"][data-n="10"]'); await pg.waitForTimeout(1200);
  await pg.screenshot({ path: OUT + 'w-build.png' });
  r = await pg.evaluate(() => ({ petals: SAVE.petals, stored: JSON.parse(localStorage.getItem('mgs-save-v1')).petals, phase: SFX && SFX.phase }));
  ok('rewards are saved before the animation finishes', r.petals === 200 && r.stored === 200 && r.phase === 'build', r);
  await pg.tap('#sumSkip'); await pg.waitForTimeout(500);
  r = await pg.evaluate(() => ({ tiles: document.querySelectorAll('.sumtile').length, petals: SAVE.petals }));
  ok('skip jumps to all ten results with nothing paid twice', r.tiles === 10 && r.petals === 200, r);
  await pg.screenshot({ path: OUT + 'w-results.png' });
  await pg.tap('#sumOk'); await pg.waitForTimeout(200);
  await pg.tap('[data-pull="gear"][data-n="1"]'); await pg.waitForTimeout(300);
  const mid = await pg.evaluate(() => ({ petals: SAVE.petals, last: SAVE.lastPull.res.length }));
  await load();   // reload mid-animation
  r = await pg.evaluate(() => ({ petals: SAVE.petals, last: SAVE.lastPull && SAVE.lastPull.pod }));
  ok('reload during the animation keeps exactly one payment and its reward', mid.petals === 190 && r.petals === 190 && r.last === 'gear', { mid, r });
  // the full gear animation run to its end without skipping
  await pg.evaluate(() => { SAVE.petals = 100; showScreen('summon'); }); await pg.tap('[data-pull="gear"][data-n="1"]'); await pg.waitForTimeout(2600);
  await pg.screenshot({ path: OUT + 'w-burst.png' }); await pg.waitForTimeout(3000);
  r = await pg.evaluate(() => !$('sumRes').classList.contains('hidden')); ok('gear animation plays through to results', r);
  await pg.tap('#sumOk');
  // full character reveal frames
  await pg.evaluate(() => { SAVE.petals = 100; SAVE.focus = 'noctia'; girlInfo('noctia').stars = 0; girlInfo('noctia').shards = 0; SAVE.pity.char = 89; showScreen('summon'); });
  await pg.tap('[data-pull="char"][data-n="1"]');
  const shots = [];
  for (let i = 0; i < 40; i++) { await pg.waitForTimeout(250); const ph = await pg.evaluate(() => SFX && SFX.phase); if (ph && !shots.includes(ph) && ['sil', 'unveil', 'pose'].includes(ph)) { await pg.waitForTimeout(ph === 'pose' ? 900 : 300); await pg.screenshot({ path: OUT + 'w-reveal-' + ph + '.png' }); shots.push(ph); } if (ph === 'pose' && shots.includes('pose')) break; }
  ok('full character reveal goes silhouette → unveil → pose', shots.join() === 'sil,unveil,pose', shots);
  await pg.mouse.click(200, 400); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ res: !$('sumRes').classList.contains('hidden'), owned: owned('noctia') })); ok('tap after the pose shows results; Noctia joined', r.res && r.owned, r);
  await pg.tap('#sumOk');

  // 11. Poses for all ten girls on one sheet
  await pg.evaluate(() => { const cv = document.createElement('canvas'); cv.id = 'sheet'; cv.width = 1000; cv.height = 460; cv.style.cssText = 'position:fixed;inset:0;z-index:99;background:#222;width:1000px;height:460px'; document.body.appendChild(cv);
    const c = cv.getContext('2d'); CHARS.forEach((ch, i) => { const x = 100 + (i % 5) * 200, y = 150 + Math.floor(i / 5) * 230, th = POSE_THEME[ch.id]; c.fillStyle = th[0]; c.fillRect(x - 98, y - 148, 196, 226); drawPose(c, ch, 1.3, x, y + 20, 2.6); c.fillStyle = '#fff'; c.font = '16px sans-serif'; c.fillText(ch.name, x - 20, y + 70); }); });
  await pg.setViewportSize({ width: 1000, height: 460 }); await pg.waitForTimeout(100);
  await pg.screenshot({ path: OUT + 'w-poses.png', clip: { x: 0, y: 0, width: 1000, height: 460 } });
  await pg.evaluate(() => document.getElementById('sheet').remove());
  await ctx.close();

  // 12. Reduced motion: short build, no shake
  const ctx2 = await b.newContext({ ...devices['Pixel 7'], reducedMotion: 'reduce' }); const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push('rm: ' + e.message));
  await seedPastFirstWish(p2, URL); await p2.evaluate(() => { SAVE.petals = 20; showScreen('summon'); }); await p2.tap('[data-pull="gear"][data-n="1"]');
  await p2.waitForTimeout(1600); r = await p2.evaluate(() => ({ build: 0, res: !$('sumRes').classList.contains('hidden') }));
  ok('reduced motion: short animation reaches results in under 1.6 s', r.res, r);
  await ctx2.close();

  ok('no page errors', errs.length === 0, errs.slice(0, 6));
  await b.close();
})();
