// Builds the game reference spreadsheet (enemies, bosses, girls, weapons, gear, rules) from the game's own
// definitions: it loads index.html in headless Chromium and reads the live data tables (ETYPES, STAGES, CHARS,
// WEAPONS, GSET, SIG, PASSIVES, ...), so numbers come from the code, not from memory. Rules that exist only as
// code (enemy attack timings, telegraphs, rewards) are written out below by hand from the source and say which
// file they come from: re-check those when that code changes.
//
// Usage: PLAYWRIGHT=<path to playwright> EXCELJS=<path to exceljs> node tools/build-reference.js [out.xlsx]
// Documentation only: it changes no game file. The measured tabs (Weapon stats, laser timings, Night 1 runs) take
// about two minutes; set SKIP_SIMS=1 to leave them out.
const path = require('path'), fs = require('fs'), crypto = require('crypto'), { execSync } = require('child_process');
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const SIMS = require('./reference-sims');   // measured tables: weapons, laser timings, Night 1 runs
const ExcelJS = require(process.env.EXCELJS || 'exceljs');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'MGS-Reference.xlsx'));

(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + path.join(ROOT, 'index.html')); await pg.waitForTimeout(500);
  const D = await pg.evaluate(() => {
    const plain = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'function' ? undefined : v));
    return {
      BUILD, ETYPES: plain(ETYPES), STAGES: plain(STAGES), BOSS_POOLS: plain(BOSS_POOLS), BOSS_TEMPO: plain(BOSS_TEMPO),
      shotBase: STAGES.map((_, s) => bossShotBase(s)), stageMul: STAGES.map((_, s) => stageMul(s)),
      nightMul: [1, 2, 3, 4, 5, 6].map(n => nightMul(n)), TWISTS: plain(TWISTS), BEH_TEXT: plain(BEH_TEXT), PAT_TEXT: plain(PAT_TEXT),
      CHARS: plain(CHARS), SIG: Object.fromEntries(Object.entries(SIG).map(([k, v]) => [k, v.tiers])), SIG_AT, STAR_COST, MAX_STARS,
      WEAPONS: plain(WEAPONS), WEAPON_IDS, FUSIONS: plain(FUSIONS), PASSIVES: plain(PASSIVES), GSET: plain(GSET),
      ORB_POP, ORB_CLEAR_CD, GEAR_SLOTS: plain(GEAR_SLOTS), GEAR_STAT, GEAR_CAP, GEAR_MAX, LASER, LASER_REWORK, LASER_FOES, LASER_KIND, RARITY: plain(RARITY), GEAR_ODDS, GEAR_EPIC_PITY,
      CHAR_ODDS: plain(CHAR_ODDS), CHAR_PITY, CHAR_EPIC_PITY, FULL_NEW_BONUS, FULL_DUP_SHARDS, FOCUS_SHARE, SET_FOCUS_SHARE, PULL_COST, PULL10_COST, OVERFLOW_DUST,
      FLOWERS: plain(FLOWERS), CURSE: plain(CURSE), LB_STATS: plain(LB_STATS), LB_STEP, LB_WT, BLOOM_COST, TALENTS: plain(TALENTS), DAILY_POOL, WEEKLY_POOL, MISSION_REWARD, PASS: plain(PASS),
      missionText: Object.fromEntries(Object.entries(MISSION_KINDS).map(([k, v]) => [k, [...DAILY_POOL, ...WEEKLY_POOL].filter(p => p[0] === k).map(p => v.text(p[1]))])),
      K: { MAX_WEAPONS, MAX_WLVL, MAX_PLVL, MAX_CHARMS, METER, OWL_AT, QUEEN_AT, SWARMS, MAXE, WIND: plain(WIND) },
      need: Array.from({ length: 30 }, (_, i) => needFor(i + 1)),
    };
  });
  // Boss laser cycles from the code: each pattern's pause (PAT_CD, default 2.4 s) divided by the boss's tempo.
  const BL = await pg.evaluate(() => Object.fromEntries(Object.keys(LASER_REWORK).map(id => { const t = BOSS_TEMPO[id] || 1, pat = ETYPES[id].pat;
    const q = pat.map(p => [p, (PAT_CD[patInfo(p).k] || 2.4) / t]); return [id, { tempo: t, pat: q, cycle: q.reduce((a, x) => a + x[1], 0) }]; })));
  const M = process.env.SKIP_SIMS ? null : { weapons: await SIMS.weapons(pg), foes: await SIMS.laserFoes(pg), bosses: await SIMS.bossLasers(pg), field: await SIMS.fieldTable(pg, 60),
    runs: await SIMS.runs(b, 'file://' + path.join(ROOT, 'index.html'), devices, D.STAGES.length) };
  if (M) for (const rs of M.runs) for (const r of rs) errs.push(...r.errs);
  await b.close();
  if (errs.length) throw new Error('Page errors: ' + errs.join('; '));

  // Source fingerprint: branch, commit, uncommitted file count and a hash of the game files.
  const sh = c => { try { return execSync(c, { cwd: ROOT }).toString().trim(); } catch (_) { return '?'; } };
  const files = ['index.html', 'css/style.css', ...fs.readdirSync(path.join(ROOT, 'js')).sort().map(f => 'js/' + f)];
  const hash = crypto.createHash('sha256'); for (const f of files) hash.update(fs.readFileSync(path.join(ROOT, f)));
  const SRC = { branch: sh('git branch --show-current'), commit: sh('git rev-parse --short HEAD'), dirty: sh('git status --short').split('\n').filter(Boolean).length, hash: hash.digest('hex').slice(0, 16) };

  const wb = new ExcelJS.Workbook(); wb.creator = 'Magical Girl Survivors reference generator'; wb.created = new Date();
  const FONT = { name: 'Arial', size: 10 }, HEAD = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  const sheet = (name, cols, rows, opts = {}) => {
    const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: (opts.top || 0) + 1, xSplit: opts.xSplit || 0 }] });
    let r0 = 1;
    if (opts.note) { ws.getCell(1, 1).value = opts.note; ws.getCell(1, 1).font = { ...FONT, italic: true }; ws.mergeCells(1, 1, 1, cols.length); ws.getRow(1).height = 30; ws.getCell(1, 1).alignment = { wrapText: true, vertical: 'top' }; r0 = 2; }
    const hr = ws.getRow(r0); cols.forEach((c, i) => { const cell = hr.getCell(i + 1); cell.value = c[0]; cell.font = HEAD; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4A3A7A' } }; cell.alignment = { wrapText: true, vertical: 'middle' }; ws.getColumn(i + 1).width = c[1]; });
    rows.forEach((row, j) => { const rr = ws.getRow(r0 + 1 + j); row.forEach((v, i) => { const cell = rr.getCell(i + 1); cell.value = v === undefined || v === null ? '' : v; cell.font = FONT; cell.alignment = { wrapText: true, vertical: 'top' }; if (cols[i][2]) cell.numFmt = cols[i][2]; }); if (j % 2) rr.eachCell({ includeEmpty: true }, c => c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4F0FA' } }); });
    ws.autoFilter = { from: { row: r0, column: 1 }, to: { row: r0 + rows.length, column: cols.length } };
    if (opts.top !== undefined) ws.views = [{ state: 'frozen', ySplit: r0, xSplit: opts.xSplit || 0 }];
    return ws;
  };
  const E = D.ETYPES, S = D.STAGES, nm = id => (E[id] || {}).name || id, pct = x => Math.round(x * 1000) / 10 + '%';
  const stagesOf = id => S.map((s, i) => s.enemies.some(e => e[0] === id) ? i + 1 : 0).filter(Boolean);
  const NEW_STAGES = ['lagoon', 'sky', 'carnival', 'snow', 'library'];

  // ---------- About ----------
  const about = [
    ['What this is', 'A reference log of the game generated from its code: enemies, bosses, stages and scaling, girls, weapons, charms, gear and sets, and the main progression and combat rules.'],
    ['Game build', D.BUILD],
    ['Source', `Repository branch "${SRC.branch}", based on commit ${SRC.commit}, with ${SRC.dirty} uncommitted changed or new files${SRC.dirty ? ' (this build is not committed yet)' : ''}. Game-file fingerprint ${SRC.hash}.`],
    ['Measured tabs', M ? 'Weapon stats, Weapon field, the laser columns of Foes, Boss laser timings and Night 1 runs are measured in simulated play (see each tab\'s note); the numbers move a little from one generation to the next.' : 'Left out of this copy (SKIP_SIMS).'],
    ['Generated', new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC'],
    ['How numbers were taken', 'Read from the game\'s data tables while it runs (ETYPES, STAGES, BOSS_POOLS, CHARS, SIG, WEAPONS, FUSIONS, PASSIVES, GSET, gear, wish, garden and mission tables). Attack timings, telegraphs and rules that exist only as code were copied by hand from the named source file and line logic.'],
    ['Units', 'Distance in game pixels (her body radius is 14; the screen is roughly 400-450 px wide on a phone). Speed in pixels per second. Time in seconds. Touch damage is per second of contact; shot damage is per hit.'],
    ['Health and damage shown', 'Base values (Stage 1, Night 1) unless a column says otherwise. See "Scaling" for how stage, Night and run time multiply them.'],
    ['Refresh', 'Run tools/build-reference.js (see docs/HANDOVER.md, "Reference spreadsheet") after any change to the game, and re-check the hand-written rows marked "from code" when that code changed.'],
    ['Placeholders', 'Most balance numbers are still marked as placeholders in the code, to tune after playtesting.'],
  ];
  sheet('About', [['Item', 24], ['Detail', 120]], about);

  // ---------- Stages ----------
  const gimText = { none: 'No terrain rule', crystals: 'Crystal pillars bounce her shots and block foes (game.js)', sticky: 'Sticky candy patches slow her to 55% speed (game.js)',
    conveyor: 'Conveyor belts carry her at 95 px/s (game.js)', moonbeam: 'Every 8 s a moonbeam circle (70 px radius, 6 s) appears 150 px away; standing in it gives +30% damage for 5 s (game.js)',
    tide: 'Tide currents push her sideways at 92 px/s (stages2.js)', wind: `Every ${D.K.WIND.every} s: ${D.K.WIND.warn} s of faint warning streaks, then a ${D.K.WIND.gust} s gust (force ${D.K.WIND.force}) that pushes foes and all shots (stages2.js)`,
    rides: 'Spinning rides carry her round and outward; after 0.7 s on one she is flung off (stages2.js)', ice: 'Ice patches: her movement follows the stick slowly, so she glides and turns wide (stages2.js)',
    ink: 'Ink pools halve her speed; up to 5 floating pages drift near her and each soaks 8 enemy shots (stages2.js)' };
  sheet('Stages', [['#', 5], ['Stage', 20], ['Added', 10], ['Terrain rule', 46], ['Foes (start s, weight)', 40], ['Swarm foes', 22], ['Minibosses (5:00)', 34], ['Main bosses (10:00)', 34], ['Foe health ×', 10, '0.00'], ['Damage ×', 10, '0.00'], ['Boss shot damage (base)', 12, '0.0'], ['Clear Stardust (Night 1)', 12], ['Spawn distance ×', 10], ['Win text', 24]],
    S.map((s, i) => [i + 1, s.name, NEW_STAGES.includes(s.id) ? 'Build 15' : 'Before Build 15', gimText[s.gimmick] || s.gimmick + ': ' + s.sub, s.enemies.map(e => `${nm(e[0])} (${e[1]} s, ${e[2]})`).join('; '),
      s.swarm.map(nm).join(', '), D.BOSS_POOLS[i].mid.map(nm).join(', '), D.BOSS_POOLS[i].boss.map(nm).join(', '), D.stageMul[i].hp, D.stageMul[i].dmg, D.shotBase[i], 100 + 50 * i, s.far || 1, s.win]),
    { note: 'One miniboss and one main boss are picked at random from each pool every run (the first in each list is the stage\'s original). Weights set how often a foe spawns once its start time has passed.' });

  // ---------- Scaling (with live formulas) ----------
  const ws = wb.addWorksheet('Scaling', { views: [{ state: 'frozen', ySplit: 4, xSplit: 2 }] });
  ws.getCell('A1').value = 'Health and damage multipliers by stage and Night. Foe health also rises by (1 + seconds/90) during a run, and foe speed by up to +35% (reached at 10:00). Boss health ignores the stage multiplier (each boss has its own); boss and foe damage use both. Cells in the grids are formulas.';
  ws.mergeCells('A1:N1'); ws.getRow(1).height = 42; ws.getCell('A1').alignment = { wrapText: true, vertical: 'top' }; ws.getCell('A1').font = { ...FONT, italic: true };
  ws.getCell('A2').value = 'Night health base'; ws.getCell('B2').value = 1.6; ws.getCell('C2').value = 'Night damage base'; ws.getCell('D2').value = 1.25; ws.getCell('E2').value = 'Night Stardust base'; ws.getCell('F2').value = 1.5;
  ['B2', 'D2', 'F2'].forEach(c => { ws.getCell(c).font = { ...FONT, color: { argb: 'FF0000FF' } }; });
  ws.getCell('G2').value = 'From nightMul in stages.js: health 1.6^(Night-1), damage 1.25^(Night-1), spawns +10% per Night, Stardust 1.5^(Night-1).';
  const hdr = ['#', 'Stage', 'Stage health ×', 'Stage damage ×', 'Night 1 health', 'Night 2 health', 'Night 3 health', 'Night 4 health', 'Night 5 health', 'Night 1 damage', 'Night 2 damage', 'Night 3 damage', 'Night 4 damage', 'Night 5 damage'];
  hdr.forEach((h, i) => { const c = ws.getCell(4, i + 1); c.value = h; c.font = HEAD; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4A3A7A' } }; c.alignment = { wrapText: true }; ws.getColumn(i + 1).width = i === 1 ? 22 : 11; });
  S.forEach((s, i) => {
    const r = 5 + i; ws.getCell(r, 1).value = i + 1; ws.getCell(r, 2).value = s.name;
    ws.getCell(r, 3).value = D.stageMul[i].hp; ws.getCell(r, 4).value = D.stageMul[i].dmg;
    [3, 4].forEach(c => { ws.getCell(r, c).numFmt = '0.00'; ws.getCell(r, c).font = { ...FONT, color: { argb: 'FF0000FF' } }; });
    for (let n = 1; n <= 5; n++) {
      ws.getCell(r, 4 + n).value = { formula: `C${r}*$B$2^(${n}-1)`, result: D.stageMul[i].hp * 1.6 ** (n - 1) };
      ws.getCell(r, 9 + n).value = { formula: `D${r}*$D$2^(${n}-1)`, result: D.stageMul[i].dmg * 1.25 ** (n - 1) };
      ws.getCell(r, 4 + n).numFmt = ws.getCell(r, 9 + n).numFmt = '0.00';
    }
    for (let c = 1; c <= 14; c++) if (!ws.getCell(r, c).font || !ws.getCell(r, c).font.color) ws.getCell(r, c).font = FONT;
  });
  const tr = 17; ws.getCell(tr, 1).value = 'Endless Nights twists: Night n adds the first (n-1) twists of a per-save shuffled order (stages.js, game.js).'; ws.getCell(tr, 1).font = { ...FONT, bold: true }; ws.mergeCells(tr, 1, tr, 14);
  Object.entries(D.TWISTS).forEach(([k, t], j) => { ws.getCell(tr + 1 + j, 2).value = t.name; ws.getCell(tr + 1 + j, 3).value = t.desc; ws.mergeCells(tr + 1 + j, 3, tr + 1 + j, 14); [2, 3].forEach(c => ws.getCell(tr + 1 + j, c).font = FONT); });
  const tw = { bursting: 'Foes under 16 px radius: 30% chance to leave a puddle (24 px, 3 s, 8 damage/s × damage multiplier)', restless: 'Flyers ×1.3 speed', elitehour: 'Elite every 60 s instead of 120 s', bloodmoon: 'Below half health a boss attacks 1.6× as often', thorny: 'Standing still over 1.5 s: 8 damage/s × damage multiplier' };
  Object.keys(D.TWISTS).forEach((k, j) => { const c = ws.getCell(tr + 1 + j, 3); c.value = D.TWISTS[k].desc + ' — from code: ' + tw[k]; });

  // ---------- Foes ----------
  const ATK = {   // from game.js updateEnemies / kill and stages2.js BEH2 / KILL2 (shot damage is × the damage multiplier)
    undefined: 'Touch only', split: 'On defeat splits into 2 small copies (35% health, no experience)', ranged: 'Keeps 210-260 px away; 1 aimed shot every 2.6 s (speed 150, damage 7)',
    armor: 'Takes 50% damage', hop: 'Lunges at 250 px/s for 0.3 s of every 1.2 s', poison: 'Drops a poison puddle every 1.6 s (24 px, 3 s, 8 damage/s)',
    shield: 'Takes 60% damage; no knockback', swarm: 'Spawns in packs of 5', turret: 'Appears 240-340 px from her and stands still; 1 aimed shot every 2.2 s (speed 170, damage 8)',
    dive: 'Every 3 s lunges at her (burst speed 380)', blink: 'Teleports: see the Telegraphs tab', burst: 'On defeat 8 flames in a ring (speed 95, damage 6, 3 s)',
    tank: 'No knockback', spore: 'Within 420 px, a ring of 5 spores every 4.2 s (speed 75, damage 6)', lob: 'Keeps 200-250 px away; within 460 px a fan of 3 every 2.8 s (speed 135, damage 7)',
    gunner: 'Circles at 220-290 px; within 480 px a burst of 3 bolts 0.16 s apart every 3.2 s (speed 175, damage 6)',
    drift: 'Drifts in a wavy line', weave: 'Darts in, weaving side to side', seeds: 'Wavy drift; on defeat 2 slow seeds (speed 80, damage 6, 2.2 s)',
    pop: 'Wavy drift; on defeat 4 shots (speed 85, damage 6, 2.2 s)', clam: 'Stops at 260 px; within 420 px a fan of 3 pearls every 2.8 s (speed 95, damage 7)',
    shellup: 'Every 5 s hides in its shell for 1.6 s (stops, takes 15% damage); no knockback', kite: 'Hovers at 230-300 px; within 460 px a pair of shots every 2.6 s (speed 140, damage 7)',
    regrow: 'No knockback; after 2 s without being hit heals 5% of max health per second', jack: 'Stops at 250 px; within 440 px a ring of 6 every 3.2 s (speed 110, damage 7)',
    charge: 'No knockback; within 380 px every 3.6 s rears up for 0.6 s (gold ring), then charges (burst speed 430)', slide: 'Moves at 60% speed; within 420 px every 2.4 s a belly glide (burst speed 330)',
    frost: 'Keeps 210-270 px away; within 460 px a fan of 3 icicles every 2.5 s (speed 125, damage 7)',
    throw: 'No knockback; within 420 px every 4.2 s a snowball (speed 115, damage 9) that bursts after 1.3 s into 6 shots (speed 150, 80% damage)',
    inkburst: 'On defeat 6 ink drops (speed 90, damage 6, 2.4 s)', quill: 'Circles at 220-300 px; within 470 px 3 quills 0.18 s apart every 3 s (speed 175, damage 7)',
    pages: 'No knockback; within 440 px a slow ring of 8 pages every 4 s (speed 85, damage 8)',
    ...Object.fromEntries(Object.entries(D.LASER_KIND).map(([id, K]) => ['laser_' + K.kind, 'Build 16 laser foe (' + nm(id) + '), only from 6:00 (at most 5 alive). Keeps ' + K.near + '-' + K.far + ' px away' + (K.root ? ' and stops for good once within ' + K.root + ' px' : '') + '; within 520 px every 4.6-5.6 s it attacks: ' + K.text.toLowerCase() + '. Damage ' + K.dmg + ' per beam' + (K.w ? ', half-width ' + K.w : '') + (K.len ? ', ' + K.len + ' px long' : '') + (K.sweep ? ', turns ' + K.sweep + ' rad over ' + K.fire + ' s' : '') + '. Each beam shows a 1 s see-through copy first (opacity 0.4 rising to 0.6), fires for 0.3 s and hits once. Defeating it during the warning cancels its beams'])),
  };
  const foes = Object.entries(E).filter(([, d]) => !d.boss);
  // Laser foes (Build 16): timings from lasers.js, attack spacing measured (60 s alone at 300 px on its own stage).
  const LF = {}; for (const sid in D.LASER_FOES) { const id = D.LASER_FOES[sid][0], K = D.LASER_KIND[id], st = S.findIndex(x => x.id === sid), m = M && M.foes.find(f => f.id === id);
    LF[id] = { dmg: K.dmg, dmgStage: Math.round(K.dmg * D.stageMul[st].dmg * 10) / 10, beams: m ? Math.round(m.beams) : '',
      warn: K.kind === 'repeat' ? D.LASER.warn + ' (second beam ' + (D.LASER.warn + K.gap) + ')' : K.kind === 'dart' ? D.LASER.warn + ' (after a 0.35 s dart)' : D.LASER.warn,
      fire: K.fire || D.LASER.fire, every: m ? Math.round(m.gapAvg * 10) / 10 + ' (' + Math.round(m.gapMin * 10) / 10 + '-' + Math.round(m.gapMax * 10) / 10 + ')' : '4.6-5.6 (code)',
      tele: 'Stops and its eye turns red; a see-through copy of each beam (opacity 0.4 rising to 0.6) for the warning time' + (K.sweep ? ', plus where the sweep ends and the arc between' : '') + '. Defeating it during the warning cancels its beams. From 6:00, at most 5 alive.' }; }
  sheet('Foes', [['Foe', 18], ['id', 11], ['Stages', 8], ['Health', 8], ['Speed', 7], ['Touch damage/s', 9], ['Radius', 7], ['XP gem', 6], ['Flyer', 6], ['Most alive at once', 9], ['Behaviour', 10], ['Bestiary text', 40], ['Attack details (from code)', 62],
    ['Laser damage per beam (base)', 9], ['Laser damage on its stage', 9, '0.0'], ['Beams per attack', 8], ['Laser warning (s)', 11], ['Beam lasts (s)', 8], ['Attacks every (s, measured: average (range))', 14], ['Laser telegraph', 44]],
    foes.map(([id, d]) => { const l = LF[id]; return [d.name, id, stagesOf(id).join(', '), d.hp, d.spd, d.dmg, d.r, d.xp, d.flyer ? 'Yes' : '', d.max || '', d.beh || 'walk', D.BEH_TEXT[d.beh] || D.BEH_TEXT.undefined, ATK[d.beh] || '',
      ...(l ? [l.dmg, l.dmgStage, l.beams, l.warn, l.fire, l.every, l.tele] : ['', '', '', '', '', '', ''])]; }),
    { note: 'Base values (Stage 1, Night 1, start of run). Multiply health and damage by the Scaling tab. Every foe also hurts by touch. Elites (every 120 s, or 60 s with Elite Hour) have 12× health, 1.5× size and damage, no knockback, and drop a treasure chest. Laser columns: the ten Build 16 laser foes; "on its stage" = base × that stage\'s damage multiplier (Night 1); attack spacing measured with the foe alone at 300 px for 60 s.' });

  // ---------- Telegraphs ----------
  const tele = Object.values(E).filter(d => d.boss && (d.pat || []).includes('teleport')).map(d => d.name).join(', ');
  sheet('Telegraphs', [['Who', 22], ['Event', 18], ['Warning shown', 50], ['Timing and distance', 46], ['Source', 26]], [
    ['Shadow Fox (Stage 10)', 'Disappearance', 'None. It vanishes with no advance warning; only a small orange puff (8 particles) at the moment it goes.', 'Fires when its 3.6 s cooldown is up and she is within 500 px. Cooldown starts at a random 0-2 s.', 'game.js updateEnemies, case blink'],
    ['Shadow Fox (Stage 10)', 'While hidden', 'It is invisible and cannot hurt her by touch.', 'Lasts 0.45 s.', 'game.js (e.hide)'],
    ['Shadow Fox (Stage 10)', 'Reappearance', 'Yes: a dashed orange circle marks the landing spot, shrinking from 2.2× to 1× its size and brightening over the 0.45 s, then a second orange puff when it lands.', 'Lands 165 px from where she was at the moment it vanished (random direction); the spot does not follow her if she moves.', 'game.js line ~586 (marker) and case blink'],
    ['Teleporting bosses: ' + tele, 'Disappearance', 'None before it happens; a large puff (20 particles) as it goes.', 'Part of the boss pattern cycle.', 'bosses.js bossPattern, case teleport'],
    ['Teleporting bosses (same ones)', 'Reappearance', 'None: no landing marker. It appears instantly with a second puff.', 'Appears 240 px from her in a random direction and at once fires a ring of 8 shots (speed 140, boss shot damage).', 'bosses.js case teleport'],
    ['Bosses with a charge (dash)', 'Charge', 'None: no wind-up or marker.', 'Lunge at burst speed 560 toward her.', 'bosses.js case dash'],
    ['Carousel Horse (Stage 7)', 'Charge', 'Yes: it stops, tilts back and shows a gold ring for 0.6 s.', 'Within 380 px, every 3.6 s; then charges at burst speed 430.', 'stages2.js BEH2.charge, drawMonster2 horse'],
    ['Boss "rain" pattern', 'Falling shots', 'The shots start on a circle 290 px around her and move slowly (105 px/s), so they can be seen coming.', '8 shots per volley.', 'bosses.js case rain'],
    ['Boss "burst" pattern', 'Splitting orb', 'A big orb (radius 15) is visible before it splits.', 'Splits after 1.1 s into 10 shots.', 'bosses.js case burst'],
    ['Sky Garden Isles wind', 'Gust', 'Yes: faint streaks show the wind direction for 1.2 s before it blows.', `Every ${D.K.WIND.every} s; gust lasts ${D.K.WIND.gust} s.`, 'stages2.js stageTick2, drawStage2'],
    ['Snow Yeti (Stage 8)', 'Snowball', 'The big snowball is visible before it bursts.', 'Bursts after 1.3 s into 6 shots.', 'stages2.js BEH2.throw'],
    ['Stage laser foes (' + Object.entries(D.LASER_FOES).map(([sid, f]) => f[1] + ' in ' + D.STAGES.find(st => st.id === sid).name).join(', ') + '; from 6:00)', 'Laser', 'Yes: it stops, its eye turns red and a see-through copy of every beam (same width, colour and white core; opacity 0.4 rising to 0.6) shows the exact paths. A sweeping beam also shows where it ends and the arc between. Drawn above all weapon effects.', 'Warning 1.0 s, then 0.3 s beams (the Spotlight Bulb sweeps for 0.9 s; the Reading Glass fires its second beam 0.6 s after the first). Each foe has its own laser pattern (see Foes). Defeating it during the warning cancels its beams.', 'lasers.js BEH2.laser, drawLasers'],
    ['Bosses with laser attacks (' + Object.keys(D.LASER_REWORK).map(nm).join(', ') + ')', 'Laser fan / cross', 'Yes: the same see-through beam copies, one per beam, from where the boss stands when it starts.', 'Warning 1.1 s, then 0.3 s beams (laser:n = n beams fanned at her 0.34 rad apart; cross = 4 beams in a plus, 1100 px, turning each time). Damage 1.5 × the boss shot base, once per beam.', 'lasers.js bossPattern wrapper'],
    ['Boss arrival', 'Banner', '"Something stirs in <stage>..." 10 s before the main boss; a name banner when each boss arrives.', 'Miniboss at 5:00, main boss at 10:00.', 'game.js spawner'],
  ], { note: 'Checked against the code on the date in About. The bestiary text for the Shadow Fox ("Vanishes without warning... a dashed circle marks where it will land") matches the code.' });

  // ---------- Bosses ----------
  const patWord = p => { const [k, a, c] = p.split(':'); return k === 'summon' ? `calls ${c || 8} ${nm(a)}` : (D.PAT_TEXT[k] || k) + (a ? ' (' + a + ')' : ''); };
  const bossRows = [];
  S.forEach((s, i) => ['mid', 'boss'].forEach(k => D.BOSS_POOLS[i][k].forEach((id, j) => { const d = E[id];
    bossRows.push([i + 1, s.name, k === 'mid' ? 'Miniboss' : 'Main boss', d.name, id, j === 0 ? 'Original' : '', d.hp, d.spd, d.dmg, d.r, d.flyer ? 'Yes' : '', d.count || 1, d.pat.map(patWord).join(' → '), Math.round((D.BOSS_TEMPO[id] || 1) * 100) / 100, D.shotBase[i]]); })));
  sheet('Bosses', [['#', 5], ['Stage', 18], ['Role', 10], ['Boss', 24], ['id', 12], ['Pool', 8], ['Health (Night 1)', 10, '#,##0'], ['Speed', 7], ['Touch damage/s', 9], ['Radius', 7], ['Flyer', 6], ['Count', 6], ['Attack cycle (in order)', 60], ['Tempo ×', 8, '0.00'], ['Shot damage base', 9, '0.0']],
    bossRows, { note: 'Boss health is the same on every stage it appears (only Nights multiply it: 1.6^(Night-1)). Touch and shot damage are × the stage and Night damage multiplier. Tempo divides the pause after each attack (higher = attacks more often). Minibosses drop a treasure chest.' });
  sheet('Boss attacks', [['Pattern', 14], ['What it fires', 60], ['Pause after (s, ÷ tempo)', 12]], [
    ['ring:n', 'n shots in a ring (default 14), speed 160', 2.4], ['double', 'Two rings of 13: speed 170 and 112, offset so there are gaps', 2.4], ['spiral', '3 arms × 6 shots, speeds 130-220, damage base + 2', 2.4],
    ['aimed:n', 'n shots fanned at her (default 5), speed 210', 2.4], ['flower', '5 petals × 3 shots, speeds 115-175', 2.4], ['wall', 'A line of 9 shots marching at her (11 with a 2-shot gap), speed 140', 2.4],
    ['rain', '8 shots fall in from a 290 px circle around her, speed 105', 2.4], ['orbit', '8 curving shots, speed 135', 2.4], ['mines', '7 mines that slow to a stop (4.2 s); cannot be popped by orbitals', 2.4],
    ['burst', 'A big orb (speed 125, damage base + 4) that splits after 1.1 s into 10 shots at 80% damage; cannot be popped by orbitals', 2.4], ['dash', 'Charges at her, burst speed 560, no warning', 1.6],
    ['teleport', 'Vanishes and reappears 240 px from her, then a ring of 8 (speed 140); no warning or marker', 2.4], ['summon:foe:n', 'Calls n foes in a ring 380 px around her', 3],
    ['laser:n (Build 16)', 'n beams fanned at her (0.34 rad apart) after a 1.1 s see-through warning each; 1.5 × shot base damage, once per beam', 2.4], ['cross (Build 16)', '4 beams in a plus (1100 px) after a 1.1 s warning, turning 67.5° each time', 2.4],
  ], { note: 'From bosses.js bossPattern. Shot damage = the stage\'s boss shot base (Bosses tab) × the damage multiplier. A boss starts attacking 2.5-3.5 s after it arrives. With Blood Moon it attacks 1.6× as often below half health.' });

  // ---------- Boss laser timings (Build 16) ----------
  const roleOf = id => { for (let i = 0; i < S.length; i++) for (const k of ['mid', 'boss']) if (D.BOSS_POOLS[i][k].includes(id)) return [i, k === 'mid' ? 'Miniboss' : 'Main boss']; return [-1, ''];};
  sheet('Boss laser timings', [['Boss', 22], ['id', 12], ['Stage', 16], ['Role', 10], ['Replaced attack', 12], ['New attack', 10], ['Beams', 7], ['Warning (s)', 8], ['Beam lasts (s)', 8], ['Damage per beam (base)', 9, '0.0'], ['Damage per beam on its stage', 9, '0.0'], ['Tempo ×', 8, '0.00'],
    ['Pause after the laser (s)', 9, '0.00'], ['Full attack cycle (s, from code)', 10, '0.00'], ['Attack cycle (pattern: pause s)', 54], ['Attacks every (s, measured)', 10, '0.00'], ['Laser attack every (s, measured)', 10, '0.00']],
    Object.entries(D.LASER_REWORK).map(([id, [from, to]]) => { const [st, role] = roleOf(id), c = BL[id], m = M && M.bosses.find(x => x.id === id), n = to === 'cross' ? 4 : +(to.split(':')[1] || 3), base = D.shotBase[st] * 1.5;
      return [nm(id), id, S[st].name, role, from, to, n, 1.1, D.LASER.fire, base, base * D.stageMul[st].dmg, c.tempo, c.pat.find(p => p[0] === to)[1], c.cycle, c.pat.map(([p, t]) => p + ': ' + (Math.round(t * 100) / 100)).join(' → '), m ? m.atkGap : '', m ? m.laserGap : '']; }),
    { note: 'Bosses whose laser attack was added in Build 16 (lasers.js). Each beam: a 1.1 s see-through warning from where the boss stands, then a 0.3 s beam that hits once for 1.5 × the stage\'s boss shot base (× stage and Night damage). Pause = the pattern\'s pause (2.4 s) ÷ tempo; the cycle repeats in order. Measured: the boss alone for 90 s on its stage (Night 1), first attack after 3 s. Blood Moon makes a boss attack 1.6× as often below half health.' });

  // ---------- Girls ----------
  sheet('Girls', [['Girl', 10], ['id', 9], ['Added', 10], ['Role', 20], ['Starting weapon', 20], ['Girl bonus', 34], ['Transformation finisher', 22], ['5★ signature', 40], ['7★ signature', 40], ['10★ signature', 40]],
    D.CHARS.map((c, i) => { const t = D.SIG[c.id] || []; return [c.name, c.id, i < 10 ? 'Before Build 15' : 'Build 15', c.role, D.WEAPONS[c.weapon].name, c.bonus, c.fin || '', ...t.map(x => x[0] + ': ' + x[1])]; }),
    { note: 'Signature upgrades apply only while she wields her own starting weapon, and keep working after it evolves or fuses (signature.js). Every star above the first adds +3% damage and +5 health for that girl.', xSplit: 1 });
  let cum = 0;
  sheet('Stars', [['Stars', 7], ['Shards to reach', 10], ['Total shards', 10], ['Damage bonus', 10], ['Health bonus', 10], ['Unlocks', 40]],
    D.STAR_COST.map((c, s) => { cum += c; const st = s + 1; return [st, c, cum, pct(0.03 * (st - 1)), 5 * (st - 1), st === 1 ? 'She joins (10 shards)' : D.SIG_AT.includes(st) ? 'Signature tier ' + (D.SIG_AT.indexOf(st) + 1) : '']; }),
    { note: `From save.js and signature.js. Shards beyond 10 stars become ${D.OVERFLOW_DUST} Stardust each.` });

  // ---------- Weapons ----------
  const owner = id => (D.CHARS.find(c => c.weapon === id) || {}).name || '';
  const base = D.WEAPON_IDS.filter(id => D.WEAPONS[id]);
  sheet('Weapons', [['Weapon', 20], ['id', 12], ['Girl', 9], ['What it does', 40], ['Level-ups (max ' + D.K.MAX_WLVL + ')', 40], ['Evolution charm', 18], ['Evolves into', 20], ['Evolved', 44], ['Gear set', 16], ['2-piece set', 40], ['4-piece set (+15% damage)', 44]],
    base.map(id => { const w = D.WEAPONS[id], g = D.GSET[id] || {}; return [w.name, id, owner(id), w.desc, w.up, (D.PASSIVES[w.pas] || {}).name || w.pas, w.evo, w.evoDesc, g.name, g.two, g.four]; }),
    { note: `To evolve: the weapon at level ${D.K.MAX_WLVL} plus at least one level of its charm; the evolution is offered on the next level-up. Up to ${D.K.MAX_WEAPONS} weapons (the starting one included).`, xSplit: 1 });
  if (M) {
    const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
    const size = w => { const o = w.sample, gen = D.WEAPONS[w.id] && (w.evo ? D.WEAPONS[w.id].E : D.WEAPONS[w.id].B);
      if (w.orbit) return w.orbit + ' orbiting ' + (gen && gen.size ? 'blades, size ' + gen.size + ', orbit radius ' + gen.R : 'pieces');
      if (w.auraR) return 'Field radius ' + Math.round(w.auraR);
      if (!o) return w.top.length ? 'Area slam (see What it does)' : '';
      if (w.main === 'beams') return 'Beam width ' + r1(o.w) + ', length ' + Math.round(o.len);
      if (w.main === 'rings') return 'Ring out to radius ' + Math.round(o.maxR);
      if (w.main === 'zones') return 'Zone radius ' + Math.round(o.r) + (o.max ? ', lasts ' + r2(o.max) + ' s' : '');
      if (w.main === 'strikes') return 'Strike radius ' + Math.round(o.r);
      return 'Projectile radius ' + r1(o.r) + (o.ex ? ', bursts radius ' + Math.round(o.ex) : ''); };
    const pierce = w => w.main !== 'bullets' || !w.sample ? 'Hits all in its area' : w.sample.pierce >= 99 ? 'Unlimited' : 'Hits up to ' + (w.sample.pierce + 1) + ' foe' + (w.sample.pierce ? 's' : '');
    const gp = w => D.WEAPONS[w.id] && (w.evo ? D.WEAPONS[w.id].E : D.WEAPONS[w.id].B) || {};
    const cdTxt = w => w.orbit ? (gp(w).type === 'orbit' ? 'Continuous (each blade hits a foe every 0.35 s)' : 'Continuous') : w.auraR ? (gp(w).tick ? 'Continuous (ticks every ' + gp(w).tick + ' s)' : 'Continuous') : w.cd ? r2(w.cd) : '';
    const wsRows = M.weapons.map(w => [w.name, w.id, w.form, w.top.length ? w.top[0][0] : '', w.top.slice(1).filter(([v]) => v > 0).map(([v, n]) => v + ' (' + n + ' hits)').join(', '), cdTxt(w), w.orbit || (w.auraR ? 1 : w.count || ''), size(w), pierce(w), r1(w.dps), w.hits]);
    sheet('Weapon stats', [['Weapon', 22], ['id', 14], ['Form', 9], ['Damage per hit (main)', 9], ['Other hits (value, count in 20 s)', 26], ['Cooldown (s)', 14], ['Projectiles per volley', 9], ['Area / size (px)', 34], ['Pierce', 14], ['Estimated damage per second', 11, '#,##0.0'], ['Hits in 20 s', 8]], wsRows,
      { note: 'Measured by running each weapon alone in the game for 20 s with every player bonus switched off (no charms, girl bonus, gear, crits, Moonlight or transformation) against 30 still, unkillable test targets in rings 70-320 px around her. Damage per second depends on that layout (more foes in reach = more damage), so compare weapons with each other rather than reading it as a promise. Cooldown = median time between volleys; fusions are measured with both evolved parts (fusions deal 1.5× and add a 230 px burst every 4 s).' });

    const fieldRows = M.field.map(f => [D.WEAPONS[f.id] ? D.WEAPONS[f.id].name : f.id, f.id, f.set ? 'Level 5, set tier ' + f.set : f.girl ? 'Level 5, ' + (D.CHARS.find(c => c.id === f.girl) || { name: f.girl }).name + ' ' + (f.sig ? f.sig + ' stars' : 'no stars') : f.evo ? (f.id.startsWith('fusion_') ? 'Fused' : 'Evolved') : 'Level ' + f.lvl, f.dmg, f.dps, f.cleared]);
    sheet('Weapon field', [['Weapon', 22], ['id', 18], ['Form', 28], ['Damage in 60 s', 14], ['Damage per second', 14], ['Enemy shots cleared', 14]], fieldRows,
      { note: 'Measured by running each weapon alone for 60 s in a crowd: Stage 3 (Clockwork Tower) Night 1 foes spawned at the screen edge every 2 s (up to 40 alive, health ×20 so they survive to be measured), the girl (Stella, except in the star rows) walking a 160 px circle at 40% of her speed, every player bonus switched off, no level-ups, the same random seed for every row. Set rows add that gear set tier; star rows use that girl with her signature at that star tier. Same scenario as tools/run-field.js; tests/weapon-baseline.json holds the figures from before the Build 17 weapon changes.' });

    const R = M.runs, avg = a => a.reduce((x, y) => x + y, 0) / a.length, mins = [...Array(10).keys()];
    const runRows = [];
    R.forEach((rs, st) => {
      runRows.push([st + 1, S[st].name, 'Damage taken (average of ' + rs.length + ' runs)', ...mins.map(m => r1(avg(rs.map(r => r.dmgMin[m])))), r1(avg(rs.map(r => r.dmgMin.reduce((a, b) => a + b, 0))))]);
      runRows.push([st + 1, S[st].name, 'Foes alive (average)', ...mins.map(m => Math.round(avg(rs.map(r => r.alive[m] || 0)))), '']);
      runRows.push([st + 1, S[st].name, 'Foes alive (most, any run)', ...mins.map(m => Math.max(...rs.map(r => r.aliveMax[m]))), '']);
      rs.forEach((r, k) => runRows.push([st + 1, S[st].name, 'Run ' + (k + 1) + ' evolutions (minute)', r.evos.length ? r.evos.map(([n, t]) => n + ' ' + r1(t / 60)).join('; ') : 'None by 10:00', '', '', '', '', '', '', '', '', '', 'Level ' + r.lvl]));
    });
    const ws = sheet('Night 1 runs', [['#', 5], ['Stage', 18], ['Measure', 30], ...mins.map(m => [m + '-' + (m + 1) + ' min', 9]), ['Total / note', 10]], runRows,
      { note: 'Simulated, not real play: Night 1, the starting girl (Stella), a fresh save (no gear, talents or garden), the first card at every level-up, steered by a simple bot that backs away from foes, sidesteps shots and laser warnings and collects gems. She is kept alive so every run lasts 10 minutes; damage is health lost per minute (her health is 100). The bot is far better at dodging than it is at choosing upgrades, so treat these as relative between stages. Evolution rows list each evolution and the minute it happened.' });
    ws.eachRow((row, i) => { const c = row.getCell(3).value; if (typeof c === 'string' && c.startsWith('Run ')) ws.mergeCells(i, 4, i, 13); });
  }
  sheet('Fusions', [['Fusion', 22], ['Needs (both evolved)', 40], ['What it does', 60]],
    D.FUSIONS.map(f => [f.name, D.WEAPONS[f.a].evo + ' + ' + D.WEAPONS[f.b].evo + ' (' + D.WEAPONS[f.a].name + ' + ' + D.WEAPONS[f.b].name + ')', f.desc]),
    { note: 'Offered in place of a level-up as soon as both evolved weapons are held (game.js makeChoices).' });
  const charmFx = { moon: '-8% recharge time per level', blossom: '+10% attack size per level', clover: '+30% gem pickup range and +6% speed per level', tiara: '+12% damage per level', mirror: '+1 projectile at levels 1, 3 and 5', rose: '+20 max health and +0.35 health/s per level',
    lens: '+10% projectile speed per level', hourglass: '+10% lingering effect duration per level', spring: '+20% knockback per level', foxtail: '+6% chance of double damage per level', sugar: '+8% experience per level', lantern: '-6% damage taken per level' };
  sheet('Charms', [['Charm', 18], ['id', 10], ['Description', 40], ['Per level (from code)', 40], ['Evolves', 60]],
    Object.entries(D.PASSIVES).map(([id, p]) => [p.name, id, p.desc, charmFx[id] || '', base.filter(w => D.WEAPONS[w].pas === id).map(w => D.WEAPONS[w].name).join(', ')]),
    { note: `Up to ${D.K.MAX_CHARMS} charms, each up to level ${D.K.MAX_PLVL}. Level-up choices weight a charm higher (2.4 vs 1.1) when it would evolve a weapon you hold (game.js recalc, makeChoices).` });

  // ---------- Gear ----------
  const gst = D.GEAR_STAT, gearRows = D.GEAR_SLOTS.map(s => [s.name, s.stat, { wand: `+${gst.wand}% damage`, outfit: `+${gst.outfit} health`, ribbon: `${gst.ribbon}% less damage taken (all ribbon total capped at ${D.GEAR_CAP.dr * 100}%)`, brooch: `+${gst.brooch}% recharge (capped at ${D.GEAR_CAP.cd * 100}%)`,
    tiara: `+${gst.tiara}% experience`, gloves: `+${gst.gloves}% attack size`, boots: `+${gst.boots}% speed and +${gst.boots * 2.5}% pickup range`, earrings: `+${gst.earrings}% chest luck (better 3- and 5-upgrade chests)` }[s.id], s.special]);
  sheet('Gear', [['Slot', 10], ['Stat', 22], ['Base stat (Common, level 1)', 34], ['Epic or better special', 40]], gearRows,
    { note: 'From gear.js. Stat = base × 1.4^rarity × (1 + 0.1 × (level - 1)). Rarities: ' + D.RARITY.map((r, i) => r.name + ' ×' + (1.4 ** i).toFixed(2)).join(', ') + '. Build 16: eight slots, and each girl has her own loadout; a piece can be worn by one girl at a time. Bag holds ' + D.GEAR_MAX + '; beyond that the lowest unworn piece becomes 20 × (rarity+1) Stardust. Level-up cost 40 × level × (rarity+1). Merge 3 of the same slot and rarity into the next rarity (Stardust from Epic: 250 × (rarity-2)). Attune a piece to another set: 120 × (rarity+1). New pieces auto-equip if rarer than the worn one.' });
  sheet('Gear sets', [['Set', 16], ['Weapon', 20], ['2 pieces', 50], ['4 pieces (+15% damage for that weapon)', 54]],
    Object.entries(D.GSET).map(([id, g]) => [g.name, D.WEAPONS[id].name, g.two, g.four]),
    { note: `Pieces count toward one weapon's set (gearsets.js). Orbital shot popping (weapons.js): Streamer and Buzzsaw pop inbound enemy shots, each orb every ${D.ORB_POP.set2} s with 2 pieces and ${D.ORB_POP.set4} s with 4, reach ×${D.ORB_POP.reach2} and ×${D.ORB_POP.reach4}; evolved orbitals pop every ${D.ORB_CLEAR_CD} s (${D.ORB_POP.evo4} s with 4 pieces). Mines and big splitting orbs are never popped.` });

  // ---------- Run rules ----------
  const K = D.K;
  sheet('Run rules', [['Rule', 26], ['Value', 70], ['Source', 22]], [
    ['Her base stats', 'Health 100, speed 165 px/s, gem pickup range 95 px, body radius 14. Girl bonus, Wish Garden, talents, stars and gear add to these.', 'game.js startGame, recalc'],
    ['Run length', `Miniboss at ${K.OWL_AT / 60}:00, main boss at ${K.QUEEN_AT / 60}:00; defeating the main boss clears the stage. Swarm rings at ${K.SWARMS.map(s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')).join(', ')} (28 + 6 per swarm foes).`, 'data.js, game.js spawner'],
    ['Spawn rate', `(1 + seconds/22) foes per second × Night spawn multiplier; 60% of that after the main boss. At most ${K.MAXE} foes alive (the Nightshade Curse raises it 20% a level).`, 'game.js spawner'],
    ['Foe growth during a run', 'Health × (1 + seconds/90); speed up to +35% at 10:00 (bosses excluded).', 'game.js spawn'],
    ['Elites', 'Every 120 s (60 s with Elite Hour): 12× health, 1.5× size and damage, no knockback; drops coins, gems and a treasure chest.', 'game.js'],
    ['Experience', 'Level n needs floor(4 + 2.2n + 0.045n²) experience: ' + D.need.slice(0, 10).join(', ') + ' for levels 1-10.', 'game.js needFor'],
    ['Level-up choices', `3 cards. An evolution or fusion that is ready replaces the first card. Up to ${K.MAX_WEAPONS} weapons, ${K.MAX_CHARMS} charms; weapons to level ${K.MAX_WLVL}, charms to ${K.MAX_PLVL}. Rerolls and banishes come from the Wish Garden.`, 'game.js makeChoices'],
    ['Limit breaks (Build 19)', `An evolved weapon or fusion keeps levelling: each evolved weapon joins the card pool at weight ${D.LB_WT} (a weapon level is 3) and fills any empty card. Each card gives that weapon one random +${D.LB_STEP * 100}% boost: ` + Object.values(D.LB_STATS).map(x => x.desc.toLowerCase()).join(', ') + '. Points add up, no cap. Damage, crit and knockback apply at hit time for that weapon; area, recharge, duration and shot speed only while it runs. A fusion keeps both parts\' points. Chests give them too.', 'game.js LB_STATS, lbApply, lbRun'],
    ['Sweet Treat', 'The snack card (40 health, +4% damage) now only comes when no weapon can level up or limit break.', 'game.js makeChoices'],
    ['Treasure chests', 'From minibosses and elites. Gives 1, 3 or 5 upgrades (base 55% / 37% / 8%; Lucky Sprout shifts toward more) plus 3 coins each.', 'game.js openChest'],
    ['Transformation', `Gems fill the magic meter (${K.METER}). When full, tapping Transform casts her finisher: 1500 damage to bosses and defeats every other foe within 560 px. Then 15 s transformed: weapons attack twice as fast and she takes no damage. (Each evolution and fusion also blasts: 900 to bosses, defeats other foes within 560 px.)`, 'game.js'],
    ['Stardust after a run', 'Coins + 10 per minute survived + 50 per boss + (on a clear) 100 + 50 × stage index; × Night Stardust multiplier × (1 + 8% per Goldenbell level). Stage 10 clear = 550 (owner decision 3 Dec 2026).', 'save.js settleRun'],
    ['Wish Petals after a run', 'Per boss 10 + 2 × (Night-1); +5 for a clear; +1 per 3 minutes; +5 per new star; plus missions.', 'save.js settleRun'],
    ['Stage stars', '1 for a clear, +1 if over half health, +1 with 2 or more evolutions.', 'save.js settleRun'],
    ['Stage and Night unlocks', 'Stages open in order within the newest Night; clearing Stage 10 opens the next Night with all stages.', 'save.js'],
    ['Nightshade Curse (Build 19)', `Wish Garden setting, free, levels 1 to ${D.CURSE.max}, on or off. Each level × (1 + ${D.CURSE.step} × level): spawn rate, alive cap, swarm rings, foe and boss health, damage and movement speed, Stardust and the run's own Wish Petals (missions and pass not scaled). See the Nightshade Curse tab.`, 'save.js CURSE, game.js startGame'],
    ['Revive', 'Second Wind (Wish Garden, needs 6 stars, 3000 Stardust): revive once per run at 30% health.', 'save.js FLOWERS'],
  ]);

  // ---------- Nightshade Curse (Build 19) ----------
  sheet('Nightshade Curse', [['Level', 8], ['Spawn rate', 12], ['Foes alive at once', 18], ['Foe and boss health', 20], ['Foe damage', 12], ['Foe speed', 12], ['Stardust and run petals', 24]],
    Array.from({ length: D.CURSE.max + 1 }, (_, l) => { const m = 1 + D.CURSE.step * l; return [l ? l : 'Off', '×' + m.toFixed(1), Math.round(K.MAXE * m), '×' + m.toFixed(1), '×' + m.toFixed(1), '×' + m.toFixed(1), '×' + m.toFixed(1)]; }),
    { note: 'From save.js CURSE and game.js startGame (Build 19, owner request 19 Dec 2026). Foe speed stacks with the in-run speed-up (up to +35% at 10:00). Swarm rings ignore the alive cap, as before. Elites and the number of bosses are unchanged.' });

  // ---------- Progression ----------
  const prog = [];
  D.FLOWERS.forEach(f => prog.push(['Wish Garden', f.name, f.desc, 'Up to ' + f.max + ' levels; cost ' + (f.cost || D.BLOOM_COST.slice(0, f.max)).join(' / ') + ' Stardust' + (f.stars ? '; needs ' + f.stars + ' stars' : '')]));
  prog.push(['Wish Garden', D.CURSE.name + ' (Build 19)', 'Optional challenge: more and stronger foes for more Stardust and Wish Petals (see the Nightshade Curse tab)', 'Free; level 1 to ' + D.CURSE.max + ', on or off']);
  D.TALENTS.forEach(t => prog.push(['Talent (per girl)', t.name, t.desc, t.cost + ' Stardust']));
  D.CHAR_ODDS.forEach(o => prog.push(['Character Pod', o.full ? 'Full girl' : D.RARITY[o.rar].name + ' bundle', o.full ? `A new girl (+${D.FULL_NEW_BONUS} shards), or ${D.FULL_DUP_SHARDS} shards if all are owned` : o.shards + ' shards', pct(o.p)]));
  prog.push(['Character Pod', 'Cost and pity', `${D.PULL_COST} petals a wish, ${D.PULL10_COST} for ten. A full girl is guaranteed by the ${D.CHAR_PITY}th wish; Epic or better every ${D.CHAR_EPIC_PITY}. Half of bundles go to the girl you are wishing for.`, '']);
  D.GEAR_ODDS.forEach((p, i) => prog.push(['Gear Pod', D.RARITY[i].name, 'Random slot; half the pieces belong to the chosen weapon set', pct(p)]));
  prog.push(['Gear Pod', 'Pity', `Epic or better at least every ${D.GEAR_EPIC_PITY} wishes. Lucky Sprout raises Rare and better by 10% per level.`, '']);
  prog.push(['First wish (Build 15)', 'New saves', 'A free ten-pull with exactly one full girl guaranteed and nine shard bundles; unlimited free rerolls; one result can be locked. Nothing is saved until Keep; it does not count toward pity, missions or the pass. No starting gear.', '']);
  prog.push(['Missions', 'Daily', `3 a day from a pool of ${D.DAILY_POOL.length}; each +${D.MISSION_REWARD.daily.petals} petals and +${D.MISSION_REWARD.daily.xp} pass XP; all three +${D.MISSION_REWARD.dailyBonus} petals.`, D.DAILY_POOL.map(p => D.missionText[p[0]][0]).join('; ')]);
  prog.push(['Missions', 'Weekly', `5 a week from a pool of ${D.WEEKLY_POOL.length}; each +${D.MISSION_REWARD.weekly.petals} petals and +${D.MISSION_REWARD.weekly.xp} pass XP.`, D.WEEKLY_POOL.map(p => D.missionText[p[0]].slice(-1)[0]).join('; ')]);
  prog.push(['Starlight Pass', 'Season', `${D.PASS.days} days, ${D.PASS.tiers} tiers of ${D.PASS.xpPerTier} XP; +${D.MISSION_REWARD.xpPerMinute} XP per minute survived. Tiers give 25 petals and 200 Stardust; every 5th tier 100 petals; the last 200 petals. Free; nothing costs real money.`, '']);
  sheet('Progression', [['System', 18], ['Item', 22], ['Effect', 60], ['Cost / chance', 44]], prog);

  // ---------- Notes and uncertainties ----------
  sheet('Notes', [['Topic', 24], ['Note', 110]], [
    ['Set bonuses, eight slots', 'Build 16 keeps the 2-piece and 4-piece thresholds (no higher tier). Eight slots allow two 4-piece sets, one 4-piece and two 2-piece sets, or four 2-piece sets; eight of one set still gives only the 4-piece bonus. Balance of the stronger combinations is not tuned yet.'],
    ['Laser reworks', 'Build 16 swapped one attack for a laser attack of about the same threat score on: ' + Object.entries(D.LASER_REWORK).map(([id, [a, b]]) => nm(id) + ' (' + a + ' → ' + b + ')').join(', ') + '. Their attack tempo was kept from the Build 13 calibration and has not been re-measured.'],
    ['Placeholders', 'Most balance numbers (boss tempo, missions, pass, costs, Build 15 stage foes) are marked in the code as placeholders to tune after playtesting.'],
    ['Weapon numbers', 'Per-level weapon damage, cooldown, count, size and pierce are measured in the game (Weapon stats tab), not copied from the code; the level-up text on the Weapons tab is the game\'s own description.'],
    ['Girl bonus hooks', 'The 18 Build 15 girls\' bonuses are applied by hooks in girls2.js; the bonus text here is the game\'s own description, not re-derived from the hook.'],
    ['Signature text', 'Signature tier text is the game\'s own description (signature.js); the exact numbers live in each tier\'s code.'],
    ['Hand-written rows', 'Attack details, telegraphs, boss attack patterns, gimmicks, charm per-level effects, run rules and gear formulas were copied by hand from the code on the date in About. Re-check them if that code changes.'],
    ['Shadow Fox', 'Disappearance has no warning; reappearance has a 0.45 s landing marker (Telegraphs tab). The teleporting bosses (' + tele + ') have neither.'],
    ['Twin Moon Foxes', 'Come as a pair (count 2). Their balance against the other Stage 10 minibosses is still an open item in the handover.'],
    ['Measured, not in code', 'Average enemy shots on screen per stage (from simulated runs, Build 15): Stage 4: 11, 5: 26, 6: 28, 7: 41, 8: 51, 9: 52, 10: 55.'],
    ['Not real-device verified', 'All values come from the code and simulated runs; feel on a real phone can differ.'],
  ]);

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await wb.xlsx.writeFile(OUT);
  console.log(JSON.stringify({ out: OUT, build: D.BUILD, src: SRC, counts: { stages: S.length, foes: foes.length, bosses: bossRows.length, girls: D.CHARS.length, weapons: base.length, fusions: D.FUSIONS.length, charms: Object.keys(D.PASSIVES).length, sets: Object.keys(D.GSET).length } }));
})().catch(e => { console.error(e); process.exit(1); });
