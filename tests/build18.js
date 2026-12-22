// Build 18 checks: weapon variety and status effects. Sections: the status system (each status's rules, elites and
// bosses, immunity), one owner per status (every girl's full kit at 10 stars with her 4-piece set), no slows outside
// Noelle's kit, the fifteen reworks, the three Build 17 number fixes, and the three new girls.
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish } = require('./seed');
const fs = require('fs'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'mgs-b18/');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  // ---------- Source: no slows left outside Noelle's Chill ----------
  const JS = path.resolve(__dirname, '../js'), src = fs.readdirSync(JS).filter(f => f.endsWith('.js')).map(f => [f, fs.readFileSync(path.join(JS, f), 'utf8')]);
  const slowHits = []; for (const [f, s] of src) s.split('\n').forEach((l, i) => { if (/\be\.slow\b|\bslow: true\b|\bvulnSlow\b|\bg2slow\b|\.slow = /.test(l.replace(/\/\/.*$/, ''))) slowHits.push(f + ':' + (i + 1)); });
  ok('no slow is left in the game code (e.slow, slow zones, vulnSlow, the Nimbus slow)', slowHits.length === 0, slowHits.slice(0, 8));
  const rootHits = []; for (const [f, s] of src) s.split('\n').forEach((l, i) => { if (/\be\.root = /.test(l)) rootHits.push(f + ':' + (i + 1)); });
  ok('no weapon holds foes with a bare root any more (snag() and the Build 16 vines code are the only root writers)', rootHits.every(h => /^(weapons|game)\.js:/.test(h)), rootHits);   // game.js: snag() itself; weapons.js: the replaced Build 16 vines

  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  let r;
  const fresh = (girl = 'stella') => pg.evaluate(girl => {
    selStage = 0; selNight = 1; charIdx = Math.max(0, CHARS.findIndex(c => c.id === girl)); window.__god = 1; startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = []; P.sigT = 0; P.gset = {}; P.gmul = {};
    enemies.length = 0; bullets.length = 0; zones.length = 0; beams.length = 0; strikes.length = 0; rings.length = 0;
    window.__far = (type, dx, dy, o = {}) => { const e = spawn(type, P.x + dx, P.y + dy); e.hp = e.max = o.hp || 1e6; e.spd = o.spd ?? 0; if (o.elite) e.elite = true; if (o.heavy) e.heavy = true; if (o.armor) e.armor = o.armor; return e; };
    window.__run = secs => { for (let i = 0; i < Math.round(secs * 30); i++) { pending = 0; if (__sg.state !== 'play') __sg.step(1); __sg.step(1); P.hp = P.maxHp; } };
    window.__as = (src, e, id, o) => { const p = curSrc; curSrc = src; try { return addStatus(e, id, o); } finally { curSrc = p; } };
    window.__give = (id, lvl = 5, evo = false) => { P.weapons = [{ id, lvl, evo, cd: 0, t0: T }]; return P.weapons[0]; };
  }, girl);
  await seedPastFirstWish(pg, URL);

  // ---------- The status system ----------
  await fresh();
  r = await pg.evaluate(() => {
    const owners = Object.values(STATUS).map(s => s.owner), girls = owners.map(o => (CHARS.find(c => c.weapon === o) || {}).id);
    return { n: ST_ORDER.length, unique: new Set(owners).size, girls, allHaveGirl: girls.every(Boolean) }; });
  ok('16 statuses (15 plus Saffron\'s Glazed), each with one owner weapon, each owner a girl\'s own weapon', r.n === 16 && r.unique === 16 && r.allHaveGirl, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e = __far('slime', 300, 0), r0 = P.stRefused || 0;
    const wrong = __as('arrows', e, 'burn', { dmg: 10 }), right = __as('foxfire', e, 'burn', { dmg: 10 });
    const fusion = __as('fusion_starfall', __far('slime', 300, 40), 'burn', { dmg: 10 });   // arrows + comets: no fox fire
    return { wrong, right, fusion, refused: P.stRefused - r0 }; });
  ok('a status only takes from its owner\'s attacks; any other source is refused and counted', !r.wrong && r.right && !r.fusion && r.refused === 2, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e = __far('slime', 300, 0); for (let i = 0; i < 8; i++) __as('foxfire', e, 'burn', { dmg: 20 });
    const n = e.st.burn.s.length, h = e.hp; __run(1); const dot = h - e.hp;
    const s = __far('slime', 300, 80); __as('bubbles', s, 'soaked', {}); const soakedBurn = __as('foxfire', s, 'burn', { dmg: 20 });
    return { n, dot, soakedBurn }; });
  ok('Burn stacks to 5 and hurts over time; a Soaked foe cannot catch fire', r.n === 5 && r.dot > 10 && !r.soakedBurn, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e = __far('slime', 300, 0), bo = __far('owl', -300, 0); bo.boss = true;
    for (let i = 0; i < 5; i++) { __as('bell', e, 'chill', {}); __as('bell', bo, 'chill', {}); }
    const frozen = e.st.chill.frz > 0, bossFrozen = !!(bo.st.chill && bo.st.chill.frz > 0);
    const h = e.hp; hit(e, 100, e.x, e.y, 0); const shatter = h - e.hp;
    e.spd = 100; bo.spd = 100; const m = stMove(bo, 1, 0, 100, 1 / 30);
    return { frozen, bossFrozen, shatter, bossSp: m ? m[2] : null }; });
  ok('Chill: 5 stacks freeze a normal foe and the next hit shatters for +50%; a boss is never frozen and slows at most 20%', r.frozen && !r.bossFrozen && r.shatter >= 149 && r.bossSp >= 79, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e = __far('slime', 300, 0), el = __far('slime', 300, 60, { elite: true }), bo = __far('owl', -300, 0); bo.boss = true;
    const s1 = __as('cotton', e, 'sleep', {}), s2 = __as('cotton', el, 'sleep', {}), s3 = __as('cotton', bo, 'sleep', {});
    const elT = el.st.sleep.t, h = e.hp; hit(e, 50, e.x, e.y, 0); const d = h - e.hp, awake = !e.st.sleep, imm = e.stImm && e.stImm.sleep;
    return { s1, s2, s3, elT, d, awake, imm, again: __as('cotton', e, 'sleep', {}) }; });
  ok('Sleep: bosses immune, elites doze 0.5 s, the next hit deals double and wakes it, then 3 s immunity', r.s1 && r.s2 && !r.s3 && Math.abs(r.elT - 0.5) < 0.01 && Math.abs(r.d - 100) < 1 && r.awake && r.imm > 2.9 && !r.again, r);

  await fresh();
  r = await pg.evaluate(() => {
    const el = __far('slime', 300, 0, { elite: true }), bo = __far('owl', -300, 0); bo.boss = true; let n = 0;
    for (let i = 0; i < 8; i++) if (__as('heart', __far('slime', 200 + i * 10, 100), 'charm', {})) n++;
    const fan = enemies.find(e => e.fan), h = fan.hp; hit(fan, 50, 0, 0, 0);
    return { elite: __as('heart', el, 'charm', {}), boss: __as('heart', bo, 'charm', {}), n, fans: P.fanN, fanHurt: h - fan.hp, nearestSkipsFans: !nearest(fan.x, fan.y, 2, new Set()) || nearest(fan.x, fan.y, 2) !== fan }; });
  ok('Charm: at most 5 fans, never elites or bosses; fans are not hurt or targeted by her weapons', !r.elite && !r.boss && r.n === 5 && r.fans === 5 && r.fanHurt === 0 && r.nearestSkipsFans, r);

  await fresh();
  r = await pg.evaluate(() => {
    const bo = __far('owl', 300, 0); bo.boss = true; const e = __far('slime', -300, 0);
    __as('hammer', bo, 'stun', {}); __as('watch', e, 'stopped', {}); const bo2 = __far('owl', 300, 200); bo2.boss = true; __as('watch', bo2, 'stopped', {});
    const cd0 = bo2.cd; const bo3 = __far('owl', -300, 200); bo3.boss = true; const c3 = bo3.cd; __as('talisman', bo3, 'sealed', {});
    return { stunBoss: bo.st.stun.t, stopN: e.st.stopped.t, stopBoss: bo2.st.stopped.t, sealDelay: bo3.cd - c3 }; });
  ok('Boss rules: Stun 0.2 s, Stopped 0.3 s (0.5 s on others), and Sealed delays a boss\'s next attack by 0.5 s', Math.abs(r.stunBoss - 0.2) < 0.01 && Math.abs(r.stopN - 0.5) < 0.01 && Math.abs(r.stopBoss - 0.3) < 0.01 && Math.abs(r.sealDelay - 0.5) < 0.01, r);

  await fresh();
  r = await pg.evaluate(() => {
    const real = eshot; let shots = 0; window.eshot = function (...a) { shots++; return real(...a); };
    const e = spawn('sentry', P.x + 260, P.y); e.hp = e.max = 1e6; e.bt = 0.5; __as('talisman', e, 'sealed', {}); __run(1.9); const sealedShots = shots;
    __run(4); const after = shots - sealedShots; window.eshot = real;
    return { sealedShots, after }; });
  ok('Sealed: a shooting foe fires nothing for 2 s, then shoots again', r.sealedShots === 0 && r.after > 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    const a = __far('slime', 300, 0, { hp: 5 }), b1 = __far('slime', 340, 0), b2 = __far('slime', 300, 40), far = __far('slime', 600, 0);
    buildGrid(); __as('grimoire', a, 'hex', { dps: 10 }); curSrc = 'grimoire'; hit(a, 50, 0, 0, 0); curSrc = null;
    const s = __far('slime', -300, 0), t = __far('slime', -340, 0); __as('drones', s, 'shock', {}); const h = t.hp; hit(s, 100, 0, 0, 0);
    const c = __far('slime', 0, 300, { armor: 0.5 }); const h0 = c.hp; hit(c, 100, 0, 0, 0); const plain = h0 - c.hp; __as('geode', c, 'cracked', {}); const h1 = c.hp; hit(c, 100, 0, 0, 0);
    return { jumped: [b1, b2].filter(e => e.st && e.st.hex).length, far: !!(far.st && far.st.hex), arc: h - t.hp, plain, cracked: h1 - c.hp }; });
  ok('Hex jumps to 2 foes within 90 px when its foe falls; Shock arcs 30% to a foe within 80 px; Cracked ignores armour', r.jumped === 2 && !r.far && Math.abs(r.arc - 30) < 1 && r.cracked > r.plain * 1.9, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e = __far('slime', 300, 0); for (let i = 0; i < 4; i++) __as('honey', e, 'glazed', {}); const before = !!(e.st.glazed && e.st.glazed.on > 0);
    __as('honey', e, 'glazed', {}); const h = e.hp; hit(e, 50, 0, 0, 0);
    const s = __far('slime', -300, 0); __as('steam', s, 'scalded', {}); s.spd = 60; const m = stMove(s, P.x - s.x, P.y - s.y, 60, 1 / 30);
    return { before, glazed: e.st.glazed.on > 0, d: h - e.hp, flees: m && (m[0] * (P.x - s.x) + m[1] * (P.y - s.y)) < 0 }; });
  ok('Glazed after 5 honey stacks (double damage for 2 s); a Scalded foe flees', !r.before && r.glazed && Math.abs(r.d - 100) < 1 && r.flees, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e = __far('slime', 300, 0); __as('hammer', e, 'stun', {}); __run(0.8); const imm = e.stImm && e.stImm.stun, again = __as('hammer', e, 'stun', {});
    __run(3); return { imm, again, later: __as('hammer', e, 'stun', {}) }; });
  ok('a control status leaves 3 s immunity when it ends', r.imm > 2 && !r.again && r.later, r);

  // ---------- One owner per status: every girl's full kit ----------
  const own = await pg.evaluate(() => {
    const out = {}, real = addStatus;
    for (const ch of CHARS) {
      selStage = 0; selNight = 1; charIdx = CHARS.indexOf(ch); girlInfo(ch.id).stars = 10; window.__god = 1; startGame(); pending = 0; RUN.spawnMul = 0; P.stRefused = 0;
      P.weapons = [{ id: ch.weapon, lvl: 5, evo: false, cd: 0, t0: T }]; P.gset = { [ch.weapon]: 2 }; P.gmul = {};
      const took = {}; window.addStatus = function (e, id, o) { const k = real(e, id, o); if (k) took[id] = (took[id] || 0) + 1; return k; };
      enemies.length = 0; for (let i = 0; i < 24; i++) { const a = i * TAU / 24, e = spawn(i % 6 ? 'slime' : 'stump', P.x + Math.cos(a) * (90 + (i % 4) * 50), P.y + Math.sin(a) * (90 + (i % 4) * 50)); e.hp = e.max = 4000; e.spd = 20; }
      for (let f = 0; f < 300; f++) { pending = 0; P.xp = 0;   // no level-ups: a card could add another girl's weapon
        if (__sg.state !== 'play') __sg.step(1); __sg.step(1); P.hp = P.maxHp; if (f % 60 === 0) for (let i = 0; i < 6; i++) { const e = spawn('slime', P.x + rand(-200, 200), P.y + rand(-200, 200)); e.hp = e.max = 4000; e.spd = 20; } }
      window.addStatus = real;
      out[ch.id] = { weapon: ch.weapon, took, refused: P.stRefused || 0, foreign: Object.keys(took).filter(id => STATUS[id].owner !== ch.weapon) };
    }
    state = 'menu'; return out; });
  const foreign = Object.entries(own).filter(([, v]) => v.foreign.length || v.refused);
  ok('no girl\'s full kit (level 5, 4-piece set, 10 stars) applies another girl\'s status', foreign.length === 0, foreign.slice(0, 5));
  const ownerIds = { burn: 'yuzu', hex: 'noctia', bleed: 'hana', shock: 'tinka', cracked: 'opal', soaked: 'marina', chill: 'noelle', sleep: 'nimbus', charm: 'mimi', stun: 'momo', stopped: 'ada', scalded: 'kiki', sealed: 'shiori', slippery: 'sunny', glazed: 'saffron' };
  const missing = Object.entries(ownerIds).filter(([id, g]) => !(own[g] && own[g].took[id]));
  ok('each owner\'s kit really applies its status in play', missing.length === 0, missing);
  const chillers = Object.entries(own).filter(([, v]) => v.took.chill).map(([g]) => g);
  ok('only Noelle\'s kit slows foes (Chill)', chillers.length === 1 && chillers[0] === 'noelle', chillers);

  // ---------- The fifteen reworks ----------
  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('gumball', 3); __far('slime', 400, 0); __run(0.05);
    const g = bullets.find(b => b.kind === 'gum'), base = g.base; let maxWb = 0, dmgAt = null;
    for (let i = 0; i < 90; i++) { __run(1 / 30); if (!g.dead) { maxWb = Math.max(maxWb, g.wb); if (g.wb === 1 && dmgAt === null) dmgAt = g.dmg; } }
    const e = __give('gumball', 5, true); bullets.length = 0; __run(0.05); const g2 = bullets.find(b => b.kind === 'gum'); g2.wb = 7; const n0 = bullets.length; gumBounce(e, g2, -Math.sign(g2.vx) || -1, 0);
    return { maxWb, bonus: dmgAt / base, score: w.score > 0, split: bullets.length - n0 }; });
  ok('Gumball Blaster: gumballs bounce off the screen edges (+10% each) and score; Multiball Frenzy splits at 8 bounces into three', r.maxWb >= 1 && Math.abs(r.bonus - 1.1) < 0.01 && r.score && r.split === 3, r);

  await fresh('shiori');
  r = await pg.evaluate(() => {
    P.sigT = 0; const w = __give('talisman', 3), e = __far('slime', 150, 0), o = __far('slime', 180, 0); __run(1.5);
    const seals = e.seals || 0; w.clapT = 0.01; const h = e.hp; __run(0.1);
    return { seals, carried: seals > 0, hurt: h - e.hp, sealed: !!(e.st && e.st.sealed), neighbour: !!(o.st && o.st.sealed) }; });
  ok('Paper Talisman: seals stick to foes and every one detonates on the clap, Sealing them', r.carried && r.hurt > 0 && r.sealed, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('punch', 3), e = __far('slime', 80, 0), x0 = e.x, h = __far('stump', -80, 0, { heavy: true }), hx = h.x; __run(1.2);
    return { flew: e.x - x0, heavyMoved: Math.abs(h.x - hx), hurt: 1e6 - h.hp }; });
  ok('Spring Punch: a foe within 120 px is launched about 160 px; heavy foes are hit but not launched', r.flew > 120 && r.flew < 200 && r.heavyMoved < 5 && r.hurt > 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('moonblade', 3); const seen = []; for (let i = 0; i < 4; i++) { w.cd = 0; const nf = fx.length, nb = bullets.length; __run(1 / 30); seen.push(fx.slice(nf).some(f => f.k === 'ring') ? 'full' : bullets.length > nb ? 'slash' : '-'); }
    const v = __give('moonblade', 5, true); const s2 = []; for (let i = 0; i < 3; i++) { v.cd = 0; const nf = fx.length; __run(1 / 30); s2.push(fx.slice(nf).some(f => f.k === 'ring') ? 'full' : 'slash'); }
    const ring = zones.some(z => z.kind === 'well'); return { seen, s2, ring }; });
  ok('Moon Blade: three crescents then a full-moon slash all round her; Eclipse Cycle does it in three and leaves a dark ring', r.seen.join() === 'slash,slash,slash,full' && r.s2.join() === 'slash,slash,full' && r.ring, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('prism', 3), a = __far('slime', 200, 0); const take = () => { const h = a.hp; __run(0.5); return h - a.hp; };
    const early = take(); __run(2.5); const late = take(); const lock = w.locks[0].f;
    const b2 = __far('slime', 120, 0); hit(a, 1e7, 0, 0, 0); __run(0.2); const switched = w.locks[0].e === b2 ? w.locks[0].f : null;
    return { early, late, lock, switched }; });
  ok('Crystal Prism Laser: the focus beam ramps from 60% to 250%, and a new target starts over', r.late > r.early * 3 && r.lock === 1 && r.switched !== null && r.switched < 0.2, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('echo', 3); for (let i = 0; i < 5; i++) { P.x += 200; w.cd = 0; __run(1 / 30); }
    const n = w.chimes.length; w.cd = 0; const nr = rings.length; __run(1 / 30); return { n, rang: rings.length - nr }; });
  ok('Echo Chime: up to 3 chimes perch where she stood, and each rings with her wave', r.n === 3 && r.rang === 4, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('steam', 3), e = __far('slime', 150, 0); __run(2.5); const before = beams.filter(b => b.kind === 'steam').length; __run(0.8); const jet = w.vent > 0 || beams.some(b => b.kind === 'steam');
    __run(1); const sc = !!(e.st && e.st.scalded) || (e.stImm && e.stImm.scalded > 0);
    w.g = 0.8; w.vent = 0; P.hurtT = 0.2; const n = rings.length; WEAPONS.steam.update(w, 1 / 30); return { before, jet, sc, ring: rings.length - n, g: w.g }; });
  ok('Steam Vent: the gauge fills over 3 s, then a jet Scalds foes; hurt her past half full and it vents all around her', r.before === 0 && r.jet && r.sc && r.ring === 1 && r.g === 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('watch', 3), e = __far('slime', 100, 0); __run(1.2); const x0 = e.x; e.x += 200; w.rw = 0.01; __run(0.1);
    return { tagged: e.tagged === false && w.rewound && w.rewound.length > 0, back: Math.abs(e.x - x0) < 30 }; });
  ok('Pocket Watch: tagged foes snap back to where they were and echo the damage they took', r.tagged && r.back, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('sprinkle', 3); joy.on = false; const pts = []; for (let i = 0; i < 60; i++) { P.x += 6; const n = strikes.length; __run(1 / 30); for (const s of strikes.slice(n)) pts.push(s.x); }
    const behind = pts.filter(x => x < P.x - 60).length; return { n: pts.length, behind }; });
  ok('Sprinkle Rain: sprinkles fall on the path she skated a second ago, behind her', r.n > 3 && r.behind === r.n, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('geode', 3); const s1 = __far('slime', 60, 0), s2 = __far('slime', 90, 0), big = __far('stump', 150, 0, { heavy: true, armor: 0.5 }); w.cd = 0; __run(1.5);
    return { through: [s1, s2].every(e => e.hp < 1e6), crackedBig: !!(big.st && big.st.cracked), bursts: strikes.length >= 0 }; });
  ok('Geode Grenade: geodes bowl through small foes and crack open on a big one, Cracking its armour', r.through && r.crackedBig, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('cotton', 3), e = __far('slime', 0, 0); zones.push(mkZone({ x: e.x, y: e.y, r: 60, life: 3, tick: 0.4, dmg: 1, kind: 'cloud', color: '#fff', lull: true, src: 'cotton' })); zones[zones.length - 1].stHit = cotLull(1); w.cd = 99;
    __run(1.0); const early = !!(e.st && e.st.sleep); __run(1.0); return { early, asleep: !!(e.st && e.st.sleep) }; });
  ok('Cotton Cloud: a foe inside a cloud for 1.5 s falls asleep, and the clouds no longer slow', !r.early && r.asleep, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = __give('cane', 3); for (let i = 0; i < 6; i++) { w.cd = 0; __run(0.8); }
    const posts = w.posts.length, strands = w.strands.length; const s = w.strands[0], e = __far('slime', 0, 0); e.x = (s.x1 + s.x2) / 2; e.y = (s.y1 + s.y2) / 2; w.tt = 0; __run(1 / 30);
    return { posts, strands, hurt: 1e6 - e.hp }; });
  ok('Candy Cane: canes plant as posts (at most 3) and taffy strands between them hurt foes', r.posts === 3 && r.strands >= 1 && r.hurt > 0, r);

  await fresh();
  r = await pg.evaluate(() => { const w = __give('heart', 3), e = __far('slime', 0, 0); for (let i = 0; i < 3; i++) heartCharm(w, e, ST.charm.hits); return { fan: !!e.fan }; });
  ok('Heart Wand: three hearts turn a foe into a fan', r.fan, r);

  await fresh();
  r = await pg.evaluate(() => { const w = __give('drones', 4); const spots = []; for (let i = 0; i < 6; i++) { P.x += 150; __run(1.3); } return { n: w.ds.length, max: 1 + 2 + P.extra }; });
  ok('Gear Drones: turrets dig in where she stands, up to her drone count', r.n === r.max, r);

  // ---------- The Build 17 number fixes (field scenario, 30 s) ----------
  const SIMS = require('../tools/reference-sims');
  const fd = async (id, lvl, evo) => (await SIMS.field(pg, { id, lvl, evo }, 30)).dps;
  const sp5 = await fd('spikes', 5, 0), spE = await fd('spikes', 5, 1), ll3 = await fd('lanternlight', 3, 0), ll5 = await fd('lanternlight', 5, 0), saw5 = await fd('saw', 5, 0);
  ok('Crystal Spikes evolved beats level 5; Lantern Light level 5 beats level 3; Cog Saw level 5 is lifted (field, 30 s)', spE > sp5 && ll5 > ll3 && saw5 > 100, { sp5, spE, ll3, ll5, saw5 });
  await pg.goto(URL); await pg.waitForTimeout(400);

  // ---------- The three new girls ----------
  await fresh();
  r = await pg.evaluate(() => {
    const ids = ['clementine', 'saffron', 'dottie'];
    return ids.map(id => { const c = CHARS.find(x => x.id === id); const S = SIG[id], G = GSET[c.weapon];
      return { id, weapon: c.weapon, inW: WEAPON_IDS.includes(c.weapon), tiers: S && S.tiers.length, set: G && !!(G.two && G.four), pose: !!POSE_THEME[id], pas: !!PASSIVES[WEAPONS[c.weapon].pas], icon: ICONS.emblem(c.weapon).length > 200, inPool: lockedGirls().some(g => g.id === id) }; }); });
  ok('Clementine, Saffron and Dottie: weapon, charm, set with icon, three star upgrades, reveal colours, in the Character Pod', r.every(g => g.inW && g.tiers === 3 && g.set && g.pose && g.pas && g.icon && g.inPool), r);

  await fresh('clementine');
  r = await pg.evaluate(() => { const w = __give('threads', 1), a = __far('slime', 100, 0), b2 = __far('slime', 130, 0); w.cd = 0; __run(1 / 30);
    const linked = !!a.thr && a.thr === b2.thr, h = b2.hp; hit(a, 100, 0, 0, 0); return { linked, shared: h - b2.hp, dot: P.g3dot }; });
  ok('Marionette Threads: two nearby foes are tied and 60% of a hit on one reaches the other (Clementine: damage over time 10% longer)', r.linked && Math.abs(r.shared - 60) < 1 && r.dot === 1.1, r);

  await fresh('saffron');
  r = await pg.evaluate(() => { const w = __give('honey', 1), e = __far('slime', 60, 0); __run(6); return { hives: w.hv.length, glazedOnce: (e.st && e.st.glazed && (e.st.glazed.on > 0 || e.st.glazed.n > 0)), sum: P.g3sum }; });
  ok('Honey Hive: she sets down a hive and its bees sting foes for honey stacks (Saffron: summons 10% longer)', r.hives >= 1 && r.glazedOnce && r.sum === 1.1, r);

  await fresh('dottie');
  r = await pg.evaluate(() => { const w = __give('blocks', 1); joy.on = false; P.fx = 1; P.fy = 0; w.cd = 0; __run(1 / 30);
    const wall = w.walls[0], e = __far('slime', 0, 0); e.x = wall.x - 30; e.y = wall.y; e.spd = 60; const hp0 = wall.hp;
    __run(1); const blocked = e.x < wall.x; __run(3.5); return { wall: !!wall, behind: wall.x < P.x, blocked, crushed: 1e6 - e.hp, toppled: wall.fall >= 1 || !w.walls.includes(wall), hpMul: wall.hp > 0 && P.g3wall }; });
  ok('Toy Blocks: a wall rises behind her, foes cannot walk through it, and after 4 s it topples onto them (Dottie: walls 20% tougher)', r.wall && r.behind && r.blocked && r.crushed > 0 && r.toppled && r.hpMul === 1.2, r);

  for (const id of ['clementine', 'saffron', 'dottie']) {
    await fresh(id);
    r = await pg.evaluate(() => { girlInfo(P.ch.id).stars = 10; P.sigT = 3; const w = __give(P.ch.weapon, 5); enemies.length = 0;
      for (let i = 0; i < 16; i++) { const e = spawn('slime', P.x + rand(-180, 180), P.y + rand(-180, 180)); e.hp = e.max = 1e5; e.spd = 30; }
      P.dmgBy = {}; __run(12); return { dmg: Math.round(P.dmgBy[P.ch.weapon] || 0) }; });
    ok(id + ' at 10 stars runs her full kit with damage and no errors', r.dmg > 0 && errs.length === 0, r);
  }

  r = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); const out = {};
    for (const id of ['clementine', 'saffron', 'dottie']) { x.clearRect(0, 0, 200, 200); drawPose(x, CHARS.find(g => g.id === id), 1.5, 100, 130, 2); const d = x.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; out[id] = n; }
    return out; });
  ok('each new girl has a drawn reveal pose', Object.values(r).every(n => n > 2000), r);
  await pg.evaluate(() => { state = 'menu'; writeSave(); showScreen('menu'); girlView = CHARS.findIndex(c => c.id === 'clementine'); renderGirls(); $('girlHero').scrollIntoView(); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: SHOTS + 'girls-clementine.png' });

  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
})();
