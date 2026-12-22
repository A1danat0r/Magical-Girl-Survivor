// Build 14 checks: evolved orbital weapons clear enemy shots (mines and big orbs immune, one shot per orb every 0.5 s),
// the speed button beside pause, charm slot boxes, the new menus (Girls screen, stage start bar, gear grid, set icons,
// aligned Wish Pods, pickers, best-first wish results).
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish } = require('./seed');   // Build 15: a cleared save now opens the first wish; seed one past it
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  const load = async () => { await pg.goto(URL); await pg.waitForTimeout(400); };
  await seedPastFirstWish(pg, URL);

  // ---------- Orbital shot clearing ----------
  // Shots are parked on the orb ring (not moving) so only the orbs can remove them; foes are kept away.
  const clearTest = (setup, R, secs) => pg.evaluate(([setup, R, secs]) => {
    selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); pending = 0;
    P.weapons = []; eval(setup);
    const mk = (a, kind) => { const b = { x: P.x + Math.cos(a) * R * P.area, y: P.y + Math.sin(a) * R * P.area, vx: 0, vy: 0, r: 8, dmg: 1, life: 99, color: '#ffffff', dead: false, tag: kind };
      if (kind === 'mine') b.drag = 2.6; if (kind === 'orb') { b.r = 15; b.split = 99; } ebullets.push(b); return b; };
    const shots = []; for (let i = 0; i < 24; i++) shots.push(mk(i * Math.PI * 2 / 24, ['shot', 'shot', 'mine', 'orb'][i % 4]));
    let firstWindow = 0; const t0 = T;
    for (let i = 0; i < secs * 30; i++) { enemies.length = 0; pending = 0; if (__sg.state !== 'play') __sg.step(1); __sg.step(1); P.x = P.x; if (T - t0 < 0.45) firstWindow = shots.filter(s => s.dead).length; }
    const dead = k => shots.filter(s => s.tag === k && s.dead).length, alive = k => shots.filter(s => s.tag === k && !s.dead).length;
    const res = { shots: dead('shot') + '/' + (dead('shot') + alive('shot')), mines: dead('mine'), orbs: dead('orb'), firstWindow, cleared: RUN.cleared || 0 };
    state = 'menu'; return res;
  }, [setup, R, secs]);
  let r = await clearTest("P.weapons.push({ id: 'ribbons', lvl: 5, evo: true, cd: 0, t0: T })", 86, 4);
  ok('Rainbow Cyclone clears ordinary enemy shots it touches', r.shots === '12/12', r);
  ok('mines and big splitting orbs are immune to clearing', r.mines === 0 && r.orbs === 0, r);
  r = await pg.evaluate(() => {   // 40 shots stacked on one spot: without the cooldown the first ribbon would wipe them all at once
    selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); pending = 0; P.weapons = [{ id: 'ribbons', lvl: 5, evo: true, cd: 0, t0: T }];
    const shots = []; for (let i = 0; i < 40; i++) { const b = { x: P.x + 86 * P.area, y: P.y, vx: 0, vy: 0, r: 8, dmg: 1, life: 99, color: '#ffffff', dead: false }; ebullets.push(b); shots.push(b); }
    const t0 = T, at = []; for (let i = 0; i < 90; i++) { enemies.length = 0; pending = 0; if (__sg.state !== 'play') __sg.step(1); __sg.step(1); if (i === 14) at.push(shots.filter(s => s.dead).length); }
    at.push(shots.filter(s => s.dead).length); state = 'menu'; return { after05s: at[0], after3s: at[1], orbs: 12 + 0 };
  });
  ok('each orb clears at most one shot per half second', r.after05s >= 1 && r.after05s <= 4 && r.after3s > r.after05s && r.after3s < 40, r);
  r = await clearTest("P.weapons.push({ id: 'ribbons', lvl: 5, cd: 0, t0: T })", 82, 4);
  ok('un-evolved Orbital Ribbons do not clear shots', r.shots.startsWith('0/'), r);
  // Build 17: the saw hunts along a lane toward a foe, so the shots are parked on that lane, heading at her.
  const sawLane = setup => pg.evaluate(setup => {
    selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = []; eval(setup);
    const foe = spawn('slime', P.x + 300, P.y); foe.hp = foe.max = 1e9; foe.spd = 0;
    const mk = (x, kind) => { const b = { x: P.x + x, y: P.y, vx: kind === 'mine' ? 0 : -1, vy: 0, r: 8, dmg: 1, life: 99, color: '#ffffff', dead: false, tag: kind };
      if (kind === 'mine') b.drag = 2.6; if (kind === 'orb') { b.r = 15; b.split = 99; } ebullets.push(b); return b; };
    const shots = []; for (let i = 0; i < 12; i++) shots.push(mk(60 + i * 15, 'shot')); for (let i = 0; i < 6; i++) { shots.push(mk(65 + i * 30, 'mine')); shots.push(mk(70 + i * 30, 'orb')); }
    for (let i = 0; i < 150; i++) { pending = 0; if (__sg.state !== 'play') __sg.step(1); __sg.step(1); }
    const dead = k => shots.filter(s => s.tag === k && s.dead).length; const res = { shots: dead('shot') + '/12', mines: dead('mine'), orbs: dead('orb') }; state = 'menu'; return res;
  }, setup);
  r = await sawLane("P.weapons.push({ id: 'saw', lvl: 5, evo: true, cd: 0, t0: T })");
  ok('Grinder Galaxy clears ordinary shots on its lane, not mines or big orbs', r.shots === '12/12' && r.mines === 0 && r.orbs === 0, r);
  r = await sawLane("P.weapons.push({ id: 'saw', lvl: 5, cd: 0, t0: T })");
  ok('un-evolved Cog Saw does not clear shots', r.shots.startsWith('0/'), r);
  r = await clearTest("P.weapons.push({ id: 'fusion_tempest', lvl: 5, evo: true, fused: true, cd: 0, t0: T, parts: [{ id: 'ribbons', lvl: 5, evo: true, cd: 0, t0: T }, { id: 'sakura', lvl: 5, evo: true, cd: 0, t0: T }] })", 86, 4);
  ok('Spring Tempest keeps the ribbons\' clearing', r.shots === '12/12' && r.mines === 0, r);
  r = await pg.evaluate(() => [WEAPONS.ribbons.evoDesc, WEAPONS.saw.evoDesc]);
  ok('the evolution text tells players about clearing', r.every(t => /shots/.test(t) && /mines/.test(t)), r);

  // ---------- Speed button and charm slots ----------
  await load();
  await pg.evaluate(() => { selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; setFast(false); startGame(); });
  await pg.waitForTimeout(300);
  r = await pg.evaluate(() => { const s = $('sbtn').getBoundingClientRect(), p = $('pbtn').getBoundingClientRect(); return { vis: getComputedStyle($('sbtn')).display, txt: $('sbtn').textContent, beside: Math.abs(s.top - p.top) < 2 && s.right < p.left && p.left - s.right < 20 }; });
  ok('a speed button sits beside the pause button during a run', r.vis !== 'none' && r.txt === '1×' && r.beside, r);
  await pg.click('#sbtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ fast2x, txt: $('sbtn').textContent, state: __sg.state, saved: localStorage.getItem('sg-speed'), menuBtn: $('speed').textContent }));
  ok('tapping it switches to 2x without pausing, and the menus agree', r.fast2x && r.txt === '2×' && r.state === 'play' && r.saved === '2' && /2×/.test(r.menuBtn), r);
  await pg.click('#pbtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => getComputedStyle($('sbtn')).display);
  ok('the speed button hides with the pause button', r === 'none', r);
  await pg.evaluate(() => { togglePause(); setFast(false); });
  r = await pg.evaluate(() => { const src = drawHUD.toString(); return { boxes: /i < MAX_CHARMS/.test(src), max: MAX_CHARMS, noText: !/2× speed/.test(src) }; });
  ok('the HUD draws one box per charm slot (6), like the weapon slots', r.boxes && r.max === 6 && r.noText, r);
  r = await pg.evaluate(() => { // pixel check: an empty charm box is drawn at the second row
    const c = document.getElementById('c'), x = c.getContext('2d'); const dpr = c.width / innerWidth; P.pas = {}; drawHUD();
    const d = x.getImageData(Math.round((12 + 5 * 34 + 15) * dpr), Math.round((42 + 34 + 15) * dpr), 1, 1).data; return [...d]; });
  ok('the sixth charm box is drawn even with no charms', r[3] > 0, r);
  await pg.evaluate(() => { state = 'menu'; });

  // ---------- Menus ----------
  await seedPastFirstWish(pg, URL);
  await pg.evaluate(() => { SAVE.maxNight = 2; SAVE.frontier = 4; SAVE.stardust = 9000; SAVE.petals = 500; SAVE.girls.ivy = { stars: 2, shards: 1 }; SAVE.girls.noctia = { stars: 0, shards: 4 }; writeSave(); });
  await load();
  r = await pg.evaluate(() => ({ chip: $('hubGirl').textContent.includes('Stella'), menu: [...document.querySelectorAll('.hubMenu .toggle')].map(b => b.textContent.trim().replace(/\W+$/, '')), pills: $('hubPetals').textContent + ' | ' + $('hubDust').textContent }));
  ok('home shows the girl card, two-column menu with Girls, and both currencies', r.chip && r.menu.length === 8 && r.menu[0].includes('Girls'), r);
  await pg.click('#goGirls'); await pg.waitForTimeout(250);
  r = await pg.evaluate(() => ({ screen, cards: document.querySelectorAll('#chars .ch').length, total: CHARS.length, locked: document.querySelectorAll('#chars .ch.locked').length, talents: document.querySelectorAll('#talents .tal').length, sigs: document.querySelectorAll('#sigPanel .sig').length }));
  ok('the Girls screen lists every girl with stars, signature upgrades and talents together', r.screen === 'menu' && r.cards === r.total && r.locked === r.total - 2 && r.talents === 3 && r.sigs === 3, r);
  await pg.click('#chars .ch[data-i="2"]'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ choose: $('choose1').disabled, txt: $('choose1').textContent, tal: [...document.querySelectorAll('#talents .tal')].every(b => b.disabled) }));
  ok('a locked girl can be looked at but not chosen or given talents', r.choose && r.tal, r);
  await pg.click('#chars .ch[data-i="1"]'); await pg.waitForTimeout(150);
  await pg.click('#girlTabs [data-gtab="talents"]'); await pg.waitForTimeout(100);   // Build 15: talents are a tab under the portrait
  await pg.click('#talents .tal[data-t="power"]'); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ owned: tal('ivy', 'power'), dust: SAVE.stardust }));
  ok('talents bought on the Girls screen go to the girl being looked at', r.owned === 1 && r.dust === 8700, r);
  await pg.click('#choose1'); await pg.waitForTimeout(150);
  await load();
  r = await pg.evaluate(() => ({ girl: CHARS[charIdx].id, saved: SAVE.girl, chip: $('hubGirl').textContent.includes('Ivy') }));
  ok('the chosen girl is remembered after a reload', r.girl === 'ivy' && r.saved === 'ivy' && r.chip, r);
  await pg.click('#goPlay'); await pg.waitForTimeout(250);
  await pg.click('#stageList .stage[data-i="3"]'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ screen, picked: document.querySelector('#stageList .stage.pick').dataset.i, night: selNight }));
  ok('tapping a stage chooses it instead of starting', r.screen === 'stages' && r.picked === '3', r);
  await pg.click('#stGirl'); await pg.waitForTimeout(150);
  await pg.click('#chars .ch[data-i="0"]'); await pg.click('#choose1'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ screen, girl: CHARS[charIdx].id, stage: selStage }));
  ok('changing girl from the start bar returns to the stages with the stage kept', r.screen === 'stages' && r.girl === 'stella' && r.stage === 3, r);
  await pg.click('#start'); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ state: __sg.state, stage: STAGE.name, want: STAGES[3].name, girl: P.ch ? P.ch.id : null, night: RUN.night }));
  ok('Start runs the chosen stage and Night with the chosen girl', r.state === 'play' && r.stage === r.want && r.girl === 'stella' && r.night === 2, r);
  await pg.evaluate(() => { endGame(false); });
  await load();

  // gear grid
  await pg.evaluate(() => { SAVE.petals = 500; for (let i = 0; i < 3; i++) doPull('gear', 10); writeSave(); showScreen('gearScreen'); });
  await pg.waitForTimeout(300);
  r = await pg.evaluate(() => { const cols = getComputedStyle($('gearInv')).gridTemplateColumns.split(' ').length;
    return { cols, tiles: document.querySelectorAll('#gearInv .it').length, inv: GEAR().inv.length, icons: document.querySelectorAll('#gearInv .it svg').length, tabs: [...document.querySelectorAll('#gearTabs button')].map(b => b.textContent) }; });
  ok('the gear bag is a four-column grid showing every piece under All', r.cols === 4 && r.tiles === r.inv && r.icons === r.inv && /All/.test(r.tabs[0]), r);
  await pg.click('#gearTabs [data-filter="brooch"]'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ tiles: document.querySelectorAll('#gearInv .it').length, n: GEAR().inv.filter(i => i.slot === 'brooch').length }));
  ok('the slot filters show only that slot', r.tiles === r.n, r);
  await pg.click('#gearInv .it:last-child'); await pg.waitForTimeout(150);
  await pg.click('#gearDetail [data-act="equip"]'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => ({ worn: eqOf(eqGirlId()).brooch === gearSel, mark: !!document.querySelector('#gearInv .it.sel .wo') }));
  ok('Wear from the item card equips the chosen piece', r.worn && r.mark, r);
  r = await pg.evaluate(() => { const ids = WEAPON_IDS.filter(id => GSET[id]); const svg = ids.map(id => ICONS.emblem(id));
    return { n: ids.length, distinct: new Set(svg).size, empty: svg.filter(s => s.length < 200).length, items: ['wand', 'outfit', 'ribbon', 'brooch'].map(sl => ICONS.item(sl, 'arrows')).length }; });
  ok('every one of the 31 gear sets has its own icon', r.n === 31 && r.distinct === 31 && r.empty === 0, r);

  // wish pods, pickers, results
  await pg.evaluate(() => showScreen('summon')); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => { const t = s => Math.round(document.querySelector(s).getBoundingClientRect().top);
    return { x1: [t('[data-pull="char"][data-n="1"]'), t('[data-pull="gear"][data-n="1"]')], x10: [t('[data-pull="char"][data-n="10"]'), t('[data-pull="gear"][data-n="10"]')] }; });
  ok('the Wish buttons line up across both pods', r.x1[0] === r.x1[1] && r.x10[0] === r.x10[1], r);
  await pg.evaluate(() => { SAVE.gearFocus = 'lanternlight'; renderSummon(); }); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => { const t = s => Math.round(document.querySelector(s).getBoundingClientRect().top); return [t('[data-pull="char"][data-n="1"]'), t('[data-pull="gear"][data-n="1"]')]; });
  ok('they stay lined up with a long set name', r[0] === r[1], r);
  await pg.click('#gsPick'); await pg.waitForTimeout(200);
  r = await pg.evaluate(() => document.querySelectorAll('#pickList .setT').length);
  ok('the set picker shows all 31 sets with icons', r === 31, r);
  await pg.click('#pickList [data-pick="moonblade"]'); await pg.waitForTimeout(200);
  r = await pg.evaluate(() => ({ screen, focus: SAVE.gearFocus, card: $('gsPick').textContent.includes('Lunar Tide') }));
  ok('picking a set returns to the pods with it chosen', r.screen === 'summon' && r.focus === 'moonblade' && r.card, r);
  await pg.click('#fPick'); await pg.waitForTimeout(200); await pg.click('#pickList [data-pick="noctia"]'); await pg.waitForTimeout(200);
  r = await pg.evaluate(() => ({ focus: SAVE.focus, card: $('fPick').textContent.includes('Noctia') }));
  ok('picking a girl to wish for works the same way', r.focus === 'noctia' && r.card, r);
  await pg.click('#oddsBtn'); await pg.waitForTimeout(150);
  r = await pg.evaluate(() => !$('oddsBox').classList.contains('hidden') && /60%/.test($('charOdds').textContent));
  ok('Odds opens the odds for both pods', r, r);
  await pg.evaluate(() => { SAVE.petals = 500; }); await pg.click('[data-pull="gear"][data-n="10"]'); await pg.waitForTimeout(200);
  await pg.evaluate(() => sfxEnd()); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => { const rars = [...document.querySelectorAll('#sumRes .sumtile .rl')].map(e => RARITY.findIndex(x => x.name === e.textContent));
    return { n: rars.length, sorted: rars.every((v, i) => !i || rars[i - 1] >= v), again: $('sumAgain').textContent, icons: document.querySelectorAll('#sumRes .sumtile svg').length }; });
  ok('wish results show best first, with gear icons and Wish again ×10', r.n === 10 && r.sorted && r.icons === 10 && /×10/.test(r.again), r);
  await pg.click('#sumOk'); await pg.waitForTimeout(200);
  await pg.evaluate(() => showScreen('garden')); await pg.waitForTimeout(200);
  r = await pg.evaluate(() => ({ rows: document.querySelectorAll('#flowers .flower:not(.curse)').length, btn: getComputedStyle(document.querySelector('#flowers .bloom')).gridColumnStart }));
  ok('Wish Garden shows one row per flower with the bloom button beside it (plus the Build 19 curse row)', r.rows === 10 && r.btn === 'auto', r);

  ok('no page errors', errs.length === 0, errs);
  await b.close();
})();
