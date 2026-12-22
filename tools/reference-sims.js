// Simulated measurements for the reference spreadsheet (tools/build-reference.js). Everything here is measured by
// running the real game code in headless Chromium, so it is an estimate under the stated conditions, not a rule from
// the code. Documentation only: it changes no game file.
//
//   weapons(pg)   each weapon at levels 1-5 and evolved (fusions: fused), alone, with every player bonus switched off,
//                 for 20 s against 30 still, unkillable test targets in rings 70-320 px around her.
//   laserFoes(pg) each stage's laser foe alone at 300 px for 60 s on its own stage: when its beams start.
//   bossLasers(pg) each boss with a laser attack alone for 90 s on its stage: when its attacks and lasers start.
//   runs(browser) three 10-minute Night 1 runs per stage, starting girl, fresh save, the first card at every level-up,
//                 steered by a simple dodging bot and kept alive, recording damage taken, foes alive and evolutions.
//   field(pg, spec, secs) / fieldTable(pg)  Build 17 field scenario: weapons in a moving crowd (see field below).
// Every simulation steps the game at 30 frames a second (the same 1/30 s step the tests use).

async function weapons(pg) {
  return pg.evaluate(() => {
    const neutral = () => {
      P.bCd = 1; P.bArea = 0; P.bDmg = 0; P.bonusDmg = 1; P.bSpd = 0; P.crit = 0; P.moonlit = 0; P.trans = 0; P.meter = 0; P.vulnStop = 0; P.gmul = {};
      Object.assign(P.meta, { cd: 0, area: 0, dmg: 0 }); P.pas = {}; recalc(); P.projSpd = 1; P.dur = 1; P.knockMul = 1;
    };
    const ARR = ['bullets', 'zones', 'strikes', 'rings', 'beams'];
    const ring = [[70, 6], [140, 8], [220, 8], [320, 8]], spots = [];
    ring.forEach(([R, n], k) => { for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + k * 0.4; spots.push([Math.cos(a) * R, Math.sin(a) * R]); } });
    const dummyType = STAGES[0].enemies[0][0], out = [];
    const ids = Object.keys(WEAPONS);
    const realHit = hit;
    for (const id of ids) {
      const fused = id.startsWith('fusion_'), forms = fused ? [['Fused', 5, true]] : [1, 2, 3, 4, 5].map(L => ['Level ' + L, L, false]).concat([['Evolved', 5, true]]);
      for (const [label, L, evo] of forms) {
        selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; pending = 0; neutral();
        const fu = fused && FUSIONS.find(x => 'fusion_' + x.id === id);   // a fusion runs both evolved parts
        P.weapons = [fu ? { id, lvl: MAX_WLVL, evo: true, fused: true, parts: [fu.a, fu.b].map(q => ({ id: q, lvl: MAX_WLVL, evo: true, cd: 0, t0: 0 })), cd: 0, t0: 0 } : { id, lvl: L, evo, cd: 0, t0: 0 }];
        if (fu) P.fusionIds = [fu.id];
        enemies.length = 0;
        const dum = spots.map(([x, y]) => { const e = spawn(dummyType, x, y); e.hp = e.max = 1e12; e.spd = 0; e.heavy = true; return e; });
        const hits = [], hitT = [], spawns = [];
        hit = function (e, d, ox, oy, f) { if (curSrc === id) { hits.push(Math.round(d * 100) / 100); if (hitT[hitT.length - 1] !== T) hitT.push(T); } return realHit(e, d, ox, oy, f); };
        for (const name of ARR) { const a = window.eval(name); a.push = function (...xs) { for (const o of xs) spawns.push({ arr: name, t: T, o: { r: o.r, R: o.R, maxR: o.maxR, w: o.w, len: o.len, pierce: o.pierce, ex: o.ex, dmg: o.dmg, life: o.life, max: o.max, tick: o.tick } }); return Array.prototype.push.apply(this, xs); }; }
        for (let f = 0; f < 600; f++) {
          if (state !== 'play') { if (state === 'level') { cardsReadyAt = 0; choose(0); } else if (state === 'chest') closeChest(); }
          pending = 0; update(1 / 30);
          if (f % 3 === 0) { dum.forEach((e, i) => { e.x = spots[i][0]; e.y = spots[i][1]; e.kx = 0; e.ky = 0; e.hp = 1e12; }); P.x = 0; P.y = 0; P.moonlit = 0; P.trans = 0; P.meter = 0; }
        }
        hit = realHit;
        const w = P.weapons[0], dmg = P.dmgBy[id] || 0;
        // volleys: frames in which the weapon created something; main array = the one it created most often in
        const byArr = {}; for (const s of spawns) (byArr[s.arr] = byArr[s.arr] || []).push(s);
        const main = Object.keys(byArr).sort((a, b) => byArr[b].length - byArr[a].length)[0];
        let volleys = [], counts = [];
        if (main) { const frames = new Map(); for (const s of byArr[main]) frames.set(s.t, (frames.get(s.t) || 0) + 1); volleys = [...frames.keys()]; counts = [...frames.values()]; }
        if (!main && w.pts === undefined && !w.R) volleys = hitT.filter((t, i) => !i || t - hitT[i - 1] > 0.1);   // strikes with no object (a slam): bursts of hits
        const gaps = volleys.slice(1).map((t, i) => t - volleys[i]).filter(g => g > 0.04).sort((a, b) => a - b);
        const med = a => a.length ? a[Math.floor(a.length / 2)] : null;
        const tally = {}; for (const h of hits) tally[h] = (tally[h] || 0) + 1;
        const top = Object.entries(tally).filter(([v]) => +v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([v, n]) => [+v, n]);
        const sample = main ? byArr[main][0].o : null;
        out.push({ id, name: fused ? WEAPONS[id].name : WEAPONS[id].name, form: label, evo, kind: (WEAPONS[id].E || WEAPONS[id].B) ? (evo ? WEAPONS[id].E : WEAPONS[id].B).type : null,
          hits: hits.length, top, cd: med(gaps), count: med(counts), main, sample, orbit: w.pts ? w.pts.length : 0, auraR: w.R || 0, dps: dmg / (T || 20), T });
      }
    }
    return out;
  });
}

async function laserFoes(pg) {
  return pg.evaluate(() => {
    const out = [];
    for (const sid in LASER_FOES) {
      const st = STAGES.findIndex(s => s.id === sid), id = LASER_FOES[sid][0];
      selStage = st; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; P.weapons = []; enemies.length = 0;
      const e = spawn(id, 300, 0); e.bt = 0; const starts = [], dmgs = new Set(); let n0 = 0;
      for (let f = 0; f < 1800; f++) { pending = 0; enemies.length = 0; enemies.push(e); P.x = 0; P.y = 0; update(1 / 30);
        if (lasers.length > n0) for (const L of lasers.slice(n0)) { starts.push(Math.round((T - 1 / 30) * 100) / 100); dmgs.add(Math.round(L.dmg * 10) / 10); }
        n0 = lasers.length; }
      const atk = [...new Set(starts.map(t => Math.round(t * 10) / 10))], firstOf = [];
      for (const t of atk) if (!firstOf.length || t - firstOf[firstOf.length - 1] > 1.2) firstOf.push(t);
      const gaps = firstOf.slice(1).map((t, i) => t - firstOf[i]);
      out.push({ id, stage: st, attacks: firstOf.length, beams: starts.length / Math.max(1, firstOf.length), gapAvg: gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null, gapMin: Math.min(...gaps), gapMax: Math.max(...gaps), dmg: [...dmgs], dmgMul: RUN.dmgMul });
    }
    return out;
  });
}

async function bossLasers(pg) {
  return pg.evaluate(() => {
    const out = [];
    for (const id in LASER_REWORK) {
      const st = BOSS_POOLS.findIndex(p => p.mid.includes(id) || p.boss.includes(id));
      selStage = st; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0; P.weapons = []; enemies.length = 0;
      const e = spawn(id, 260, 0); e.cd = 3; const atkT = [], lasT = []; let pi = e.pi || 0, n0 = 0;
      for (let f = 0; f < 2700; f++) { pending = 0; for (const x of enemies) if (x !== e && !x.boss) x.dead = true; P.x = 0; P.y = 0; update(1 / 30);
        if ((e.pi || 0) !== pi) { atkT.push(T); pi = e.pi; }
        if (lasers.length > n0) lasT.push(T); n0 = lasers.length; }
      const lasAtk = []; for (const t of lasT) if (!lasAtk.length || t - lasAtk[lasAtk.length - 1] > 0.5) lasAtk.push(t);
      const avg = a => a.length > 1 ? (a[a.length - 1] - a[0]) / (a.length - 1) : null;
      out.push({ id, stage: st, attacks: atkT.length, atkGap: avg(atkT), laserAttacks: lasAtk.length, laserGap: avg(lasAtk), dmgMul: RUN.dmgMul });
    }
    return out;
  });
}

async function runs(browser, url, devices, nStages, nRuns = 3) {
  const one = async st => {
    const ctx = await browser.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(url); await pg.waitForTimeout(300);
    const r = await pg.evaluate(async st => {
      selStage = st; selNight = 1; charIdx = 0; window.__god = 0; startGame(); P.revives = 99;
      const dmgMin = new Array(10).fill(0), aliveSum = new Array(10).fill(0), aliveMax = new Array(10).fill(0), frames = new Array(10).fill(0), evos = [];
      let nEvo = 0;
      const bot = () => {   // steer away from foes, shots and laser warnings; drift toward gems when it is quiet
        let vx = 0, vy = 0;
        for (const e of enemies) { if (e.hide) continue; const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; if (d < 260) { const k = (e.boss ? 3 : 1) * (60 / d) ** 2; vx += dx / d * k; vy += dy / d * k; } }
        for (const b of ebullets) { const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy) || 1; if (d > 190 || b.vx * dx + b.vy * dy <= 0) continue;
          const sp = Math.hypot(b.vx, b.vy) || 1, px = -b.vy / sp, py = b.vx / sp, side = px * dx + py * dy >= 0 ? 1 : -1, k = 2 * (50 / d) ** 2; vx += px * side * k; vy += py * side * k; }
        for (const L of lasers) { if (L.t >= L.warn + L.fire) continue; const a = laserAngle(L), cx = Math.cos(a), cy = Math.sin(a), dx = P.x - L.x, dy = P.y - L.y, along = dx * cx + dy * cy;
          if (along < -30 || along > L.len + 30) continue; const perp = -dx * cy + dy * cx; if (Math.abs(perp) > L.w + 60) continue; const s = perp >= 0 ? 1 : -1; vx += -cy * s * 3; vy += cx * s * 3; }
        const busy = Math.hypot(vx, vy);
        if (busy < 0.3) { let g = null, gd = 420; for (const m of gems) { const d = Math.hypot(m.x - P.x, m.y - P.y); if (d < gd) { gd = d; g = m; } } if (g && gd > 1) { vx += (g.x - P.x) / gd * 0.6; vy += (g.y - P.y) / gd * 0.6; } else { vx += Math.cos(T * 0.3) * 0.4; vy += Math.sin(T * 0.3) * 0.4; } }
        const m = Math.hypot(vx, vy); joy.on = true; joy.id = -1; joy.ox = 0; joy.oy = 0; if (m < 0.05) { joy.x = 0; joy.y = 0; } else { joy.x = vx / m * 55; joy.y = vy / m * 55; }
      };
      for (let f = 0; f < 40000 && state !== 'end' && T < 600; f++) {
        if (state === 'level') { cardsReadyAt = 0; choose(0); continue; } if (state === 'chest') { closeChest(); continue; }
        if (state === 'evolve') { updateEvolve(1 / 30); updateParts(1 / 30); continue; }
        if (state !== 'play') { if (typeof resumePlay === 'function') resumePlay(); continue; }
        bot(); const m = Math.min(9, Math.floor(T / 60)), h0 = P.hp; update(1 / 30);
        dmgMin[m] += Math.max(0, h0 - P.hp); P.hp = P.maxHp;
        const alive = enemies.filter(e => !e.dead).length; aliveSum[m] += alive; aliveMax[m] = Math.max(aliveMax[m], alive); frames[m]++;
        if (P.evos.length > nEvo) { for (const nmE of P.evos.slice(nEvo)) evos.push([nmE, T]); nEvo = P.evos.length; }
        if (T >= 600) break;
        if (f % 900 === 0) await new Promise(r => setTimeout(r, 0));
      }
      joy.on = false;
      return { st, T, dmgMin, alive: aliveSum.map((s, i) => frames[i] ? s / frames[i] : null), aliveMax, evos, lvl: P.lvl, weapons: P.weapons.map(w => WEAPONS[w.id].name + (w.evo ? ' (evolved)' : ' ' + w.lvl)), girl: P.ch.name, maxHp: P.maxHp };
    }, st);
    await ctx.close(); r.errs = errs; return r;
  };
  const res = Array.from({ length: nStages }, () => []), q = [];
  for (let k = 0; k < nRuns; k++) for (let st = 0; st < nStages; st++) q.push(st);
  await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const st = q.shift(); res[st].push(await one(st)); } }));
  return res;   // res[stage] = one result per run
}

// Field scenario (Build 17): a fairer strength measure for weapons that hit one foe, push, pull or aim. A stream of
// Clockwork Tower foes (mice, moths, cuckoos, sentries; health x20 so they last) walks in from the screen edge every
// 2 s, up to 40 alive, while she moves in a slow circle (radius 160 px, 40% of her speed). Every player bonus is
// neutral and the random numbers are seeded, so before/after figures compare like with like. 60 s per form.
//   spec = { id, lvl, evo, set: 0|1|2 (gear-set tier for that weapon), girl: id, sig: 0-3 (her star tier) }
async function field(pg, spec, secs = 60) {
  await pg.reload(); await pg.waitForLoadState('load'); await pg.waitForTimeout(700);   // a fresh page each time: nothing carries over between runs
  return pg.evaluate(({ spec, secs }) => {
    let seed = 1234567; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const realRandom = Math.random, realOpen = openLevel, realMuted = Snd.muted; Math.random = rnd; realT = 0;
    Snd.muted = true;   // sound is throttled by the audio clock and draws Math.random only when it plays: the one wall-clock input to a run
    openLevel = () => { pending = 0; };   // no level-up cards: a pick would add weapons and passives and change what is measured
    try {
      selStage = 0; selNight = 1; charIdx = Math.max(0, CHARS.findIndex(c => c.id === (spec.girl || 'stella'))); window.__god = 1; startGame(); RUN.spawnMul = 0; pending = 0;
      P.bCd = 1; P.bArea = 0; P.bDmg = 0; P.bonusDmg = 1; P.bSpd = 0; P.crit = 0; P.moonlit = 0; P.trans = 0; P.meter = 0; P.vulnStop = 0; P.gmul = {};
      Object.assign(P.meta, { cd: 0, area: 0, dmg: 0 }); P.pas = {}; recalc(); P.projSpd = 1; P.dur = 1; P.knockMul = 1;
      P.gset = spec.set ? { [spec.id]: spec.set } : {}; if (spec.set === 2) P.gmul = { [spec.id]: 1.15 };
      P.onKill = spec.set && spec.id === 'lanternlight' ? [festKill] : []; if (spec.set === 2 && spec.id === 'watch') P.vulnStop = 1.2;
      P.sigT = spec.sig || 0; if (spec.sig) { const S = SIG[P.ch.id]; if (S && S.start) S.start(spec.sig); }
      const id = spec.id, fu = id.startsWith('fusion_') && FUSIONS.find(x => 'fusion_' + x.id === id);
      P.weapons = [fu ? { id, lvl: MAX_WLVL, evo: true, fused: true, parts: [fu.a, fu.b].map(q => ({ id: q, lvl: MAX_WLVL, evo: true, cd: 0, t0: 0 })), cd: 0, t0: 0 } : { id, lvl: spec.lvl, evo: !!spec.evo, cd: 0, t0: 0 }];
      if (fu) P.fusionIds = [fu.id];
      enemies.length = 0; ebullets.length = 0; RUN.cleared = 0; P.dmgBy = {};
      const pool = [['mouse', 5], ['moth', 3], ['cuckoo', 2], ['sentry', 1]], tot = 11;
      const pickType = () => { let r = rnd() * tot; for (const [t, w] of pool) { if ((r -= w) < 0) return t; } return 'mouse'; };
      const R = 160, sp = (P.spd || 150) * 0.4, om = sp / R; let ang = 0;
      joy.on = false;
      for (let f = 0; f < secs * 30; f++) {
        if (state !== 'play') { if (state === 'level') { cardsReadyAt = 0; choose(0); } else if (state === 'chest') closeChest(); else if (state === 'evolve') { updateEvolve(1 / 30); continue; } else if (typeof resumePlay === 'function') resumePlay(); }
        if (f % 60 === 0) for (let k = 0; k < 4 && enemies.filter(e => !e.dead).length < 40; k++) {
          const a = rnd() * Math.PI * 2, e = spawn(pickType(), P.x + Math.cos(a) * 430, P.y + Math.sin(a) * 430); e.hp = e.max = e.hp * 20; }
        ang += om / 30; P.x = Math.cos(ang) * R; P.y = Math.sin(ang) * R; P.fx = -Math.sin(ang); P.fy = Math.cos(ang);
        pending = 0; update(1 / 30); P.hp = P.maxHp; P.moonlit = 0; P.trans = 0; P.meter = 0;
      }
      const dmg = Object.entries(P.dmgBy).filter(([k]) => k === id || (fu && (k === fu.a || k === fu.b))).reduce((a, [, v]) => a + v, 0);
      return { id, lvl: spec.lvl, evo: !!spec.evo, set: spec.set || 0, girl: spec.girl || null, sig: spec.sig || 0, dmg: Math.round(dmg), dps: Math.round(dmg / secs * 10) / 10, cleared: RUN.cleared || 0 };
    } finally { Math.random = realRandom; openLevel = realOpen; Snd.muted = realMuted; }
  }, { spec, secs });
}
const FIELD_IDS = ['saw', 'bell', 'comets', 'spikes', 'vines', 'lanternlight'];
// Build 18: the fifteen reworks and the three new girls' weapons, at levels 1/3/5 and evolved.
const FIELD18_IDS = ['gumball', 'talisman', 'punch', 'moonblade', 'prism', 'echo', 'steam', 'watch', 'sprinkle', 'geode', 'cotton', 'grimoire', 'cane', 'heart', 'drones', 'threads', 'honey', 'blocks'];
const FIELD_GIRLS = { saw: 'rivet', bell: 'noelle', comets: 'lumi', spikes: 'quinn', vines: 'ivy' };
// The whole field table: every changed weapon at levels 1/3/5 and evolved, both fusions, set tiers and star tiers.
async function fieldTable(pg, secs = 60, only = null) {
  const out = [], want = id => !only || only.includes(id);
  for (const id of FIELD_IDS.concat(FIELD18_IDS).filter(want)) for (const [lvl, evo] of [[1, 0], [3, 0], [5, 0], [5, 1]]) out.push(await field(pg, { id, lvl, evo }, secs));
  for (const id of ['fusion_starfall', 'fusion_nightgarden'].filter(want)) out.push(await field(pg, { id, lvl: 5, evo: 1 }, secs));
  for (const id of Object.keys(FIELD_GIRLS).filter(want)) for (const set of [1, 2]) out.push(await field(pg, { id, lvl: 5, evo: 0, set }, secs));
  for (const [id, girl] of Object.entries(FIELD_GIRLS).filter(([id]) => want(id))) for (const sig of [0, 1, 2, 3]) out.push(await field(pg, { id, lvl: 5, evo: 0, girl, sig }, secs));
  return out;
}

module.exports = { weapons, laserFoes, bossLasers, runs, field, fieldTable, FIELD_IDS, FIELD18_IDS };
