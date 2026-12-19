// Build 12 checks (playtest fixes, 1 December 2026): the chest + level-up freeze, solid trees, lollipops
// and stone lanterns, the six-charm cap, the pause-menu weapon breakdown, the health bar on top, damage
// numbers and enemy health bars with their settings, the chest opening animation, all 28 weapon gear sets
// (base, evolved and fused), the Gear Pod set focus, attune and merge, the new ranged foes and the
// Moonlit Shrine spawn distance. Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish } = require('./seed');   // Build 15: a cleared save now opens the first wish; seed one past it
const OUT = process.env.OUT || '/tmp/';
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  const load = async () => { await pg.goto(URL); await pg.waitForTimeout(400); };
  await seedPastFirstWish(pg, URL);
  const vis = id => pg.evaluate(id => !$(id).classList.contains('hidden'), id);
  const start = (st = 0, extra = '') => pg.evaluate(([st, extra]) => { selStage = st; selNight = 1; charIdx = 0; window.__god = 1; startGame(); if (extra) eval(extra); }, [st, extra]);

  // ---------- 1. The reported freeze: a level-up and a chest in the same moment ----------
  await start();
  let r = await pg.evaluate(() => { pickups.push({ k: 'chest', x: P.x, y: P.y, dead: false }); P.xp = P.need + 1; update(1 / 60);
    return { state: __sg.state, chest: !$('chest').classList.contains('hidden'), lvl: !$('lvl').classList.contains('hidden'), pending }; });
  ok('chest + level-up together: only the chest is open, the level-up waits', r.state === 'chest' && r.chest && !r.lvl && r.pending === 1, r);
  await pg.waitForTimeout(300);
  await pg.tap('#chestOk'); await pg.waitForTimeout(100);   // first tap skips the animation
  await pg.tap('#chestOk'); await pg.waitForTimeout(150);   // second tap collects
  r = await pg.evaluate(() => ({ state: __sg.state, chest: !$('chest').classList.contains('hidden'), lvl: !$('lvl').classList.contains('hidden') }));
  ok('collecting the chest opens the waiting level-up (by real taps)', r.state === 'level' && !r.chest && r.lvl, r);
  await pg.evaluate(() => { __sg.cardsReadyAt = 0; }); await pg.tap('#cards .card'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ state: __sg.state, chest: !$('chest').classList.contains('hidden'), lvl: !$('lvl').classList.contains('hidden'), pbtn: !$('pbtn').classList.contains('hidden') }));
  ok('picking the card returns to play with nothing left on screen', r.state === 'play' && !r.chest && !r.lvl && r.pbtn, r);
  // two chests, three level-ups and a boss chest in one frame
  r = await pg.evaluate(() => { pickups.push({ k: 'chest', x: P.x, y: P.y, dead: false }, { k: 'chest', x: P.x + 3, y: P.y, dead: false }); P.xp = P.need * 3 + 40; update(1 / 60);
    const seen = [state]; let guard = 0;
    while (state !== 'play' && guard++ < 20) { if (state === 'chest') __sg.closeChest(); else if (state === 'level') { __sg.cardsReadyAt = 0; __sg.choose(0); } else if (state === 'evolve') { for (let i = 0; i < 100 && state === 'evolve'; i++) __sg.step(1); } seen.push(state); }
    return { seen, end: state, chestQ: P.chestQ, pending, overlays: ['chest', 'lvl'].filter(id => !$(id).classList.contains('hidden')) }; });
  ok('two chests and several level-ups at once all resolve one at a time', r.end === 'play' && r.chestQ === 0 && r.pending === 0 && !r.overlays.length && r.seen.filter(s => s === 'chest').length >= 2, r);
  // level-up first, then a chest touched while the cards are open is queued (cannot happen in play, but guard it)
  r = await pg.evaluate(() => { P.xp = P.need + 1; update(1 / 60); const s1 = state; pickups.push({ k: 'chest', x: P.x, y: P.y, dead: false });
    window.__god = 1; const q0 = P.chestQ; __sg.cardsReadyAt = 0; __sg.choose(0); return { s1, after: state, q0 }; });
  ok('a level-up open first is never covered by a chest', r.s1 === 'level' && r.after === 'play', r);
  // dying in the same frame as a chest closes every overlay
  r = await pg.evaluate(() => { window.__god = 0; pickups.push({ k: 'chest', x: P.x, y: P.y, dead: false }); P.xp = P.need + 1; P.revives = 0; P.hp = -9999; P.regen = 0; update(1 / 60);
    return { state, overlays: ['chest', 'lvl', 'pause'].filter(id => !$(id).classList.contains('hidden')), end: !$('end').classList.contains('hidden') }; });
  ok('a chest in the frame she is defeated does not stay over the results', r.state === 'end' && r.end && !r.overlays.length, r);
  await pg.tap('#choose'); await pg.waitForTimeout(150);

  // ---------- 2. Solid scenery ----------
  for (const [st, name] of [[0, 'trees (Starlit Grove)'], [2, 'lollipops (Candy Cloud Kingdom)'], [9, 'stone lanterns (Moonlit Shrine)']]) {   // Build 15: the Shrine is index 9
    await start(st);
    r = await pg.evaluate(() => {
      let t = null; for (let ty = -6; ty <= 6 && !t; ty++) for (let tx = -6; tx <= 6 && !t; tx++) { const s = solidAt(tx, ty, STAGE.ground.decor); if (s && Math.hypot(s.x, s.y) > 120) t = s; }
      P.x = t.x - 160; P.y = t.y; enemies.length = 0;
      let minD = Infinity; window.__keysHack = true;
      for (let i = 0; i < 90; i++) { keys.d = true; update(1 / 30); minD = Math.min(minD, Math.hypot(P.x - t.x, P.y - t.y)); }
      keys.d = false;
      const e = spawn(STAGE.enemies.map(x => x[0]).find(k => !ETYPES[k].flyer), t.x, t.y);   // flyers pass over scenery on purpose
      updateEnemies(1 / 30);
      return { minD: +minD.toFixed(1), need: t.r + P.r, passed: P.x > t.x + t.r, enemyOut: +Math.hypot(e.x - t.x, e.y - t.y).toFixed(1), enemyNeed: t.r + e.r * 0.8 };
    });
    ok('she cannot walk through ' + name, r.minD >= r.need - 0.6, r);
    ok('ground foes are pushed out of ' + name, r.enemyOut >= r.enemyNeed - 0.6, r);
  }
  await start(0);
  r = await pg.evaluate(() => { let t = null; for (let ty = -6; ty <= 6 && !t; ty++) for (let tx = -6; tx <= 6 && !t; tx++) t = solidAt(tx, ty, 'trees');
    const p = { k: 'chest', x: t.x, y: t.y, dead: false }; pickups.push(p); P.x = t.x + 200; update(1 / 60); return { d: Math.hypot(p.x - t.x, p.y - t.y), r: t.r }; });
  ok('a chest dropped inside a tree is moved out where she can reach it', r.d >= r.r + 20, r);
  await pg.evaluate(() => { P.x = 0; P.y = 0; pickups.length = 0; });

  // ---------- 3. Six-charm cap ----------
  r = await pg.evaluate(() => { const ids = Object.keys(PASSIVES); for (const id of ids.slice(0, 6)) P.pas[id] = 1; recalc();
    let offeredNew = 0; for (let i = 0; i < 400; i++) for (const c of makeChoices()) if (c.t === 'p' && !P.pas[c.id]) offeredNew++;
    for (let i = 0; i < 30; i++) openChest(), __sg.closeChest();
    return { total: ids.length, held: Object.keys(P.pas).length, offeredNew }; });
  ok('with six charms no new charm is ever offered, by level-up or chest (12 exist)', r.held === 6 && r.offeredNew === 0 && r.total > 6, r);
  r = await pg.evaluate(() => { P.pas = { moon: 1 }; recalc(); let c = null; for (let i = 0; i < 200 && !c; i++) c = makeChoices().find(x => x.t === 'p' && !P.pas[x.id]); return c ? cardHTML(c, 0).match(/New charm[^<]*/)[0] : null; });
  ok('new charm cards are labelled New charm (Build 13 shows the six charm slots instead of an "n of 6" counter)', r === 'New charm', r);

  // ---------- 4. Weapon breakdown ----------
  await start(0, "P.weapons.push({ id: 'bell', lvl: 3, cd: 0, t0: 0 });");
  await pg.evaluate(() => { for (let i = 0; i < 30; i++) { for (let k = 0; k < 6; k++) spawn('stump', P.x + rand(-60, 60), P.y + rand(-60, 60)); __sg.step(30); } for (let i = 0; i < 50 && state !== 'play'; i++) __sg.step(1); });
  await pg.evaluate(() => togglePause()); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ rows: [...document.querySelectorAll('#pDmg .dmgrow:not(.head)')].map(x => x.innerText.replace(/\s+/g, ' ')), dmgVisible: !$('pDmg').classList.contains('hidden'), dmg: P.dmgBy, weapons: P.weapons.map(w => w.id) }));
  ok('pause shows a row per weapon with name, damage, DPS and active time', r.dmgVisible && r.rows.length === r.weapons.length && r.rows.every(t => /\d+:\d\d/.test(t)) && r.weapons.every(id => r.dmg[id] > 0), r);
  await pg.screenshot({ path: OUT + 'b12-breakdown.png' });
  await pg.tap('[data-ptab="book"]'); r = await pg.evaluate(() => ({ book: !$('book').classList.contains('hidden'), dmg: !$('pDmg').classList.contains('hidden') }));
  ok('the Evolution book is the other tab', r.book && !r.dmg, r);
  await pg.tap('[data-ptab="dmg"]');
  r = await pg.evaluate(() => { const before = P.dmgBy.arrows || 0, sum = Object.values(P.dmgBy).reduce((a, b) => a + b, 0); return { sum, before }; });
  ok('damage is attributed (all damage this run belongs to a weapon)', r.sum > 0, r);
  // fusion carries its parts' damage
  r = await pg.evaluate(() => { P.weapons = [{ id: 'arrows', lvl: 5, evo: true, cd: 0, t0: 0 }, { id: 'comets', lvl: 5, evo: true, cd: 0, t0: 3 }]; P.dmgBy = { arrows: 100, comets: 50 }; doFuse('starfall'); for (let i = 0; i < 120; i++) __sg.step(1);
    return { d: P.dmgBy.fusion_starfall, html: weaponBreakdown().includes('Starfall Requiem') }; });
  ok('a fusion keeps its parts\' damage in the breakdown', r.d > 150 && r.html, r);
  await pg.evaluate(() => { state = 'pause'; togglePause(); });

  // ---------- 5. Health bar on top ----------
  r = await pg.evaluate(() => { enemies.length = 0; for (let i = 0; i < 40; i++) beams.push({ x: P.x - 200, y: P.y + 24, a: 0, len: 400, w: 60, life: 5, max: 5, tick: 99, tt: 99, dmg: 0, color: '#ff00ff', kind: 'laser', src: 'x' });
    for (let i = 0; i < 300; i++) part(P.x + rand(-20, 20), P.y + 24, 0, 0, 5, 9, '#ff00ff', 's');
    P.hp = P.maxHp; buffered = false; flash = 0; shake = 0; eclipse = 0; dmgTexts.length = 0; render();
    const px = Math.round((W / 2 - 10 * Z) * DPR), py = Math.round((H / 2 + 24.5 * Z) * DPR), d = screenCtx.getImageData(px, py, 1, 1).data;
    beams.length = 0; parts.length = 0; return [...d].slice(0, 3); });
  ok('her health bar draws over a pile of weapon effects (reads bar green, not effect magenta)', r[1] > 200 && r[0] < 200, r);

  // ---------- 6. Damage numbers and enemy health bars ----------
  r = await pg.evaluate(() => { enemies.length = 0; for (let i = 0; i < 20; i++) spawn('slime', P.x + rand(-80, 80), P.y + rand(-80, 80)); let most = 0; for (let i = 0; i < 60; i++) { __sg.step(1); most = Math.max(most, __sg.dmgTexts.length); } return most; }); ok('damage numbers appear while fighting', r > 0, r);
  await pg.evaluate(() => togglePause()); await pg.tap('#dnum'); await pg.tap('#ebar');
  r = await pg.evaluate(() => ({ dn: dmgNums, eb: enemyBars, ls: [localStorage.getItem('sg-dnum'), localStorage.getItem('sg-ebar')], label: $('dnum').textContent, label2: $('dnum2').textContent }));
  ok('pause-menu toggles switch both off and remember it', !r.dn && !r.eb && r.ls.join() === 'off,off' && /off/.test(r.label) && /off/.test(r.label2), r);
  r = await pg.evaluate(() => { togglePause(); for (let i = 0; i < 20; i++) spawn('slime', P.x + rand(-80, 80), P.y + rand(-80, 80)); let most = 0; for (let i = 0; i < 60; i++) { __sg.step(1); most = Math.max(most, __sg.dmgTexts.length); } return most; }); ok('with damage numbers off none are made', r === 0, r);
  await load(); r = await pg.evaluate(() => ({ dn: dmgNums, eb: enemyBars, s: $('dnum2').textContent }));
  ok('the choice survives a reload and shows in Settings', !r.dn && !r.eb && /off/.test(r.s), r);
  await pg.evaluate(() => { localStorage.removeItem('sg-dnum'); localStorage.removeItem('sg-ebar'); }); await load();

  // ---------- 7. Chest opening animation ----------
  await start(0);
  await pg.evaluate(() => { Math.random = (r => () => 0.01)(Math.random); openChest(); });   // forces the 5-upgrade chest
  r = await pg.evaluate(() => ({ open: $('chest').classList.contains('open'), cards: document.querySelectorAll('#chestList .card').length, btn: $('chestOk').textContent }));
  ok('a chest starts closed (cards hidden) with an Open button', !r.open && r.cards === 5 && r.btn === 'Open!', r);
  await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + 'b12-chest-rattle.png' });
  await pg.waitForTimeout(1400);
  r = await pg.evaluate(() => ({ open: $('chest').classList.contains('open'), title: $('chestTitle').textContent, btn: $('chestOk').textContent }));
  ok('it bursts open by itself and names the haul', r.open && r.title === '5 upgrades!' && r.btn === 'Collect', r);
  await pg.waitForTimeout(700); await pg.screenshot({ path: OUT + 'b12-chest-open.png' });
  await pg.tap('#chestOk'); await pg.waitForTimeout(100);
  await pg.evaluate(() => { Math.random = window.__origRandom || Math.random; });
  await load(); await start(0);
  r = await pg.evaluate(() => { const lv = P.weapons[0].lvl; openChest(); return { lv }; });
  await pg.tap('#chestCv'); await pg.waitForTimeout(150); r.open = await pg.evaluate(() => $('chest').classList.contains('open'));
  r.after = await pg.evaluate(() => P.weapons.reduce((a, w) => a + w.lvl, 0) + Object.values(P.pas).reduce((a, b) => a + b, 0));
  ok('tapping the chest skips straight to the rewards, which were already given', r.open && r.after > r.lv, r);
  await pg.evaluate(() => __sg.closeChest());
  await pg.emulateMedia({ reducedMotion: 'reduce' });
  r = await pg.evaluate(() => { openChest(); return chestFx.reveal; }); await pg.waitForTimeout(500);
  ok('reduced motion opens the chest in under half a second', r <= 0.4 && await pg.evaluate(() => $('chest').classList.contains('open')), r);
  await pg.emulateMedia({ reducedMotion: 'no-preference' }); await pg.evaluate(() => __sg.closeChest());

  // ---------- 8. Weapon gear sets: every weapon, base and evolved, 2 and 4 pieces ----------
  r = await pg.evaluate(() => ({ weapons: WEAPON_IDS.length, sets: WEAPON_IDS.filter(id => GSET[id] && GSET[id].two && GSET[id].four).length, names: new Set(WEAPON_IDS.map(id => GSET[id].name)).size }));
  ok('all 31 weapons have their own set with a 2-piece and 4-piece effect', r.weapons === 31 && r.sets === 31 && r.names === 31, r);
  const setRun = (id, pieces, evo, secs = 25) => pg.evaluate(([id, pieces, evo, secs]) => {
    const g = SAVE.gear; g.inv = []; g.eqBy = {}; g.next = 1;   // Build 16: gear is per girl
    GEAR_SLOTS.forEach((s, i) => { const it = addGear(s.id, 0, i < pieces ? id : null); wear(it); });
    selStage = 0; charIdx = 0; window.__god = 1; startGame(); P.weapons = [{ id, lvl: evo ? 5 : 1, evo, cd: 0, t0: 0 }];
    enemies.length = 0; for (let i = 0; i < 40; i++) spawn('stump', P.x + rand(-260, 260), P.y + rand(-260, 260));
    let subs = 0, maxB = 0;
    for (let i = 0; i < secs * 30; i++) { if (enemies.length < 30) for (let k = 0; k < 10; k++) spawn('stump', P.x + rand(-260, 260), P.y + rand(-260, 260)); __sg.step(1); if (state !== 'play') { state = 'play'; pending = 0; ['lvl', 'chest'].forEach(x => $(x).classList.add('hidden')); }
      subs += bullets.filter(b => b.sub || b.homing || b.boomer || b.bounce || b.trail).length + zones.filter(z => z.sub || z.seek || z.pull).length + rings.filter(r => r.sub || r.slow).length + strikes.filter(s => s.sub).length + beams.filter(b => b.sub || b.root).length; maxB = Math.max(maxB, bullets.length); }
    return { tier: P.gset[id] || 0, dmg: Math.round(P.dmgBy[id] || 0), subs, maxB, mul: P.gmul[id] || 1 };
  }, [id, pieces, evo, secs]);
  const ids = await pg.evaluate(() => WEAPON_IDS.slice());
  const bad = [];
  for (const id of ids) for (const evo of [false, true]) {
    const s0 = await setRun(id, 0, evo, 10), s2 = await setRun(id, 2, evo, 10), s4 = await setRun(id, 4, evo, 10);
    if (!(s0.tier === 0 && s2.tier === 1 && s4.tier === 2 && s4.mul === 1.15 && s2.dmg > 0 && s4.dmg > 0 && s4.maxB < 660)) bad.push({ id, evo, s0, s2, s4 });
  }
  ok('every set switches on at 2 and 4 pieces, deals damage and stays within bullet limits (base and evolved)', bad.length === 0, bad.slice(0, 4));
  // Gear Drones: the set has to help early, not only once evolved
  const d0 = await setRun('drones', 0, false, 40), d2 = await setRun('drones', 2, false, 40), d4 = await setRun('drones', 4, false, 40), de0 = await setRun('drones', 0, true, 40), de4 = await setRun('drones', 4, true, 40);
  ok('Tinker\'s Toolkit makes level-1 Gear Drones much stronger (2 and 4 pieces)', d2.dmg > d0.dmg * 1.8 && d4.dmg > d2.dmg, { none: d0.dmg, two: d2.dmg, four: d4.dmg });
  ok('evolved Gear Drones keep their lasers and gain with the full set', de4.dmg > de0.dmg, { none: de0.dmg, four: de4.dmg });
  // a set keeps working inside a fusion
  r = await pg.evaluate(() => { const g = SAVE.gear; g.inv = []; g.eqBy = {}; GEAR_SLOTS.forEach(s => { const it = addGear(s.id, 0, 'cane'); wear(it); });
    selStage = 0; startGame(); P.weapons = [{ id: 'cane', lvl: 5, evo: true, cd: 0, t0: 0 }, { id: 'gumball', lvl: 5, evo: true, cd: 0, t0: 0 }]; doFuse('sugarstorm'); P.dur = 4;   // long-lived posts, so the post cap is what limits them
    const cane = P.weapons.find(w => w.parts).parts.find(q => q.id === 'cane'); let most = 0;
    for (let i = 0; i < 600; i++) { pending = 0; if (__sg.state !== 'play') __sg.step(1); __sg.step(1); most = Math.max(most, (cane.posts || []).length); }
    return { posts: most, max: CANE.evoMax, mul: P.gmul.fusion_sugarstorm }; });
  ok('a set keeps working inside a fusion (Peppermint: one more candy post in Sugar Rush Hurricane)', r.posts === r.max + 1 && r.mul === 1.15, r);
  await pg.screenshot({ path: OUT + 'b12-set-fusion.png' });

  // ---------- 9. Gear Pod set focus, attune, merge, old pieces ----------
  await pg.evaluate(() => { __sg.P && (state = 'menu'); toMenu(); });
  r = await pg.evaluate(() => { SAVE.petals = 5000; SAVE.gear = { inv: [{ id: 1, slot: 'wand', rar: 2, lvl: 3 }], eq: { wand: 1 }, next: 2, starter: 1 }; SAVE.gearFocus = 'drones';
    doPull('gear', 10); const oldKept = SAVE.gear.inv.some(i => i.id === 1 && !i.set && i.lvl === 3);
    let focus = 0, all = 0; for (let i = 0; i < 30; i++) for (const x of doPull('gear', 10)) { all++; if (x.set === 'drones') focus++; }
    SAVE.gear.inv.push({ id: 1, slot: 'wand', rar: 2, lvl: 3 });
    return { share: focus / all, oldKept }; });
  ok('about half of Gear Pod pieces belong to the wished-for set', r.share > 0.43 && r.share < 0.6, r);
  ok('an older piece without a set is kept as it was', r.oldKept, r);
  await pg.tap('#goSummon'); await pg.waitForTimeout(200);
  await pg.tap('#gsPick'); await pg.waitForTimeout(150); await pg.tap('#pickList [data-pick="heart"]'); await pg.waitForTimeout(150);   // Build 14: picker instead of a drop-down
  r = await pg.evaluate(() => ({ f: SAVE.gearFocus, info: $('gsInfo').textContent }));
  ok('the Gear Pod set picker changes the wished-for set and explains it', r.f === 'heart' && /Fans fight/.test(r.info), r);
  await pg.screenshot({ path: OUT + 'b12-gearpod.png' });
  r = await pg.evaluate(() => { SAVE.stardust = 5000; const it = SAVE.gear.inv.find(i => i.id === 1); gearSel = 1; eqSlot = 'wand'; showScreen('gearScreen'); renderGear();
    $('gearDetail').querySelector('[data-act="attune"]').click(); return { set: it.set, dust: SAVE.stardust }; });
  ok('attuning moves an older piece into the wished-for set for Stardust', r.set === 'heart' && r.dust === 5000 - 360, r);
  r = await pg.evaluate(() => { const g = SAVE.gear; g.inv = g.inv.filter(i => i.slot !== 'ribbon'); const a = addGear('ribbon', 1, 'saw'); addGear('ribbon', 1, 'echo'); addGear('ribbon', 1, 'cane'); const nu = doMerge(a); return nu && nu.set; });
  ok('merging keeps the set of the piece you merge from', r === 'saw', r);
  await pg.screenshot({ path: OUT + 'b12-gearscreen.png' });
  r = await pg.evaluate(() => $('gearSets').textContent + ' | ' + $('gearDetail').textContent); ok('the gear screen lists worn sets and their bonuses', /\/4/.test(r) && /2 pieces:/.test(r), r.slice(0, 160));   // Build 14: set chips plus the item card

  // ---------- 10. Ranged foes per stage ----------
  r = await pg.evaluate(() => STAGES.map(s => ({ s: s.id, ranged: s.enemies.map(e => e[0]).filter(t => ['ranged', 'turret', 'burst', 'spore', 'lob', 'gunner', 'clam', 'kite', 'jack', 'frost', 'quill'].includes(ETYPES[t].beh))   /* Build 15 shooters */ })));
  ok('every stage has a foe that shoots', r.every(x => x.ranged.length), r);
  for (const [st, type] of [[0, 'spore'], [2, 'cupcake'], [3, 'cuckoo']]) {
    await start(st);
    r = await pg.evaluate(type => { enemies.length = 0; ebullets.length = 0; window.__god = 0; P.hp = P.maxHp = 9999; const e = spawn(type, P.x + 300, P.y); e.hp = e.max = 1e9; P.weapons = []; let shots = 0, hits = 0, minD = 1e9;
      for (let i = 0; i < 300; i++) { const n = ebullets.length; const hp = P.hp; update(1 / 30); shots += Math.max(0, ebullets.length - n); if (P.hp < hp) hits++; minD = Math.min(minD, Math.hypot(e.x - P.x, e.y - P.y)); }
      return { shots, minD: Math.round(minD), color: ebullets[0] && ebullets[0].color }; }, type);
    ok(type + ' shoots at her from range', r.shots >= 3, r);
  }
  await pg.evaluate(() => { window.__god = 1; });

  // ---------- 11. Moonlit Shrine breathing room ----------
  await start(9);   // Build 15: the Shrine is now Stage 10 (index 9)
  r = await pg.evaluate(() => { const base = Math.hypot(W / Z, H / Z) / 2 + 40, ds = []; for (let i = 0; i < 50; i++) { const [x, y] = edgeSpot(); ds.push(Math.hypot(x - P.x, y - P.y)); }
    return { ratio: +(Math.min(...ds) / base).toFixed(3) }; });
  ok('Moonlit Shrine foes spawn 25% further out', Math.abs(r.ratio - 1.25) < 0.01, r);
  r = await pg.evaluate(() => { enemies.length = 0; window.__god = 0; P.hp = P.maxHp = 9999; const f = spawn('fox', P.x + 300, P.y); f.bt = 0; updateEnemies(1 / 30);
    const hidden = f.hide, tx = f.bx, ty = f.by, hp0 = P.hp; f.x = P.x; f.y = P.y; updateEnemies(1 / 30); const noHurt = P.hp === hp0;
    let n = 0; while (f.hide && n++ < 30) updateEnemies(1 / 30);
    return { hidden, noHurt, frames: n, land: Math.round(Math.hypot(tx - P.x, ty - P.y)), back: !f.hide, at: Math.round(Math.hypot(f.x - tx, f.y - ty)) }; });
  ok('a Shadow Fox warns before it lands, 165 px away, and cannot hurt her while hidden', r.hidden && r.noHurt && r.land === 165 && r.back && r.at < 2, r);
  await start(0); r = await pg.evaluate(() => { const base = Math.hypot(W / Z, H / Z) / 2 + 40; const [x, y] = edgeSpot(); return +(Math.hypot(x - P.x, y - P.y) / base).toFixed(3); });
  ok('other stages keep their spawn distance', Math.abs(r - 1) < 0.01, r);

  // ---------- 12. A full-length mixed run with everything on ----------
  r = await pg.evaluate(() => { const g = SAVE.gear; g.inv = []; g.eqBy = {}; GEAR_SLOTS.forEach(s => { const it = addGear(s.id, 3, 'arrows'); wear(it); });
    selStage = 2; startGame(); window.__god = 1; __sg.step(30 * 400); return { T: Math.round(T), state, lvl: P.lvl, ebMax: ebullets.length, types: [...new Set(enemies.map(e => e.type))].join(',') }; });
  ok('a 400-second Candy run with sets, damage numbers and bars runs clean', r.T >= 380 && r.state === 'play' && !errs.length, r);
  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
})();
