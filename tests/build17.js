// Build 17 checks: weapon identity pass. Sections are appended per task: engine (snag, lanes, single-target strikes),
// then saw, bell, comets, spikes, vines.
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish } = require('./seed');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || require('path').join(require('os').tmpdir(), 'mgs-b17/');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  const shot = name => pg.screenshot({ path: SHOTS + name + '.png' });
  let r;
  // A fresh run with no spawns, no weapons and her standing still; helpers live on window for the sections below.
  const fresh = () => pg.evaluate(() => {
    selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [];
    window.__far = (type, dx, dy) => { const e = spawn(type, P.x + dx, P.y + dy); e.hp = e.max = 1e6; e.spd = 0; return e; };
    window.__run = secs => { for (let i = 0; i < Math.round(secs * 30); i++) { pending = 0; if (__sg.state !== 'play') __sg.step(1); __sg.step(1); } };
  });
  await seedPastFirstWish(pg, URL);

  // ---------- Engine: snag, lanes, single-target strikes ----------
  await fresh();
  r = await pg.evaluate(() => {
    const n = __far('slime', 500, 0), h = __far('stump', 500, 100); h.heavy = true; const bo = __far('owl', 500, -100);
    const out = {}; snag(n); out.normal = n.root; snag(h); out.heavy = h.root; snag(bo); out.boss = bo.root;
    const el = __far('slime', 500, 200); el.elite = true; snag(el); out.elite = el.root; return out; });
  ok('snag holds a normal foe 0.45 s, heavy 0.25 s, boss 0.12 s', Math.abs(r.normal - 0.45) < 0.01 && Math.abs(r.heavy - 0.25) < 0.01 && Math.abs(r.boss - 0.12) < 0.01 && Math.abs(r.elite - 0.25) < 0.01, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e = __far('slime', 500, 0), out = { calls: [] };
    for (let i = 0; i < 4; i++) { out.calls.push(snag(e)); __run(0.45); }   // 0.45 s a time: 1.5 s is reached during the 4th snag
    out.rootAfter = e.root; out.imm = e.snagImm;
    __run(1.0); out.during = snag(e);   // about 1 s into the 2 s immunity
    __run(1.2); out.after = snag(e);    // past it
    return out; });
  ok('after 1.5 s snagged a foe is refused and immune for 2 s, then snaggable again', r.calls.slice(0, 3).every(Boolean) && r.calls[3] === false && r.rootAfter <= 0 && r.imm > 1 && r.during === false && r.after === true, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e = __far('slime', 500, 0); snag(e); __run(3);   // a lone snag long ago: the held-time count starts fresh
    const out = []; for (let i = 0; i < 3; i++) { out.push(snag(e)); __run(0.45); } return { out, sum: e.snagSum }; });
  ok('a foe not snagged for over 2 s starts its 1.5 s count again', r.out.every(Boolean) && r.sum <= 1.4, r);

  await fresh();
  r = await pg.evaluate(() => {
    const a = __far('slime', 200, 0), c = __far('slime', 100, 60), h0 = a.hp, c0 = c.hp;
    zones.push(mkZone({ x: P.x, y: P.y, r: 18, life: 2, tick: 0.2, dmg: 20, seg: { a: 0, len: 220 }, kind: 'lane', color: '#7be08a' }));
    __run(0.5); return { onLane: h0 - a.hp, beside: c0 - c.hp }; });
  ok('a lane hits foes along its line and not beside it', r.onLane > 0 && r.beside === 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    const a = __far('slime', 300, 0), c = __far('slime', 320, 0), a0 = a.hp, c0 = c.hp;
    zones.push(mkZone({ x: P.x, y: P.y, r: 18, life: 2, tick: 0.2, dmg: 20, seg: { a: 0, len: 400 }, snag: true, kind: 'lane', color: '#7be08a' }));
    __run(0.3); return { held: a.root > 0 || a.snagSum > 0, lost: a0 - a.hp > 0, root: a.root, sum: a.snagSum, vsSnagged: !!a.snagSum }; });
  ok('a snag lane snags foes instead of rooting them with a flat timer', r.held && r.lost && r.root <= 0.46, r);

  await fresh();
  r = await pg.evaluate(() => {
    const a = __far('slime', 300, 0), c = __far('slime', 320, 0), a0 = a.hp, c0 = c.hp;
    strikes.push({ x: a.x, y: a.y, t: 0.3, max: 0.3, r: 46, dmg: 20, color: '#ffffff', dead: false, target: a, single: true });
    __run(0.5); return { a: a0 - a.hp, c: c0 - c.hp }; });
  ok('a single-target strike hits only its target (no blast)', r.a > 0 && r.c === 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    const a = __far('slime', 300, 0), c = __far('slime', 320, 0), c0 = c.hp; let after = 0;
    strikes.push({ x: a.x, y: a.y, t: 0.3, max: 0.3, r: 46, dmg: 20, color: '#ffffff', dead: false, target: a, single: true, after: () => after++ });
    a.dead = true; a.hp = 0; enemies.splice(enemies.indexOf(a), 1);   // the marked foe is gone before it lands
    __run(0.5); return { c: c0 - c.hp, after }; });
  ok('a strike whose target died hits the nearest foe within 30 px, and still runs its after hook', r.c > 0 && r.after === 1, r);

  await fresh();
  r = await pg.evaluate(() => {
    const a = __far('slime', 300, 0), c = __far('slime', 420, 0), c0 = c.hp; let after = 0;
    strikes.push({ x: a.x, y: a.y, t: 0.3, max: 0.3, r: 46, dmg: 20, color: '#ffffff', dead: false, target: a, single: true, after: () => after++ });
    a.dead = true; a.hp = 0; enemies.splice(enemies.indexOf(a), 1);
    __run(0.5); return { c: c0 - c.hp, after }; });
  ok('a strike whose target died with no foe within 30 px hits nothing and does not error', r.c === 0 && r.after === 1, r);

  await fresh();
  r = await pg.evaluate(() => { zones.push(mkZone({ x: P.x + 100, y: P.y, r: 18, life: 1, tick: 0.2, dmg: 1, seg: { a: 0.5, len: 150 }, kind: 'lane', color: '#7be08a' }),
      mkZone({ x: P.x - 100, y: P.y, r: 30, life: 1, tick: 0.2, dmg: 1, kind: 'pillar', color: '#e6f6ff' }), mkZone({ x: P.x, y: P.y + 100, r: 80, life: 1, tick: 0.2, dmg: 1, pull: 4, kind: 'well', color: '#c8a0ff' }));
    __run(0.4); return zones.length; });
  await shot('engine-zones');
  ok('lane, pillar and well zones draw without error', r === 3);

  // ---------- Cog Saw: the hunter ----------
  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }];
    const a = __far('slime', 200, 0), c = __far('slime', 245, 0), a0 = a.hp, c0 = c.hp;
    let maxD = 0, endD = null, s0 = null, t = 0;
    for (let i = 0; i < 60; i++) { __run(1 / 30); t += 1 / 30; const s = s0 || (s0 = bullets.find(b => b.kind === 'saw' && !b.dead));
      if (s) { if (s.dead) break; const d = Math.hypot(s.x - P.x, s.y - P.y); maxD = Math.max(maxD, d); endD = d; } }
    return { seen: !!s0, maxD: Math.round(maxD), endD: Math.round(endD), back: !!s0 && s0.dead, secs: Math.round(t * 10) / 10, lost: a0 - a.hp, behind: c0 - c.hp }; });
  ok('the saw flies to the nearest foe, passes through it, and comes back', r.seen && r.maxD > 240 && r.endD < 30 && r.back && r.secs < 2 && r.lost > 0 && r.behind > 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }];
    let early = 0, errors = 0; try { __run(3); early = bullets.filter(b => b.kind === 'saw').length; } catch (e) { errors++; }
    __far('slime', 300, 0); let first = -1;
    for (let i = 0; i < 60 && first < 0; i++) { __run(1 / 30); if (bullets.some(b => b.kind === 'saw')) first = i / 30; }
    return { early, errors, first }; });
  ok('no foe in range: no saw is thrown and no error; one flies within 1.7 s of a foe arriving', r.early === 0 && r.errors === 0 && r.first >= 0 && r.first < 1.7, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 5, evo: true, cd: 0, t0: T }]; P.extra = 0;
    const f = [0, 1, 2, 3].map(i => __far('slime', 140 + i * 80, 0)), h0 = f.map(e => e.hp);
    __run(0.6); const slots = P.weapons[0].live.filter(Boolean).length;
    return { slots, firstThrow: f.map((e, i) => h0[i] - e.hp > 0) }; });
  ok('evolved saws chain to more foes before returning (3 saws, 4 foes in a line hit by the first throw)', r.slots === 3 && r.firstThrow.filter(Boolean).length >= 3, r);

  await fresh();
  r = await pg.evaluate(() => {
    const out = {}; for (const [k, L, evo] of [['l1', 1, 0], ['l3', 3, 0], ['l5', 5, 0], ['evo', 5, 1]]) {
      P.weapons = [{ id: 'saw', lvl: L, evo: !!evo, cd: 0, t0: T }]; bullets.length = 0; enemies.length = 0;
      __far('slime', 200, 0); __run(0.2); out[k] = P.weapons[0].live.filter(Boolean).length; }
    return out; });
  ok('saws: 1 at level 1, 2 at level 3, 3 at level 5 and 3 evolved', r.l1 === 1 && r.l3 === 2 && r.l5 === 3 && r.evo === 3, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }]; __far('slime', 200, 0); bullets.length = 580;
    for (let i = 0; i < 580; i++) bullets[i] = { x: 9e5, y: 9e5, vx: 0, vy: 0, r: 1, dmg: 0, life: 99, kind: 'dot', hit: new Set(), dead: false, pierce: 0, bounce: 0 };
    bullets.length = 600; for (let i = 580; i < 600; i++) bullets[i] = { x: 9e5, y: 9e5, vx: 0, vy: 0, r: 1, dmg: 0, life: 99, kind: 'dot', hit: new Set(), dead: false, pierce: 0, bounce: 0 };
    __run(1); return bullets.filter(b => b.kind === 'saw').length; });
  ok('caps: with 600 shots out no new saw is created and nothing errors', r === 0, r);

  // Shot clearing, same limits as before: heading at her, once per saw per 0.5 s, mines/big orbs/lasers immune.
  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 5, evo: true, cd: 0, t0: T }]; P.extra = 0;
    __far('slime', 300, 0);   // the saws hunt this foe along the +x lane, passing through the shots parked on it
    const mk = (x, o) => { const b = Object.assign({ x: P.x + x, y: P.y, vx: -1, vy: 0, r: 8, dmg: 1, life: 99, color: '#ffffff', dead: false }, o); ebullets.push(b); return b; };
    const shots = [], mines = [], orbs = [], away = [];
    for (let i = 0; i < 12; i++) shots.push(mk(60 + i * 18, {}));
    for (let i = 0; i < 4; i++) { mines.push(mk(70 + i * 40, { drag: 2.6, vx: 0 })); orbs.push(mk(80 + i * 40, { r: 15, split: 99 })); }
    for (let i = 0; i < 4; i++) away.push(mk(65 + i * 40, { vx: 50 }));
    const t0 = T; let at05 = 0;
    for (let i = 0; i < 90; i++) { pending = 0; if (__sg.state !== 'play') __sg.step(1); __sg.step(1); if (i === 8) at05 = shots.filter(s => s.dead).length; }
    return { shots: shots.filter(s => s.dead).length, at05, mines: mines.filter(s => s.dead).length, orbs: orbs.filter(s => s.dead).length, away: away.filter(s => s.dead).length, cleared: RUN.cleared || 0 }; });
  ok('evolved saws clear shots heading at her, at most one per saw per 0.5 s; mines, big orbs and shots flying away are immune', r.shots >= 3 && r.at05 <= 3 && r.mines === 0 && r.orbs === 0 && r.away === 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    const run = gset => { P.gset = gset; P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }]; bullets.length = 0; ebullets.length = 0; enemies.length = 0; RUN.cleared = 0;
      __far('slime', 300, 0); const sh = []; for (let i = 0; i < 6; i++) { const b = { x: P.x + 60 + i * 30, y: P.y, vx: -1, vy: 0, r: 8, dmg: 1, life: 99, color: '#ffffff', dead: false }; ebullets.push(b); sh.push(b); }
      __run(3); return sh.filter(s => s.dead).length; };
    return { none: run({}), set: run({ saw: 1 }) }; });
  ok('base saw pops shots only with the Buzzsaw 2-piece', r.none === 0 && r.set >= 1, r);

  await fresh();
  r = await pg.evaluate(() => {
    const chain = (gset) => { P.gset = gset; P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }]; bullets.length = 0; enemies.length = 0;
      const f = [0, 1, 2].map(i => __far('slime', 150 + i * 90, i * 60)); const h0 = f.map(e => e.hp); __run(0.9); return f.filter((e, i) => e.hp < h0[i]).length; };
    return { none: chain({}), set: chain({ saw: 1 }) }; });
  ok('Buzzsaw 2-piece: the base saw chains on to one more foe', r.set > r.none, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }]; P.extra = 0;   // one saw, so its single leg can be counted
    const f = []; for (let i = 0; i < 8; i++) f.push(__far('slime', 60 + i * 28, 0)); const h0 = f.map(e => e.hp);
    let s0 = null, most = 0, hurt = 0, done = false;
    for (let i = 0; i < 90 && !done; i++) { __run(1 / 30); s0 = s0 || bullets.find(b => b.kind === 'saw'); if (s0) { if (s0.st === 'back') done = true; hurt = f.filter((e, k) => e.hp < h0[k]).length; } }
    return { outward: most, hurt, done }; });
  ok('leg cap: a line of 8 foes, a saw: at most 4 foes hit on the outward leg', r.done && r.hurt >= 3 && r.hurt <= 4, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }]; P.extra = 0;
    const f = []; for (let i = 0; i < 8; i++) { const e = __far('slime', 60 + i * 28, 0); e.hp = e.max = 1e6; f.push(e); }
    const x0 = f.map(e => e.x); let s0 = null, maxPend = 0, done = false;
    for (let i = 0; i < 90 && !done; i++) { __run(1 / 30); s0 = s0 || bullets.find(b => b.kind === 'saw'); if (s0 && s0.st === 'back') done = true; }
    const moved = f.map((e, i) => Math.abs(e.x - x0[i]) > 3 || Math.abs(e.y) > 3);
    return { moved: moved.filter(Boolean).length, hurt: f.filter(e => e.hp < 1e6).length, boomer: !!(s0 && s0.boomer) }; });
  ok('leg cap: foes beyond the cap are not hit or knocked back, and the saw has no generic boomer turn', r.hurt === 4 && r.moved <= 4 && !r.boomer, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 5, evo: true, cd: 0, t0: T }]; P.extra = 0; P.projSpd = 0.5;   // slow saws: a long outward flight
    const f = []; for (let i = 0; i < 4; i++) f.push(__far('slime', 100 + i * 150, (i % 2) * 120)); let longest = 0, slow = false, cur = 0;
    for (let i = 0; i < 150; i++) { __run(1 / 30); const b = P.weapons[0].live[0]; if (b && !b.dead) { if (b.st === 'out') { cur += 1 / 30; longest = Math.max(longest, cur); } if (b.st === 'slow') slow = true; } }
    return { longest: Math.round(longest * 10) / 10, slow }; });
  ok('a long evolved chain is not cut short by the generic boomer turn (outward flight past 2 s still reaches the slow phase)', r.longest > 2 && r.slow, r);

  await fresh();
  r = await pg.evaluate(() => {
    const radius = ch => { selStage = 0; selNight = 1; charIdx = CHARS.findIndex(c => c.id === ch); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }];
      const e = spawn('slime', P.x + 200, P.y); e.hp = e.max = 1e6; e.spd = 0; buildGrid(); WEAPONS.saw.update(P.weapons[0], 0.01); const r = bullets.find(b => b.kind === 'saw').r; state = 'menu'; return r; };
    return { rivet: radius('rivet'), stella: radius('stella') }; });
  ok('Rivet: her saw bullet is 10% bigger than Stella\'s', Math.abs(r.rivet / r.stella - 1.1) < 0.015, r);

  // ---------- Star Bell: the rhythm ----------
  // Records every fx entry as it appears: { n: beat number, wave, t: seconds since the start }.
  const recBell = `window.__rec = secs => { const seen = new Set(), out = [], t0 = T; for (let i = 0; i < Math.round(secs * 30); i++) { __run(1 / 30); for (const f of fx) if (f.k === 'arc' && !seen.has(f)) { seen.add(f); out.push({ n: f.n, wave: !!f.wave, t: T - t0 }); } } return out; };`;
  await fresh();
  await pg.evaluate(recBell);
  r = await pg.evaluate(() => { P.weapons = [{ id: 'bell', lvl: 1, cd: 0, t0: T }]; P.fx = 1; P.fy = 0; return __rec(3.0); });
  const gaps = r.slice(1).map((b, i) => Math.round((b.t - r[i].t) * 100) / 100);
  ok('beats come in order: arc, arc, wave, then a 1.0 s rest', r.length >= 5 && r.slice(0, 5).map(b => b.n).join() === '1,2,3,1,2' && !r[0].wave && !r[1].wave && r[2].wave
    && Math.abs(gaps[0] - 0.55) < 0.1 && Math.abs(gaps[1] - 0.55) < 0.1 && Math.abs(gaps[2] - 1.0) < 0.1, { r, gaps });

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'bell', lvl: 1, cd: 0, t0: T }]; P.fx = 0; P.fy = 1;
    const front = __far('slime', 0, 60), back = __far('slime', 0, -60), f0 = front.hp, b0 = back.hp, fy0 = front.y, by0 = back.y;
    __run(0.2); return { frontHurt: f0 - front.hp, backHurt: b0 - back.hp, frontPush: front.y - fy0, backMoved: Math.abs(back.y - by0) }; });
  ok('arcs face her movement: the foe ahead is hurt and pushed, the one behind is untouched', r.frontHurt > 0 && r.frontPush > 0 && r.backHurt === 0 && r.backMoved < 1, r);

  await fresh();
  r = await pg.evaluate(() => {
    startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'bell', lvl: 1, cd: 0, t0: T }]; P.fx = 0; P.fy = 0;
    const a = __far('slime', 60, 0), c = __far('slime', 0, 70); __run(3);
    return { nan: enemies.some(e => Number.isNaN(e.x) || Number.isNaN(e.y)), bullets: bullets.some(b => Number.isNaN(b.x) || Number.isNaN(b.vx)), fx: fx.some(f => f.a !== undefined && Number.isNaN(f.a)), hurt: (1e6 - a.hp) + (1e6 - c.hp) }; });
  ok('standing still from the start: no NaN anywhere, and she still strikes (facing falls back to 0)', !r.nan && !r.bullets && !r.fx && r.hurt > 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'bell', lvl: 1, cd: 0, t0: T, beat: 2 }]; P.fx = 1; P.fy = 0;   // the very next beat is the wave
    const f = [180, 240, 300].map(x => __far('slime', x, 0)); __run(1.2); return f.map(e => 1e6 - e.hp); });
  ok('the wave pierces: three foes in a line ahead are all hurt by one wave', r.every(d => d > 0), r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'bell', lvl: 5, evo: true, cd: 0, t0: T, beat: 3 }]; P.fx = 1; P.fy = 0; P.hp = P.maxHp - 10; const h0 = P.hp;
    __run(1 / 30); const w = bullets.filter(b => b.kind === 'wave'); const angs = w.map(b => Math.round(Math.atan2(b.vy, b.vx) * 100) / 100).sort((a, b) => a - b);
    return { waves: w.length, angs, healed: P.hp - h0 }; });
  ok('Grand Carillon: beat 4 sends three waves (front and both sides) and heals', r.waves === 3 && r.angs.some(a => Math.abs(a) < 0.05) && r.angs.some(a => a > 1.4) && r.angs.some(a => a < -1.4) && r.healed > 0.5, r);

  await fresh();
  r = await pg.evaluate(() => {
    const e0 = charIdx; charIdx = CHARS.findIndex(c => c.id === 'noelle'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'bell', lvl: 1, cd: 99, t0: T }];
    P.sigT = 3; const near = spawn('slime', P.x, P.y + 250), far = spawn('slime', P.x, P.y + 330); for (const e of [near, far]) { e.hp = e.max = 1e6; e.spd = 0; }
    __run(5.2); return { near: 1e6 - near.hp, far: 1e6 - far.hp, nearSlow: near.slow, farSlow: far.slow || 0 }; });
  ok('Midnight Carol stays inside 300 px: the foe at 250 px is hurt, the one at 330 px is not touched (330 px, still on screen)', r.near > 20 && r.far === 0 && r.nearSlow > 0 && r.farSlow <= 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    charIdx = CHARS.findIndex(c => c.id === 'noelle'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'bell', lvl: 1, cd: 0, t0: T, beat: 2 }]; P.sigT = 1; P.fx = 1; P.fy = 0;
    const n = () => bullets.filter(b => b.kind === 'wave').length; __run(1 / 30); const first = n(); __run(0.1); const mid = n(); __run(0.15); return { first, mid, after: n() }; });
  ok('Noelle 5 stars: the beat-3 wave rings a second wave 0.2 s later', r.first === 1 && r.mid === 1 && r.after === 2, r);

  await fresh();
  r = await pg.evaluate(() => {
    const notes = tier => { P.gset = { bell: tier }; P.weapons = [{ id: 'bell', lvl: 1, cd: 0, t0: T }]; bullets.length = 0; fx.length = 0; P.fx = 1; P.fy = 0; let max = 0, atBeat = [];
      for (let i = 0; i < 70; i++) { __run(1 / 30); const k = bullets.filter(b => b.kind === 'note').length; atBeat.push(k); max = Math.max(max, k); } return { max, first: atBeat.findIndex(k => k > 0) }; };
    return { none: notes(0), two: notes(1) }; });
  ok('Carillon 2-piece: notes come with the wave (beat 3, about 1.1 s in), not on the first beats', r.none.max === 0 && r.two.max >= 6 && r.two.first > 25, r);

  // ---------- Wishing Comets: the heavy single hit ----------
  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'comets', lvl: 1, cd: 0, t0: T }];
    const a = __far('slime', 150, 0), c = __far('slime', 175, 0); c.hp = c.max = 2e6;   // c is tougher and marked
    __run(0.1); const marked = strikes.length && strikes[0].target === c; let n = 0; while (strikes.length && n++ < 60) __run(1 / 30);   // stop on the frame it lands: before the crater's first tick
    return { marked, aHurt: 1e6 - a.hp, cHurt: 2e6 - c.hp }; });
  ok('a comet hits only its marked foe (the neighbour 25 px away is untouched by the impact)', r.marked && r.cHurt > 40 && r.aHurt < 10, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'comets', lvl: 1, cd: 0, t0: T }];
    const t = __far('slime', 200, 0); t.hp = t.max = 2e6;
    const n = __far('slime', 250, 0), h = __far('stump', 200, 50), bo = __far('owl', 200, -50); h.heavy = true; bo.boss = true; bo.hp = bo.max = 1e6;
    __run(0.65); const p0 = [n, h, bo].map(e => ({ x: e.x, y: e.y })); const d = e => Math.hypot(e.x - t.x, e.y - t.y);
    const d0 = [d(n), d(h), d(bo)]; __run(1);
    return { normal: d0[0] - d(n), heavy: Math.hypot(h.x - p0[1].x, h.y - p0[1].y), boss: Math.hypot(bo.x - p0[2].x, bo.y - p0[2].y), wells: zones.filter(z => z.kind === 'well').length }; });
  ok('the crater pulls a normal foe in; a heavy foe and a boss are not moved', r.wells >= 1 && r.normal > 3 && r.heavy < 1 && r.boss < 1, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'comets', lvl: 3, cd: 0, t0: T }];   // 2 comets
    const f = []; for (let i = 0; i < 6; i++) { const e = __far('slime', 100 + i * 40, (i % 2) * 60); e.hp = e.max = 1e6 - i * 1000; f.push(e); }
    const far = __far('slime', 5000, 0); far.hp = far.max = 9e6;   // tougher but far off screen
    __run(0.1); return { n: strikes.length, ids: strikes.map(s => f.indexOf(s.target)).sort(), farPicked: strikes.some(s => s.target === far) }; });
  ok('comets mark the toughest foes in view, each a different one, and ignore foes off screen', r.n === 2 && r.ids.join() === '0,1' && !r.farPicked, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'comets', lvl: 1, cd: 99, t0: T }]; const w = P.weapons[0]; w.evo = true;
    const run = (x, y) => { strikes.push({ x, y, t: 0.05, max: 0.05, r: 20, dmg: 1, color: '#ffffff', dead: false, single: true, target: null, after: s => cometWell(s, w) }); __run(0.2); };
    run(P.x + 200, P.y); const one = zones.filter(z => z.kind === 'well' && !z.dead); const r0 = one[0].r;
    run(P.x + 230, P.y); const two = zones.filter(z => z.kind === 'well' && !z.dead);
    return { before: one.length, after: two.length, r0, r1: two[0].r, pull0: 70, pull1: two[0].pull }; });
  ok('Wishing Star: two landings 30 px apart merge into one well, radius x1.2, pull x1.3', r.before === 1 && r.after === 1 && Math.abs(r.r1 / r.r0 - 1.2) < 0.02 && Math.abs(r.pull1 / r.pull0 - 1.3) < 0.02, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'comets', lvl: 5, evo: true, cd: 0, t0: T }]; let made = 0, maxAir = 0; const seen = new Set();
    const f = []; for (let i = 0; i < 40; i++) f.push(__far('slime', -300 + (i % 8) * 85, -200 + ((i / 8) | 0) * 90));
    for (let i = 0; i < 300; i++) { __run(1 / 30); for (const s of strikes) if (!seen.has(s)) { seen.add(s); made++; } maxAir = Math.max(maxAir, strikes.length); }
    return { made, maxAir, cap: 10 * (1 / 1.2) * 3 + 2 }; });
  ok('no screen-wide rain: 40 foes, 10 s evolved makes at most 10 / 1.2 x 3 comets, and never more than 3 in the air', r.made <= r.cap && r.maxAir <= 3 && r.made > 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'comets', lvl: 1, cd: 0, t0: T }]; const t = __far('slime', 150, 0); const bystander = __far('slime', 160, 10);
    __run(0.1); const s = strikes[0]; t.dead = true; enemies.splice(enemies.indexOf(t), 1);   // the marked foe dies mid-fall
    let err = null; try { __run(0.7); } catch (e) { err = e.message; }
    return { err, wellsExist: zones.some(z => z.kind === 'well'), hurt: 1e6 - bystander.hp }; });
  ok('a marked foe that dies mid-fall: the comet lands on the spot, hits a foe within 30 px, no error', !r.err && r.hurt > 40, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'comets', lvl: 1, cd: 0, t0: T }]; P.gset = { comets: 2 };
    strikes.push({ x: P.x + 200, y: P.y, t: 0.05, max: 0.05, r: 20, dmg: 1, color: '#ffffff', dead: false, single: true, after: s => cometWell(s, P.weapons[0]) }); __run(0.2);
    const z = zones.find(z => z.kind === 'well'); return { pull: z.pull, life: z.max, r: z.r }; });
  ok('Wishing Well 4-piece: pull x1.5 and life x1.5', Math.abs(r.pull - 60) < 0.5 && Math.abs(r.life - 2.25) < 0.1, r);

  await fresh();
  r = await pg.evaluate(() => {
    const lumi = tiers => { charIdx = CHARS.findIndex(c => c.id === 'lumi'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'comets', lvl: 1, cd: 0, t0: T }]; P.sigT = tiers;
      const t = spawn('slime', P.x + 150, P.y); t.hp = t.max = 2e6; t.spd = 0; const near = [0, 1, 2, 3].map(i => { const e = spawn('slime', P.x + 150 + 40 + i * 12, P.y + 20 * i); e.hp = e.max = 1e6; e.spd = 0; return e; });
      const far = spawn('slime', P.x + 150, P.y + 220); far.hp = far.max = 1e6; far.spd = 0;
      let maxZ = 0, subStrikes = 0, credited = 0; const seen = new Set(); for (let i = 0; i < 30; i++) { pending = 0; __sg.step(1); maxZ = Math.max(maxZ, zones.filter(z => z.kind === 'stardust').length); for (const s of strikes) if (s.sub && s.single && !seen.has(s)) { seen.add(s); subStrikes++; if (s.src === 'comets') credited++; } }
      const out = { stardust: maxZ, subStrikes, credited, dmgBy: P.dmgBy.comets || 0, farHit: far.hp < 1e6, nearHit: near.filter(e => e.hp < 1e6).length }; state = 'menu'; return out; };
    return { s0: lumi(0), s1: lumi(1), s2: lumi(2) }; });
  ok('Lumi 5 stars: a stardust trail along the fall; 7 stars: three small single-target comets on foes within 120 px (not the far one)',
    r.s0.stardust === 0 && r.s1.stardust >= 3 && r.s0.subStrikes === 0 && r.s2.subStrikes === 3 && r.s2.credited === 3 && r.s2.dmgBy > r.s1.dmgBy && !r.s2.farHit, r);

  // ---------- Crystal Spikes: pillars that shatter ----------
  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'spikes', lvl: 1, cd: 0, t0: T }];
    const e = __far('slime', 150, 0); __run(1 / 30); const rose = zones.filter(z => z.kind === 'pillar').length, h0 = 1e6 - e.hp;
    __run(0.5); const mid = { dmg: 1e6 - e.hp, shards: bullets.filter(b => b.kind === 'shard').length };
    let n = 0, shards = -1; while (zones.some(z => z.kind === 'pillar') && n++ < 60) __run(1 / 30); shards = bullets.filter(b => b.kind === 'shard').length;
    const b0 = bullets.find(b => b.kind === 'shard');
    return { rose, h0, mid, shards, pierce: b0 && b0.pierce, r: b0 && b0.r, frames: n }; });
  ok('a pillar rises, hits once, and shatters into 5 shards after 1 s', r.rose === 1 && r.h0 > 5 && r.mid.dmg === r.h0 && r.mid.shards === 0 && r.shards === 5 && r.frames >= 12 && r.frames <= 22, r);
  ok('shards pierce (pierce 99, radius 5)', r.pierce >= 99 && r.r === 5, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'spikes', lvl: 1, cd: 99, t0: T }];
    const a = __far('slime', 70, 0), b = __far('slime', 110, 0), c = __far('slime', 150, 0);
    const rn = Math.random; Math.random = () => 0; const z = spikePillar(P.x, P.y, P.weapons[0], {}); z.life = z.max = 0.05; __run(0.1); Math.random = rn; __run(0.5);   // the pillar under her feet shatters at once
    return { hurt: [a, b, c].map(e => 1e6 - e.hp), n: zones.filter(z => z.kind === 'pillar').length }; });
  ok('shards pass through several foes in a line', r.hurt.every(d => d > 3), r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'spikes', lvl: 5, evo: true, cd: 99, t0: T }]; const w = P.weapons[0];
    const A = spikePillar(P.x + 200, P.y, w, { chain: true }), B = spikePillar(P.x + 260, P.y, w, { chain: true });
    const rn = Math.random; Math.random = () => 0; let ends = 0; const o = B.onEnd; B.onEnd = z => { ends++; o(z); }; A.life = A.max = 0.05; let t = 0, endedAt = -1;
    for (let i = 0; i < 12; i++) { __run(1 / 30); t += 1 / 30; if (B.dead && endedAt < 0) endedAt = t; }
    Math.random = rn; return { endedAt, ends, left: B.life }; });
  ok('Diamond Garden chains: a shard shatters a neighbouring pillar early, once', r.endedAt > 0 && r.endedAt < 0.5 && r.ends === 1, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'spikes', lvl: 5, evo: true, cd: 0, t0: T }]; __far('slime', 150, 0); const seen = new Set();
    __run(1 / 30); const zs = zones.filter(z => z.kind === 'pillar'); const d = [];
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) d.push(Math.round(Math.hypot(zs[i].x - zs[j].x, zs[i].y - zs[j].y)));
    return { n: zs.length, d }; });
  ok('Diamond Garden: pillars rise in clusters of three, 60 px apart', r.n === 3 && r.d.every(x => Math.abs(x - 60) <= 2), r);

  await fresh();
  r = await pg.evaluate(() => {
    const cnt = secs => { P.weapons = [{ id: 'spikes', lvl: 1, cd: 0, t0: T }]; zones.length = 0; const seen = new Set(); let n = 0; __far('slime', 150, 0);
      for (let i = 0; i < secs * 30; i++) { __run(1 / 30); for (const z of zones) if (z.kind === 'pillar' && !seen.has(z)) { seen.add(z); n++; } } return n; };
    const base = cnt(4); P.weapons = [{ id: 'spikes', lvl: 5, evo: true, cd: 0, t0: T }]; zones.length = 0; for (const b of enemies.splice(0)) { }
    const f = []; for (let i = 0; i < 30; i++) f.push(__far('slime', -300 + (i % 6) * 90, -200 + ((i / 6) | 0) * 90));
    __run(3); return { base, evoHit: f.filter(e => e.hp < 1e6).length, total: f.length }; });
  ok('base spikes cast about every 2 s (2 pillars in 4 s at level 1); the evolution does not hit every foe on screen', r.base >= 2 && r.base <= 3 && r.evoHit < r.total, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.gset = { spikes: 1 }; P.weapons = [{ id: 'spikes', lvl: 1, cd: 0, t0: T }];
    const e = __far('slime', 300, 0); e.spd = 60; __run(1 / 30); const z = zones.find(z => z.kind === 'pillar');
    return { dx: z.x - e.x, ex: e.x - P.x, dy: z.y - e.y }; });
  ok('Geode Heart 2-piece: the pillar rises about 40 px ahead of the foe, along its way to her', r.dx < -30 && r.dx > -50 && Math.abs(r.dy) < 5, r);

  await fresh();
  r = await pg.evaluate(() => {
    const shards = tier => { P.gset = { spikes: tier }; P.weapons = [{ id: 'spikes', lvl: 1, cd: 99, t0: T }]; bullets.length = 0; zones.length = 0; const w = P.weapons[0];
      const z = spikePillar(P.x + 400, P.y, w, {}); z.life = z.max = 0.02; __run(0.1); const first = bullets.filter(b => b.kind === 'shard'); const pierce = first[0].pierce, n0 = first.length;
      let max = n0; for (let i = 0; i < 12; i++) { __run(1 / 30); max = Math.max(max, bullets.filter(b => b.kind === 'shard').length); } return { n0, pierce, max, d0: first[0].dmg }; };
    return { t0: shards(0), t2: shards(2) }; });
  ok('Geode Heart 4-piece: shards hit harder (x1.65) and each splits once into 2 at half damage after 90 px', Math.abs(r.t2.d0 / r.t0.d0 - 1.65) < 0.02 && r.t0.max === 5 && r.t2.max === 15, r);

  await fresh();
  r = await pg.evaluate(() => {
    charIdx = CHARS.findIndex(c => c.id === 'quinn'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'spikes', lvl: 1, cd: 99, t0: T }]; P.sigT = 3;
    const n = spawn('slime', P.x + 60, P.y), h = spawn('stump', P.x, P.y + 60), bo = spawn('owl', P.x - 60, P.y);
    for (const e of [n, h, bo]) { e.hp = e.max = 1e6; e.spd = 0; } h.heavy = true; bo.boss = true; const mx = { n: 0, h: 0, bo: 0 }, imm = { n: 0 };
    let flower = 0, placed = false; for (let i = 0; i < 240; i++) { pending = 0; __sg.step(1);
      if (!placed) { const sz = zones.filter(z => z.snag && !z.dead); if (sz.length >= 6) { placed = true; [n, h, bo].forEach((e, k) => { e.x = sz[k].x; e.y = sz[k].y; }); } } mx.n = Math.max(mx.n, n.root || 0); mx.h = Math.max(mx.h, h.root || 0); mx.bo = Math.max(mx.bo, bo.root || 0); imm.n = Math.max(imm.n, n.snagImm || 0); flower = Math.max(flower, zones.filter(z => z.kind === 'pillar').length); }
    const out = { mx, imm: imm.n, flower }; state = 'menu'; return out; });
  ok('Quinn 10 stars: six pillars in a flower snag foes by the snag rule (normal 0.45, heavy 0.25, boss 0.12)', r.flower >= 6 && r.mx.n > 0.3 && r.mx.n <= 0.46 && r.mx.h > 0.1 && r.mx.h <= 0.26 && r.mx.bo > 0 && r.mx.bo <= 0.13, r);

  await fresh();
  r = await pg.evaluate(() => {
    charIdx = CHARS.findIndex(c => c.id === 'quinn'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'spikes', lvl: 1, cd: 0, t0: T }]; const w = P.weapons[0];
    P.sigT = 1; __run(1 / 30);
    const gem = bullets.filter(b => b.kind === 'shard').length; P.sigT = 2; w.cd = 99; w.hrT = 0.01; zones.length = 0; __run(0.1); const row = zones.filter(z => z.kind === 'pillar').length;
    state = 'menu'; return { gem, row }; });
  ok('Quinn 7 stars: a row of four pillars in front of her; 5 stars: three shards as a pillar rises', r.row === 4 && r.gem >= 3, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'spikes', lvl: 5, evo: true, cd: 0, t0: T }]; __far('slime', 150, 0);
    while (zones.length < 150) zones.push({ x: 99999, y: 99999, r: 1, life: 99, max: 99, tick: 99, tt: 99, dmg: 0, kind: 'cloud', dead: false });
    __run(0.3); const pillars = zones.filter(z => z.kind === 'pillar').length, z0 = zones.length;
    zones.length = 0; const w = P.weapons[0]; const p = spikePillar(P.x + 150, P.y, w, {}); p.life = p.max = 0.02;
    while (bullets.length < 600) bullets.push({ x: 99999, y: 99999, vx: 0, vy: 0, r: 1, life: 99, dead: false, hit: new Set(), kind: 'dot', pierce: 0, dmg: 0, knock: 0, bounce: 0, ex: 0, curl: 0, trail: 0, tt: 0, color: '#fff', src: null });
    const nb = bullets.length; __run(0.2); return { pillars, z0, grew: bullets.length - nb }; });
  ok('caps respected: no new pillar with 150 zones, no new shard with 600 bullets', r.pillars === 0 && r.z0 === 150 && r.grew <= 0, r);

  // ---------- Thorn Vines: bramble lanes ----------
  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'vines', lvl: 1, cd: 0, t0: T }];
    const on = __far('slime', 150, 0), off = __far('slime', 150, 120); __run(1 / 30);
    const z = zones.find(z => z.kind === 'lane'); const out = { has: !!z };
    if (z) { out.len = Math.round(z.seg.len); out.sx = Math.round(z.x - P.x); out.r = Math.round(z.r); out.life = Math.round(z.life * 10) / 10; out.snag = z.snag; }
    P.weapons[0].cd = 99; let held = 0; for (let i = 0; i < 40; i++) { __run(1 / 30); if (on.root > 0) held++; }
    out.held = held; out.onHit = on.hp < 1e6; out.offHit = off.hp < 1e6; out.offHeld = off.root > 0; return out; });
  ok('a lane damages and snags foes along it (220 px plus 10% a level, 20 px in front, 3 s) and leaves foes beside it alone', r.has && r.snag === true && r.len === 242 && r.sx === 20 && r.r === 18 && r.life === 3 && r.held > 0 && r.onHit && !r.offHit && !r.offHeld, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'vines', lvl: 1, cd: 0, t0: T }];
    const bo = __far('owl', 150, 0), nm = __far('slime', 100, 0); bo.boss = true;
    const run = { bo: 0, nm: 0 }, best = { bo: 0, nm: 0 }, mx = { bo: 0, nm: 0 };
    for (let i = 0; i < 180; i++) { __run(1 / 30);
      for (const [k, e] of [['bo', bo], ['nm', nm]]) { if (e.root > 0) { run[k] += 1 / 30; best[k] = Math.max(best[k], run[k]); mx[k] = Math.max(mx[k], e.root); } else run[k] = 0; } }
    return { best, mx, boHp: bo.hp < 1e6 }; });
  ok('a boss on a lane is held at most 0.12 s per snag and never more than 1.5 s at a stretch (a normal foe too)', r.mx.bo > 0 && r.mx.bo <= 0.13 && r.best.bo <= 1.5 && r.mx.nm > 0.3 && r.mx.nm <= 0.46 && r.best.nm > 0 && r.best.nm <= 1.5 && r.boHp, r);

  await fresh();
  r = await pg.evaluate(() => {
    const w = { id: 'vines', lvl: 5, evo: true, cd: 0, t0: T }; P.weapons = [w]; __far('slime', 250, 0); __run(1 / 30);
    const lanes1 = zones.filter(z => z.kind === 'lane'), len = Math.round(lanes1[0].seg.len), rr = Math.round(lanes1[0].r), b1 = zones.filter(z => z.bloom).length;
    w.cd = 99; P.x += 150; P.y += 130; enemies.length = 0; __far('slime', 0, -250); w.cd = 0; __run(1 / 30); w.cd = 99;
    const bloom = zones.find(z => z.bloom); const out = { n: lanes1.length, len, rr, b1, bloom: !!bloom };
    window.__god = 0; if (bloom) { P.hp = P.maxHp - 10; __far('slime', bloom.x - P.x, bloom.y - P.y); __run(1); out.healed = Math.round((P.hp - (P.maxHp - 10)) * 100) / 100;
      enemies.length = 0; P.hp = P.maxHp - 10; __run(1); out.noFoe = Math.round((P.hp - (P.maxHp - 10)) * 100) / 100; }
    window.__god = 1; return out; });
  ok('World-Tree Bloom: three lanes, 1.4x long and 1.3x wide; crossing lanes make a bloom that heals 0.35 per tick only while a foe is inside',
    r.n === 3 && Math.abs(r.len - 220 * 1.5 * 1.4) <= 1 && r.rr === 23 && r.b1 === 0 && r.bloom && r.healed >= 0.3 && r.noFoe === 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    const L = set => { P.gset = { vines: set }; P.weapons = [{ id: 'vines', lvl: 1, cd: 0, t0: T }]; zones.length = 0; bullets.length = 0; __run(1 / 30);
      const z = zones.find(z => z.kind === 'lane'); return { r: z.r, life: z.life, petals: bullets.filter(b => b.kind === 'petal').length }; };
    return { t0: L(0), t1: L(1), t2: L(2) }; });
  ok('Rosebriar: 2-piece flings 4 thorns along the lane; 4-piece lane is 1.3x wider and lasts 1.5x longer', r.t0.petals === 0 && r.t1.petals === 4 && Math.abs(r.t2.r / r.t0.r - 1.3) < 0.01 && Math.abs(r.t2.life / r.t0.life - 1.5) < 0.01, r);

  await fresh();
  r = await pg.evaluate(() => {
    charIdx = CHARS.findIndex(c => c.id === 'ivy'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'vines', lvl: 1, cd: 99, t0: T }]; P.sigT = 2;
    const n = spawn('slime', P.x + 100, P.y), h = spawn('stump', P.x, P.y + 100), bo = spawn('owl', P.x - 100, P.y);
    for (const e of [n, h, bo]) { e.hp = e.max = 1e6; e.spd = 0; } h.heavy = true; bo.boss = true; const mx = { n: 0, h: 0, bo: 0 };
    for (let i = 0; i < 120; i++) { pending = 0; __sg.step(1); mx.n = Math.max(mx.n, n.root || 0); mx.h = Math.max(mx.h, h.root || 0); mx.bo = Math.max(mx.bo, bo.root || 0); }
    state = 'menu'; return { mx }; });
  ok("Ivy 7 stars: Thorn Lash snags by the snag rule (normal 0.45, heavy 0.25, boss 0.12), never the old 0.6 s root", r.mx.n > 0.3 && r.mx.n <= 0.46 && r.mx.h > 0.1 && r.mx.h <= 0.26 && r.mx.bo > 0 && r.mx.bo <= 0.13, r);

  await fresh();
  r = await pg.evaluate(() => {
    charIdx = CHARS.findIndex(c => c.id === 'ivy'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'vines', lvl: 1, cd: 0, t0: T }]; const w = P.weapons[0]; P.sigT = 1;
    const e = spawn('slime', P.x + 200, P.y); e.hp = e.max = 1e6; e.spd = 0; __run(1 / 30); w.cd = 99;
    const z = zones.find(z => z.kind === 'lane'); z.life = 0.01; e.x = P.x + 120; e.y = P.y + 260; __run(0.1);
    const g = zones.find(q => q.kind === 'lane' && q.sub); const out = { g: !!g, ratio: g ? g.seg.len / z.seg.len : 0 };
    P.sigT = 3; SIG.ivy.start(3); P.sigKill(Object.assign(spawn('slime', P.x + 50, P.y + 50), { root: 0.3 })); const s = zones.filter(q => q.kind === 'lane' && q.sub && Math.round(q.seg.len) === 110).length;
    const pl = zones.length; P.sigKill(Object.assign(spawn('slime', P.x + 50, P.y + 50), { root: 0 })); out.sprout = s; out.plain = zones.length - pl; state = 'menu'; return out; });
  ok('Ivy 5 stars: a fading lane regrows toward the nearest foe at 75% length; 10 stars: a snagged foe defeated sprouts a 110 px lane (an unsnagged one does not)', r.g && Math.abs(r.ratio - 0.75) < 0.01 && r.sprout >= 1 && r.plain === 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'vines', lvl: 5, evo: true, cd: 0, t0: T }]; __far('slime', 150, 0);
    while (zones.length < 150) zones.push({ x: 99999, y: 99999, r: 1, life: 99, max: 99, tick: 99, tt: 99, dmg: 0, kind: 'cloud', dead: false });
    __run(0.3); return { lanes: zones.filter(z => z.kind === 'lane').length, n: zones.length }; });
  ok('caps respected: no lane with 150 zones', r.lanes === 0 && r.n === 150, r);

  // ---- fix wave ----
  await fresh();
  r = await pg.evaluate(() => {
    P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }]; P.extra = 0;
    const saved = terrainAt; STAGE.gimmick = 'crystals'; const cx = P.x + 200, cy = P.y;
    terrainAt = (tx, ty, gim) => gim === 'crystals' && Math.floor(cx / TILE) === tx && Math.floor(cy / TILE) === ty ? { x: cx, y: cy, r: 30 } : null;
    const f = []; for (let i = 0; i < 8; i++) { const e = __far('slime', 250 + i * 8, 0); e.hp = e.max = 1e6; e.spd = 0; f.push(e); }
    let s0 = null, maxX = -1e9, hurt = 0, done = false;
    for (let i = 0; i < 120 && !done; i++) { __run(1 / 30); s0 = s0 || bullets.find(b => b.kind === 'saw'); if (s0) { maxX = Math.max(maxX, s0.x - P.x); if (s0.st === 'back') done = true; else hurt = f.filter(e => e.hp < 1e6).length; } }
    const out = { ghost: !!(s0 && s0.ghost), maxX: Math.round(maxX), hurt, done };
    terrainAt = saved; STAGE.gimmick = null; return out; });
  ok('Crystal Caverns: a saw flies through a crystal (not pinned, ghost) and cuts at most 4 foes on its leg', r.ghost && r.maxX > 250 && r.done && r.hurt >= 2 && r.hurt <= 4, r);

  await fresh();
  r = await pg.evaluate(() => {
    const a = __far('slime', 300, 0); a.hp = a.max = 1e6; a.spd = 0; const a0 = a.hp;
    strikes.push({ x: a.x, y: a.y, t: 0.6, max: 0.6, r: 20, dmg: 20, color: '#ffffff', dead: false, target: a, single: true });
    const x0 = a.x; for (let i = 0; i < 24; i++) { a.x += 5; a.kx = 0; __run(1 / 30); }   // 120 px away from where it was marked
    return { moved: Math.round(a.x - x0), hit: a0 - a.hp }; });
  ok('a comet follows its moving foe and still hits it (marker moves with the target)', r.moved >= 100 && r.hit > 0, r);

  await fresh();
  r = await pg.evaluate(() => {
    charIdx = CHARS.findIndex(c => c.id === 'pippa'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: T }]; P.g2twice = 1;
    __far('slime', 150, 0); for (let i = 0; i < 20; i++) { pending = 0; __run(1 / 30); }
    const saws = bullets.filter(b => b.kind === 'saw' && !b.dead); const out = { n: saws.length, flag: saws.every(b => b.g2dup) }; state = 'menu'; return out; });
  ok("Pippa's fire-twice does not copy saws (one saw at level 1, none uncontrolled)", r.n === 1 && r.flag, r);

  await fresh();
  r = await pg.evaluate(() => {
    charIdx = CHARS.findIndex(c => c.id === 'rivet'); startGame(); const k = Object.keys(P.g2area || {}); state = 'menu'; return { k }; });
  ok("Rivet's size bonus covers saws only (text says saws)", r.k.join() === 'saw', r);

  await fresh();
  r = await pg.evaluate(() => {
    charIdx = CHARS.findIndex(c => c.id === 'ivy'); startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = []; P.sigT = 3; SIG.ivy.start(3);
    for (let i = 0; i < 20; i++) P.sigKill(Object.assign(spawn('slime', P.x + 50 + i, P.y + 50), { root: 0.3 }));
    const n = zones.filter(z => z.sprout && !z.dead).length; state = 'menu'; return { n }; });
  ok('Ivy 10 stars: at most 8 Overgrowth sprouts live at once', r.n === 8, r);

  await fresh();
  r = await pg.evaluate(() => {
    STAGE.gimmick = null; const e1 = spawn('slime', P.x + 40, P.y); e1.hp = e1.max = 1e6; e1.spd = 0;
    strikes.push({ x: e1.x, y: e1.y, t: 0.1, max: 0.1, r: 20, dmg: 5, color: '#ffffff', dead: false, target: e1, single: true });
    let calls = 0; const pl = Snd.play; Snd.play = n => { if (n === 'boom') calls++; }; __run(0.3); Snd.play = pl; return { calls }; });
  ok("a comet landing plays the 'boom' sound once", r.calls === 1, r);

  await pg.evaluate(() => { state = 'menu'; window.__god = 0; });
  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
})();
