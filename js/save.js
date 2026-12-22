// Persistent progress: Stardust, Wish Petals, Wish Garden, Nights, stars, records, girl stars and shards, gear, daily wish.
// Saved in this browser after every run and purchase; a backup code can be exported and imported.
const SAVE_KEY = 'mgs-save-v1';
const FLOWERS = [
  { id: 'rose',     name: 'Rose of Vitality', desc: '+10 max health',              max: 5, g: '♡', color: '#ff7a9c' },
  { id: 'star',     name: 'Starbloom',        desc: '+4% damage',                  max: 5, g: '★', color: '#ffe27a' },
  { id: 'moon',     name: 'Moonpetal',        desc: 'Weapons recharge 3% faster',  max: 5, g: '☾', color: '#bfe3ff' },
  { id: 'wind',     name: 'Windlily',         desc: 'Move 3% faster',              max: 5, g: '≈', color: '#9ff3e0' },
  { id: 'clover',   name: 'Clover Patch',     desc: 'Gems pulled from 10% further', max: 5, g: '♣', color: '#8df0a0' },
  { id: 'bell',     name: 'Goldenbell',       desc: '+8% Stardust from runs',      max: 5, g: '♪', color: '#ffd27a' },
  { id: 'reroll',   name: 'Reroll Rose',      desc: '+1 level-up reroll per run',  max: 3, g: '↻', color: '#ffb3d9' },
  { id: 'banish',   name: 'Banish Bud',       desc: '+1 banish per run',           max: 3, g: '✕', color: '#e6d0ff' },
  { id: 'lucky',    name: 'Lucky Sprout',     desc: 'Better chests and gear drops', max: 5, g: '✿', color: '#b8f27a' },
  { id: 'wind2',    name: 'Second Wind',      desc: 'Revive once per run at 30% health (needs 6 stars)', max: 1, g: '✚', color: '#ffffff', stars: 6, cost: [3000] },
];
const BLOOM_COST = [100, 250, 500, 1000, 2000];
// Build 19: the Nightshade Curse, a free Wish Garden setting. Each level brings 20% more foes (spawns, swarm
// rings and the alive cap), 20% more foe health, movement speed and damage, and 20% more Stardust and Wish Petals from
// the run; level 5 doubles them all.
const CURSE = { name: 'Nightshade Curse', g: '☠', color: '#b07cff', max: 5, step: 0.2 };
function curseLvl() { const c = SAVE.curse; return c && c.on ? clamp(c.lvl | 0, 0, CURSE.max) : 0; }
const curseMul = l => 1 + CURSE.step * l;
const TALENTS = [
  { id: 'power', name: 'Power', desc: '+5% damage', cost: 300 },
  { id: 'vital', name: 'Vitality', desc: '+15 max health', cost: 300 },
  { id: 'start', name: 'Head start', desc: 'Starting weapon begins at level 2', cost: 600 },
];
const DAILY = [
  { k: 'kills', n: 600, text: 'Defeat 600 foes' }, { k: 'evos', n: 2, text: 'Evolve 2 weapons' },
  { k: 'clears', n: 1, text: 'Clear any stage' }, { k: 'minutes', n: 15, text: 'Survive 15 minutes in total' },
  { k: 'bosses', n: 2, text: 'Defeat 2 bosses' },
];

// Save version 2 (Wish Petals update): girls hold { stars, shards }; Stella is the only starter.
const STARTERS_V1 = ['stella', 'ivy', 'noctia', 'tinka', 'momo'];
function freshSave() {
  // Build 15: a new save has no girl yet and waits for its first wish (fw); before, Stella started alone.
  return { v: 2, fw: 1, stardust: 0, petals: 20, flowers: {}, talents: {}, girls: {}, maxNight: 1, frontier: 0, stars: {},
    records: { bestNight: 1, bestStage: 0, fastest: {}, mostKills: 0, runs: 0, clears: 0 }, book: { evo: {}, fusion: {} },
    gear: { inv: [], eqBy: {}, next: 1 }, daily: null, seen: {}, twistSeed: (Math.random() * 1e9) | 0,
    pity: { char: 0, charEpic: 0, gear: 0, gearEpic: 0 }, focus: null, lastPull: null, origin: 'new' };
}
// Version 1 saves keep everything: every girl they could play stays unlocked at 1 star, old girl levels become
// shards, gear is kept, and a 50-petal gift replaces the boss gear drops they would have earned.
function migrateV1(s) {
  const girls = {};
  for (const id of new Set(STARTERS_V1.concat(Object.keys(s.unlocked || {})))) {
    const lvl = (s.girls && s.girls[id] && s.girls[id].lvl) || 1;
    girls[id] = { stars: 1, shards: Math.min(60, 3 * (lvl - 1)) };
  }
  const out = Object.assign(freshSave(), s, { v: 2, girls, petals: 50, origin: 'migrated',
    migrated: { from: 1, girls: Object.keys(girls).length, date: todayStr() } });
  delete out.unlocked;
  return out;
}
// Build 13 bestiary: saves from before it count every foe of the stages already reached, and the original
// bosses of stages already cleared, as met.
function seedSeen(out) {
  const OLD5 = [0, 1, 2, 3, 9], reached = out.maxNight > 1 ? 4 : out.frontier;   // such saves use the five-stage order (Shrine = 4)
  for (let j = 0; j <= reached; j++) {
    const i = OLD5[j], st = STAGES[i]; for (const [id] of st.enemies) out.seen[id] = 1; for (const id of st.swarm) out.seen[id] = 1;
    if (j < reached || out.maxNight > 1) { out.seen[BOSS_POOLS[i].mid[0]] = 1; out.seen[BOSS_POOLS[i].boss[0]] = 1; }
  }
  return out;
}
// Build 13: gear pieces without a weapon set (the old starter kit and pre-Build 12 pieces) are removed once.
// Each refunds its salvage value (20 x (rarity + 1)) plus all the Stardust spent upgrading it.
function removeLegacyGear(out) {
  const g = out.gear; if (!g || !Array.isArray(g.inv)) return out;
  const old = g.inv.filter(it => !it.set); if (!old.length) return out;
  let dust = 0;
  for (const it of old) { dust += 20 * (it.rar + 1); for (let l = 1; l < (it.lvl || 1); l++) dust += 40 * l * (it.rar + 1); }
  g.inv = g.inv.filter(it => it.set);
  for (const m of [g.eq || {}, ...Object.values(g.eqBy || {})]) for (const k in m) if (!g.inv.some(it => it.id === m[k])) delete m[k];
  out.stardust += dust; out.legacyGear = { pieces: old.length, dust, date: todayStr() };
  return out;
}
// Build 16: gear is per girl. The shared loadout goes to the girl chosen for runs (or Stella, or the first girl
// owned); the other girls start with empty slots, since a piece can be worn by only one girl at a time.
function migrateGearPerGirl(out) {
  const g = out.gear; if (!g || !g.eq) return out;
  g.eqBy = g.eqBy || {};
  const ownedIds = Object.keys(out.girls || {}).filter(id => (out.girls[id].stars || 0) >= 1);
  const gid = (out.girl && ownedIds.includes(out.girl)) ? out.girl : ownedIds.includes('stella') ? 'stella' : ownedIds[0];
  if (gid && Object.keys(g.eq).length) { g.eqBy[gid] = g.eq; out.gearPerGirl = { girl: gid, date: todayStr() }; }
  delete g.eq;
  return out;
}
function upgradeSave(s) {
  if (s.v === 1) { const o = migrateGearPerGirl(removeLegacyGear(seedSeen(migrateV1(s)))); delete o.fw; return migrateStages10(o, s); }
  const out = Object.assign(freshSave(), s);
  if (!s.fw) delete out.fw;   // Build 15: saves from before the first wish never see it
  if (!s.girls) out.girls = { stella: { stars: 1, shards: 0 } };   // and keep the Stella they started with
  if (!s.seen) seedSeen(out);
  removeLegacyGear(out); migrateGearPerGirl(out);
  out.pity = Object.assign(freshSave().pity, s.pity || {});
  return migrateStages10(out, s);   // Build 15: the Moonlit Shrine moves from stage index 4 to 9 (stages2.js)
}
let SAVE = freshSave(), saveOK = true;
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return;
    const s = JSON.parse(raw);
    if (s.v === 1) { try { localStorage.setItem(SAVE_KEY + '-backup', raw); } catch (_) { } }   // keep the old save untouched beside the new one
    if (!(s.stageLayout >= 10)) { try { localStorage.setItem(SAVE_KEY + '-pre10', raw); } catch (_) { } }   // Build 15: keep the five-stage save too
    const sharedGear = !!(s.gear && s.gear.eq);   // checked first: the upgrade moves it
    SAVE = upgradeSave(s); if (sharedGear || s.v === 1 || !s.seen || (SAVE.legacyGear && !s.legacyGear) || !(s.stageLayout >= 10)) writeSave();
  } catch (_) { saveOK = false; }
}
function writeSave() { SAVE.stageLayout = 10; try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); saveOK = true; } catch (_) { saveOK = false; } }
function exportCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(SAVE)))); }
function importCode(code) {
  const s = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  if (!s || (s.v !== 1 && s.v !== 2) || typeof s.stardust !== 'number') throw new Error('Not a Magical Girl Survivors backup code');
  SAVE = upgradeSave(s); writeSave();
}

const fl = id => SAVE.flowers[id] || 0;
function bloomCost(f) { const l = fl(f.id); return f.cost ? f.cost[l] : BLOOM_COST[l]; }
function totalStars() { return Object.values(SAVE.stars).reduce((a, b) => a + b, 0); }
function canBloom(f) { return fl(f.id) < f.max && SAVE.stardust >= bloomCost(f) && (!f.stars || totalStars() >= f.stars); }
function bloom(f) { if (!canBloom(f)) return false; SAVE.stardust -= bloomCost(f); SAVE.flowers[f.id] = fl(f.id) + 1; writeSave(); return true; }
const tal = (girl, id) => (SAVE.talents[girl] || {})[id] || 0;
function buyTalent(girl, t) {
  if (tal(girl, t.id) || SAVE.stardust < t.cost) return false;
  SAVE.stardust -= t.cost; (SAVE.talents[girl] = SAVE.talents[girl] || {})[t.id] = 1; writeSave(); return true;
}
// Stars: 10 shards unlock a girl (1 star). Up to 5 stars is quick (55 shards in all, a handful of runs);
// stars 6 to 10 are the long-term grind (750 more, with the last star alone 320). 805 shards in all.
const STAR_COST = [10, 8, 10, 12, 15, 40, 70, 120, 200, 320];   // STAR_COST[s] = shards to go from s to s+1 stars
const MAX_STARS = 10, OVERFLOW_DUST = 25;
function girlInfo(id) { const g = SAVE.girls[id] || (SAVE.girls[id] = { stars: 0, shards: 0 }); if (g.stars === undefined) { g.stars = 0; g.shards = 0; } return g; }
const owned = id => girlInfo(id).stars >= 1;
function shardsToMax(id) { const g = girlInfo(id); let n = -g.shards; for (let s = g.stars; s < MAX_STARS; s++) n += STAR_COST[s]; return Math.max(0, n); }
// Add shards; a locked girl joins as soon as she has 10. Shards past what 10 stars need become Stardust.
function addShards(id, n) {
  const g = girlInfo(id), keep = Math.min(n, shardsToMax(id)), dust = (n - keep) * OVERFLOW_DUST;
  g.shards += keep; SAVE.stardust += dust;
  let joined = false;
  if (g.stars === 0 && g.shards >= STAR_COST[0]) { g.shards -= STAR_COST[0]; g.stars = 1; joined = true; }
  return { kept: keep, dust, joined };
}
const canStarUp = id => { const g = girlInfo(id); return g.stars >= 1 && g.stars < MAX_STARS && g.shards >= STAR_COST[g.stars]; };
function starUp(id) { if (!canStarUp(id)) return false; const g = girlInfo(id); g.shards -= STAR_COST[g.stars]; g.stars++; writeSave(); return true; }

// Night and stage access: every stage of a cleared Night is open; in the newest Night, stages open in order.
function stageOpen(n, s) { return n < SAVE.maxNight || (n === SAVE.maxNight && s <= SAVE.frontier); }
function twistsFor(n) {
  const ids = Object.keys(TWISTS), order = ids.map((id, i) => [hsh(SAVE.twistSeed, i, 7), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return order.slice(0, Math.max(0, n - 1));
}
const starKey = (n, s) => n + '-' + s;

function todayStr() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function daily() {
  const t = todayStr();
  if (!SAVE.daily || SAVE.daily.date !== t) { const g = DAILY[(hsh(t.length, Number(t.replace(/-/g, '')) % 100000, 3) * DAILY.length) | 0]; SAVE.daily = { date: t, k: g.k, n: g.n, text: g.text, prog: 0, done: false }; }
  return SAVE.daily;
}

// Called once when a run ends; returns a summary for the results screen.
function settleRun(r) {
  const nm = nightMul(r.night), out = { lines: [], unlocks: [] };
  const base = r.coins + Math.floor(r.time / 60) * 10 + r.bosses * 50 + (r.win ? 100 + 50 * r.stage : 0);
  const cm = curseMul(r.curse || 0), dust0 = Math.round(base * nm.dust * (1 + 0.08 * fl('bell'))), dust = Math.round(dust0 * cm);
  out.lines.push(['Coins collected', r.coins], ['Minutes survived', Math.floor(r.time / 60) * 10], ['Bosses defeated', r.bosses * 50]);
  if (r.win) out.lines.push(['Stage clear', 100 + 50 * r.stage]);
  if (r.night > 1 || fl('bell')) out.lines.push(['Night and Goldenbell bonus', dust0 - base]);
  if (r.curse) out.lines.push([CURSE.name + ' (level ' + r.curse + ')', dust - dust0]);
  out.dust = dust; SAVE.stardust += dust;
  const rec = SAVE.records; rec.runs++; rec.mostKills = Math.max(rec.mostKills, r.kills);
  if (r.win) {
    rec.clears++;
    const k = starKey(r.night, r.stage), st = 1 + (r.hpFrac > 0.5 ? 1 : 0) + (r.evos >= 2 ? 1 : 0);
    out.stars = st; out.newStars = Math.max(0, st - (SAVE.stars[k] || 0)); SAVE.stars[k] = Math.max(SAVE.stars[k] || 0, st);
    const f = rec.fastest[r.stage]; if (!f || r.time < f) rec.fastest[r.stage] = Math.round(r.time);
    if (r.night === SAVE.maxNight && r.stage === SAVE.frontier) {
      if (r.stage === STAGES.length - 1) { SAVE.maxNight++; SAVE.frontier = 0; out.unlocks.push('Night ' + SAVE.maxNight + ' begins: all ' + STAGES.length + ' stages, harder and richer'); }
      else { SAVE.frontier++; out.unlocks.push(STAGES[SAVE.frontier].name + ' is open'); }
    }
  }
  if (r.night > rec.bestNight || (r.night === rec.bestNight && r.stage > rec.bestStage)) { rec.bestNight = r.night; rec.bestStage = r.stage; }
  for (const e of r.evoIds) SAVE.book.evo[e] = 1;
  for (const f of r.fusionIds || []) SAVE.book.fusion[f] = 1;
  // Wish Petals: bosses are the main source; a clear, new stars and time survived add a little.
  const pb = r.bosses * (10 + 2 * (r.night - 1)), pw = r.win ? 5 : 0, pt = Math.floor(r.time / 180), ps = 5 * (out.newStars || 0);
  const p0 = pb + pw + pt + ps, pc = Math.round(p0 * cm) - p0;   // the curse scales the run's petals, not missions or the pass
  out.petals = p0 + pc; out.petalLines = [['Bosses', pb], ['Stage clear', pw], ['Time survived', pt], ['New stars', ps], [CURSE.name, pc]].filter(l => l[1]);
  // Missions and the Starlight Pass (missions.js) replace the single daily wish of Builds 10 to 12.
  SAVE.petals += out.petals;
  for (const id of r.met || []) SAVE.seen[id] = 1;   // the bestiary
  if (typeof missionsAfterRun === 'function') {
    missionsAfterRun(r, out);
    if (out.missionPetals) { out.petals += out.missionPetals; out.petalLines.push(['Missions', out.missionPetals]); }
    for (const m of out.missionDone || []) out.unlocks.push(m);
  }
  writeSave();
  return out;
}
loadSave();
