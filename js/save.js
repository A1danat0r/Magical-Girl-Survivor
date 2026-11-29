// Persistent progress: Stardust, Wish Garden, Nights, stars, records, girls, gear, daily wish.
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

function freshSave() {
  return { v: 1, stardust: 0, flowers: {}, talents: {}, girls: {}, unlocked: {}, maxNight: 1, frontier: 0, stars: {},
    records: { bestNight: 1, bestStage: 0, fastest: {}, mostKills: 0, runs: 0, clears: 0 }, book: { evo: {}, fusion: {} },
    gear: { inv: [], eq: {}, next: 1 }, daily: null, twistSeed: (Math.random() * 1e9) | 0 };
}
let SAVE = freshSave(), saveOK = true;
function loadSave() {
  try { const s = localStorage.getItem(SAVE_KEY); if (s) SAVE = Object.assign(freshSave(), JSON.parse(s)); } catch (_) { saveOK = false; }
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); saveOK = true; } catch (_) { saveOK = false; } }
function exportCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(SAVE)))); }
function importCode(code) {
  const s = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  if (!s || s.v !== 1 || typeof s.stardust !== 'number') throw new Error('Not a Magical Girl Survivors backup code');
  SAVE = Object.assign(freshSave(), s); writeSave();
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
function girlInfo(id) { return SAVE.girls[id] || (SAVE.girls[id] = { lvl: 1, xp: 0 }); }
const girlNeed = l => 20 * l;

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
  const dust = Math.round(base * nm.dust * (1 + 0.08 * fl('bell')));
  out.lines.push(['Coins collected', r.coins], ['Minutes survived', Math.floor(r.time / 60) * 10], ['Bosses defeated', r.bosses * 50]);
  if (r.win) out.lines.push(['Stage clear', 100 + 50 * r.stage]);
  if (r.night > 1 || fl('bell')) out.lines.push(['Night and Goldenbell bonus', dust - base]);
  out.dust = dust; SAVE.stardust += dust;
  const rec = SAVE.records; rec.runs++; rec.mostKills = Math.max(rec.mostKills, r.kills);
  if (r.win) {
    rec.clears++;
    const k = starKey(r.night, r.stage), st = 1 + (r.hpFrac > 0.5 ? 1 : 0) + (r.evos >= 2 ? 1 : 0);
    out.stars = st; out.newStars = Math.max(0, st - (SAVE.stars[k] || 0)); SAVE.stars[k] = Math.max(SAVE.stars[k] || 0, st);
    const f = rec.fastest[r.stage]; if (!f || r.time < f) rec.fastest[r.stage] = Math.round(r.time);
    if (r.night === SAVE.maxNight && r.stage === SAVE.frontier) {
      if (r.stage === STAGES.length - 1) { SAVE.maxNight++; SAVE.frontier = 0; out.unlocks.push('Night ' + SAVE.maxNight + ' begins: all five stages, harder and richer'); }
      else { SAVE.frontier++; out.unlocks.push(STAGES[SAVE.frontier].name + ' is open'); }
    }
  }
  if (r.night > rec.bestNight || (r.night === rec.bestNight && r.stage > rec.bestStage)) { rec.bestNight = r.night; rec.bestStage = r.stage; }
  for (const e of r.evoIds) SAVE.book.evo[e] = 1;
  for (const f of r.fusionIds || []) SAVE.book.fusion[f] = 1;
  // girl experience
  const gi = girlInfo(r.girl); gi.xp += Math.floor(r.time / 6) + Math.floor(r.kills / 50);
  while (gi.lvl < 50 && gi.xp >= girlNeed(gi.lvl)) { gi.xp -= girlNeed(gi.lvl); gi.lvl++; out.girlUp = gi.lvl; }
  // daily wish
  const d = daily();
  if (!d.done) {
    d.prog += { kills: r.kills, evos: r.evos, clears: r.win ? 1 : 0, minutes: Math.floor(r.time / 60), bosses: r.bosses }[d.k] || 0;
    if (d.prog >= d.n) { d.done = true; SAVE.stardust += 200; out.unlocks.push('Daily wish granted: +200 Stardust'); }
  }
  // girl unlocks
  for (const ch of CHARS) if (ch.unlock && !SAVE.unlocked[ch.id] && ch.unlock.test(r)) { SAVE.unlocked[ch.id] = 1; out.unlocks.push(ch.name + ' joins you!'); }
  writeSave();
  return out;
}
loadSave();
