// Build 15 stage checks: ten stages in order with the Moonlit Shrine last and unchanged, a simulated 10-minute
// run on each new stage (miniboss and main boss), every pool boss of the new stages fighting, pool threat balance
// (measured), the enemy-shot ramp from Stage 4 to Stage 10, the five new terrain rules, the bestiary and stage
// list, and the save migration from Build 14 (Shrine stage index 4 -> 9).
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  const load = async () => { await pg.goto(URL); await pg.waitForTimeout(400); };
  await load(); await pg.evaluate(() => localStorage.clear()); await load();
  // skip the new-save first wish (another Build 15 change) so the menus can be checked
  await pg.evaluate(() => { delete SAVE.fw; SAVE.girls = { stella: { stars: 1, shards: 0 } }; writeSave(); }); await load();
  // a seeded random for repeatable runs
  const seedJs = "Math.random = (() => { let s = SEED; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();";

  // ---------- Order, and the Shrine unchanged ----------
  let r = await pg.evaluate(() => ({ ids: STAGES.map(s => s.id), pools: BOSS_POOLS.length, gim: STAGES.map(s => s.gimmick),
    shrine: STAGES[9], pool9: BOSS_POOLS[9], sm9: stageMul(9), sm3: stageMul(3), shot: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(bossShotBase),
    foes: ['fox', 'lantern', 'guardian', 'foxes', 'witch'].map(id => [ETYPES[id].hp, ETYPES[id].dmg, ETYPES[id].spd]),
    tempo: BOSS_POOLS[9].mid.concat(BOSS_POOLS[9].boss).map(id => +BOSS_TEMPO[id].toFixed(3)) }));
  ok('ten stages in order, Moonlit Shrine last', r.ids.join() === 'grove,caverns,candy,tower,lagoon,sky,carnival,snow,library,shrine' && r.pools === 10, r.ids);
  ok('the five new stages have their terrain rules', r.gim.slice(4, 9).join() === 'tide,wind,rides,ice,ink', r.gim);
  const sh = r.shrine;
  ok('Moonlit Shrine data unchanged (foes, swarm, bosses, moonbeams, spawn distance)', sh.gimmick === 'moonbeam' && sh.far === 1.25 && JSON.stringify(sh.enemies.filter(e => e[0] !== 'moonmirror')) === '[["fox",0,4],["lantern",50,3],["guardian",150,2]]' &&   /* Build 16 adds the Moon Mirror laser foe from 6:00 */
    sh.swarm.join() === 'fox,lantern' && r.pool9.mid.join() === 'foxes,kitsune,komainu,kasa,moonmoth' && r.pool9.boss.join() === 'witch,tengu,koiempress,lanternoni,tsukuyomi', sh);
  ok('Shrine tuning identical: stage multipliers 2.00/1.48, boss shots 28, foe stats, boss tempos',
    Math.abs(r.sm9.hp - 2) < 1e-9 && Math.abs(r.sm9.dmg - 1.48) < 1e-9 && r.shot[9] === 28 && JSON.stringify(r.foes) === '[[16,9,76],[14,7,45],[80,18,30],[4500,24,80],[32000,36,54]]' &&
    r.tempo[0] === 1 && r.tempo[5] === 1, { sm9: r.sm9, shot: r.shot, tempo: r.tempo });
  ok('boss shot damage steps 24 -> 28 over Stages 4-10 (Stages 1-4 unchanged)', r.shot.slice(0, 4).join() === '12,16,20,24' && r.shot.every((v, i) => !i || v >= r.shot[i - 1]), r.shot);

  // ---------- Each new stage: a 10-minute god-mode run through both bosses; shot density per stage ----------
  // Shots are measured with each stage's original miniboss and main boss (the random pick swings the numbers a lot),
  // averaged over two seeded runs.
  const runs = [];
  for (let st = 3; st <= 9; st++) {
    const reps = [];
    for (const k of [1, 2]) reps.push(await pg.evaluate(([st, seed, k]) => {
      eval(seed.replace('SEED', String(1000 + st * 17 + k * 7919)));
      selStage = st; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.mid = BOSS_POOLS[st].mid[0]; RUN.boss = BOSS_POOLS[st].boss[0];
      let sum = 0, n = 0, peak = 0, fs = 0, fn = 0, fpeak = 0;
      while (T < 612 && state !== 'end') { __sg.step(15); const c = ebullets.length; if (T < 600) { sum += c; n++; peak = Math.max(peak, c); } if (T < 290) { fs += c; fn++; fpeak = Math.max(fpeak, c); } }
      const out = { stage: st + 1, name: STAGE.name, avg: sum / n, peak, foes: fs / fn, fpeak, T: Math.round(T), mid: RUN.mid, boss: RUN.boss, met: !!(RUN.met[RUN.mid] && RUN.met[RUN.boss]), types: STAGE.enemies.every(e => RUN.met[e[0]]) };
      state = 'menu'; return out;
    }, [st, seedJs, k]));
    r = Object.assign({}, reps[0], { avg: +((reps[0].avg + reps[1].avg) / 2).toFixed(1), peak: Math.max(reps[0].peak, reps[1].peak), foes: +((reps[0].foes + reps[1].foes) / 2).toFixed(1), fpeak: Math.max(reps[0].fpeak, reps[1].fpeak), met: reps.every(x => x.met), types: reps.every(x => x.types) });
    runs.push(r);
    if (st >= 4 && st <= 8) ok(`Stage ${st + 1} ${r.name}: two 10-minute runs meet every foe, the miniboss and the main boss, no errors`, r.met && r.types && r.T >= 600 && !errs.length, r);
  }
  console.log('INFO enemy shots on screen, whole run 0:00-10:00 incl. bosses (Night 1, Stella, god mode, auto level-ups, original bosses, 2 seeds): ' + runs.map(x => `S${x.stage} avg ${x.avg} peak ${x.peak}`).join(' | '));
  console.log('INFO enemy shots on screen, stage foes only 0:00-4:50 (before the miniboss): ' + runs.map(x => `S${x.stage} avg ${x.foes} peak ${x.fpeak}`).join(' | '));
  const foes = runs.map(x => x.foes), avgs = runs.map(x => x.avg);
  // The stage's own foes are the clean measure (boss fights swing a lot between seeds, Clockwork Tower's most of all).
  ok('enemy shots from the stage foes rise step by step from Stage 4 to Stage 10 (each at least 85% of the one before, Stage 5 above Stage 4)',
    foes.every((v, i) => !i || v >= foes[i - 1] * 0.85) && foes[1] > foes[0], foes);
  ok('whole-run enemy shots: Stage 4 < Stage 7 < Stage 10, Stage 9 at least 70% of the Shrine, Stage 5 not a cliff (under 2.5x Stage 4)',
    avgs[0] < avgs[3] && avgs[3] < avgs[6] && avgs[5] >= avgs[6] * 0.7 && avgs[1] < avgs[0] * 2.5, avgs);

  // ---------- Every pool boss of every new stage fights ----------
  r = await pg.evaluate(() => {
    const quiet = [];
    for (let st = 4; st <= 8; st++) for (const id of BOSS_POOLS[st].mid.concat(BOSS_POOLS[st].boss)) {
      selStage = st; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; enemies.length = 0;
      const e = spawn(id, P.x + 220, P.y); e.cd = 0; let shots = 0, adds = 0;
      for (let i = 0; i < 300; i++) { P.hp = P.maxHp; __sg.step(1); shots = Math.max(shots, ebullets.length); adds = Math.max(adds, enemies.filter(x => !x.boss).length); }
      if (!shots && !adds) quiet.push(id);
    }
    state = 'menu'; return quiet;
  });
  ok('all 50 new pool bosses fight (shots or minions within 10 s) with no errors', !r.length && !errs.length, { quiet: r, errs: errs.slice(0, 3) });
  // forced through RUN (as the developer options do) they arrive on time
  r = await pg.evaluate(() => { const got = [];
    for (let st = 4; st <= 8; st++) { const p = BOSS_POOLS[st]; selStage = st; selNight = 1; window.__god = 1; startGame(); RUN.mid = p.mid[4]; RUN.boss = p.boss[3];
      T = 299; __sg.step(40); const a = enemies.some(e => e.type === p.mid[4]); T = 599; __sg.step(40); got.push(a && enemies.some(e => e.type === p.boss[3])); }
    state = 'menu'; return got; });
  ok('a forced miniboss arrives at 5:00 and a forced main boss at 10:00 on each new stage', r.every(Boolean), r);

  // ---------- Pool threat balance ----------
  r = await pg.evaluate(() => {
    const bad = [], sizes = [];
    for (let st = 4; st <= 8; st++) for (const k of ['mid', 'boss']) { const p = BOSS_POOLS[st][k]; sizes.push(p.length);
      for (const id of p) { const d = ETYPES[id]; if (!d.boss || !!d.final !== (k === 'boss') || !d.look) bad.push(id); if (!(BOSS_TEMPO[id] > 0.2 && BOSS_TEMPO[id] < 3)) bad.push(id + ' tempo'); }
      for (const id of p.slice(1)) if (!BOSS_TUNE[id]) bad.push(id + ' untuned'); }
    const all = BOSS_POOLS.flatMap(p => p.mid.concat(p.boss));
    // health steps up from Clockwork Tower toward the Shrine (pool averages of main bosses; originals of minibosses)
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const bossHp = BOSS_POOLS.slice(3).map(p => avg(p.boss.map(id => ETYPES[id].hp)));
    const midHp = BOSS_POOLS.slice(3).map(p => ETYPES[p.mid[0]].hp * (ETYPES[p.mid[0]].count || 1));
    return { bad, sizes, total: all.length, unique: new Set(all).size, bossHp, midHp };
  });
  ok('every new stage has 5 minibosses and 5 main bosses, all drawn with looks, all tuned (100 bosses in all)', !r.bad.length && r.sizes.every(n => n === 5) && r.total === 100 && r.unique === 100, r.bad);
  ok('boss health steps up from Clockwork Tower to the Shrine', r.bossHp.every((v, i) => !i || v >= r.bossHp[i - 1]) && r.midHp.every((v, i) => !i || v >= r.midHp[i - 1]), { boss: r.bossHp, mid: r.midHp });
  // measured: damage per second in 50-second fights, circling at 170 px, Night 1 (the Build 13 calibration method)
  r = await pg.evaluate(() => {
    const fight = (id, st, seed) => {
      Math.random = (() => { let s = 777 + seed * 31; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
      selStage = st; selNight = 1; charIdx = 0; window.__god = 0; startGame(); RUN.spawnMul = 0; enemies.length = 0; ebullets.length = 0;
      const e = spawn(id, P.x + 170, P.y); e.cd = 1; let dmg = 0, a = 0;
      for (let i = 0; i < 1500; i++) { if (state !== 'play') { __sg.step(1); continue; } a += 165 / 170 / 30; P.x = e.x + Math.cos(a) * 170; P.y = e.y + Math.sin(a) * 170;
        const h0 = P.hp; __sg.step(1); dmg += Math.max(0, h0 - P.hp); P.hp = P.maxHp; e.hp = e.max; }
      state = 'menu'; return dmg / 50;
    };
    const avgF = (id, st) => { let s = 0; for (let k = 1; k <= 5; k++) s += fight(id, st, k); return s / 5; };
    const out = [];
    for (let st = 4; st <= 8; st++) for (const k of ['mid', 'boss']) { const p = BOSS_POOLS[st][k], t0 = avgF(p[0], st); for (const id of p.slice(1)) out.push([id, +(avgF(id, st) / t0).toFixed(2)]); }
    window.__god = 1; return out;
  });
  console.log('INFO measured damage per second relative to the stage original: ' + r.map(x => x.join(' ')).join(', '));
  // Minibosses deal only about 2-7 damage a second to a circling player, so single bosses swing between runs.
  const off = r.filter(x => x[1] < 0.6 || x[1] > 1.5), wild = r.filter(x => x[1] < 0.3 || x[1] > 2.5);
  ok('new pool bosses deal comparable damage to their stage original (85% within 0.6x-1.5x, none below 0.3x or above 2.5x; placeholder tuning)', off.length <= 6 && !wild.length, { off, wild });

  // ---------- Terrain rules ----------
  const setup = (st) => `selStage = ${st}; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; enemies.length = 0; ebullets.length = 0; pending = 0; P.weapons = [];
    const find = (gim, test) => { for (let ty = -40; ty < 40; ty++) for (let tx = -40; tx < 40; tx++) { const t = terrainAt(tx, ty, gim); if (t && (!test || test(t))) return t; } };
    const run = (n) => { for (let i = 0; i < n; i++) { enemies.length = 0; pending = 0; __sg.step(1); } };`;
  r = await pg.evaluate(setup(4) + `const t = find('tide'); P.x = t.x; P.y = t.y; const x0 = P.x; run(15); const inC = P.x - x0;
    P.x = t.x; P.y = t.y - 300; let clear = true; terrainNear(P.x, P.y, q => { if (inside2(q, P.x, P.y)) clear = false; }, 'tide'); const x1 = P.x; run(15); const out = P.x - x1;
    state = 'menu'; ({ dir: t.dx, inC: +inC.toFixed(1), out: +out.toFixed(1), clear })`);
  ok('Seafoam Lagoon: a tide current drifts her sideways (about 92 px/s)', Math.sign(r.inC) === r.dir && Math.abs(r.inC) > 35 && Math.abs(r.inC) < 60 && (!r.clear || Math.abs(r.out) < 1), r);
  r = await pg.evaluate(setup(5) + `s2State(); S2.windT = 0.001; run(1); S2.wa = 0; run(Math.round(WIND.warn * 30) + 10);
    const ww = S2.ww, e = spawn('topiary', P.x, P.y + 300), f = spawn('seedling', P.x, P.y - 300); e.spd = 0; f.spd = 0;
    const eb = { x: P.x - 200, y: P.y + 100, vx: 0, vy: 0, r: 8, dmg: 0, life: 9, color: '#ffffff', dead: false }; ebullets.push(eb);
    const pb = shoot({ x: P.x, y: P.y + 150, vx: 0, vy: 0, life: 9 }); const ex = e.x, fx = f.x, bx = eb.x, px = pb.x;
    for (let i = 0; i < 15; i++) { pending = 0; __sg.step(1); }
    const res = { ww, heavy: +(e.x - ex).toFixed(1), light: +(f.x - fx).toFixed(1), eshot: +(eb.x - bx).toFixed(1), shot: +(pb.x - px).toFixed(1), herX: 0 };
    S2.windT = 3; const hx = P.x; run(30); res.calm = +(P.x - hx).toFixed(1); state = 'menu'; res`);
  ok('Sky Garden Isles: a gust pushes foes (light ones more), enemy shots and her shots downwind, not her', r.ww > 0.9 && r.light > r.heavy && r.heavy > 5 && r.eshot > 30 && r.shot > 25 && Math.abs(r.calm) < 1, r);
  r = await pg.evaluate(setup(6) + `const t = find('rides'); P.x = t.x + t.r * 0.5; P.y = t.y; const a0 = Math.atan2(P.y - t.y, P.x - t.x); run(10);
    const a1 = Math.atan2(P.y - t.y, P.x - t.x), turn = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); let maxD = 0; for (let i = 0; i < 60; i++) { run(1); maxD = Math.max(maxD, Math.hypot(P.x - t.x, P.y - t.y)); }
    state = 'menu'; ({ spin: t.spin, turn: +turn.toFixed(2), maxD: Math.round(maxD), r: Math.round(t.r) })`);
  ok('Midnight Carnival: a ride carries her round in its spin direction and flings her off within 2 s', Math.sign(r.turn) === r.spin && Math.abs(r.turn) > 0.2 && r.maxD > r.r + 60, r);
  r = await pg.evaluate(setup(7) + `const t = find('ice', q => q.rx > 80); const slide = (x, y) => { P.x = x; P.y = y; s2State(); S2.vx = S2.vy = 0; keys.d = true; run(30); keys.d = false; const x0 = P.x; run(15); return P.x - x0; };
    const onIce = slide(t.x - t.rx * 0.9, t.y); let spot = null; for (let k = 1; k < 30 && !spot; k++) { const x = t.x + 400 * k, y = t.y + 250; let clear = true; terrainNear(x + 100, y, q => { if (Math.abs(q.y - y) < q.ry + 20 && Math.abs(q.x - x - 100) < q.rx + 250) clear = false; }, 'ice'); solidsNear(x + 100, y, () => clear = false); if (clear) spot = [x, y]; }
    const offIce = slide(spot[0], spot[1]); state = 'menu'; ({ onIce: +onIce.toFixed(1), offIce: +offIce.toFixed(1) })`);
  ok('Aurora Snowfield: on ice she keeps sliding after letting go; off ice she stops', r.onIce > 30 && r.onIce > r.offIce * 3, r);
  r = await pg.evaluate(setup(8) + `const t = find('ink', q => q.r > 44); const walk = (x, y) => { P.x = x; P.y = y; keys.d = true; const x0 = P.x; run(6); keys.d = false; return P.x - x0; };
    const inInk = walk(t.x - 20, t.y); const outInk = walk(t.x + 900, t.y + 900 + 37);
    s2State(); S2.pages.length = 0; const pg = { x: P.x + 120, y: P.y, vx: 0, vy: 0, a: 0, life: 9, max: 9, hits: 0, ph: 0, dead: false }; S2.pages.push(pg); S2.pageT = 99;
    const shots = []; for (let i = 0; i < 5; i++) { const b = eshot(P.x + 200, P.y + (i - 2) * 4, Math.PI, 150, 1, '#ffffff'); shots.push(b); }
    run(30); const blocked = shots.filter(b => b.dead).length, hits = pg.hits; state = 'menu'; ({ inInk: +inInk.toFixed(1), outInk: +outInk.toFixed(1), blocked, hits })`);
  ok('Enchanted Library: ink halves her speed', r.inInk > 0 && r.inInk < r.outInk * 0.6 && r.inInk > r.outInk * 0.4, r);
  ok('Enchanted Library: a floating page soaks up enemy shots', r.blocked === 5 && r.hits === 5, r);

  // ---------- Cached floor: the new ground art is static and repaints identically (no flicker or popping) ----------
  r = await pg.evaluate(() => {
    const out = [], oc = document.createElement('canvas'); oc.width = 400; oc.height = 700; const c = oc.getContext('2d');
    const frame = (cx) => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = STAGE.ground.base; c.fillRect(0, 0, 400, 700); c.setTransform(1, 0, 0, 1, Math.round(200 - cx), 350); drawGround(c, cx, 0, 260, 410); return c.getImageData(0, 0, 400, 700).data; };
    for (let st = 4; st <= 8; st++) {
      STAGE = STAGES[st]; let worst = 0, same = true;
      for (let k = 0; k < 40; k++) {
        const x0 = k * 37 + 3, a = frame(x0), b2 = frame(x0 + 6), a2 = frame(x0);
        for (let i = 0; i < a.length; i += 4) if (a[i] !== a2[i] || a[i + 1] !== a2[i + 1]) { same = false; break; }
        let cnt = 0; for (let y = 0; y < 700; y += 2) for (let x = 0; x < 394; x += 2) { const i = (y * 400 + x + 6) * 4, j = (y * 400 + x) * 4; if (Math.abs(a[i] - b2[j]) + Math.abs(a[i + 1] - b2[j + 1]) + Math.abs(a[i + 2] - b2[j + 2]) > 12) cnt++; }
        worst = Math.max(worst, cnt);
      }
      out.push({ stage: STAGES[st].id, worst, same });
    }
    STAGE = STAGES[0]; return out;
  });
  ok('new stages\' floors: shifting 6 px moves the picture without popping, and repainting is identical', r.every(x => x.same && x.worst < 200), r);

  // ---------- Bestiary, stage list ----------
  r = await pg.evaluate(() => {
    const noText = []; for (const st of STAGES) for (const id of st.enemies.map(e => e[0]).concat(st.swarm)) if (!BEH_TEXT[ETYPES[id].beh]) noText.push(id);
    bestiaryAll = true; bNight = 1; bStage = 6; showScreen('bestiary');
    const btn = [...document.querySelectorAll('#bStages button')].map(x => x.getBoundingClientRect().height);
    const rows = document.querySelectorAll('#bList .beast').length, names = [...document.querySelectorAll('#bList .beast b')].map(x => x.textContent);
    const shots = [...document.querySelectorAll('#bList .beast.boss .st')].filter(s => /Shots/.test(s.textContent)).map(s => s.textContent);
    bStage = 9; renderBestiary(); const shrineShots = [...document.querySelectorAll('#bList .beast.boss .st')].find(s => /Shots/.test(s.textContent)).textContent;
    bestiaryAll = false; return { noText, btn, rows, names: names.slice(0, 4), shots: shots[0], shrineShots };
  });
  ok('bestiary: ten stage buttons, Midnight Carnival lists its 4 foes, its laser foe and 10 bosses, every foe has mechanics text', r.btn.length === 10 && r.btn.every(h => h >= 30) && r.rows === 15 && !r.noText.length && /Confetti Imp/.test(r.names[0]), r);
  ok('bestiary: Shrine boss shots still 41 at Night 1 (28 x 1.48)', /41/.test(r.shrineShots), r.shrineShots);
  r = await pg.evaluate(() => { SAVE.maxNight = 2; SAVE.frontier = 0; selNight = 1; showScreen('stages');
    const n = document.querySelectorAll('#stageList .stage').length, open = document.querySelectorAll('#stageList .stage:not(.locked)').length;
    selNight = 2; renderStages(); const open2 = document.querySelectorAll('#stageList .stage:not(.locked)').length;
    SAVE.maxNight = 1; selNight = 1; renderStages(); const tw = $('nTwists').textContent; return { n, open, open2, tw }; });
  ok('stage select shows ten stages; a cleared Night opens all ten; Night 1 says clear all ten', r.n === 10 && r.open === 10 && r.open2 === 1 && /all ten/.test(r.tw), r);
  r = await pg.evaluate(() => { SAVE.maxNight = 1; SAVE.frontier = 8; SAVE.stars = {};
    const base = { win: true, night: 1, time: 620, kills: 900, coins: 10, bosses: 2, evos: 2, evoIds: [], fusionIds: [], hpFrac: 0.8, girl: 'stella', met: [] };
    const a = settleRun(Object.assign({}, base, { stage: 8 })), f1 = SAVE.frontier; const b2 = settleRun(Object.assign({}, base, { stage: 9 }));
    return { a: a.unlocks, f1, b: b2.unlocks, night: SAVE.maxNight, frontier: SAVE.frontier, stars: SAVE.stars, fast: SAVE.records.fastest[9] }; });
  ok('clearing the Library opens the Shrine; clearing the Shrine (Stage 10) starts the next Night', r.f1 === 9 && /Moonlit Shrine is open/.test(r.a.join()) && r.night === 2 && r.frontier === 0 && /all 10 stages/.test(r.b.join()) && r.stars['1-9'] === 3, r);

  // ---------- Save migration from Build 14 ----------
  const b14 = { v: 2, stardust: 5400, petals: 330, flowers: { rose: 2 }, talents: {}, girls: { stella: { stars: 3, shards: 4 }, yuzu: { stars: 1, shards: 2 } }, maxNight: 2, frontier: 4,
    stars: { '1-0': 3, '1-1': 2, '1-2': 3, '1-3': 2, '1-4': 3, '2-0': 1, '2-1': 2, '2-2': 1, '2-3': 2 },
    records: { bestNight: 2, bestStage: 3, fastest: { 0: 611, 1: 622, 2: 633, 3: 644, 4: 655 }, mostKills: 3100, runs: 40, clears: 9 }, book: { evo: { meteor: 1 }, fusion: {} },
    gear: { inv: [], eq: {}, next: 1 }, daily: null, seen: { slime: 1, fox: 1, lantern: 1, guardian: 1, foxes: 1, witch: 1, kitsune: 1, mouse: 1 }, twistSeed: 12345,
    pity: { char: 3, charEpic: 1, gear: 0, gearEpic: 0 }, focus: null, lastPull: null, origin: 'new', charIdx: 0,
    missions: { day: 2, daily: [{ k: 'clears', n: 1, prog: 0, done: false }], weekly: [], bonus: false }, pass: { season: 0, xp: 800, claimed: [1] } };
  await pg.evaluate(s => { localStorage.clear(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); }, b14); await load();
  r = await pg.evaluate(() => { const st = JSON.parse(localStorage.getItem(SAVE_KEY)); return { stars: SAVE.stars, fast: SAVE.records.fastest, best: SAVE.records.bestStage, frontier: SAVE.frontier, night: SAVE.maxNight,
    open2: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => stageOpen(2, s)), open1: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => stageOpen(1, s)), seen: SAVE.seen, girls: SAVE.girls, layout: st.stageLayout, backup: SAVE.stages5,
    pre: JSON.parse(localStorage.getItem(SAVE_KEY + '-pre10') || 'null'), dust: SAVE.stardust, petals: SAVE.petals, pass: SAVE.pass && SAVE.pass.xp, note: SAVE.stageMigration, hub: STAGES[SAVE.records.bestStage].name }; });
  ok('migration: Shrine stars move from 1-4 to 1-9; no stage is marked cleared that was not', r.stars['1-9'] === 3 && r.stars['1-4'] === undefined && ['1-5', '1-6', '1-7', '1-8'].every(k => !r.stars[k]) && r.stars['2-3'] === 2 && r.stars['1-0'] === 3, r.stars);
  ok('migration: Shrine fastest time moves to index 9', r.fast[9] === 655 && r.fast[4] === undefined && r.fast[3] === 644, r.fast);
  ok('migration: Night 2 frontier at the Shrine now opens Stage 5 (Seafoam Lagoon); Stages 6-10 open in order later', r.night === 2 && r.frontier === 4 && r.open2.join() === 'true,true,true,true,true,false,false,false,false,false', r.open2);
  ok('migration: every stage of the cleared Night 1 is open, the new ones included', r.open1.every(Boolean), r.open1);
  ok('migration: bestiary met entries, girls (Yuzu included), currencies and pass kept', r.seen.fox && r.seen.witch && r.seen.kitsune && r.girls.yuzu.stars === 1 && r.girls.stella.stars === 3 && r.dust === 5400 && r.petals === 330 && r.pass === 800, { girls: r.girls });
  ok('migration: original stage data kept in the save and as a raw copy; marked done', r.layout === 10 && r.backup.stars['1-4'] === 3 && r.backup.fastest[4] === 655 && r.backup.frontier === 4 && r.pre && r.pre.stars['1-4'] === 3 && !r.pre.stageLayout && r.note.shrineStars === 1, { backup: r.backup, note: r.note });
  await load();
  r = await pg.evaluate(() => ({ stars: SAVE.stars, fast: SAVE.records.fastest }));
  ok('migration runs once: reloading changes nothing', r.stars['1-9'] === 3 && r.stars['1-4'] === undefined && r.fast[9] === 655, r);
  // a Night 1 save whose best stage was the Shrine (index 4) keeps the Shrine as its best
  await pg.evaluate(s => { localStorage.clear(); localStorage.setItem(SAVE_KEY, JSON.stringify(Object.assign({}, s, { maxNight: 3, frontier: 2, stars: { '2-4': 2 }, records: Object.assign({}, s.records, { bestNight: 2, bestStage: 4 }) }))); }, b14); await load();
  r = await pg.evaluate(() => ({ best: SAVE.records.bestStage, name: STAGES[SAVE.records.bestStage].name, stars: SAVE.stars, frontier: SAVE.frontier }));
  ok('migration: best stage "Moonlit Shrine" stays the Shrine; Night 3 frontier unchanged', r.best === 9 && r.name === 'Moonlit Shrine' && r.stars['2-9'] === 2 && r.frontier === 2, r);
  // a save made after Build 15 is never migrated, even with stars on index 4 (Seafoam Lagoon)
  r = await pg.evaluate(() => { SAVE.stars = { '1-4': 2 }; SAVE.records.fastest = { 4: 600 }; writeSave(); return JSON.parse(localStorage.getItem(SAVE_KEY)).stageLayout; });
  await load();
  r = await pg.evaluate(() => ({ stars: SAVE.stars, fast: SAVE.records.fastest }));
  ok('a Build 15 save keeps its Lagoon (index 4) records on reload', r.stars['1-4'] === 2 && r.fast[4] === 600, r);
  // an old backup code imported later is migrated too
  r = await pg.evaluate(s => { importCode(btoa(unescape(encodeURIComponent(JSON.stringify(s))))); return { stars: SAVE.stars['1-9'], four: SAVE.stars['1-4'], layout: SAVE.stageLayout }; }, b14);
  ok('an old (Build 14) backup code is migrated when imported', r.stars === 3 && r.four === undefined && r.layout === 10, r);
  // a brand-new save is stamped, so it is never migrated
  r = await pg.evaluate(() => { localStorage.clear(); SAVE = freshSave(); writeSave(); return JSON.parse(localStorage.getItem(SAVE_KEY)).stageLayout; });
  ok('a new save is marked as the ten-stage layout when first written', r === 10, r);

  ok('no page errors', !errs.length, errs.slice(0, 5));
  await b.close();
})();
