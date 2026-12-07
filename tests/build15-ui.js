// Build 15 UI checks: the title bar with ◀ back stays visible while every screen scrolls (no bottom Back buttons),
// less scrolling (folds, Girls tabs), the first wish for new players (guaranteed girl, free rerolls, one lock,
// nothing saved before Keep, no pity/missions/pass), and no starting gear. Existing saves keep Stella and gear.
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish, B14_SAVE, STARTER_KIT } = require('./seed');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || require('path').join(require('os').tmpdir(), 'mgs-b15-ui/');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  const load = async () => { await pg.goto(URL); await pg.waitForTimeout(400); };
  const shot = name => pg.screenshot({ path: SHOTS + name + '.png' });
  let r;

  // ---------- First wish: a brand-new save ----------
  await load(); await pg.evaluate(() => localStorage.clear()); await load();
  r = await pg.evaluate(() => ({ screen, fw: SAVE.fw, owned: CHARS.filter(c => owned(c.id)).length, reveal: !$('summonFx').classList.contains('hidden') && !!SFX, stored: localStorage.getItem('mgs-save-v1'), gear: SAVE.gear.inv.length }));
  ok('a new save opens "Your first wish" with no girl, no gear, and plays the pod reveal', r.screen === 'firstWish' && r.fw === 1 && r.owned === 0 && r.reveal && r.gear === 0, r);
  ok('nothing is saved while the first wish is open', r.stored === null, r);
  await pg.click('#sumSkip'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ phase: SFX && SFX.phase, fx: $('summonFx').classList.contains('hidden') }));
  if (!r.fx) { await pg.mouse.click(200, 400); await pg.waitForTimeout(150); }   // a full girl stops on her pose: tap to continue
  await pg.evaluate(() => { if (SFX) sfxEnd(); }); await pg.waitForTimeout(500);
  r = await pg.evaluate(() => ({ screen, fx: $('summonFx').classList.contains('hidden'), tiles: document.querySelectorAll('#fwGrid .sumtile').length, full: document.querySelectorAll('#fwGrid .sumtile.full').length, sum: FW.res.map(x => x.rar) }));
  ok('after the reveal the ten results show, best first, with one full girl', r.screen === 'firstWish' && r.fx && r.tiles === 10 && r.full === 1 && r.sum.every((v, i) => !i || r.sum[i - 1] >= v), r);
  r = await pg.evaluate(() => { for (const id of ['hub', 'stages', 'gearScreen', 'summon', 'menu']) showScreen(id); return screen; });
  ok('no other screen can be opened before the first wish is kept', r === 'firstWish', r);
  r = await pg.evaluate(() => { const bad = []; for (let i = 0; i < 300; i++) { $('fwReroll').click(); const n = FW.res.filter(x => x.full).length; if (FW.res.length !== 10 || n !== 1) bad.push([i, FW.res.length, n]); }
    return { bad: bad.slice(0, 5), rerolls: FW.rerolls, girls: new Set(FW.res.map(x => x.girl)).size, stored: localStorage.getItem('mgs-save-v1') }; });
  ok('300 instant rerolls: always ten results with exactly one full girl', r.bad.length === 0 && r.rerolls === 300, r);
  ok('rerolling saves nothing', r.stored === null, r);
  // lock a shard bundle: it stays, and the full girl is still guaranteed among the other nine
  r = await pg.evaluate(() => { const i = FW.res.findIndex(x => !x.full); document.querySelector(`#fwGrid .sumtile[data-i="${i}"]`).click();
    const L = FW.lock, key = JSON.stringify([L.girl, L.rar, L.shards]), bad = [];
    for (let k = 0; k < 100; k++) { $('fwReroll').click(); const kept = FW.res.filter(x => x === FW.lock && JSON.stringify([x.girl, x.rar, x.shards]) === key).length;
      if (kept !== 1 || FW.res.filter(x => x.full).length !== 1 || FW.res.length !== 10) bad.push(k); }
    return { key, bad: bad.length, mark: document.querySelectorAll('#fwGrid .sumtile.lock').length, label: document.querySelector('#fwGrid .sumtile.lock .lk').textContent, pressed: document.querySelector('#fwGrid .sumtile.lock').getAttribute('aria-pressed') }; });
  ok('a locked bundle stays identical across 100 rerolls, with the full girl still guaranteed among the nine', r.bad === 0 && r.mark === 1 && r.label === 'Locked' && r.pressed === 'true', r);
  await shot('fw-locked');
  // move the lock to the full girl
  r = await pg.evaluate(() => { const old = FW.lock, i = FW.res.findIndex(x => x.full); document.querySelector(`#fwGrid .sumtile[data-i="${i}"]`).click();
    const L = FW.lock, girl = L.girl, bad = []; let oldGone = 0;
    for (let k = 0; k < 100; k++) { $('fwReroll').click(); if (!FW.res.includes(old)) oldGone++; const f = FW.res.filter(x => x.full);
      if (f.length !== 1 || f[0] !== L || f[0].girl !== girl) bad.push(k); }
    return { moved: L !== old && L.full, one: document.querySelectorAll('#fwGrid .sumtile.lock').length, bad: bad.length, oldGone, girl }; });
  ok('moving the lock to the full girl keeps her (and only her) through 100 rerolls; the old lock is released', r.moved && r.one === 1 && r.bad === 0 && r.oldGone === 100, r);
  r = await pg.evaluate(() => { const i = FW.res.indexOf(FW.lock); document.querySelector(`#fwGrid .sumtile[data-i="${i}"]`).click(); return { lock: FW.lock, marks: document.querySelectorAll('#fwGrid .sumtile.lock').length }; });
  ok('tapping the locked result again unlocks it', r.lock === null && r.marks === 0, r);
  r = await pg.evaluate(() => { const t = [...document.querySelectorAll('#fwGrid .sumtile, #fwReroll, #fwKeep, #fwLoad')].map(e => Math.round(e.getBoundingClientRect().height)); return Math.min(...t); });
  ok('first-wish tap targets are at least 44 px tall', r >= 44, r);
  // reload before Keep: still the first wish, nothing granted
  await pg.evaluate(() => { const i = FW.res.findIndex(x => !x.full); document.querySelector(`#fwGrid .sumtile[data-i="${i}"]`).click(); });
  await load();
  r = await pg.evaluate(() => ({ screen, fw: SAVE.fw, owned: CHARS.filter(c => owned(c.id)).length, shards: Object.values(SAVE.girls).reduce((a, g) => a + (g.shards || 0), 0), stored: localStorage.getItem('mgs-save-v1'), lock: FW.lock, rerolls: FW.rerolls }));
  ok('reloading before Keep grants nothing and returns to a new first wish', r.screen === 'firstWish' && r.fw === 1 && r.owned === 0 && r.shards === 0 && r.stored === null && r.lock === null && r.rerolls === 0, r);
  await pg.evaluate(() => { if (SFX) sfxEnd(); }); await pg.waitForTimeout(300);
  // Keep: grants exactly what the tiles show, no pity, missions or pass
  await pg.evaluate(() => { window.__mcalls = 0; const am = addMission; addMission = (...a) => { __mcalls++; return am(...a); }; });
  const before = await pg.evaluate(() => ({ res: FW.res.map(x => ({ girl: x.girl, name: charName(x.girl), full: !!x.full, shards: x.shards, rar: x.rar })), petals: SAVE.petals, dust: SAVE.stardust }));
  await shot('fw-before-keep');
  await pg.click('#fwKeep'); await pg.waitForTimeout(400);
  r = await pg.evaluate(() => ({ screen, fw: SAVE.fw, girls: SAVE.girls, girl: SAVE.girl, chosen: CHARS[charIdx].id, pity: SAVE.pity, mcalls: __mcalls, pass: SAVE.pass ? SAVE.pass.xp : 0,
    wishMissions: SAVE.missions ? (SAVE.missions.daily || []).concat(SAVE.missions.weekly || []).filter(m => m.k === 'wishes').map(m => m.prog) : [], petals: SAVE.petals, dust: SAVE.stardust, lastPull: SAVE.lastPull,
    stored: JSON.parse(localStorage.getItem('mgs-save-v1') || 'null'), chip: $('hubGirl').textContent }));
  const exp = {}; const gi = id => exp[id] || (exp[id] = { stars: 0, shards: 0 });
  for (const x of before.res.filter(x => x.full)) { gi(x.girl).stars = 1; gi(x.girl).shards += 20; }
  for (const x of before.res.filter(x => !x.full)) { const g = gi(x.girl); g.shards += x.shards; if (g.stars === 0 && g.shards >= 10) { g.shards -= 10; g.stars = 1; } }
  const got = {}; for (const id in r.girls) if (r.girls[id].stars || r.girls[id].shards) got[id] = r.girls[id];
  const full = before.res.find(x => x.full).girl, fullName = before.res.find(x => x.full).name;
  ok('Keep grants the ten like a normal wish: the full girl joins with 20 bonus shards, bundles add shards', JSON.stringify(Object.keys(got).sort().map(k => [k, got[k].stars, got[k].shards])) === JSON.stringify(Object.keys(exp).sort().map(k => [k, exp[k].stars, exp[k].shards])), { got, exp });
  ok('the first wish does not count toward pity, missions or the pass, and costs no petals', JSON.stringify(r.pity) === JSON.stringify({ char: 0, charEpic: 0, gear: 0, gearEpic: 0 }) && r.mcalls === 0 && !r.pass && r.wishMissions.every(p => p === 0) && r.petals === before.petals && r.lastPull === null, r);
  ok('after Keep the hub opens with the new girl chosen, and it is saved', r.screen === 'hub' && r.fw === undefined && r.girl === full && r.chosen === full && r.chip.includes(fullName) && r.stored && r.stored.girl === full && !('fw' in r.stored), { full, girl: r.girl, chip: r.chip, screen: r.screen });
  await shot('hub-after-first-wish');
  await load();
  r = await pg.evaluate(() => ({ screen, girl: CHARS[charIdx].id, gear: SAVE.gear.inv.length, eq: Object.keys(eqOf()).length }));
  ok('after a reload she is still chosen and the hub opens directly; no gear at all', r.screen === 'hub' && r.girl === full && r.gear === 0 && r.eq === 0, r);
  await pg.click('#goPlay'); await pg.waitForTimeout(250);
  r = await pg.evaluate(() => $('stGirl').textContent);
  ok('the stage start bar shows her', r.includes(fullName), r);
  await pg.click('#start'); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => { const o = { state: __sg.state, girl: P.ch.id, gset: Object.keys(P.gset || {}).length, gearWand: P.gearWand, gear: SAVE.gear.inv.length }; __sg.step(300); o.after = __sg.state; o.T = Math.round(__sg.T); return o; });
  ok('a run starts with her and with no gear (no starter kit, no set bonuses) and plays on', r.state === 'play' && r.girl === full && r.gset === 0 && r.gearWand === false && r.gear === 0 && ['play', 'level', 'chest', 'evolve'].includes(r.after) && r.T >= 5, r);
  await pg.evaluate(() => endGame(false)); await pg.waitForTimeout(200); await pg.evaluate(() => $('choose').click()); await pg.waitForTimeout(200);
  r = await pg.evaluate(() => { showScreen('gearScreen'); const e = { screen, empty: [...document.querySelectorAll('#gearScreen .slot small')].map(s => s.textContent), hint: $('gearInv').textContent };
    for (let i = 0; i < 3; i++) drawEquip(); showScreen('menu'); $('girlTabs').querySelector('[data-gtab="gearPanel"]').click(); e.panel = $('gearPanel').textContent; return e; });
  ok('the gear screen, its drawing and the Girls gear tab work with no gear', r.screen === 'gearScreen' && r.empty.every(t => t === 'empty') && /No pieces/.test(r.hint) && /Empty/.test(r.panel), r);
  await pg.evaluate(() => showScreen('gearScreen')); await pg.waitForTimeout(300); await shot('gear-empty');

  // ---------- An existing (Build 14-shaped) save ----------
  await seedPastFirstWish(pg, URL, { girls: { stella: { stars: 1, shards: 0 }, ivy: { stars: 2, shards: 3 } }, gear: JSON.parse(JSON.stringify(STARTER_KIT)), stardust: 700, girl: 'ivy' });
  r = await pg.evaluate(() => ({ screen, fw: 'fw' in SAVE, stella: owned('stella'), girl: CHARS[charIdx].id, gear: SAVE.gear.inv.length, eq: Object.keys(eqOf()).length }));   // Build 16: the kit goes to the chosen girl
  ok('an existing save never sees the first wish and keeps Stella, its girls and its starter kit', r.screen === 'hub' && !r.fw && r.stella && r.girl === 'ivy' && r.gear === 4 && r.eq === 4, r);
  r = await pg.evaluate(() => { selStage = 0; selNight = 1; startGame(); const o = { girl: P.ch.id, set: P.gset.arrows || 0, gear: SAVE.gear.inv.length }; endGame(false); $('choose').click(); showScreen('gearScreen'); o.tiles = document.querySelectorAll('#gearInv .it').length; return o; });
  ok('its gear still works in runs and on the gear screen (nothing removed)', r.girl === 'ivy' && r.set === 2 && r.gear === 4 && r.tiles === 4, r);
  r = await pg.evaluate(() => { const s = upgradeSave({ v: 2, stardust: 5, maxNight: 1, frontier: 0 }); const t = upgradeSave(JSON.parse(JSON.stringify(SAVE))); return { noGirls: s.girls, fw: 'fw' in s, t: 'fw' in t }; });
  ok('an old save without a girls list still gets Stella, and no old save gets the first-wish flag', r.noGirls.stella && r.noGirls.stella.stars === 1 && !r.fw && !r.t, r);

  // ---------- The title bar: ◀ top left, stays visible while scrolling; no bottom Back buttons ----------
  await seedPastFirstWish(pg, URL, { girls: { stella: { stars: 1, shards: 0 }, ivy: { stars: 2, shards: 3 } }, stardust: 5000, petals: 500, maxNight: 2, frontier: 4 });
  await pg.evaluate(() => { for (let i = 0; i < 3; i++) doPull('gear', 10); SAVE.petals = 500; writeSave(); });
  r = await pg.evaluate(() => ({ bottomBack: [...document.querySelectorAll('section button')].filter(e => /^\s*back\s*$/i.test(e.textContent)).length,
    stray: [...document.querySelectorAll('button.back, button.back2, #pickBack')].filter(e => !e.closest('.rdTop')).length }));
  ok('no bottom "Back" buttons are left; every back button lives in a title bar', r.bottomBack === 0 && r.stray === 0, r);
  const SCR = [
    ['stages', 'hub'], ['menu', 'hub', "girlsFrom = 'hub'"], ['menu', 'stages', "girlsFrom = 'stages'"], ['garden', 'hub'], ['gearScreen', 'hub'], ['summon', 'hub'],
    ['picker', 'summon', "pickKind = 'set'"], ['missionsScreen', 'hub'], ['bestiary', 'hub'], ['records', 'hub'], ['settings', 'hub', "devOn = true; document.querySelectorAll('#settings .fold').forEach(f => setFold(f, true))"],
  ];
  const heights = {};
  for (const [id, to, pre] of SCR) {
    const tag = id + (id === 'menu' ? '-from-' + to : '');
    r = await pg.evaluate(([id, pre]) => {
      if (typeof pre === 'string') eval(pre);
      if (id === 'menu') { const f = girlsFrom; showScreen('menu'); girlsFrom = f; renderGirls(); } else showScreen(id);
      if (id === 'settings') document.querySelectorAll('#settings .fold').forEach(f => setFold(f, true));
      if (id === 'gearScreen') setFold($('gearFold'), true);
      const e = $(id); return { h: e.scrollHeight - e.clientHeight };
    }, [id, pre || '']);
    await pg.waitForTimeout(200); await shot('screen-' + tag + '-top');
    r = await pg.evaluate(id => {
      const e = $(id); e.scrollTop = e.scrollHeight; const bar = e.querySelector(':scope > .rdTop'), bk = bar && bar.querySelector('.rdBack');
      if (!bk) return { noBar: true };
      const br = bk.getBoundingClientRect(), tr = bar.getBoundingClientRect();
      const hitBack = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
      const pts = [0.1, 0.3, 0.5, 0.7, 0.9].map(f => document.elementFromPoint(tr.left + tr.width * f, tr.top + tr.height * 0.5));
      const h2 = bar.querySelector('h2').getBoundingClientRect();
      return { scrolled: e.scrollTop, left: Math.round(br.left), top: Math.round(br.top), w: Math.round(br.width), hgt: Math.round(br.height), barTop: Math.round(tr.top), barH: Math.round(tr.height),
        hit: bk.contains(hitBack), clear: pts.every(p => p && bar.contains(p)), centred: Math.abs((h2.left + h2.right) / 2 - innerWidth / 2) < 30, glyph: bk.textContent };
    }, id);
    await pg.waitForTimeout(150); await shot('screen-' + tag + '-scrolled');
    ok(`${tag}: ◀ stays at the top left after scrolling to the bottom, uncovered, at least 44 px`, !r.noBar && r.top >= 0 && r.top < 30 && r.left < 40 && r.barTop === 0 && r.hit && r.clear && r.w >= 44 && r.hgt >= 44 && r.centred && r.glyph === '◀', r);
    await pg.evaluate(id => $(id).querySelector(':scope > .rdTop .rdBack').click(), id); await pg.waitForTimeout(150);
    const now = await pg.evaluate(() => screen);
    ok(`${tag}: ◀ goes back to ${to}`, now === to, now);
  }
  // scroll heights with folds closed (the default) for the report
  for (const id of ['stages', 'menu', 'garden', 'gearScreen', 'summon', 'picker', 'missionsScreen', 'bestiary', 'records', 'settings']) {
    heights[id] = await pg.evaluate(id => { devOn = false; if (id === 'picker') pickKind = 'girl'; if (id === 'menu') girlsFrom = 'hub'; showScreen(id);
      if (id === 'settings') { setFold(document.querySelector('[data-fold="backup"]'), false); }
      if (id === 'gearScreen') setFold($('gearFold'), false);
      const e = $(id); return e.scrollHeight - e.clientHeight; }, id);
  }
  console.log('SCROLL (px beyond one Pixel 7 screen, folds closed, ' + await pg.evaluate(() => CHARS.length) + ' girls): ' + JSON.stringify(heights));
  // folds and tabs
  r = await pg.evaluate(() => { showScreen('settings'); const f = document.querySelector('[data-fold="backup"]'), h = f.querySelector('.foldHead'); setFold(f, false);
    const closed = getComputedStyle($('setBackup')).display; h.click(); const open = getComputedStyle($('setBackup')).display; const ar = h.getAttribute('aria-expanded'); h.click();
    return { closed, open, ar, again: getComputedStyle($('setBackup')).display, playOpen: document.querySelector('[data-fold="play"]').classList.contains('open'), hh: Math.round(h.getBoundingClientRect().height) }; });
  ok('Settings sections fold: game options open, backup folded, tap to open and close', r.closed === 'none' && r.open !== 'none' && r.ar === 'true' && r.again === 'none' && r.playOpen && r.hh >= 44, r);
  r = await pg.evaluate(() => { showScreen('gearScreen'); const order = [...$('gearScreen').querySelectorAll('#gearInv, #gearFold')].map(e => e.id), body = getComputedStyle($('gearFoldBody')).display;
    $('gearFold').querySelector('.foldHead').click(); return { order, body, after: getComputedStyle($('gearFoldBody')).display, chips: document.querySelectorAll('#gearSets span').length, txt: $('gearSetText').textContent.length }; });
  ok('the gear bag comes before the worn-set list, which is folded until tapped', r.order.join() === 'gearInv,gearFold' && r.body === 'none' && r.after !== 'none' && r.txt > 20, r);
  await pg.waitForTimeout(200); await shot('gear-fold-open');
  await pg.evaluate(() => { setFold($('gearFold'), false); $('gearInv').querySelector('.it').click(); }); await pg.waitForTimeout(200); await shot('gear-items');
  r = await pg.evaluate(() => { girlsFrom = 'hub'; girlView = 1; wear(GEAR().inv[0], 'ivy'); showScreen('menu'); girlView = 1; renderGirls();   /* Build 16: gear is per girl, so Ivy wears a piece */ const vis = () => ['starPanel', 'sigPanel', 'talents', 'gearPanel'].filter(id => !$(id).classList.contains('hidden'));
    const a = vis(); document.querySelector('[data-gtab="talents"]').click(); const b2 = vis(); document.querySelector('[data-gtab="gearPanel"]').click(); const c = vis();
    const tabH = Math.min(...[...document.querySelectorAll('#girlTabs button')].map(e => e.getBoundingClientRect().height)), hero = $('girlHero').getBoundingClientRect().bottom, tabs = $('girlTabs').getBoundingClientRect().top;
    return { a, b: b2, c, tabH: Math.round(tabH), under: tabs > hero, worn: document.querySelectorAll('#gearPanel .it.worn').length }; });
  ok('Girls screen: stars, signature, talents and gear are tabs under the portrait, one shown at a time', r.a.join() === 'starPanel' && r.b.join() === 'talents' && r.c.join() === 'gearPanel' && r.tabH >= 44 && r.under && r.worn >= 1, r);
  await pg.waitForTimeout(200); await shot('girls-gear-tab');
  await pg.evaluate(() => document.querySelector('[data-gtab="talents"]').click());
  await pg.click('#talents .tal[data-t="power"]'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => tal('ivy', 'power'));
  ok('talents still buy from their tab', r === 1, r);

  // reset progress from Settings goes back to a first wish
  r = await pg.evaluate(() => { showScreen('settings'); $('resetSave').click(); $('resetSave').click(); const s1 = SAVE.fw; document.querySelector('#settings .rdBack').click(); return { fw: s1, screen, owned: CHARS.filter(c => owned(c.id)).length }; });
  ok('Reset progress starts over at the first wish', r.fw === 1 && r.screen === 'firstWish' && r.owned === 0, r);
  await pg.evaluate(() => { if (SFX) sfxEnd(); });
  r = await pg.evaluate(() => { $('fwLoad').click(); return { screen, open: document.querySelector('[data-fold="backup"]').classList.contains('open') }; });
  ok('the first wish links to Settings to load a backup code', r.screen === 'settings' && r.open, r);

  ok('no page errors', errs.length === 0, errs);
  await b.close();
})();
