// Missions and the free Starlight Pass (Build 13). Everything is earned by playing; nothing costs real money.
// Placeholder numbers, to tune after playtesting (see docs/HANDOVER.md, "Build 13"):
// - 3 daily missions (from a pool of 10), each +15 Wish Petals and +60 pass XP; all three done: +20 petals more.
// - 5 weekly missions (from a pool of 9, weeks start on Monday), each +40 petals and +250 pass XP.
// - Every run also gives 5 pass XP per minute survived.
// - The pass: a 28-day season of 30 tiers, 400 XP each. Tiers give petals (25, or 100 on every fifth tier, 200 on
//   the last) and Stardust (200 on tiers that are not a fifth). Claim them on the Missions screen; anything left
//   unclaimed when a season ends is given automatically.
// Rewards are Wish Petals for the existing Wish Pods (and so the targeted Gear Pod), never a specific gear set.
const MISSION_KINDS = {
  kills:   { text: n => `Defeat ${n.toLocaleString()} foes`, run: r => r.kills },
  bosses:  { text: n => `Defeat ${n} bosses`, run: r => r.bosses },
  minutes: { text: n => `Survive ${n} minutes in total`, run: r => Math.floor(r.time / 60) },
  evos:    { text: n => `Evolve ${n} weapons`, run: r => r.evos },
  clears:  { text: n => n > 1 ? `Clear ${n} stages` : 'Clear any stage', run: r => r.win ? 1 : 0 },
  elites:  { text: n => `Defeat ${n} glowing elites`, run: r => r.elites || 0 },
  chests:  { text: n => `Open ${n} treasure chests`, run: r => r.chests || 0 },
  runs:    { text: n => n > 1 ? `Play ${n} runs` : 'Play a run', run: () => 1 },
  wishes:  { text: n => `Make ${n} wishes at the Wish Pods`, run: () => 0 },
  girls:   { text: n => `Play a run as ${n} different girls`, run: () => 0 },
};
const DAILY_POOL = [['kills', 400], ['bosses', 2], ['minutes', 15], ['evos', 2], ['clears', 1], ['elites', 2], ['chests', 3], ['runs', 3], ['wishes', 10], ['girls', 2]];
const WEEKLY_POOL = [['kills', 4000], ['bosses', 12], ['minutes', 90], ['evos', 10], ['clears', 5], ['elites', 12], ['chests', 20], ['wishes', 50], ['girls', 4]];
const MISSION_REWARD = { daily: { petals: 15, xp: 60 }, weekly: { petals: 40, xp: 250 }, dailyBonus: 20, xpPerMinute: 5 };
const PASS = { days: 28, tiers: 30, xpPerTier: 400, epoch: Date.UTC(2026, 10, 30) };   // seasons start on Mondays from 30 Nov 2026
const passReward = t => ({ petals: t === PASS.tiers ? 200 : t % 5 === 0 ? 100 : 25, dust: t % 5 === 0 ? 0 : 200 });

const dayNum = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - PASS.epoch) / 864e5); };
const weekNum = () => Math.floor(dayNum() / 7), seasonNum = () => Math.floor(dayNum() / PASS.days);
function seasonEnds() { const left = PASS.days - (dayNum() - seasonNum() * PASS.days); return left === 1 ? 'Ends tonight' : left + ' days left'; }
function pickMissions(pool, n, seed) {
  return pool.map((m, i) => [hsh(seed, i, 41), m]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, [k, n]]) => ({ k, n, prog: 0, done: false }));
}
// Bring missions and the pass up to today. Safe to call often.
function missions() {
  const M = SAVE.missions || (SAVE.missions = {}), d = dayNum(), w = weekNum();
  if (M.day !== d) { M.day = d; M.daily = pickMissions(DAILY_POOL, 3, d); M.bonus = false; M.dGirls = []; }
  if (M.week !== w) { M.week = w; M.weekly = pickMissions(WEEKLY_POOL, 5, w * 7 + 3); M.wGirls = []; }
  const P_ = SAVE.pass || (SAVE.pass = { season: seasonNum(), xp: 0, claimed: [] });
  if (P_.season !== seasonNum()) {   // a new season: give anything earned but unclaimed, then start fresh
    const got = claimPass(true); P_.season = seasonNum(); P_.xp = 0; P_.claimed = []; if (got.petals || got.dust) P_.carried = got;
  }
  return M;
}
const passTier = () => Math.min(PASS.tiers, Math.floor((SAVE.pass ? SAVE.pass.xp : 0) / PASS.xpPerTier));
function claimable() { const p = SAVE.pass; let n = 0; for (let t = 1; t <= passTier(); t++) if (!p.claimed.includes(t)) n++; return n; }
function claimPass(silent) {
  const p = SAVE.pass, got = { petals: 0, dust: 0, tiers: 0 };
  for (let t = 1; t <= passTier(); t++) if (!p.claimed.includes(t)) { const r = passReward(t); got.petals += r.petals; got.dust += r.dust; got.tiers++; p.claimed.push(t); }
  SAVE.petals += got.petals; SAVE.stardust += got.dust; if (!silent) writeSave();
  return got;
}
// Add progress to every open mission of kind k; returns finished missions' reward lines.
function addMission(k, v, out, only) {
  const M = missions(); let petals = 0, xp = 0; const done = [];
  for (const [list, rw, label] of [[M.daily, MISSION_REWARD.daily, 'Daily'], [M.weekly, MISSION_REWARD.weekly, 'Weekly']]) for (const m of list) {
    if (m.done || m.k !== k || !v || (only && only !== label)) continue;
    m.prog += v; if (m.prog >= m.n) { m.done = true; petals += rw.petals; xp += rw.xp; done.push(label + ' mission: ' + MISSION_KINDS[k].text(m.n)); }
  }
  if (!M.bonus && M.daily.every(m => m.done)) { M.bonus = true; petals += MISSION_REWARD.dailyBonus; done.push('All daily missions done'); }
  SAVE.petals += petals; SAVE.pass.xp += xp;
  if (out) { out.missionPetals = (out.missionPetals || 0) + petals; out.missionXp = (out.missionXp || 0) + xp; out.missionDone = (out.missionDone || []).concat(done); }
  return { petals, xp, done };
}
// Called by settleRun with the run's results.
function missionsAfterRun(r, out) {
  const M = missions();
  for (const k in MISSION_KINDS) addMission(k, MISSION_KINDS[k].run(r), out);
  for (const [key, label] of [['dGirls', 'Daily'], ['wGirls', 'Weekly']]) if (!M[key].includes(r.girl)) { M[key].push(r.girl); addMission('girls', 1, out, label); }
  const runXp = MISSION_REWARD.xpPerMinute * Math.floor(r.time / 60); SAVE.pass.xp += runXp; out.passXp = runXp + (out.missionXp || 0);
}

// ---- Missions screen ----
let missionTab = 'missions';
function missionRow(m, rw) {
  const t = MISSION_KINDS[m.k].text(m.n), f = Math.min(1, m.prog / m.n);
  return `<div class="mrow${m.done ? ' done' : ''}"><span class="tx"><b>${esc(t)}</b><span class="mbar"><i style="width:${f * 100}%"></i></span><small>${m.done ? 'Done!' : Math.min(m.prog, m.n).toLocaleString() + ' / ' + m.n.toLocaleString()}</small></span>` +
    `<span class="rw">❀ ${rw.petals}<br><small>+${rw.xp} XP</small></span></div>`;
}
function renderMissions() {
  const M = missions(), p = SAVE.pass, tier = passTier(), into = p.xp - tier * PASS.xpPerTier;
  $('mPetals').textContent = '❀ ' + SAVE.petals + ' Wish Petals';
  document.querySelectorAll('#missionsScreen [data-mtab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mtab === missionTab));
  if (missionTab === 'missions') {
    $('mBody').innerHTML = `<h3>Daily <small>new missions every day</small></h3>` + M.daily.map(m => missionRow(m, MISSION_REWARD.daily)).join('') +
      `<p class="hint">${M.bonus ? 'All three done today: bonus ❀ ' + MISSION_REWARD.dailyBonus + ' received.' : 'Finish all three for a bonus ❀ ' + MISSION_REWARD.dailyBonus + '.'}</p>` +
      `<h3>Weekly <small>new missions every Monday</small></h3>` + M.weekly.map(m => missionRow(m, MISSION_REWARD.weekly)).join('') +
      `<p class="hint">Missions count when a run ends (wishes count right away). Rewards are given as soon as a mission is done.</p>`;
  } else {
    const n = claimable();
    $('mBody').innerHTML = `<div class="passhead"><b>Starlight Pass · Season ${p.season + 1}</b><small>${seasonEnds()} · free for everyone</small>` +
      `<span class="mbar tall"><i style="width:${tier >= PASS.tiers ? 100 : into / PASS.xpPerTier * 100}%"></i></span><small>${tier >= PASS.tiers ? 'Every tier reached!' : 'Tier ' + tier + ' · ' + into + ' / ' + PASS.xpPerTier + ' XP to tier ' + (tier + 1)}</small>` +
      `<button id="claimAll" class="big" ${n ? '' : 'disabled'}>${n ? 'Claim ' + n + (n > 1 ? ' tiers' : ' tier') : 'Nothing to claim yet'}</button>${p.carried ? `<small>Last season's unclaimed rewards were added: ❀ ${p.carried.petals}, ✦ ${p.carried.dust}.</small>` : ''}</div>` +
      `<div class="tiers">${Array.from({ length: PASS.tiers }, (_, i) => { const t = i + 1, r = passReward(t), got = p.claimed.includes(t), ready = t <= tier && !got;
        return `<div class="tier${got ? ' got' : ready ? ' ready' : ''}${t % 5 ? '' : ' big'}"><b>${t}</b><span>❀ ${r.petals}</span>${r.dust ? `<small>✦ ${r.dust}</small>` : ''}</div>`; }).join('')}</div>` +
      `<p class="hint">Pass XP comes from missions and from playing (${MISSION_REWARD.xpPerMinute} XP per minute survived).</p>`;
  }
}
$('missionsScreen').addEventListener('click', e => {
  const t = e.target.closest('[data-mtab]'); if (t) { missionTab = t.dataset.mtab; renderMissions(); return; }
  if (e.target.id === 'claimAll') { const g = claimPass(); if (g.tiers) { Snd.init(); Snd.play('chest'); } delete SAVE.pass.carried; writeSave(); renderMissions(); }
});
