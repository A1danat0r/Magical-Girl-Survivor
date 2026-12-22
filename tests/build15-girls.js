// Build 15 girls: 18 new girls, one per base weapon that had no girl. Checks the roster (28 girls, one per base
// weapon), that each new girl starts with her weapon and her passive bonus really applies, that every signature
// tier runs in a short simulated run (base and evolved), that every pose and portrait draws, and that the Girls
// screen, the Wish Pods picker and the reveal handle 28 girls without overflow. Screenshots go to OUT.
// Simulated Pixel 7 in headless Chromium: not real-device verification.
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const OUT = process.env.OUT || require('path').join(require('os').tmpdir(), 'mgs-b15-girls/');
require('fs').mkdirSync(OUT, { recursive: true });
const ok = (name, cond, info) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); if (!cond) process.exitCode = 1; };
const NEW = ['lulu', 'mimi', 'marina', 'hana', 'noelle', 'iris', 'opal', 'wren', 'quinn', 'pippa', 'nimbus', 'sunny', 'rivet', 'kiki', 'bo', 'shiori', 'akari', 'kagura'];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' | ' + (e.stack || '').split('\n')[1]));
  const load = async () => { await pg.goto(URL); await pg.waitForTimeout(400); };
  await load(); await pg.evaluate(() => localStorage.clear()); await load();
  // Past the first wish (if the build has one): Stella owned, nothing else.
  await pg.evaluate(() => { delete SAVE.fw; girlInfo('stella').stars = 1; writeSave(); }); await load();

  // ---------- Roster ----------
  let r = await pg.evaluate(NEW => {
    const ids = CHARS.map(c => c.id), base = WEAPON_IDS.slice().sort(), ws = CHARS.map(c => c.weapon).sort();
    const bad = NEW.filter(id => { const c = CHARS.find(x => x.id === id); return !c || !c.fin || !c.bonus || !c.role || !SIG[id] || SIG[id].tiers.length !== 3 || !POSE_THEME[id] || typeof c.apply !== 'function'; });
    return { n: CHARS.length, unique: new Set(ids).size, base: base.length, cover: JSON.stringify(base) === JSON.stringify(ws), bad, inPool: NEW.every(id => lockedGirls().some(c => c.id === id)) };
  }, NEW);
  ok('31 girls with unique ids (Build 18 adds three)', r.n === 31 && r.unique === 31, r);
  ok('one girl per base weapon, covering all 31', r.base === 31 && r.cover, r);
  ok('every new girl has a role, bonus, finisher, 3 signature tiers and a pose theme', r.bad.length === 0, r.bad);
  ok('all 18 new girls are in the Character Pod locked pool', r.inPool, r);

  // ---------- Starting weapon and bonus ----------
  // m(id, fn): start a run as that girl (1 star, no signature) and return fn's result; compared with Stella's.
  const bonus = await pg.evaluate(NEW => {
    const start = id => { charIdx = CHARS.findIndex(c => c.id === id); selStage = 0; selNight = 1; window.__god = 1; startGame(); pending = 0; enemies.length = 0; bullets.length = 0; zones.length = 0; };
    const foe = (type, dx, dy, armor) => { const e = spawn(type, P.x + dx, P.y + dy); e.hp = e.max = 1e9; if (armor) e.armor = armor; buildGrid(); return e; };
    const dealt = (type, armor) => { const e = foe(type, 50, 0, armor), h = e.hp; P.crit = 0; hit(e, 10, P.x, P.y, 0); enemies.length = 0; return h - e.hp; };
    const tests = {
      lulu: () => { const w = { id: 'ribbons', lvl: 1, cd: 0, ang: 0 }; WEAPONS.ribbons.update(w, 0.1); return w.ang; },
      mimi: () => { P.hp = 10; for (let i = 0; i < 400; i++) { const e = spawn('slime', P.x + 300, P.y); kill(e); } return P.hp - 10; },
      marina: () => hurtMul(),
      hana: () => P.area,
      noelle: () => P.pickup,
      iris: () => { const e = foe('slime', 60, 0), h = e.hp; P.crit = 0; const bm = { x: P.x, y: P.y, a: 0, len: 200, w: 10, dmg: 10, kind: 'laser' }; segHit(bm); enemies.length = 0; return h - e.hp; },
      opal: () => dealt('slime', 0.5) / dealt('slime'),
      wren: () => P.knockMul,
      quinn: () => P.dur,
      pippa: () => { let n = 0, d = 0; const w = { id: 'gumball', lvl: 1, cd: 0 }; foe('slime', 200, 0); for (let i = 0; i < 300; i++) { bullets.length = 0; w.cd = 0; WEAPONS.gumball.update(w, 0.01); n += bullets.length; d += bullets.filter(b => b.g2dup).length; } enemies.length = 0; return d / Math.max(1, n - d); },
      nimbus: () => { const e = foe('slime', 100, 0); curSrc = 'cotton'; addStatus(e, 'sleep', {}); curSrc = null; const d = e.st.sleep.t; enemies.length = 0; return d; },   // Build 18: sleep lasts longer near her
      sunny: () => P.speed,
      rivet: () => { const w = { id: 'saw', lvl: 1, cd: 0 }; foe('slime', 200, 0); WEAPONS.saw.update(w, 0.01); enemies.length = 0; return bullets.find(b => b.kind === 'saw').r; },
      kiki: () => { const w = { id: 'steam', lvl: 1, cd: 0, g: 1 }; foe('slime', 120, 0); WEAPONS.steam.update(w, 0.01); enemies.length = 0; return beams.find(b => b.kind === 'steam').w; },   // Build 18: the vent's jet
      bo: () => [P.maxHp, P.knockMul],
      shiori: () => { const w = { id: 'talisman', lvl: 1, cd: 0 }; foe('slime', 200, 0); WEAPONS.talisman.update(w, 0.01); enemies.length = 0; return bullets[0].pierce; },
      akari: () => { const w = { id: 'lanternlight', lvl: 1, cd: 0 }; WEAPONS.lanternlight.update(w, 0.01); return w.R; },
      kagura: () => dealt('owl') / dealt('slime'),
    };
    const out = {};
    for (const id of NEW) { start(id); const weapon = P.weapons[0].id; const mine = tests[id](); start('stella'); const base = tests[id](); out[id] = { weapon, own: CHARS.find(c => c.id === id).weapon, mine, base }; }
    state = 'menu'; return out;
  }, NEW);
  for (const id of NEW) ok(id + ' starts with her own weapon', bonus[id].weapon === bonus[id].own, bonus[id]);
  const B = bonus, ratio = id => B[id].mine / B[id].base, near = (x, y, e = 0.015) => Math.abs(x - y) < e;
  ok('Lulu: orbiting weapons spin 10% faster', near(ratio('lulu'), 1.1), B.lulu);
  ok('Mimi: defeating foes sometimes heals 1 health', B.mimi.mine >= 10 && B.mimi.mine <= 60 && B.mimi.base === 0, B.mimi);
  ok('Marina: takes 6% less damage', near(ratio('marina'), 0.94), B.marina);
  ok('Hana: attacks are 8% bigger', near(B.hana.mine - B.hana.base, 0.08), B.hana);
  ok('Noelle: gathers gems from further away', ratio('noelle') > 1.2, B.noelle);
  ok('Iris: beams deal 10% more damage', near(ratio('iris'), 1.1), B.iris);
  ok('Opal: +10% damage against armoured foes', near(B.opal.mine / B.opal.base, 1.1), B.opal);
  ok('Wren: knocks foes back further', near(ratio('wren'), 1.25), B.wren);
  ok('Quinn: ground effects last 10% longer', near(ratio('quinn'), 1.1), B.quinn);
  ok('Pippa: shots sometimes fire twice (about 10%)', B.pippa.mine > 0.05 && B.pippa.mine < 0.16 && B.pippa.base === 0, B.pippa);
  ok('Nimbus: foes asleep near her sleep 20% longer', near(ratio('nimbus'), 1.2, 0.02), B.nimbus);
  ok('Sunny: moves 8% faster', near(ratio('sunny'), 1.08), B.sunny);
  ok('Rivet: saws are 10% bigger', near(ratio('rivet'), 1.1), B.rivet);
  ok('Kiki: clouds and vents are 12% bigger', near(ratio('kiki'), 1.12), B.kiki);
  ok('Bo: +15 health and stronger knockback', B.bo.mine[0] - B.bo.base[0] === 15 && near(B.bo.mine[1] / B.bo.base[1], 1.2), B.bo);
  ok('Shiori: shots pierce 1 more foe', B.shiori.mine - B.shiori.base === 1, B.shiori);
  ok('Akari: glows reach 12% further', near(ratio('akari'), 1.12), B.akari);
  ok('Kagura: 10% more damage to bosses', near(B.kagura.mine / B.kagura.base, 1.1), B.kagura);

  // ---------- Signature tiers ----------
  // Each tier: a run at 5, 7 or 10 stars with her weapon at level 5 among foes; tier 3 also evolved. Counts what the
  // weapon created with and without the signature, so a silent no-op tier shows up.
  const sig = await pg.evaluate(NEW => {
    const out = {};
    const run = (id, stars, evo, secs) => {
      girlInfo(id).stars = stars; charIdx = CHARS.findIndex(c => c.id === id); selStage = 0; selNight = 1; window.__god = 1; startGame(); pending = 0;
      const ch = CHARS[charIdx]; P.weapons = [{ id: ch.weapon, lvl: 5, evo, cd: 0, t0: T }];
      let made = 0; const n0 = () => bullets.length + zones.length + strikes.length + rings.length + beams.length;
      for (let i = 0; i < secs * 30; i++) {
        if (enemies.length < 40) for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283; spawn('slime', P.x + Math.cos(a) * rand(80, 300), P.y + Math.sin(a) * rand(80, 300)); }
        pending = 0; P.xp = 0; const a = n0(); if (__sg.state !== 'play') __sg.step(1); __sg.step(1); made += Math.max(0, n0() - a);
      }
      const res = { sigT: P.sigT, made, state: __sg.state }; state = 'menu'; girlInfo(id).stars = 0; return res;
    };
    for (const id of NEW) out[id] = { t0: run(id, 1, false, 10), t1: run(id, 5, false, 5), t2: run(id, 7, false, 6), t3: run(id, 10, false, 11), t3e: run(id, 10, true, 11) };
    return out;
  }, NEW);
  for (const id of NEW) { const s = sig[id];
    ok(id + ' signature tiers 1-3 switch on at 5/7/10 stars and run (base and evolved)', s.t0.sigT === 0 && s.t1.sigT === 1 && s.t2.sigT === 2 && s.t3.sigT === 3 && s.t3e.sigT === 3 && s.t3.made > 0 && s.t3e.made > 0,
      { made: [s.t0.made, s.t1.made, s.t2.made, s.t3.made, s.t3e.made] }); }
  ok('no page errors during signature runs', errs.length === 0, errs.slice(0, 5));

  // ---------- Poses and portraits ----------
  r = await pg.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 1500; const c = cv.getContext('2d'), fails = [];
    CHARS.forEach((ch, i) => { const x = 100 + (i % 6) * 200, y = 160 + Math.floor(i / 6) * 290;
      try { c.fillStyle = POSE_THEME[ch.id][0]; c.fillRect(x - 100, y - 160, 200, 290); drawPose(c, ch, 2.3, x, y + 40, 2.4); drawGirl(c, x + 70, y + 100, 1, ch, 1, 1, true); } catch (e) { fails.push(ch.id + ': ' + e.message); }
      c.fillStyle = '#fff'; c.font = '16px Fredoka, sans-serif'; c.fillText(ch.name, x - 90, y + 115); });
    return { fails, png: cv.toDataURL() };
  });
  require('fs').writeFileSync(OUT + 'poses-all.png', Buffer.from(r.png.split(',')[1], 'base64'));
  ok('all 28 poses and in-game sprites draw without errors', r.fails.length === 0, r.fails);

  // ---------- Girls screen with 28 girls ----------
  await pg.evaluate(() => { for (const id of ['lulu', 'kagura', 'pippa', 'nimbus']) girlInfo(id).stars = 1; girlInfo('mimi').shards = 4; writeSave(); showScreen('menu'); });
  await pg.waitForTimeout(400);
  r = await pg.evaluate(() => { const g = $('chars'), cards = [...g.querySelectorAll('.ch')], W = document.documentElement.clientWidth;
    return { cards: cards.length, overflowX: document.documentElement.scrollWidth > W + 1 || cards.some(c => c.getBoundingClientRect().right > W + 1), drawn: cards.every(c => c.querySelector('canvas').width > 0), scrolls: $('menu').scrollHeight >= $('menu').clientHeight }; });
  ok('Girls screen lists 31 girls with portraits and no sideways overflow', r.cards === 31 && !r.overflowX && r.drawn, r);
  await pg.screenshot({ path: OUT + 'girls-screen.png' });
  await pg.evaluate(() => { girlView = CHARS.findIndex(c => c.id === 'kagura'); renderGirls(); $('girlHero').scrollIntoView(); }); await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + 'girls-kagura.png' });
  r = await pg.evaluate(() => [...document.querySelectorAll('#sigPanel .sig')].length); ok('Girls screen shows her 3 signature upgrades', r === 3, r);

  // ---------- Wish Pods: focus picker, results and reveal ----------
  await pg.evaluate(() => { pickKind = 'girl'; showScreen('picker'); }); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => { const cards = [...$('pickList').querySelectorAll('[data-pick]')], W = document.documentElement.clientWidth; return { n: cards.length, overflowX: cards.some(c => c.getBoundingClientRect().right > W + 1) }; });
  ok('Wish Pods girl picker lists all 31 without overflow', r.n === 31 && !r.overflowX, r);
  await pg.screenshot({ path: OUT + 'picker.png' });
  await pg.evaluate(() => { showScreen('summon'); playSummon('char', [{ pod: 'char', rar: 5, full: true, girl: 'kagura', isNew: true, shards: 20 }]); });
  const shots = [];
  for (let i = 0; i < 40; i++) { await pg.waitForTimeout(250); const ph = await pg.evaluate(() => SFX && SFX.phase); if (ph === 'pose' && !shots.length) { await pg.waitForTimeout(900); await pg.screenshot({ path: OUT + 'reveal-kagura.png' }); shots.push(ph); break; } }
  ok('reveal reaches the pose for a new girl', shots[0] === 'pose', shots);
  await pg.evaluate(() => sfxEnd()); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => ({ res: !$('sumRes').classList.contains('hidden'), txt: $('sumRes').textContent.includes('Kagura') }));
  ok('wish results name the new girl', r.res && r.txt, r);
  await pg.evaluate(() => { const res = ['lulu', 'mimi', 'marina', 'hana', 'noelle', 'iris', 'opal', 'wren', 'quinn', 'pippa'].map((g, i) => ({ pod: 'char', rar: i ? 1 : 5, full: !i, isNew: !i, girl: g, shards: i ? 3 : 20 })); SFX = { pod: 'char', res, top: 5, full: res[0], rm: true, t: 0 }; showSumResults(); });
  await pg.waitForTimeout(300);
  r = await pg.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('#sumRes .sumtile')].filter(t => t.getBoundingClientRect().right > W + 1).length; });
  ok('a x10 result with new girls fits on screen', r === 0, r);
  await pg.screenshot({ path: OUT + 'results-x10.png' });
  await pg.evaluate(() => { SFX = null; $('summonFx').classList.add('hidden'); });

  // ---------- In-game look ----------
  for (const id of ['mimi', 'rivet', 'nimbus']) {
    await pg.evaluate(id => { girlInfo(id).stars = 10; charIdx = CHARS.findIndex(c => c.id === id); selStage = 0; selNight = 1; window.__god = 1; startGame(); pending = 0;
      P.weapons[0].lvl = 5; for (let i = 0; i < 20; i++) { const a = i * 0.9; spawn('slime', P.x + Math.cos(a) * 200, P.y + Math.sin(a) * 200); } __sg.step(150); }, id);
    await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + 'ingame-' + id + '.png' });
    await pg.evaluate(() => { state = 'menu'; });
  }
  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  await b.close();
})();
