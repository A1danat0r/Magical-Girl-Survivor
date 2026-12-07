// Build 15: the first wish. A new save starts with no girl and waits here (SAVE.fw) before the hub opens.
// It is a free ×10 from the Character Pod with today's odds and looks, with exactly one full girl guaranteed;
// the other nine are shard bundles. Rerolls are free, instant and unlimited. Tapping a result locks it (one at a
// time; tap again to unlock, or tap another to move the lock) and Reroll then changes only the other nine. If the
// locked result is not the full girl, the full girl is still guaranteed among the nine. Nothing is saved until
// Keep, so a reload here starts a new first wish with nothing granted. Keep grants the ten like a normal wish
// would (the full girl joins with her bonus shards, bundles add shards), but does not count toward pity,
// missions or the Starlight Pass, and makes the new girl the chosen one.
let FW = null;   // { res: ten results, lock: the locked result or null, rerolls }
const FW_SHARD_ODDS = CHAR_ODDS.filter(o => !o.full);
function fwShard() {
  const tot = FW_SHARD_ODDS.reduce((a, o) => a + o.p, 0), o = FW_SHARD_ODDS[roll(FW_SHARD_ODDS.map(x => x.p / tot))];
  return { pod: 'char', rar: o.rar, girl: pick(CHARS).id, shards: o.shards };
}
const fwFull = () => ({ pod: 'char', rar: CHAR_ODDS[CHAR_ODDS.length - 1].rar, full: true, girl: pick(CHARS).id, isNew: true, shards: FULL_NEW_BONUS });
// Grants the ten to SAVE (in memory): the full girl first, then the bundles. Fills in joined and dust per result.
function fwApply(res) {
  const order = res.filter(r => r.full).concat(res.filter(r => !r.full));
  for (const r of order) {
    if (r.full) { const wasNew = !owned(r.girl); r.isNew = wasNew; r.shards = wasNew ? FULL_NEW_BONUS : FULL_DUP_SHARDS; if (wasNew) girlInfo(r.girl).stars = 1; r.dust = addShards(r.girl, r.shards).dust; }
    else { const a = addShards(r.girl, r.shards); r.joined = a.joined; r.dust = a.dust; }
  }
  return res;
}
// Works out what the ten would give without changing the save, for the tiles ("joins you!", Stardust).
function fwPreview(res) {
  const snap = JSON.stringify({ g: SAVE.girls, d: SAVE.stardust });
  try { fwApply(res); } finally { const s = JSON.parse(snap); SAVE.girls = s.g; SAVE.stardust = s.d; }
  return res;
}
// Ten results, keeping the locked one; exactly one full girl among them.
function fwRoll(lock) {
  const res = lock ? [lock] : [], fullAt = lock && lock.full ? -1 : (Math.random() * (10 - res.length)) | 0;
  for (let i = 0; res.length < 10; i++) res.push(i === fullAt ? fwFull() : fwShard());
  return fwPreview(res.sort((a, b) => b.rar - a.rar));   // best first, as on the Wish Pods
}
function renderFirstWish() {
  if (!FW) { FW = { res: fwRoll(null), lock: null, rerolls: 0 }; playSummon('char', FW.res, () => showScreen('firstWish')); }
  const rm = reducedMotion();
  $('fwGrid').innerHTML = FW.res.map((r, i) => { const lk = r === FW.lock;
    return `<button class="sumtile${r.full ? ' full' : ''}${lk ? ' lock' : ''}" data-i="${i}" aria-pressed="${lk}" style="--c:${RARITY[r.rar].color};--d:${rm || lk ? 0 : i * 0.03}s${lk ? ';animation:none' : ''}" aria-label="${esc(RARITY[r.rar].name + ': ' + charName(r.girl) + (r.full ? ', full girl' : ', ' + r.shards + ' shards') + (lk ? ', locked' : ''))}">` +
      `<span class="rl">${RARITY[r.rar].name}</span><canvas data-girl="${r.girl}"></canvas><b class="nm">${charName(r.girl)}</b>` +
      `<span>${r.full ? (r.isNew ? 'Full girl · joins you!' : 'Full girl · +' + r.shards + ' shards') : '+' + r.shards + ' shards'}${r.joined ? ' · joins you!' : ''}${r.dust ? ' · ✦ ' + r.dust : ''}</span>` +
      (lk ? '<span class="lk">Locked</span>' : '') + `</button>`; }).join('');
  drawPortraits($('fwGrid'));
  const L = FW.lock;
  $('fwHint').textContent = L ? `${charName(L.girl)} (${L.full ? 'full girl' : L.shards + ' shards'}) is locked: Reroll changes the other nine. Tap her again to unlock.`
    : 'Tap one result to lock it, then Reroll changes the other nine.' + (FW.rerolls ? ` Rerolled ${FW.rerolls} time${FW.rerolls > 1 ? 's' : ''}.` : '');
}
$('fwGrid').addEventListener('click', e => {
  const b = e.target.closest('.sumtile[data-i]'); if (!b || !FW) return; const r = FW.res[+b.dataset.i];
  FW.lock = FW.lock === r ? null : r; Snd.init(); Snd.play('pick'); renderFirstWish();
});
$('fwReroll').addEventListener('click', () => { if (!FW) return; FW.res = fwRoll(FW.lock); FW.rerolls++; Snd.init(); Snd.play('pick'); renderFirstWish(); });
$('fwKeep').addEventListener('click', () => {
  if (!SAVE.fw || !FW) return;
  const res = fwApply(FW.res), full = res.find(r => r.full);
  delete SAVE.fw; SAVE.firstWish = { date: todayStr(), girl: full.girl, rerolls: FW.rerolls };
  FW = null; Snd.init(); Snd.play('evolve');
  chooseGirl(CHARS.findIndex(c => c.id === full.girl));   // also saves
  writeSave(); showScreen('hub');
});
