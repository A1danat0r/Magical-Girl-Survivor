// Build 19 checks: the Nightshade Curse (Wish Garden setting: foes, alive cap, swarm rings, Stardust and run petals
// scale 20% a level), limit breaks (an evolved weapon or fusion keeps levelling, one random 1% boost a level, kept to
// that weapon), the snack only when nothing can limit break, and the pre-drawn gem stamps.
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish } = require('./seed');
const fs = require('fs'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'mgs-b19/');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  await seedPastFirstWish(pg, URL);
  const settle = (curse, extra = {}) => pg.evaluate(([c, x]) => settleRun(Object.assign({ win: true, curse: c, stage: 0, night: 1, time: 600, kills: 800, coins: 120, bosses: 2, evos: 1, evoIds: [], fusionIds: [], hpFrac: 1, met: [] }, x)), [curse, extra]);

  // ---------- Curse: off by default, then each level ----------
  let r = await pg.evaluate(() => { selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); const o = { lvl: curseLvl(), spawn: RUN.spawnMul, cap: maxAlive, curse: RUN.curse }; state = 'menu'; return o; });
  ok('the curse is off for a new save: normal spawns and the 290 cap', r.lvl === 0 && r.curse === 0 && r.cap === 290, r);
  const base = r.spawn;
  r = await pg.evaluate(() => [1, 2, 3, 4, 5].map(l => { SAVE.curse = { on: true, lvl: l }; selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); const o = { l, spawn: RUN.spawnMul, cap: maxAlive }; state = 'menu'; return o; }));
  ok('each curse level adds 20% to spawns and the alive cap (level 5 doubles both)', r.every(x => Math.abs(x.spawn / base - (1 + 0.2 * x.l)) < 1e-9 && x.cap === Math.round(290 * (1 + 0.2 * x.l))), r);
  r = await pg.evaluate(() => [0, 3, 5].map(l => {   // foe health (bosses too), damage and speed
    SAVE.curse = { on: l > 0, lvl: l || 1 }; selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; T = 0;
    const t = STAGES[0].enemies[0][0], e = spawn(t, P.x + 80, P.y), boss = spawn(BOSS_POOLS[0].boss[0], P.x + 300, P.y), sh = eshot(0, 0, 0, 100, 10, '#ffffff');
    e.hp = e.max = 1e6; const p = curSrc; curSrc = null; hit(e, 100, P.x, P.y, 0); curSrc = p; const o = { l, hp: e.max, boss: boss.max, dmg: e.dmg, shot: sh.dmg, dealt: 1e6 - e.hp, spd: e.spd, bspd: boss.spd }; state = 'menu'; return o; }));
  { const [a, c, d] = r, near = (x, y) => Math.abs(x - y) < 1e-6 * Math.max(1, y);
    ok('the curse raises foe and boss health, contact and shot damage by 20% a level', [c, d].every(q => near(q.boss, a.boss * (1 + 0.2 * q.l)) && near(q.dmg, a.dmg * (1 + 0.2 * q.l)) && near(q.shot, a.shot * (1 + 0.2 * q.l))), r);
    ok('the curse raises foe and boss movement speed the same way', [c, d].every(q => near(q.spd, a.spd * (1 + 0.2 * q.l)) && near(q.bspd, a.bspd * (1 + 0.2 * q.l))), r.map(q => [q.spd, q.bspd]));
    ok('the curse adds no defense: a hit deals the same damage at every level', near(c.dealt, a.dealt) && near(d.dealt, a.dealt), r.map(q => q.dealt)); }
  const hp0 = await pg.evaluate(() => { SAVE.curse = { on: true, lvl: 5 }; selStage = 0; selNight = 1; charIdx = 0; startGame(); RUN.spawnMul = 0; T = 0; const e = spawn(STAGES[0].enemies[0][0], P.x + 80, P.y); const v = e.max; SAVE.curse = undefined; startGame(); RUN.spawnMul = 0; T = 0; const f = spawn(STAGES[0].enemies[0][0], P.x + 80, P.y); const o = [v, f.max]; state = 'menu'; return o; });
  ok('normal foe health doubles at curse 5', Math.abs(hp0[0] / hp0[1] - 2) < 1e-9, hp0);
  r = await pg.evaluate(() => { SAVE.curse = { on: false, lvl: 4 }; selStage = 0; selNight = 1; charIdx = 0; startGame(); const o = { curse: RUN.curse, cap: maxAlive }; state = 'menu'; return o; });
  ok('turning the curse off keeps the chosen level but plays a normal run', r.curse === 0 && r.cap === 290, r);

  // swarm rings: the first ring at curse 0 and curse 5
  r = await pg.evaluate(() => [0, 5].map(l => {
    SAVE.curse = { on: l > 0, lvl: l || 1 }; selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; P.weapons = [];
    enemies.length = 0; T = SWARMS[0]; spawner(0.001); const n = enemies.length; state = 'menu'; return n; }));
  ok('swarm rings grow with the curse (level 5 = twice the foes)', r[0] >= 20 && r[1] === Math.round(r[0] * 2), r);

  // a real crowd: curse 5 lets more than 290 foes live at once, and the run keeps going without errors
  r = await pg.evaluate(() => { const mr = Math.random; let sd = 777; Math.random = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); SAVE.curse = { on: true, lvl: 5 }; selStage = 3; selNight = 3; charIdx = 0; window.__god = 1; startGame(); let peak = 0;
    while (T < 480) { if (state === 'level') { cardsReadyAt = 0; choose(0); } else if (state === 'chest') closeChest(); else if (state === 'evolve') updateEvolve(1 / 30); else if (state !== 'play') resumePlay(); else update(1 / 30); peak = Math.max(peak, enemies.length); }
    const o = { peak, cap: maxAlive, T: Math.round(T), spawn: RUN.spawnMul, curse: RUN.curse }; Math.random = mr; state = 'menu'; return o; });   // seeded: the same crowd every run
  // Swarm rings arrive whatever the cap (as before Build 19), so a ring can land on a full field: at curse 5 the largest ring is 104.
  ok('at curse 5 a crowded run passes the old 290 cap and stays within the new 580 cap plus one swarm ring', r.peak > 290 && r.peak <= 580 + 104 && r.T >= 480, r);

  // rewards
  const r0 = await settle(0), r3 = await settle(3), r5 = await settle(5);
  ok('Stardust from a run scales with the curse (+60% at level 3, double at level 5)', Math.abs(r3.dust - Math.round(r0.dust / 1 * 1.6)) <= 1 && Math.abs(r5.dust - r0.dust * 2) <= 1, [r0.dust, r3.dust, r5.dust]);
  // the run's own petals (bosses, clear, time, stars) against the curse line; mission petals stay outside it
  const pp = o => { const L = Object.fromEntries(o.petalLines); const own = o.petalLines.filter(l => !/Missions|Curse/.test(l[0])).reduce((a, l) => a + l[1], 0); return { own, curse: L['Nightshade Curse'] || 0, missions: L.Missions || 0 }; };
  const q0 = pp(r0), q3 = pp(r3), q5 = pp(r5);
  ok('Wish Petals from the run scale the same way (+60%, double); mission petals are not scaled', q0.curse === 0 && Math.abs(q3.curse - q3.own * 0.6) <= 1 && Math.abs(q5.curse - q5.own) <= 1, [q0, q3, q5]);
  ok('the results lines name the curse bonus', r5.lines.some(l => /Nightshade Curse \(level 5\)/.test(l[0]) && l[1] > 0) && r5.petalLines.some(l => /Nightshade Curse/.test(l[0]) && l[1] > 0), [r5.lines.slice(-1), r5.petalLines]);
  ok('no curse line when the curse is off', !r0.lines.some(l => /Curse/.test(l[0])) && !r0.petalLines.some(l => /Curse/.test(l[0])));

  // ---------- Garden controls ----------
  await pg.evaluate(() => { SAVE.curse = undefined; writeSave(); state = 'menu'; showScreen('garden'); });
  r = await pg.evaluate(() => ({ row: !!document.querySelector('#garden .flower.curse'), first: document.querySelector('#flowers').firstElementChild.classList.contains('curse'), text: document.querySelector('#garden .curse').innerText.replace(/\s+/g, ' ') }));
  ok('the Wish Garden lists the Nightshade Curse first, off', r.row && r.first && /Off/.test(r.text), r.text);
  await pg.click('#garden .cLvl[data-l="4"]');
  r = await pg.evaluate(() => ({ save: JSON.parse(localStorage.getItem('mgs-save-v1')).curse, lvl: curseLvl(), text: document.querySelector('#garden .curse').innerText.replace(/\s+/g, ' ') }));
  ok('tapping a level picks it, turns the curse on and saves it', r.save && r.save.on && r.save.lvl === 4 && r.lvl === 4 && /\+80%/.test(r.text), r);
  const dust0 = await pg.evaluate(() => SAVE.stardust);
  await pg.click('#garden .cTog');
  r = await pg.evaluate(() => ({ save: JSON.parse(localStorage.getItem('mgs-save-v1')).curse, lvl: curseLvl(), dust: SAVE.stardust }));
  ok('the toggle turns it off (the level is kept) and costs nothing', r.save.on === false && r.save.lvl === 4 && r.lvl === 0 && r.dust === dust0, r);
  await pg.click('#garden .cTog');
  const sizes = await pg.evaluate(() => [...document.querySelectorAll('#garden .cLvl, #garden .cTog')].map(x => { const q = x.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; }));
  ok('curse buttons are big enough to tap (44 px or more)', sizes.every(([w, h]) => w >= 44 && h >= 44), sizes);
  await pg.screenshot({ path: SHOTS + 'garden-curse.png' });
  await pg.evaluate(() => showScreen('stages'));
  r = await pg.evaluate(() => $('nTwists').innerText);
  ok('the stage screen shows the active curse', /Nightshade Curse level 4/.test(r), r);
  await pg.evaluate(() => { SAVE.curse = { on: false, lvl: 4 }; writeSave(); });

  // ---------- Limit break ----------
  const fresh = () => pg.evaluate(() => { SAVE.curse = undefined; selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; pending = 0; enemies.length = 0; });
  await fresh();
  r = await pg.evaluate(() => { const w = P.weapons[0]; w.lvl = MAX_WLVL; let seen = 0; for (let i = 0; i < 300; i++) if (makeChoices().some(c => c.t === 'lb')) seen++; return seen; });
  ok('a maxed weapon that is not evolved never offers a limit break', r === 0, r);
  r = await pg.evaluate(() => { const w = P.weapons[0]; w.evo = true; P.weapons.push({ id: 'heart', lvl: MAX_WLVL, evo: true, cd: 0, t0: 0 }); const ids = new Set(); let seen = 0;
    for (let i = 0; i < 600; i++) { const cs = makeChoices(); if (cs.some(c => c.t === 'lb')) seen++; for (const c of cs) if (c.t === 'lb') ids.add(c.id + ':' + c.s); } return { seen, ids: [...ids].sort() }; });
  ok('evolved weapons offer limit breaks among the normal cards', r.seen > 0 && r.seen < 600, r.seen);
  ok('a limit break card names one stat: damage, area, recharge, duration, speed, knockback or critical', r.ids.length >= 10 && r.ids.every(x => /^(arrows|heart):(dmg|area|cd|dur|spd|knock|crit)$/.test(x)), r.ids);
  r = await pg.evaluate(() => { const cs = makeChoices(); for (let i = 0; i < 200 && !cs.some(c => c.t === 'lb'); i++) cs.splice(0, 3, ...makeChoices()); const c = cs.find(x => x.t === 'lb'); return cardHTML(c, 0).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); });
  ok('the card reads "Limit Break +1" with the evolved name and its one boost', /Limit Break \+1/.test(r) && /(Cosmic Supernova|Lovestruck Comet)/.test(r) && /(\+1% damage|\+1% area|Recharges 1% faster|Effects last 1% longer|Shots fly 1% faster|\+1% knockback|\+1% chance of a double-damage hit) for this weapon/.test(r), r);

  r = await pg.evaluate(() => {
    const a = P.weapons[0], h = P.weapons[1];
    for (let i = 0; i < 10; i++) applyChoice({ t: 'lb', id: a.id, s: 'dmg' });
    for (let i = 0; i < 20; i++) applyChoice({ t: 'lb', id: a.id, s: 'area' });
    for (let i = 0; i < 5; i++) applyChoice({ t: 'lb', id: a.id, s: 'cd' });
    applyChoice({ t: 'lb', id: a.id, s: 'dur' });
    for (let i = 0; i < 8; i++) applyChoice({ t: 'lb', id: a.id, s: 'spd' });
    const seen = {}; const ua = WEAPONS[a.id].update, uh = WEAPONS[h.id].update;
    WEAPONS[a.id].update = function (w, dt) { seen.a = [P.area, P.cdMul, P.dur, P.projSpd]; };
    WEAPONS[h.id].update = function (w, dt) { seen.h = [P.area, P.cdMul, P.dur, P.projSpd]; };
    const before = [P.area, P.cdMul, P.dur, P.projSpd];
    try { update(1 / 30); } finally { WEAPONS[a.id].update = ua; WEAPONS[h.id].update = uh; }
    return { lb: a.lb, hLb: h.lb || null, before, after: [P.area, P.cdMul, P.dur, P.projSpd], seen, srcA: srcMul(a.id), srcH: srcMul(h.id) };
  });
  ok('each limit break adds 1% to its one stat and counts the levels', r.lb.n === 44 && r.lb.dmg === 10 && r.lb.area === 20 && r.lb.cd === 5 && r.lb.dur === 1 && r.lb.spd === 8, r.lb);
  ok('limit-break damage applies at hit time for that weapon only (+10% here)', Math.abs(r.srcA - 1.1) < 1e-9 && r.srcH === 1, [r.srcA, r.srcH]);
  ok('area, recharge, duration and shot speed are scaled only while that weapon runs', Math.abs(r.seen.a[0] - r.before[0] * 1.2) < 1e-9 && Math.abs(r.seen.a[1] - r.before[1] / 1.05) < 1e-9 && Math.abs(r.seen.a[2] - r.before[2] * 1.01) < 1e-9 && Math.abs(r.seen.a[3] - r.before[3] * 1.08) < 1e-9 &&
    JSON.stringify(r.seen.h) === JSON.stringify(r.before) && JSON.stringify(r.after) === JSON.stringify(r.before), r);
  r = await pg.evaluate(() => { const e = spawn(STAGES[0].enemies[0][0], P.x + 50, P.y); e.hp = e.max = 1e6; const p = curSrc; curSrc = P.weapons[0].id; const h0 = e.hp; hit(e, 100, P.x, P.y, 0); const d1 = h0 - e.hp; curSrc = P.weapons[1].id; const h1 = e.hp; hit(e, 100, P.x, P.y, 0); const d2 = h1 - e.hp; curSrc = p; return { d1, d2 }; });
  ok('a hit from the limit-broken weapon deals 10% more than the same hit from the other', Math.abs(r.d1 / r.d2 - 1.1) < 0.02, r);

  r = await pg.evaluate(() => {   // crit and knockback are per weapon, at hit time
    const a = P.weapons[0], h = P.weapons[1]; P.crit = 0; for (let i = 0; i < 50; i++) applyChoice({ t: 'lb', id: a.id, s: 'crit' }); for (let i = 0; i < 30; i++) applyChoice({ t: 'lb', id: a.id, s: 'knock' });
    const e = spawn(STAGES[0].enemies[0][0], P.x + 50, P.y); e.hp = e.max = 1e9; e.heavy = false; e.boss = false;
    const roll = id => { let c = 0; const p = curSrc; curSrc = id; for (let i = 0; i < 2000; i++) { const h0 = e.hp; hit(e, 10, P.x, P.y, 0); if (h0 - e.hp > 15) c++; } curSrc = p; return c / 2000; };
    const push = id => { const p = curSrc; curSrc = id; e.kx = 0; e.ky = 0; hit(e, 1, e.x - 10, e.y, 100); curSrc = p; return e.kx; };
    return { critA: roll(a.id), critH: roll(h.id), knockA: push(a.id), knockH: push(h.id), crit: critChance(a.id) };
  });
  ok('limit-break crit gives that weapon double-damage hits (+50% chance here) and no other', Math.abs(r.critA - 0.5) < 0.05 && r.critH === 0 && Math.abs(r.crit - 0.5) < 1e-9, r);
  ok('limit-break knockback pushes harder for that weapon only (+30% here)', Math.abs(r.knockA / r.knockH - 1.3) < 1e-6, r);
  r = await pg.evaluate(() => { P.weapons = [{ id: 'arrows', lvl: MAX_WLVL, evo: true, cd: 0, t0: 0 }, { id: 'comets', lvl: MAX_WLVL, evo: true, cd: 0, t0: 0 }];
    for (let i = 0; i < 4; i++) applyChoice({ t: 'lb', id: 'arrows', s: 'dmg' }); for (let i = 0; i < 3; i++) applyChoice({ t: 'lb', id: 'comets', s: 'area' });
    const f = FUSIONS.find(x => (x.a === 'arrows' && x.b === 'comets') || (x.a === 'comets' && x.b === 'arrows')); if (!f) return null;
    doFuse(f.id); state = 'play'; const fw = P.weapons.find(w => w.fused); return { id: fw.id, lb: fw.lb, src: srcMul(fw.id) }; });
  ok('a fusion keeps both parts\' limit breaks', r && r.lb.n === 7 && r.lb.dmg === 4 && r.lb.area === 3 && Math.abs(r.src - 1.04) < 1e-9, r);
  r = await pg.evaluate(() => { let lb = 0; for (let i = 0; i < 100; i++) if (makeChoices().some(c => c.t === 'lb' && c.id === P.weapons[0].id)) lb++; return lb; });
  ok('a fusion offers limit breaks too', r > 0, r);

  // everything maxed: limit breaks fill the cards; the snack only with nothing evolved
  r = await pg.evaluate(() => {
    const inFusion = new Set(FUSIONS.flatMap(f => [f.a, f.b])), ids = WEAPON_IDS.filter(id => !inFusion.has(id)).slice(0, MAX_WEAPONS); P.weapons = ids.map(id => ({ id, lvl: MAX_WLVL, evo: true, cd: 0, t0: 0 })); P.pas = {};
    Object.keys(PASSIVES).slice(0, MAX_CHARMS).forEach(id => P.pas[id] = MAX_PLVL); recalc();
    const a = makeChoices(); P.weapons.forEach(w => w.evo = false); const b = makeChoices(); return { a: a.map(c => c.t), b: b.map(c => c.t) };
  });
  ok('with everything maxed, three limit breaks replace the snack', r.a.length === 3 && r.a.every(t => t === 'lb'), r.a);
  ok('the snack still comes when nothing can level or limit break', r.b.includes('treat'), r.b);
  r = await pg.evaluate(() => { P.weapons.forEach(w => w.evo = true); const n0 = P.weapons.reduce((a, w) => a + ((w.lb && w.lb.n) || 0), 0); state = 'play'; openChest(); const n1 = P.weapons.reduce((a, w) => a + ((w.lb && w.lb.n) || 0), 0); closeChest(); return { n0, n1, text: $('chestList').innerText.replace(/\s+/g, ' ').slice(0, 120) }; });
  ok('a treasure chest gives limit breaks once everything is maxed', r.n1 > r.n0 && /Limit Break/.test(r.text), r);
  r = await pg.evaluate(() => { P.weapons.forEach(w => w.evo = true); pending = 1; state = 'play'; openLevel(); cardsReadyAt = 0; const before = P.weapons.map(w => (w.lb && w.lb.n) || 0).reduce((a, b) => a + b, 0); choose(0); const after = P.weapons.map(w => (w.lb && w.lb.n) || 0).reduce((a, b) => a + b, 0); return { before, after, state }; });
  ok('picking a limit break card on the level-up screen applies it and resumes play', r.after === r.before + 1 && r.state === 'play', r);
  await pg.evaluate(() => { pending = 1; state = 'play'; openLevel(); });
  await pg.waitForTimeout(400); await pg.screenshot({ path: SHOTS + 'limit-break-cards.png' });
  await pg.evaluate(() => { cardsReadyAt = 0; choose(0); state = 'menu'; });

  // ---------- Gem stamps ----------
  r = await pg.evaluate(() => { selStage = 0; selNight = 1; charIdx = 0; startGame(); state = 'pause'; gems.length = 0; for (const v of [1, 3, 10]) gems.push({ x: v * 10, y: 0, v, m: false, sp: 0, dead: false }); render();
    const s1 = stampScale, n1 = stampCache.size; const lf = lightFx; lightFx = !lf; render(); const n2 = stampCache.size, fx2 = stampFx; lightFx = lf; render(); state = 'menu';
    return { s1, want: DPR * Z, n1, n2, fx2, lf }; });
  ok('gem stamps are drawn at the screen\'s real pixel scale, one per gem kind', Math.abs(r.s1 - r.want) < 1e-9 && r.n1 === 3, r);
  ok('switching light effects redraws the stamps', r.n2 === 3 && r.fx2 === !r.lf, r);

  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
})();
