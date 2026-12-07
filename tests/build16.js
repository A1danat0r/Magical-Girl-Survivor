// Build 16 checks: eight gear slots, gear per girl (a piece on one girl at a time), the save upgrade to per-girl
// gear, the new slot stats and special powers, set bonuses with eight slots, the eight-slot gear screen, late-run
// laser foes (last four minutes only), boss laser attacks, and laser warnings drawn above weapon effects.
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish, STARTER_KIT } = require('./seed');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || require('path').join(require('os').tmpdir(), 'mgs-b16/');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  const shot = name => pg.screenshot({ path: SHOTS + name + '.png' });
  let r;

  // ---------- Save upgrade: an existing shared loadout goes to the chosen girl ----------
  await seedPastFirstWish(pg, URL, { girls: { stella: { stars: 1, shards: 0 }, ivy: { stars: 2, shards: 0 } }, girl: 'ivy', gear: JSON.parse(JSON.stringify(STARTER_KIT)) });
  r = await pg.evaluate(() => ({ eq: SAVE.gear.eq, ivy: eqOf('ivy'), stella: eqOf('stella'), inv: SAVE.gear.inv.length, note: SAVE.gearPerGirl, stored: JSON.parse(localStorage.getItem('mgs-save-v1')).gear }));
  ok('an older save\'s shared gear goes to the chosen girl (Ivy); Stella starts empty; no piece is lost', !r.eq && r.ivy.wand === 1 && r.ivy.brooch === 4 && !Object.keys(r.stella).length && r.inv === 4 && r.note.girl === 'ivy', r);
  ok('the upgraded save is written straight away, without the old shared field', !r.stored.eq && r.stored.eqBy.ivy.wand === 1, r.stored);
  await seedPastFirstWish(pg, URL, { gear: JSON.parse(JSON.stringify(STARTER_KIT)) });
  r = await pg.evaluate(() => ({ stella: eqOf('stella'), note: SAVE.gearPerGirl }));
  ok('with no chosen girl recorded, the loadout goes to Stella', r.stella.wand === 1 && r.note.girl === 'stella', r);
  r = await pg.evaluate(() => { const s = upgradeSave({ v: 2, stardust: 0, girls: { stella: { stars: 1, shards: 0 } }, gear: { inv: [], eq: {}, next: 1 } }); return { eqBy: s.gear.eqBy, eq: s.gear.eq, note: s.gearPerGirl }; });
  ok('an empty shared loadout upgrades quietly (no note)', r.eqBy && !r.eq && !r.note, r);

  // ---------- Eight slots and per-girl loadouts ----------
  await seedPastFirstWish(pg, URL, { girls: { stella: { stars: 1, shards: 0 }, ivy: { stars: 1, shards: 0 }, momo: { stars: 1, shards: 0 } }, stardust: 50000 });
  r = await pg.evaluate(() => ({ slots: GEAR_SLOTS.map(s => s.id), stats: GEAR_SLOTS.map(s => s.stat) }));
  ok('eight slots: wand, outfit, ribbon, brooch, tiara, gloves, boots, earrings', JSON.stringify(r.slots) === JSON.stringify(['wand', 'outfit', 'ribbon', 'brooch', 'tiara', 'gloves', 'boots', 'earrings']), r);
  ok('boots give speed and pickup range; the ribbon gives less damage taken only', r.stats[6] === 'speed and pickup range' && r.stats[2] === 'less damage taken', r.stats);
  r = await pg.evaluate(() => {
    SAVE.gear = { inv: [], eqBy: {}, next: 1 }; chooseGirl(CHARS.findIndex(c => c.id === 'stella'));
    const w = addGear('wand', 2, 'arrows');                       // auto-worn by the chosen girl
    const a = { stella: eqOf('stella').wand === w.id, ivy: !eqOf('ivy').wand };
    wear(w, 'ivy');                                               // taking it for Ivy removes it from Stella
    const b = { stella: !eqOf('stella').wand, ivy: eqOf('ivy').wand === w.id, owner: wornBy(w.id) };
    chooseGirl(CHARS.findIndex(c => c.id === 'momo')); const w2 = addGear('wand', 1, 'hammer');
    return { a, b, momo: eqOf('momo').wand === w2.id, ivyKeeps: eqOf('ivy').wand === w.id, worn: allWornIds().length };
  });
  ok('a new Gear Pod piece is worn by the chosen girl only', r.a.stella && r.a.ivy, r);
  ok('wearing a piece on another girl takes it off the first (one girl at a time)', r.b.stella && r.b.ivy && r.b.owner === 'ivy', r);
  ok('each girl keeps her own loadout', r.momo && r.ivyKeeps && r.worn === 2, r);

  // Stats per slot, and that a run uses the playing girl's own gear
  r = await pg.evaluate(() => {
    SAVE.gear = { inv: [], eqBy: {}, next: 1 }; chooseGirl(CHARS.findIndex(c => c.id === 'stella'));
    for (const s of GEAR_SLOTS) addGear(s.id, 0, 'arrows');
    const gb = gearBonus('stella'), none = gearBonus('ivy');
    selStage = 0; selNight = 1; startGame(); const m = P.meta, run = { area: P.area, pickup: P.pickup, speed: P.speed, xpMul: P.xpMul, hurt: hurtMul() }; state = 'menu';
    chooseGirl(CHARS.findIndex(c => c.id === 'ivy')); startGame(); const run2 = { area: P.area, hurt: hurtMul() }; state = 'menu';
    return { gb, none, m, run, run2 };
  });
  const near = (a, x) => Math.abs(a - x) < 1e-6;
  ok('common pieces: ribbon 1.5% less damage, tiara +2.5% experience, gloves +2% size, boots +2% speed and +5% pickup, earrings +1% luck',
    near(r.gb.dr, 0.015) && near(r.gb.xp, 0.025) && near(r.gb.area, 0.02) && near(r.gb.speed, 0.02) && near(r.gb.pickup, 0.05) && near(r.gb.luck, 0.01) && near(r.gb.dmg, 0.03) && r.gb.hp === 8 && near(r.gb.cd, 0.02), r.gb);
  ok('another girl with no gear gets none of it', Object.values(r.none).every(v => v === 0), r.none);
  ok('in a run the playing girl\'s gear applies (size, less damage taken); another girl\'s run does not get it', r.run.area > r.run2.area && r.run.hurt < r.run2.hurt, { run: r.run, run2: r.run2 });
  r = await pg.evaluate(() => { SAVE.gear = { inv: [], eqBy: {}, next: 1 }; chooseGirl(0); for (let i = 0; i < 4; i++) { const it = addGear('ribbon', 5, 'arrows'); it.lvl = 10; wear(it); } return gearBonus().dr; });
  ok('less damage taken is capped at 30%', r <= 0.3 + 1e-9, r);

  // Special powers of Epic and better pieces
  r = await pg.evaluate(() => {
    SAVE.gear = { inv: [], eqBy: {}, next: 1 }; chooseGirl(CHARS.findIndex(c => c.id === 'stella'));
    selStage = 0; selNight = 1; startGame(); const before = { ban: P.banishes, rer: P.rerolls, crit: P.crit }; state = 'menu';
    for (const s of ['tiara', 'gloves', 'boots', 'earrings', 'ribbon']) addGear(s, 3, 'arrows');
    startGame(); const after = { ban: P.banishes, rer: P.rerolls, crit: P.crit, boots: P.gearBoots, ribbon: P.gearRibbon };
    P.hp = P.maxHp; const full = hurtMul(); P.hp = P.maxHp * 0.4; const low = hurtMul(); P.hp = P.maxHp;
    let fast = 0; window.__god = 1; for (let i = 0; i < 18 * 30; i++) { enemies.length = 0; pending = 0; P.need = 1e9; __sg.step(1); if (P.bootOn > 0) fast++; }
    state = 'menu'; window.__god = 0; return { before, after, full, low, fast };
  });
  ok('Epic tiara +1 banish, Epic earrings +1 reroll, Epic gloves +5% critical chance', r.after.ban === r.before.ban + 1 && r.after.rer === r.before.rer + 1 && near(r.after.crit - r.before.crit, 0.05), r);
  ok('Epic ribbon: below half health she takes 10% less damage again', near(r.low / r.full, 0.9), r);
  ok('Epic boots: a 2 s speed burst comes every 15 s (18 s run: one burst)', r.after.boots && r.fast >= 55 && r.fast <= 65, r.fast);

  // Set bonuses with eight slots: still 2 and 4 pieces, now two four-piece sets at once
  r = await pg.evaluate(() => {
    const kit = sets => { SAVE.gear = { inv: [], eqBy: {}, next: 1 }; chooseGirl(0); GEAR_SLOTS.forEach((s, i) => { const it = addGear(s.id, 0, sets[i]); wear(it); }); selStage = 0; selNight = 1; startGame(); const o = JSON.parse(JSON.stringify(P.gset)); state = 'menu'; return o; };
    return { two4: kit(['arrows', 'arrows', 'arrows', 'arrows', 'ribbons', 'ribbons', 'ribbons', 'ribbons']),
      one4two2: kit(['arrows', 'arrows', 'arrows', 'arrows', 'saw', 'saw', 'hammer', 'hammer']),
      four2: kit(['arrows', 'arrows', 'saw', 'saw', 'hammer', 'hammer', 'ribbons', 'ribbons']),
      eight: kit(Array(8).fill('arrows')) };
  });
  ok('two four-piece sets at once', r.two4.arrows === 2 && r.two4.ribbons === 2, r.two4);
  ok('a four-piece set plus two two-piece sets', r.one4two2.arrows === 2 && r.one4two2.saw === 1 && r.one4two2.hammer === 1, r.one4two2);
  ok('four two-piece sets', ['arrows', 'saw', 'hammer', 'ribbons'].every(k => r.four2[k] === 1), r.four2);
  ok('eight of one set still gives only the four-piece bonus (no higher tier)', r.eight.arrows === 2 && Object.keys(r.eight).length === 1, r.eight);

  // Merging keeps the piece on the girl who wore it; the bag now holds 120
  r = await pg.evaluate(() => {
    SAVE.gear = { inv: [], eqBy: {}, next: 1 }; chooseGirl(CHARS.findIndex(c => c.id === 'stella'));
    const a = addGear('gloves', 1, 'saw'); addGear('gloves', 1, 'echo'); addGear('gloves', 1, 'cane'); wear(a, 'ivy');
    const nu = doMerge(a, 'stella'); const owner = wornBy(nu.id);
    SAVE.gear = { inv: [], eqBy: {}, next: 1 }; for (let i = 0; i < 130; i++) addGear(pick(GEAR_SLOTS).id, 0, 'arrows');
    return { owner, rar: nu.rar, bag: SAVE.gear.inv.length };
  });
  ok('merging a piece Ivy wears gives the merged piece back to Ivy', r.owner === 'ivy' && r.rar === 2, r);
  ok('the bag holds 120 pieces', r.bag === 120, r);

  // The gear screen: a smaller girl between four slots on each side, no overlaps, nothing off screen
  await pg.evaluate(() => { SAVE.gear = { inv: [], eqBy: {}, next: 1 }; chooseGirl(CHARS.findIndex(c => c.id === 'stella'));
    GEAR_SLOTS.forEach((s, i) => addGear(s.id, i % 6, ['arrows', 'ribbons', 'saw', 'hammer'][i % 4])); for (let i = 0; i < 20; i++) addGear(pick(GEAR_SLOTS).id, i % 5, pick(Object.keys(GSET)));
    eqGirl = ownedGirls().findIndex(c => c.id === 'stella'); showScreen('gearScreen'); });
  await pg.waitForTimeout(400); await shot('gear-8-slots');
  r = await pg.evaluate(() => { const bs = [...document.querySelectorAll('#gearScreen .slot')].map(b => { const q = b.getBoundingClientRect(); return { id: b.dataset.slot, l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width, sw: b.scrollWidth, cw: b.clientWidth }; });
    const over = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], c = bs[j]; if (a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1) over.push([a.id, c.id]); }
    const left = bs.filter(x => x.l < innerWidth / 2).map(x => x.id), right = bs.filter(x => x.l >= innerWidth / 2).map(x => x.id), cv = $('eqCv').getBoundingClientRect();
    return { n: bs.length, over, left, right, inside: bs.every(x => x.l >= 0 && x.r <= innerWidth + 0.5), clipped: bs.filter(x => x.sw > x.cw + 1).map(x => x.id), w: innerWidth, cvH: cv.height }; });
  ok('the gear screen shows eight slot buttons, four down each side, none overlapping or off screen',
    r.n === 8 && !r.over.length && r.left.length === 4 && r.right.length === 4 && r.inside, r);
  ok('slot text fits its button', r.clipped.length === 0, r.clipped);
  r = await pg.evaluate(() => { const ivy = ownedGirls().findIndex(c => c.id === 'ivy'); eqGirl = ivy; renderGear(); const name = $('eqName').textContent, empty = [...document.querySelectorAll('#gearScreen .slot small')].every(s => s.textContent === 'empty');
    const tile = document.querySelector('#gearInv .it.other'); tile.click(); const det = $('gearDetail').textContent;
    document.querySelector('#gearDetail [data-act="equip"]').click(); const id = gearSel; return { name, empty, det, ivyHas: Object.values(eqOf('ivy')).includes(id), stellaHas: Object.values(eqOf('stella')).includes(id) }; });
  ok('switching to Ivy shows her own (empty) slots; Stella\'s pieces are marked as worn by her', r.name.startsWith('Ivy') && r.empty && /Stella is wearing this/.test(r.det), r);
  ok('"Take and wear" moves the piece from Stella to Ivy', r.ivyHas && !r.stellaHas, r);
  await shot('gear-ivy');
  r = await pg.evaluate(() => { showScreen('menu'); girlView = CHARS.findIndex(c => c.id === 'stella'); renderGirls(); return { tiles: document.querySelectorAll('#gearPanel .wornRow .it').length, head: document.querySelector('#gearPanel h3').textContent }; });
  ok('the Girls screen gear tab lists her own eight slots', r.tiles === 8 && /her own/.test(r.head), r);

  // ---------- Lasers ----------
  r = await pg.evaluate(() => STAGES.map(s => { const f = s.enemies.filter(e => ETYPES[e[0]].laserFoe); return { id: s.id, foes: f.map(e => e[0]), t: f.map(e => e[1]), beh: f.map(e => ETYPES[e[0]].beh) }; }));
  ok('every stage has exactly one laser foe of its own (ten different ones), from 6:00 only', r.length === 10 && r.every(s => s.foes.length === 1 && s.t[0] === 360 && /^laser_/.test(s.beh[0])) && new Set(r.map(s => s.foes[0])).size === 10 && !r.some(s => s.foes[0] === 'beamer'), r);
  r = await pg.evaluate(() => { const out = {}; for (const id of LASER_FOE_IDS) { const d = ETYPES[id]; out[id] = [d.name, d.pc, d.hp, d.beh, d.max, d.flyer]; } return { out, old: !!ETYPES.beamer }; });
  ok('the ten laser foes have their own names, colours and behaviours (same health and cap), and the shared Beam Sprite is gone', !r.old && [0, 1, 3].every(i => new Set(Object.values(r.out).map(v => v[i])).size === 10) && Object.values(r.out).every(v => v[2] === 26 && v[4] === 5 && v[5]), r);
  r = await pg.evaluate(() => { const out = []; for (let s = 0; s < 10; s++) { selStage = s; selNight = 1; startGame(); for (const t of [0, 200, 359.9]) { T = t; for (let k = 0; k < 400; k++) if (ETYPES[pickType()].laserFoe) out.push([s, t]); } state = 'menu'; } return out; });
  ok('before 6:00 the laser foe is never picked (the early game is unchanged)', r.length === 0, r.slice(0, 5));
  r = await pg.evaluate(() => { selStage = 0; selNight = 1; window.__god = 1; startGame(); T = 360; let seen = 0, beams = 0;
    for (let i = 0; i < 90 * 30; i++) { P.need = 1e9; pending = 0; __sg.step(1); if (enemies.some(e => e.type === 'bloomeye' && !e.dead)) seen++; beams = Math.max(beams, lasers.length); }
    const n = enemies.filter(e => e.type === 'bloomeye' && !e.dead).length; state = 'menu'; window.__god = 0; return { seen, beams, n }; });
  ok('after 6:00 laser foes arrive and fire, never more than 5 alive', r.seen > 0 && r.beams > 0 && r.n <= 5, r);

  // A beam: no harm during the 1 s wind-up, one hit when it fires, none if she is off the line
  r = await pg.evaluate(() => {
    SAVE.gear = { inv: [], eqBy: {}, next: 1 }; selStage = 3; selNight = 1; startGame(); enemies.length = 0; pickups.length = 0; P.x = 0; P.y = 0; P.regen = 0; P.hp = P.maxHp; const hp0 = P.hp;
    const L = addLaser(-300, 0, 0, 12, '#ffffff'); const step = n => { for (let i = 0; i < n; i++) { enemies.length = 0; pickups.length = 0; pending = 0; P.need = 1e9; P.x = 0; P.y = 0; P.regen = 0; __sg.step(1); } };
    step(27); const warnHp = P.hp; step(12); const afterHp = P.hp, hit = L.hit; step(20);
    const M = addLaser(-300, 80, 0, 12, '#ffffff'); P.hp = P.maxHp; step(45); const missHp = P.hp;
    const o = { dead: false }, C = addLaser(-300, 0, 0, 12, '#ffffff', { owner: o }); step(10); o.dead = true; P.hp = P.maxHp; step(40); const cancelHp = P.hp;
    const one = addLaser(-300, 0, 0, 12, '#ffffff'); P.hp = P.maxHp; step(45); const once = P.maxHp - P.hp, want = 12 * RUN.dmgMul * hurtMul();
    state = 'menu'; return { hp0, warnHp, afterHp, hit, missHp, max: 100, cancelHp, once, want };
  });
  ok('no damage during the wind-up', r.warnHp === r.hp0, r);
  ok('the beam hits once when it fires', r.hit && r.afterHp < r.warnHp && Math.abs(r.once - r.want) < 0.01, r);
  ok('standing off the line is safe', r.missHp >= r.max - 0.001 || r.missHp === r.hp0, r);
  ok('defeating the laser foe during its wind-up cancels the beam', r.cancelHp === r.hp0, r);
  r = await pg.evaluate(() => { selStage = 0; selNight = 1; startGame(); enemies.length = 0; P.gset = { ribbons: 2 }; P.weapons = [{ id: 'ribbons', lvl: 5, evo: true, cd: 0, t0: 0 }];
    addLaser(P.x - 60, P.y, 0, 5, '#fff', { warn: 5 }); for (let i = 0; i < 60; i++) { enemies.length = 0; pending = 0; P.need = 1e9; __sg.step(1); } const n = lasers.length; state = 'menu'; return n; });
  ok('shot clearing and popping never remove a laser', r === 1, r);
  r = await pg.evaluate(() => { const s = renderScene.toString(); return { parts: s.indexOf('drawPart(p)'), lasers: s.indexOf('drawLasers()'), bullets: s.indexOf('drawBullet(b)'), beams: s.indexOf('drawBeam(bm)') }; });
  ok('laser warnings are drawn after every weapon effect and particle', r.lasers > r.parts && r.lasers > r.bullets && r.lasers > r.beams && r.parts > 0, r);

  // Boss lasers: a dozen bosses reworked, each swap about the same threat; every one fights without errors
  r = await pg.evaluate(() => Object.keys(LASER_REWORK).map(id => [id, ETYPES[id].pat.join(' ')]));
  ok('twelve bosses now have a laser attack (one swapped attack each)', r.length === 12 && r.every(([, p]) => /laser|cross/.test(p)), r);
  r = await pg.evaluate(() => Object.entries(LASER_REWORK).map(([id, [from, to]]) => { const a = patInfo(from), b = patInfo(to); return [id, PAT_COST[a.k](a.n), PAT_COST[b.k](b.n)]; }));
  ok('each swapped attack has about the same threat score (within 30%)', r.every(([, a, c]) => c / a > 0.7 && c / a < 1.3), r);
  r = await pg.evaluate(() => { selStage = 0; selNight = 1; startGame(); enemies.length = 0; const e = spawn('prismjelly', P.x + 200, P.y); e.cd = 0; lasers.length = 0;
    bossPattern(e, 'laser:3', -1, 0); const fan = lasers.length; lasers.length = 0; bossPattern(e, 'cross', -1, 0); const cross = lasers.length, warn = lasers[0].warn; state = 'menu'; return { fan, cross, warn }; });
  ok('laser:3 fires a fan of three beams; cross fires four; both warn for 1.1 s', r.fan === 3 && r.cross === 4 && r.warn === 1.1, r);
  r = await pg.evaluate(() => { const bad = [], fired = {};
    for (const id of Object.keys(LASER_REWORK)) { const s = BOSS_POOLS.findIndex(p => p.mid.includes(id) || p.boss.includes(id)); selStage = s; selNight = 1; window.__god = 1; startGame(); enemies.length = 0;
      const e = spawn(id, P.x + 220, P.y); let n = 0; for (let i = 0; i < 25 * 30; i++) { pending = 0; P.need = 1e9; enemies.forEach(o => { if (o !== e) o.dead = true; }); __sg.step(1); n = Math.max(n, lasers.length); if (e.dead) break; }
      fired[id] = n; if (!n) bad.push(id); state = 'menu'; }
    window.__god = 0; return { bad, fired }; });
  ok('every reworked boss fires its lasers in a 25 s fight', r.bad.length === 0, r);
  r = await pg.evaluate(() => ({ foe: LASER_FOE_IDS.map(id => BEH_TEXT[ETYPES[id].beh]), boss: patSummary(ETYPES.prismjelly) }));
  ok('the bestiary explains each laser foe (ten different texts) and the boss lasers', r.foe.every(t => /last four minutes/.test(t) && /see-through/.test(t)) && new Set(r.foe).size === 10 && /lasers/.test(r.boss), r);

  // Each stage's laser foe fires its own pattern: beams, timing, no harm in the warning, and killing it cancels everything
  r = await pg.evaluate(() => { const out = {};
    for (const id of LASER_FOE_IDS) { selStage = 0; selNight = 1; window.__god = 0; startGame(); enemies.length = 0; lasers.length = 0; pickups.length = 0; P.regen = 0; P.hp = P.maxHp;
      const e = spawn(id, P.x + 260, P.y); e.bt = 0; e.hp = e.max = 1e9; let first = -1, beams = 0, warnHurt = false, maxLen = 0, w = 0, sweepA = 0, warns = new Set();
      for (let i = 0; i < 60; i++) { enemies.forEach(o => { if (o !== e) o.dead = true; }); pickups.length = 0; pending = 0; P.need = 1e9; const hp = P.hp; __sg.step(1);
        if (lasers.length && first < 0) first = i; beams = Math.max(beams, lasers.length);
        lasers.forEach(L => { maxLen = Math.max(maxLen, L.len); w = Math.max(w, L.w); if (L.sweep) sweepA = L.sweep; warns.add(+L.warn.toFixed(2)); });
        if (lasers.some(L => L.t < L.warn) && !lasers.some(L => L.t >= L.warn) && P.hp < hp) warnHurt = true; }
      // cancel: a fresh attack, then the foe dies during the warning
      lasers.length = 0; e.lz = null; laserAttack(e, 1, 0); const n = lasers.length; e.dead = true; for (let i = 0; i < 3; i++) { pending = 0; P.need = 1e9; __sg.step(1); }
      out[id] = { first, beams, n, left: lasers.length, maxLen, w, sweepA: +sweepA.toFixed(2), warns: [...warns], warnHurt }; state = 'menu'; }
    return out; });
  const want = { bloomeye: 1, prismshard: 3, lollyspin: 2, lensdrone: 4, angler: 1, dragonfly: 1, spotlight: 1, frostflake: 6, readlens: 2, moonmirror: 2 };
  ok('each laser foe fires its own number of beams', Object.entries(want).every(([id, n]) => r[id].beams === n && r[id].n === n), r);
  ok('each laser type has its own shape (wide angler, thin far dragonfly, short star and plus, sweeping spotlight, delayed second Reading Glass beam)',
    r.angler.w === 18 && r.dragonfly.w === 6 && r.dragonfly.maxLen === 1150 && r.frostflake.maxLen === 300 && r.lensdrone.maxLen === 520 && Math.abs(r.spotlight.sweepA) === 1 && r.readlens.warns.includes(1.6), r);
  ok('the Glint Dragonfly darts first, so it fires later than the others', r.dragonfly.first > r.bloomeye.first + 5, r);
  ok('no laser foe hurts her during the warning, and defeating it then cancels all of its beams', Object.values(r).every(v => !v.warnHurt && v.left === 0), r);
  r = await pg.evaluate(() => { const bad = []; selStage = 0; selNight = 1; startGame();
    for (const id of LASER_FOE_IDS) for (const [dx, dy] of [[260, 0], [-150, 200], [90, -300]]) { enemies.length = 0; lasers.length = 0;
      const e = spawn(id, P.x + dx, P.y + dy), d = Math.hypot(dx, dy); laserAttack(e, -dx / d, -dy / d);
      for (const L of lasers) { const sx = L.from ? L.from.x + Math.cos(L.from.a) * L.from.len : e.x, sy = L.from ? L.from.y + Math.sin(L.from.a) * L.from.len : e.y;
        if (Math.hypot(L.x - sx, L.y - sy) > 0.5 || (L.from && Math.hypot(L.from.x - e.x, L.from.y - e.y) > 0.5)) bad.push([id, L.x - e.x, L.y - e.y]); } }
    lasers.length = 0; state = 'menu'; return bad; });
  ok('every laser starts at its foe (the Moon Mirror\'s bent beam continues from the end of its first part)', r.length === 0, r.slice(0, 5));
  r = await pg.evaluate(() => { const res = {};
    const run = (id, setup) => { selStage = 0; selNight = 1; window.__god = 0; startGame(); enemies.length = 0; lasers.length = 0; pickups.length = 0; P.regen = 0; P.hp = P.maxHp; P.x = 0; P.y = 0;
      const e = spawn(id, 260, 0); e.hp = e.max = 1e9; e.spd = 0; laserAttack(e, -1, 0); if (setup) setup(e);
      for (let i = 0; i < 70; i++) { enemies.forEach(o => { if (o !== e) o.dead = true; }); e.bt = 99; pickups.length = 0; pending = 0; P.need = 1e9; P.x = 0; P.y = 0; P.regen = 0; __sg.step(1); }
      const lost = P.maxHp - P.hp; state = 'menu'; return Math.round(lost * 10) / 10; };
    res.stripesStill = run('lollyspin'); res.crossingStill = run('moonmirror'); res.sweep = run('spotlight'); res.single = run('bloomeye'); return res; });
  ok('standing still between the Lolly Spinner stripes is safe; the Moon Mirror bent beam and the Spotlight sweep both reach her', r.stripesStill === 0 && r.crossingStill > 0 && r.sweep > 0 && r.single > 0, r);

  // The wind-up looks like the beam itself, only see-through: same widths and colours, no dashes, fading in
  r = await pg.evaluate(() => { selStage = 0; selNight = 1; startGame(); lasers.length = 0;
    const rec = () => { const out = [], real = ctx, f = { globalAlpha: 1, lineWidth: 1, strokeStyle: '', dash: 0, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, setLineDash(d) { this.dash = d.length; },
        stroke() { out.push([+this.globalAlpha.toFixed(3), this.lineWidth, this.strokeStyle, this.dash]); } }; ctx = f; try { drawLasers(); } finally { ctx = real; } return out; };
    const L = addLaser(0, 0, 0, 0, '#ff7ab8'); L.t = 0; const w0 = rec(); L.t = 0.99; const w1 = rec(); L.t = 1.05; const f = rec(); lasers.length = 0; state = 'menu'; return { w0, w1, f }; });
  ok('the laser wind-up is a see-through copy of the beam at about 50% (40% to 60%, same strokes, no dashes), then the beam fires at full strength',
    r.w0.length === 2 && JSON.stringify(r.w0.map(s => s.slice(1))) === JSON.stringify(r.f.map(s => s.slice(1))) && r.w0.every(s => s[3] === 0) &&
    Math.abs(r.w0[0][0] - 0.4) < 0.01 && r.w1[0][0] > 0.58 && r.w1[0][0] <= 0.6 && r.f[0][0] === 1, r);

  // A screenshot of a laser wind-up in the middle of weapon effects
  await pg.evaluate(() => { selStage = 6; selNight = 1; window.__god = 1; startGame(); T = 400;
    P.weapons = [{ id: 'ribbons', lvl: 5, evo: true, cd: 0, t0: 0 }, { id: 'sakura', lvl: 5, cd: 0, t0: 0 }, { id: 'bubbles', lvl: 5, cd: 0, t0: 0 }];
    for (let i = 0; i < 10; i++) spawn('slime', P.x + rand(-200, 200), P.y + rand(-300, 300));
    const e = spawn(LASER_FOES[STAGE.id][0], P.x + 230, P.y - 120); e.spd = 0; e.bt = 0; for (let i = 0; i < 20; i++) { pending = 0; P.need = 1e9; __sg.step(1); }
    const L = lasers.find(l => l.owner === e); lasers.forEach(L => { L.warn = 1e3; L.t = 500; }); });   // hold the wind-up for the picture (the game keeps running in real time)
  await pg.waitForTimeout(150); await shot('laser-warning');
  await pg.evaluate(() => { lasers.forEach(L => { L.warn = 0; L.t = 0.05; L.fire = 1e3; L.sweep = 0; L.hit = true; }); }); await pg.waitForTimeout(150); await shot('laser-firing');
  await pg.evaluate(() => { state = 'menu'; window.__god = 0; });

  // All ten stage laser foes side by side (two of them winding up), for a look at each design
  r = await pg.evaluate(() => { selStage = 0; selNight = 1; window.__god = 1; startGame(); enemies.length = 0; T = 0;
    const out = []; LASER_FOE_IDS.forEach((id, i) => { const e = spawn(id, P.x - 140 + (i % 5) * 70, P.y - 200 + Math.floor(i / 5) * 90); e.spd = 0; e.bt = 99; out.push(id); });
    enemies[1].lz = addLaser(enemies[1].x, enemies[1].y, 1.2, 0, enemies[1].pc, { owner: enemies[1], warn: 1e3 });
    enemies[6].lz = addLaser(enemies[6].x, enemies[6].y, 2.0, 0, enemies[6].pc, { owner: enemies[6], warn: 1e3 });
    const c = document.createElement('canvas').getContext('2d'); const drawn = LASER_FOE_IDS.filter(id => drawMonster2(c, { type: id, pc: ETYPES[id].pc, ph: 0 }, 1, 14, 1));
    return { out, drawn: drawn.length }; });
  ok('each of the ten laser foes has its own drawing', r.drawn === 10, r);
  await pg.waitForTimeout(150); await shot('laser-foes');
  await pg.evaluate(() => { state = 'menu'; window.__god = 0; });

  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
})();
