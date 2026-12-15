// Build 15 checks: orbital gear sets pop enemy shots before evolution (Streamer = ribbons, Buzzsaw = saw),
// Soda Pop bubbles soak up shots, mines and big orbs stay immune, and how much this thins the Moonlit Shrine.
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  await pg.goto(URL); await pg.waitForTimeout(400);

  // Difficulty curve: Stages 1-4 unchanged, an even rise to Stage 10, which keeps the old Stage 5 (Shrine) numbers.
  const curve = await pg.evaluate(() => Array.from({ length: 10 }, (_, s) => stageMul(s)));
  const r2 = x => Math.round(x * 100) / 100;
  ok('stages 1-4 keep their old health and damage', curve.slice(0, 4).every((m, s) => r2(m.hp) === r2(1 + 0.25 * s) && r2(m.dmg) === r2(1 + 0.12 * s)), curve.slice(0, 4));
  ok('stage 10 matches the old Stage 5 exactly (2.00 / 1.48)', r2(curve[9].hp) === 2 && r2(curve[9].dmg) === 1.48, curve[9]);
  const steps = curve.slice(4).map((m, i) => r2(m.hp - curve[i + 3].hp));
  ok('stages 4-10 rise every step, with no cliff (each step at most +5% health)', steps.every(d => d > 0 && d <= 0.05), { hp: curve.map(m => r2(m.hp)), dmg: curve.map(m => r2(m.dmg)) });

  // Shots are parked on the orb ring (not moving) so only the orbs can remove them; foes are kept away.
  const park = (wpn, gset, R, secs) => pg.evaluate(([wpn, gset, R, secs]) => {
    selStage = 0; selNight = 1; window.__god = 1; startGame(); pending = 0;
    P.weapons = [wpn]; P.gset = gset;
    const mk = (a, kind) => { const b = { x: P.x + Math.cos(a) * R * P.area, y: P.y + Math.sin(a) * R * P.area, vx: 0, vy: 0, r: 8, dmg: 1, life: 99, color: '#ffffff', dead: false, tag: kind };
      if (kind === 'mine') b.drag = 2.6; if (kind === 'orb') { b.r = 15; b.split = 99; } ebullets.push(b); return b; };
    const shots = []; for (let i = 0; i < 24; i++) shots.push(mk(i * Math.PI * 2 / 24, ['shot', 'shot', 'mine', 'orb'][i % 4]));
    const t0 = T; let firstSec = 0;
    for (let i = 0; i < secs * 30; i++) { enemies.length = 0; pending = 0; P.need = 1e9; __sg.step(1); if (T - t0 <= 1.0) firstSec = shots.filter(s => s.dead).length; }
    const dead = k => shots.filter(s => s.tag === k && s.dead).length;
    const res = { shots: dead('shot'), mines: dead('mine'), orbs: dead('orb'), firstSec }; state = 'menu'; return res;
  }, [wpn, gset, R, secs]);

  const rib = { id: 'ribbons', lvl: 1, cd: 0, t0: 0 };
  let r = await park(rib, {}, 82, 4);
  ok('base ribbons with no set do not pop shots', r.shots === 0, r);
  r = await park(rib, { ribbons: 1 }, 82, 6);
  ok('Streamer 2 pieces: base ribbons pop shots before evolution', r.shots >= 8, r);
  ok('mines and big orbs stay immune to set popping', r.mines === 0 && r.orbs === 0, r);
  const two = r.firstSec;
  r = await park(rib, { ribbons: 2 }, 82, 6);
  ok('Streamer 4 pieces pops faster than 2 pieces', r.firstSec > two, { four: r.firstSec, two });
  // Build 17: the saw hunts along a lane; shots are parked on the lane, heading at her.
  const lane = (gset, secs) => pg.evaluate(([gset, secs]) => {
    selStage = 0; selNight = 1; window.__god = 1; startGame(); RUN.spawnMul = 0; pending = 0; P.weapons = [{ id: 'saw', lvl: 1, cd: 0, t0: 0 }]; P.gset = gset;
    const foe = spawn('slime', P.x + 300, P.y); foe.hp = foe.max = 1e9; foe.spd = 0;
    const mk = (x, kind) => { const b = { x: P.x + x, y: P.y, vx: kind === 'mine' ? 0 : -1, vy: 0, r: 8, dmg: 1, life: 99, color: '#ffffff', dead: false, tag: kind };
      if (kind === 'mine') b.drag = 2.6; if (kind === 'orb') { b.r = 15; b.split = 99; } ebullets.push(b); return b; };
    const shots = []; for (let i = 0; i < 12; i++) shots.push(mk(60 + i * 15, 'shot')); for (let i = 0; i < 4; i++) { shots.push(mk(65 + i * 40, 'mine')); shots.push(mk(70 + i * 40, 'orb')); }
    for (let i = 0; i < secs * 30; i++) { pending = 0; if (__sg.state !== 'play') __sg.step(1); __sg.step(1); }
    const dead = k => shots.filter(s => s.tag === k && s.dead).length, res = { shots: dead('shot'), mines: dead('mine'), orbs: dead('orb') }; state = 'menu'; return res;
  }, [gset, secs]);
  r = await lane({}, 4);
  ok('base Cog Saw with no set does not pop shots', r.shots === 0, r);
  r = await lane({ saw: 1 }, 8);
  ok('Buzzsaw 2 pieces: base saw pops shots', r.shots >= 4 && r.mines === 0 && r.orbs === 0, r);
  r = await park({ id: 'ribbons', lvl: 5, evo: true, cd: 0, t0: 0 }, {}, 86, 4);
  ok('evolved Rainbow Cyclone still pops with no set (Build 14)', r.shots >= 8 && r.mines === 0, r);

  // Soda Pop: a bubble soaks up shots it touches (1 with 2 pieces, 2 with 4), then pops.
  r = await pg.evaluate(() => {
    const go = t => { selStage = 0; selNight = 1; window.__god = 1; startGame(); pending = 0; P.weapons = []; P.gset = { bubbles: t };
      const bub = { x: 300, y: 0, vx: 0, vy: 0, r: 13, dmg: 0, life: 9, kind: 'bubble', popOnHit: true, hit: new Set(), dead: false, pierce: 1 };
      bullets.push(bub); for (let i = 0; i < 3; i++) ebullets.push({ x: 300 + i * 4, y: 0, vx: 0, vy: 0, r: 6, dmg: 1, life: 9, color: '#ffffff', dead: false });
      ebullets.push({ x: 300, y: 4, vx: 0, vy: 0, r: 6, dmg: 1, life: 9, color: '#ffffff', dead: false, drag: 2.6 });
      P.weapons = [{ id: 'bubbles', lvl: 1, cd: 99, t0: 0 }];
      for (let i = 0; i < 3; i++) { enemies.length = 0; pending = 0; __sg.step(1); }
      const res = { soaked: ebullets.filter(e => !e.drag && e.dead).length + (3 - ebullets.filter(e => !e.drag).length), mine: ebullets.some(e => e.drag && !e.dead), popped: bub.dead };
      state = 'menu'; return res; };
    return { two: go(1), four: go(2), none: go(0) };
  });
  ok('Soda Pop 2 pieces: a bubble soaks one shot and pops', r.two.soaked === 1 && r.two.popped && r.two.mine, r.two);
  ok('Soda Pop 4 pieces: a bubble soaks two shots', r.four.soaked === 2 && r.four.popped, r.four);
  ok('bubbles without the set do not soak shots', r.none.soaked === 0, r.none);

  // A Shrine-style lantern swarm: 3 Paper Lantern bursts a second (8 flames each, as in game.js) at 140-260 px around a
  // standing player holding level 3 ribbons, for 60 s; foes are kept away so only the flames matter. Counts flames that hit.
  const swarm = gset => pg.evaluate(gset => {
    selStage = STAGES.findIndex(s => s.id === 'shrine'); selNight = 1; window.__god = 1; startGame(); pending = 0;
    P.weapons = [{ id: 'ribbons', lvl: 3, cd: 0, t0: 0 }]; P.gset = gset; let hits = 0, acc = 0;
    for (let i = 0; i < 60 * 30; i++) {
      enemies.length = 0; pending = 0; P.need = 1e9; acc += 3 / 30;
      while (acc >= 1) { acc -= 1; const a = Math.random() * TAU, d = 140 + Math.random() * 120, x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d, off = Math.random() * TAU;
        for (let k = 0; k < 8; k++) { const b = off + k * TAU / 8; ebullets.push({ x, y, vx: Math.cos(b) * 95, vy: Math.sin(b) * 95, r: 6, dmg: 6, life: 3, color: '#ffb347', dead: false }); }
        const h = Math.atan2(P.y - y, P.x - x); ebullets.push({ x, y, vx: Math.cos(h) * 95, vy: Math.sin(h) * 95, r: 6, dmg: 6, life: 3, color: '#ffb347', dead: false, aimed: 1 }); }
      const near = ebullets.filter(b => !b.dead && (b.x - P.x) ** 2 + (b.y - P.y) ** 2 < (b.r + P.r + 8) ** 2);
      __sg.step(1); hits += near.filter(b => b.dead).length;
    }
    const res = { hits, cleared: RUN.cleared || 0 }; state = 'menu'; return res;
  }, gset);
  const runs = async g => [await swarm(g), await swarm(g), await swarm(g)];
  const base = await runs({}), s2 = await runs({ ribbons: 1 }), s4 = await runs({ ribbons: 2 });
  const avg = a => a.reduce((x, y) => x + y.hits, 0) / a.length;
  const cut2 = 1 - avg(s2) / avg(base), cut4 = 1 - avg(s4) / avg(base);
  console.log('INFO lantern swarm, flames hitting the player in 60 s', JSON.stringify({ none: base.map(x => x.hits), set2: s2.map(x => x.hits), set4: s4.map(x => x.hits), cut2: +cut2.toFixed(2), cut4: +cut4.toFixed(2) }));
  ok('Streamer 2 pieces stops a good share of a lantern swarm (at least 25%)', cut2 >= 0.25, { cut2 });
  ok('Streamer 4 pieces stops about half of it (40-80%), so swarms still matter', cut4 >= 0.4 && cut4 <= 0.8, { cut4, left: avg(s4) });

  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
})();
