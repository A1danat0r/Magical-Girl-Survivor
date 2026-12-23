// Build 13 checks: boss pools (5 minibosses + 5 main bosses per stage), 2x speed, level-up weapon and charm
// slots with evolution icons, missions and the Starlight Pass, the bestiary, developer options.
// Simulated Pixel 7 in headless Chromium: not real-device verification.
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
  const start = (st = 0, extra = '') => pg.evaluate(([st, extra]) => { selStage = st; selNight = 1; charIdx = 0; window.__god = 1; startGame(); if (extra) eval(extra); }, [st, extra]);

  // ---------- Boss pools ----------
  let r = await pg.evaluate(() => {
    const bad = [];
    BOSS_POOLS.forEach((p, s) => { for (const k of ['mid', 'boss']) { if (p[k].length !== 5) bad.push(s + k + ' size'); for (const id of p[k]) { const d = ETYPES[id]; if (!d || !d.boss || !d.pat || !d.pat.length) bad.push(id); else if (!!d.final !== (k === 'boss')) bad.push(id + ' final'); } } });
    const all = BOSS_POOLS.flatMap(p => p.mid.concat(p.boss));
    return { bad, total: all.length, unique: new Set(all).size, originals: BOSS_POOLS.map(p => p.mid[0] + '/' + p.boss[0]) };
  });
  ok('every stage has 5 minibosses and 5 main bosses (100 different bosses since Build 15)', !r.bad.length && r.total === 100 && r.unique === 100, r);   // Build 15: ten stages
  r = await pg.evaluate(() => { const seen = {}; for (let i = 0; i < 400; i++) { const p = pickBosses(2); seen[p.mid] = 1; seen[p.boss] = 1; } return Object.keys(seen).length; });
  ok('each run picks a random miniboss and main boss from its stage', r === 10, r);
  r = await pg.evaluate(() => {
    const kinds = new Set(); for (const p of BOSS_POOLS) for (const id of p.mid.concat(p.boss)) for (const q of ETYPES[id].pat) kinds.add(patInfo(q).k);
    const tempos = Object.entries(BOSS_TEMPO).filter(([, t]) => !(t > 0.2 && t < 3));
    const untuned = BOSS_POOLS.flatMap(p => p.mid.slice(1).concat(p.boss.slice(1))).filter(id => !BOSS_TUNE[id]);
    return { kinds: [...kinds].sort(), tempos, untuned, origTempo: BOSS_POOLS.map(p => BOSS_TEMPO[p.mid[0]] + '/' + BOSS_TEMPO[p.boss[0]]).join(' ') };
  });
  ok('all 12 attack patterns plus summons, and the two Build 16 laser attacks, are used', r.kinds.length === 15 && r.kinds.includes('laser') && r.kinds.includes('cross'), r.kinds);
  ok('every new boss has a calibrated tempo; the original ten are unchanged', !r.tempos.length && !r.untuned.length && /^(1\/1 ){9}1\/1$/.test(r.origTempo), r);
  // the run spawns this run's chosen bosses at 5:00 and 10:00
  await start(1, "RUN.mid = 'prismjelly'; RUN.boss = 'hydra';");
  r = await pg.evaluate(() => { const seen = []; T = 299; __sg.step(40); seen.push(enemies.filter(e => e.boss && !e.dead).map(e => e.type)); T = 599; __sg.step(40); seen.push(enemies.filter(e => e.boss && !e.dead).map(e => e.type)); return seen; });
  ok('the chosen miniboss arrives at 5:00 and the main boss at 10:00', r[0].includes('prismjelly') && r[1].includes('hydra'), r);
  // all 50 fight without errors and actually attack
  r = await pg.evaluate(() => {
    const quiet = [];
    for (const st of [0, 1, 2, 3, 9]) for (const id of BOSS_POOLS[st].mid.concat(BOSS_POOLS[st].boss)) {   // the Build 13 fifty (Build 15 moved the Shrine to index 9; tests/build15-stages.js covers the new fifty)
      selStage = st; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; enemies.length = 0;
      const e = spawn(id, P.x + 220, P.y); e.cd = 0; let shots = 0, adds = 0;
      for (let i = 0; i < 300; i++) { P.hp = P.maxHp; __sg.step(1); shots = Math.max(shots, ebullets.length); adds = Math.max(adds, enemies.filter(x => !x.boss).length); }
      if (!shots && !adds) quiet.push(id);
    }
    return quiet;
  });
  ok('all 50 bosses fight (shots or minions within 10 s) with no errors', !r.length && !errs.length, { quiet: r, errs });
  r = await pg.evaluate(() => { selStage = 9; startGame(); RUN.spawnMul = 0; enemies.length = 0; const e = spawn('kasa', P.x + 200, P.y);
    ebullets.length = 0; bossPattern(e, 'mines', 1, 0); const m = ebullets[0]; for (let i = 0; i < 60; i++) __sg.step(1); const v1 = Math.hypot(m.vx, m.vy);
    ebullets.length = 0; bossPattern(e, 'burst', 1, 0); for (let i = 0; i < 40; i++) __sg.step(1); const split = ebullets.length;
    ebullets.length = 0; bossPattern(e, 'wall', 1, 0); const wall = ebullets.length;
    ebullets.length = 0; bossPattern(e, 'orbit', 1, 0); const o = ebullets[0], a0 = Math.atan2(o.vy, o.vx); __sg.step(15); const turned = Math.abs(Math.atan2(o.vy, o.vx) - a0);
    return { mineSpeed: v1, split, wall, turned }; });
  ok('mines stop, orbs split, walls leave a gap, orbit shots curve', r.mineSpeed < 5 && r.split >= 10 && r.wall === 9 && r.turned > 0.3, r);

  // ---------- 2x speed ----------
  await start(0);
  r = await pg.evaluate(async () => {
    const run = async on => { setFast(on); const t0 = T; await new Promise(res => setTimeout(res, 1000)); return T - t0; };
    const one = await run(false), two = await run(true); setFast(false); return { one, two, stored: localStorage.getItem('sg-speed'), btn: $('speed').textContent };
  });
  ok('2x speed runs the game about twice as fast and is remembered', r.two > r.one * 1.7 && r.stored === '1' && /1×/.test(r.btn), r);
  r = await pg.evaluate(() => { setFast(true); const a = [$('speed').textContent, $('speed2').textContent]; setFast(false); return a; });
  ok('the speed toggle is in both the pause menu and Settings', r.every(t => /2×/.test(t)), r);

  // ---------- Phone saver (overheating): pixel cap and frame pacing ----------
  r = await pg.evaluate(async () => {
    const count = async () => { let n = 0; const or = window.render; window.render = () => { n++; or(); }; await new Promise(res => setTimeout(res, 1500)); window.render = or; return Math.round(n / 1.5); };
    const out = { dpr: devicePixelRatio, canvasScale: +(cv.width / innerWidth).toFixed(2), saver: phoneSaver };
    state = 'play'; out.playFps = await count();
    togglePause(); out.pauseFps = await count(); togglePause();
    setSaver(false); out.offScale = +(cv.width / innerWidth).toFixed(2); togglePause(); out.pauseFpsOff = await count(); togglePause(); setSaver(true);
    return out;
  });
  ok('Phone saver is on by default and draws at most 2x pixel density (3x when off)', r.saver && r.canvasScale === 2 && Math.abs(r.offScale - Math.min(3, r.dpr)) < 0.01, r);
  ok('Phone saver draws about 60 frames a second in play; the paused scene is not redrawn, saver on or off (Build 20)', r.playFps >= 50 && r.playFps <= 62 && r.pauseFps <= 2 && r.pauseFpsOff <= 2, r);

  // ---------- Level-up: six weapon and six charm slots, evolution icons ----------
  await start(0, "P.pas = { moon: 2, tiara: 1 }; P.weapons.push({ id: 'comets', lvl: 2, cd: 0, t0: 0 }); recalc(); P.xp = P.need + 1; update(1 / 60);");
  r = await pg.evaluate(() => ({ rows: [...document.querySelectorAll('#loadout .lrow')].map(l => [l.querySelectorAll('.ls').length, l.querySelectorAll('.ls:not(.empty)').length]),
    text: $('lvl').textContent, state }));
  ok('level-up shows 6 weapon slots (2 filled) and 6 charm slots (2 filled)', r.state === 'level' && JSON.stringify(r.rows) === '[[6,2],[6,2]]', r);
  ok('the "n of 6" charm counter text is gone', !/of 6/.test(r.text), r.text.slice(0, 80));
  r = await pg.evaluate(() => {
    const out = [];
    for (const id of ['moon', 'blossom']) { const h = cardHTML({ t: 'p', id }, 0), d = document.createElement('div'); d.innerHTML = h;
      out.push({ id, chips: d.querySelectorAll('.chip').length, need: WEAPON_IDS.filter(w => WEAPONS[w].pas === id).length, on: [...d.querySelectorAll('.chip.on')].map(c => c.getAttribute('aria-label')) }); }
    const w = document.createElement('div'); w.innerHTML = cardHTML({ t: 'w', id: 'arrows' }, 0);
    return { out, weaponChip: w.querySelectorAll('.chip').length, weaponChipOn: !!w.querySelector('.chip.on'), arrowsCharm: WEAPONS.arrows.pas };
  });
  ok('charm cards show every weapon they evolve as icons, held ones lit', r.out.every(o => o.chips === o.need && o.chips > 0) && r.out.some(o => o.on.length), r);
  ok('weapon cards show their charm as an icon (lit when held)', r.weaponChip === 1 && r.weaponChipOn === (r.arrowsCharm === 'moon' || r.arrowsCharm === 'tiara'), r);
  await pg.screenshot({ path: OUT + 'b13-levelup.png' });
  await pg.evaluate(() => { __sg.cardsReadyAt = 0; __sg.choose(0); });

  // ---------- Missions and the Starlight Pass ----------
  r = await pg.evaluate(() => { SAVE.missions = null; SAVE.pass = null; const M = missions(); const a = JSON.stringify(M.daily); SAVE.missions.day = -1; missions(); return { d: M.daily.length, w: M.weekly.length, same: JSON.stringify(SAVE.missions.daily) === a, pass: SAVE.pass }; });
  ok('3 daily and 5 weekly missions, the same all day', r.d === 3 && r.w === 5 && r.same && r.pass.xp === 0, r);
  r = await pg.evaluate(() => {
    const M = missions(); M.daily = [{ k: 'kills', n: 100, prog: 0, done: false }, { k: 'runs', n: 1, prog: 0, done: false }, { k: 'wishes', n: 1, prog: 0, done: false }];
    M.weekly = [{ k: 'bosses', n: 2, prog: 0, done: false }]; M.bonus = false; M.dGirls = []; M.wGirls = [];
    const p0 = SAVE.petals, x0 = SAVE.pass.xp;
    const out = settleRun({ win: false, stage: 0, night: 1, time: 125, kills: 150, coins: 0, bosses: 1, evos: 0, evoIds: [], fusionIds: [], hpFrac: 0, girl: 'stella', met: ['slime'] });
    const after1 = { petals: SAVE.petals - p0, xp: SAVE.pass.xp - x0, done: M.daily.map(m => m.done), bonus: M.bonus, lines: out.unlocks, weekly: M.weekly[0].prog };
    SAVE.petals += 10; doPull('char', 1);
    return { after1, wishDone: M.daily[2].done, bonus: M.bonus, seen: SAVE.seen.slime };
  });
  ok('a run completes missions: petals and pass XP given, weekly progress kept',
    r.after1.done[0] && r.after1.done[1] && !r.after1.done[2] && r.after1.xp === 120 + 10 && r.after1.weekly === 1 && r.after1.lines.length >= 2, r.after1);
  ok('a wish completes the wishes mission and all three give the daily bonus', r.wishDone && r.bonus, r);
  ok('foes met in a run are recorded for the bestiary', r.seen === 1, r);
  r = await pg.evaluate(() => { SAVE.pass.xp = 400 * 5 + 10; SAVE.pass.claimed = []; const n = claimable(); const p0 = SAVE.petals, d0 = SAVE.stardust; const g = claimPass();
    return { n, g, petals: SAVE.petals - p0, dust: SAVE.stardust - d0, again: claimable() }; });
  ok('pass tiers 1-5 claim for 200 petals and 800 Stardust, once', r.n === 5 && r.petals === 25 * 4 + 100 && r.dust === 800 && r.again === 0, r);
  r = await pg.evaluate(() => { SAVE.pass.xp = 400 * 3; SAVE.pass.claimed = []; SAVE.pass.season = -1; const p0 = SAVE.petals; missions(); return { gained: SAVE.petals - p0, xp: SAVE.pass.xp, carried: SAVE.pass.carried }; });
  ok('a new season gives unclaimed rewards automatically and starts fresh', r.gained === 75 && r.xp === 0 && r.carried.petals === 75, r);
  r = await pg.evaluate(() => { let total = 0, dust = 0; for (let t = 1; t <= PASS.tiers; t++) { total += passReward(t).petals; dust += passReward(t).dust; } return { total, dust, xp: PASS.tiers * PASS.xpPerTier }; });
  ok('a full season of the pass is worth 1,300 petals and 4,800 Stardust (placeholder)', r.total === 1300 && r.dust === 4800, r);
  await pg.evaluate(() => { SAVE.missions.day = -1; SAVE.missions.week = -1; missionTab = 'missions'; showScreen('missionsScreen'); }); await pg.waitForTimeout(150); await pg.screenshot({ path: OUT + 'b13-missions.png' });
  r = await pg.evaluate(() => ({ rows: document.querySelectorAll('#mBody .mrow').length }));
  ok('the Missions screen lists 3 daily and 5 weekly missions', r.rows === 8, r);
  await pg.evaluate(() => { SAVE.pass.xp = 900; missionTab = 'pass'; renderMissions(); }); await pg.tap('#claimAll'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ claimed: SAVE.pass.claimed.length, btn: $('claimAll').disabled }));
  ok('Claim on the pass screen works by tap', r.claimed === 2 && r.btn, r);
  await pg.screenshot({ path: OUT + 'b13-pass.png' });
  r = await pg.evaluate(() => { showScreen('hub'); return $('hubDaily').textContent; });
  ok('the home screen shows mission and pass progress', /Today's missions/.test(r) && /\d+ \/ \d+|Done/.test(r), r);   // Build 14 home: today's missions; pass rewards show as a badge and line when claimable

  // ---------- Bestiary ----------
  r = await pg.evaluate(() => { SAVE.seen = { slime: 1, owl: 1 }; SAVE.maxNight = 3; bNight = 1; bStage = 0; showScreen('bestiary');
    const rows = [...document.querySelectorAll('#bList .beast')]; const slime = rows.find(x => /Gloomdrop/.test(x.textContent));
    const unseen = document.querySelectorAll('#bList .beast.unseen').length;
    const hp1 = slime.querySelector('.st').textContent; bNight = 2; renderBestiary(); const hp2 = [...document.querySelectorAll('#bList .beast')].find(x => /Gloomdrop/.test(x.textContent)).querySelector('.st').textContent;
    bNight = 9; renderBestiary(); const capped = bNight;
    const cv = document.querySelector('#bList canvas'), px = cv.getContext('2d').getImageData(0, 0, 64, 64).data; let ink = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) ink++;
    return { rows: rows.length, unseen, hp1, hp2, capped, ink }; });
  ok('the bestiary lists foes, 5 minibosses and 5 main bosses; unmet ones hidden', r.rows === 5 + 10 && r.unseen === r.rows - 2, r);
  ok('stats scale with the Night (health 1.6x at Night 2) and stop at the Night reached', r.hp1 !== r.hp2 && r.capped === 3, r);
  ok('bestiary pictures are drawn', r.ink > 200, r.ink);
  r = await pg.evaluate(() => { const s = upgradeSave({ v: 2, stardust: 5, maxNight: 1, frontier: 2, girls: { stella: { stars: 1, shards: 0 } } }); return { slime: s.seen.slime, crab: s.seen.crab, hopper: s.seen.hopper, mouse: s.seen.mouse, owl: s.seen.owl, queen: s.seen.queen, ogre: s.seen.ogre }; });
  ok('older saves count foes of stages already reached as met', r.slime && r.crab && r.hopper && !r.mouse && r.owl && r.queen && !r.ogre, r);
  // the stage buttons must be visible and tappable (Build 13 first shipped with them squeezed to zero height)
  await pg.evaluate(() => { SAVE.maxNight = 1; SAVE.frontier = 4; SAVE.seen = {}; seedSeen(SAVE); bStage = 0; showScreen('bestiary'); });
  r = await pg.evaluate(() => [...document.querySelectorAll('#bStages button')].map(b => Math.round(b.getBoundingClientRect().height)));
  ok('the ten stage buttons in the bestiary are visible', r.length === 10 && r.every(h => h >= 40), r);   // Build 15: ten stages, Shrine at index 9
  await pg.tap('#bStages button[data-bs="9"]'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ stage: bStage, names: [...document.querySelectorAll('#bList .beast:not(.unseen) b')].map(b => b.textContent).slice(0, 3) }));
  ok('tapping Moonlit Shrine shows its foes, already met before Build 13', r.stage === 9 && r.names.some(n => /Shadow Fox/.test(n)), r);
  await pg.evaluate(() => { bestiaryAll = true; bNight = 1; bStage = 4; renderBestiary(); }); await pg.waitForTimeout(100); await pg.screenshot({ path: OUT + 'b13-bestiary.png', fullPage: false });
  await pg.evaluate(() => { bestiaryAll = false; });

  // ---------- Legacy gear: pieces without a weapon set are removed and refunded; set pieces stay ----------
  r = await pg.evaluate(() => {
    const old = { v: 2, stardust: 100, maxNight: 1, frontier: 0, girls: { stella: { stars: 1, shards: 0 } }, gear: { starter: 1, next: 9, eq: { wand: 1, outfit: 5, ribbon: 3 }, inv: [
      { id: 1, slot: 'wand', rar: 0, lvl: 3 }, { id: 2, slot: 'outfit', rar: 2, lvl: 1 }, { id: 3, slot: 'ribbon', rar: 0, lvl: 1, set: 'arrows' },
      { id: 4, slot: 'brooch', rar: 3, lvl: 1, set: 'drones' }, { id: 5, slot: 'outfit', rar: 1, lvl: 2, set: 'vines' } ] } };
    const s = upgradeSave(JSON.parse(JSON.stringify(old)));
    // refund: wand 20 + upgrades 40*1 + 40*2 = 140; outfit rare 60 -> 200
    return { ids: s.gear.inv.map(i => i.id), eq: s.gear.eq || Object.values(s.gear.eqBy || {})[0] || {}, dust: s.stardust, note: s.legacyGear, again: upgradeSave(JSON.parse(JSON.stringify(s))).stardust };
  });
  ok('old pieces without a set are removed and refunded (salvage + upgrade spend); set pieces, common ones too, stay', JSON.stringify(r.ids) === '[3,4,5]' && r.dust === 300 && r.note.pieces === 2 && r.note.dust === 200 && !r.eq.wand && r.eq.outfit === 5 && r.eq.ribbon === 3, r);
  ok('the removal happens only once', r.again === 300, r.again);
  await seedPastFirstWish(pg, URL);
  r = await pg.evaluate(() => { showScreen('gearScreen'); return { inv: SAVE.gear.inv.map(i => i.slot + ':' + i.rar + ':' + i.set), eq: allWornIds().length }; });
  ok('a new player gets no starter kit (Build 15; Builds 13 and 14 gave four common pieces)', r.inv.length === 0 && r.eq === 0, r);
  r = await pg.evaluate(() => { localStorage.setItem('mgs-save-v1', JSON.stringify({ v: 2, stardust: 0, girls: { stella: { stars: 1, shards: 0 } }, gear: { starter: 1, next: 3, eq: { wand: 1 }, inv: [{ id: 1, slot: 'wand', rar: 1, lvl: 1 }, { id: 2, slot: 'wand', rar: 0, lvl: 1, set: 'comets' }] } })); loadSave();
    const stored = JSON.parse(localStorage.getItem('mgs-save-v1')); showScreen('gearScreen'); return { stored: stored.gear.inv.length, dust: stored.stardust, hint: /turned into/.test($('gearHint').textContent), kit: SAVE.gear.inv.length }; });
  ok('loading an old save stores the cleaned gear and says what happened; no new kit for existing players', r.stored === 1 && r.dust === 40 && r.hint && r.kit === 1, r);
  await seedPastFirstWish(pg, URL);

  // ---------- Developer options ----------
  await load();
  r = await pg.evaluate(() => { showScreen('settings'); return $('devPanel').classList.contains('hidden'); });
  ok('developer options are hidden by default', r, r);
  await pg.evaluate(() => showScreen('hub'));
  for (let i = 0; i < 7; i++) await pg.tap('#build');
  await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ screen, hidden: $('devPanel').classList.contains('hidden'), warn: /backup code/.test($('devPanel').textContent) }));
  ok('tapping the build number 7 times opens them, with a backup warning', r.screen === 'settings' && !r.hidden && r.warn, r);
  r = await pg.evaluate(() => { const p0 = SAVE.petals, d0 = SAVE.stardust; document.querySelector('[data-dev="petals"]').click(); document.querySelector('[data-dev="dust"]').click();
    document.querySelector('[data-dev="shards"]').click(); SAVE.pity.gear = 7; document.querySelector('[data-dev="pity"]').click();
    const x0 = SAVE.pass.xp; document.querySelector('[data-dev="xp"]').click();
    return { petals: SAVE.petals - p0, dust: SAVE.stardust - d0, pity: SAVE.pity.gear, xp: SAVE.pass.xp - x0, grants: SAVE.devGrants, saved: JSON.parse(localStorage.getItem('mgs-save-v1')).devGrants }; });
  ok('developer grants: petals, Stardust, pity reset and pass XP, counted and saved', r.petals === 1000 && r.dust >= 10000 && r.pity === 0 && r.xp === 1000 && r.grants === 5 && r.saved === 5, r);
  r = await pg.evaluate(() => { document.querySelector('[data-dev="missions"]').click(); const M = missions(); return M.daily.concat(M.weekly).every(m => m.done); });
  ok('developer: finish all missions', r, r);
  r = await pg.evaluate(() => { const s = $('devBoss'); s.value = 'gearwyrm'; s.dispatchEvent(new Event('change')); selStage = 3; selNight = 1; charIdx = 0; startGame(); const a = RUN.boss;
    selStage = 0; startGame(); const b = RUN.boss; s.value = ''; s.dispatchEvent(new Event('change')); return { a, b }; });
  ok('developer: force a boss for its own stage only', r.a === 'gearwyrm' && r.b !== 'gearwyrm', r);
  r = await pg.evaluate(() => { showScreen('settings'); document.querySelector('[data-dev="hide"]').click(); return $('devPanel').classList.contains('hidden') && localStorage.getItem('sg-dev') === null; });
  ok('developer options can be hidden again', r, r);

  // ---------- A full run still ends cleanly with the new results lines ----------
  await start(2);
  r = await pg.evaluate(() => { for (let i = 0; i < 40 && state !== 'end'; i++) __sg.step(30); window.__god = 0; P.hp = -1; __sg.step(2); return { state, text: $('endStats').textContent }; });
  ok('a run ends with the Starlight Pass line on the results screen', r.state === 'end' && /Starlight Pass/.test(r.text), r.text.slice(0, 200));
  ok('no page errors', !errs.length, errs.slice(0, 5));
  await b.close();
})();
