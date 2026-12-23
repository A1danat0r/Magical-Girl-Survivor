// Cooler-running checks: frame pacing at 60, 90, 120 and 144 Hz, the scene standing still behind pause, level-up cards
// and results, "Cooler" effects in a crowd, the pre-drawn foe trial (looks like the live art, one stamp a foe) and the
// developer crowd test. Simulated Pixel 7 in headless Chromium: counts drawing work, not heat.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const { seedPastFirstWish } = require('./seed');
const fs = require('fs'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'mgs-cooler/');
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  await seedPastFirstWish(pg, URL);

  // ---------- Frame pacing ----------
  let r = await pg.evaluate(() => { const out = [];
    for (const hz of [60, 90, 120, 144]) for (const cap of [60, 30]) { frameAcc = 0; let n = 0; for (let i = 0; i < hz * 20; i++) if (paceFrame(1000 / hz + ((i * 7919) % 11 - 5) * 0.06, 1000 / cap)) n++; out.push({ hz, cap, fps: n / 20 }); }
    return out; });
  ok('Phone saver averages 60 in play and 30 in menus at 60, 90, 120 and 144 Hz', r.every(x => Math.abs(x.fps - x.cap) <= x.cap * 0.05), r);
  r = await pg.evaluate(() => { frameAcc = 0; paceFrame(60000, 1000 / 60); let n = 0; for (let i = 0; i < 12; i++) if (paceFrame(1000 / 120, 1000 / 60)) n++; frameAcc = 0; return n; });
  ok('no burst of frames after the app was away for a minute', r <= 7, r);

  // ---------- Still scene ----------
  const count = ms => pg.evaluate(async ms => { let n = 0; const or = window.render; window.render = () => { n++; or(); }; await new Promise(res => setTimeout(res, ms)); window.render = or; return n; }, ms);
  await pg.evaluate(() => { selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); togglePause(); shake = 0; flash = 0; });
  await pg.waitForTimeout(200);
  ok('the paused scene is not redrawn', await count(600) === 0);
  await pg.evaluate(() => { window.__n = 0; window.__or = window.render; window.render = () => { window.__n++; window.__or(); }; $('ebar').click(); }); await pg.waitForTimeout(250);
  ok('changing a display setting while paused redraws it once', await pg.evaluate(() => { const n = window.__n; window.__n = 0; $('ebar').click(); return n; }) === 1);
  await pg.waitForTimeout(250);
  const cdp = await ctx.newCDPSession(pg), size = (width, height) => cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2.625, mobile: true });
  await size(839, 412); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => { const d = cv.getContext('2d').getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data; return { n: window.__n, w: W, lit: d[0] + d[1] + d[2] }; });
  ok('turning the phone while paused redraws the scene at the new size', r.w === 839 && r.n >= 1 && r.lit > 0, r);
  await size(412, 839);
  await pg.evaluate(() => { window.render = window.__or; togglePause(); }); await pg.waitForTimeout(100);
  ok('play draws again after Resume', await count(500) > 10);
  await pg.evaluate(() => { flash = 0.4; shake = 5; pending = 1; openLevel(); }); await pg.waitForTimeout(900);
  r = await pg.evaluate(() => [flash, shake]);
  ok('level-up cards: a flash and shake fade out first, then the scene stands still', r[0] === 0 && r[1] === 0 && await count(500) === 0, r);
  await pg.evaluate(() => { cardsReadyAt = 0; choose(0); state = 'play'; endGame(false); }); await pg.waitForTimeout(900);
  ok('the results screen stands still too', await count(500) === 0);
  await pg.evaluate(() => toMenu()); await pg.waitForTimeout(100);
  ok('menus still animate', await count(500) > 5);

  // ---------- Cooler effects ----------
  r = await pg.evaluate(() => { const o = [fxName()]; for (let i = 0; i < 3; i++) { $('fx').click(); o.push(fxName() + '/' + localStorage.getItem('sg-fx') + '/' + $('fx').textContent); } return o; });
  ok('the effects button goes full, cooler, light, full and is remembered', r.join('|') === 'full|cooler/cooler/Effects: cooler|light/light/Effects: light|full/full/Effects: full', r);
  r = await pg.evaluate(() => { startGame(); const fill = n => { enemies = []; for (let i = 0; i < n; i++) spawn('slime', 100, 100); parts = []; for (let i = 0; i < 900; i++) part(0, 0, 0, 0, 1, 3, '#ffffff'); return parts.length; };
    const o = { full: fill(300) }; setFx('cooler'); o.crowd = fill(300); o.quiet = fill(100); fill(300); renderScene(); o.glow = glowK; setFx('full'); toMenu(); return o; });
  ok('cooler effects trim particles only in a crowd, and glow size is put back after drawing', r.full === 750 && r.crowd === 250 && r.quiet === 750 && r.glow === 1, r);

  // ---------- Pre-drawn foes ----------
  r = await pg.evaluate(() => { startGame(); state = 'pause'; P.weapons = []; banner = null; lightFx = true; const out = [];
    for (const type of Object.keys(FOE_ART)) for (const fl of [-1, 1]) for (const face of [-1, 1]) { let worst = 0, worstAvg = 0;
      for (let k = 0; k < 24; k++) { enemies = []; const e = spawn(type, 60, 0); e.rx = 60; e.ry = 0; e.ph = k * 0.26; e.flash = fl; e.face = face; realT = 5;
        const s = DPR * Z, R = Math.ceil(e.r * 2.2 * s), g = () => { renderScene(); return ctx.getImageData(Math.round(cv.width / 2 + 60 * s) - R, Math.round(cv.height / 2) - R, R * 2, R * 2).data; };
        stampFoes = false; const A = g(); stampFoes = true; const B = g(); let sum = 0, big = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); sum += d; if (d > 90) big++; }
        worst = Math.max(worst, big / (A.length / 4)); worstAvg = Math.max(worstAvg, sum / (A.length / 4)); }
      out.push({ type, fl, face, big: +(100 * worst).toFixed(2), avg: +worstAvg.toFixed(2) }); }
    lightFx = false; stampFoes = false; toMenu(); return out; });
  ok('pre-drawn foes match the live art in every pose, facing and hit flash (few strongly different pixels)', r.every(x => x.big < 3 && x.avg < 6), r);
  r = await pg.evaluate(() => { startGame(); P.weapons = []; enemies = []; for (let i = 0; i < 200; i++) { const e = spawn(CROWD_FOES[i % 4], (i % 20 - 10) * 12, (i / 20 | 0) * 20 - 100); e.rx = e.x; e.ry = e.y; }
    const pr = CanvasRenderingContext2D.prototype, of = pr.fill, od = pr.drawImage, n = {}; const cnt = () => { n.f = n.d = 0; renderScene(); return { ...n }; };
    pr.fill = function (...a) { n.f++; return of.apply(this, a); }; pr.drawImage = function (...a) { n.d++; return od.apply(this, a); };
    const live = cnt(); stampFoes = true; renderScene(); const st = cnt(); const el = makeElite(spawn('slime', 0, 50)); const elite = stampFoe(el, 0); stampFoes = false; pr.fill = of; pr.drawImage = od;
    const s1 = foeScale; toMenu(); return { live, st, elite, scale: Math.abs(s1 - DPR * Z) < 1e-9, art: foeRow <= foeAtlas.height }; });
  ok('200 pre-drawn foes add one stamp each and no shapes; elites keep the live art', r.st.d - r.live.d === 200 && r.live.f - r.st.f >= 1000 && r.elite === false && r.scale && r.art, r);

  // ---------- Crowd test ----------
  const save0 = await pg.evaluate(() => { SAVE.seen = {}; writeSave(); return localStorage.getItem(SAVE_KEY); });
  for (const n of [300, 1000]) {
    await pg.evaluate(n => document.querySelector(`[data-crowd="${n}"]`).click(), n);
    r = await pg.evaluate(() => { for (let i = 0; i < 240; i++) update(1 / 60); const hw = W / Z / 2 + 30, hh = H / Z / 2 + 30; return { state, n: enemies.length, on: enemies.filter(e => Math.abs(e.x - P.x) < hw && Math.abs(e.y - P.y) < hh).length, w: P.weapons.length, hp: P.hp === P.maxHp, kills, xp: P.xp }; });
    ok('crowd test ' + n + ': the full crowd is on screen, nothing dies and she is unhurt', r.state === 'play' && r.n === n && r.on > n * 0.97 && r.w === 6 && r.hp && r.kills === 0 && r.xp === 0, r);
    for (const art of [false, true]) { await pg.evaluate(a => setFoeArt(a), art); await pg.waitForTimeout(400); await pg.screenshot({ path: SHOTS + `crowd-${n}-${art ? 'predrawn' : 'live'}.png` }); }
    await pg.evaluate(() => { setFoeArt(false); togglePause(); }); ok('the foe art switch shows on the pause screen during a crowd test', await pg.isVisible('#foeart'));
    await pg.evaluate(() => $('quit').click());
  }
  r = await pg.evaluate(() => ({ s: localStorage.getItem(SAVE_KEY), state, crowdTest }));
  ok('leaving a crowd test goes to the menu and leaves the save unchanged', r.s === save0 && r.state === 'menu' && r.crowdTest === 0);

  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
})();
