// Home screens: hub, stage select, girl select with talents, Wish Garden, records, settings.
const SCREENS = ['hub', 'stages', 'menu', 'garden', 'gearScreen', 'summon', 'records', 'settings', 'missionsScreen', 'bestiary'];
let screen = 'hub', selStage = 0, selNight = 1;
function hideScreens() { for (const id of SCREENS) $(id).classList.add('hidden'); screen = null; }
function showScreen(id) {
  hideScreens(); screen = id; $(id).classList.remove('hidden'); $(id).scrollTop = 0;
  ({ hub: renderHub, stages: renderStages, menu: renderGirls, garden: renderGarden, records: renderRecords, settings: renderSettings, gearScreen: renderGear, summon: renderSummon, missionsScreen: renderMissions, bestiary: renderBestiary })[id]();
}
const dust = n => '✦ ' + n.toLocaleString() + ' Stardust';

function renderHub() {
  $('hubDust').textContent = dust(SAVE.stardust); $('hubPetals').textContent = '❀ ' + SAVE.petals + ' Wish Petals';
  $('hubBest').textContent = 'Best: Night ' + SAVE.records.bestNight + ', ' + STAGES[SAVE.records.bestStage].name;
  const M = missions(), dd = M.daily.filter(m => m.done).length, wd = M.weekly.filter(m => m.done).length, n = claimable();
  $('hubDaily').innerHTML = `<b>Missions</b> daily ${dd} / ${M.daily.length} · weekly ${wd} / ${M.weekly.length} · Pass tier ${passTier()}` + (n ? ` <small class="hl">${n} pass reward${n > 1 ? 's' : ''} to claim!</small>` : '');
  if (!saveOK) $('hubDaily').innerHTML += '<br><small>This browser is not keeping saves. Use Settings to copy a backup code.</small>';
}

function renderStages() {
  selNight = clamp(selNight, 1, SAVE.maxNight);
  $('nLabel').textContent = 'Night ' + selNight;
  $('nPrev').disabled = selNight <= 1; $('nNext').disabled = selNight >= SAVE.maxNight;
  const tw = twistsFor(selNight);
  $('nTwists').textContent = tw.length ? 'Twists: ' + tw.map(t => TWISTS[t].name + ' (' + TWISTS[t].desc.toLowerCase() + ')').join(' · ') : 'Night 1: no twists yet. Clear all five stages to start Night 2.';
  $('stageList').innerHTML = STAGES.map((st, i) => {
    const open = stageOpen(selNight, i), stars = SAVE.stars[starKey(selNight, i)] || 0, best = SAVE.records.fastest[i];
    return `<button class="stage${open ? '' : ' locked'}" data-i="${i}" ${open ? '' : 'disabled'} style="--c:${st.color}">
      <span class="num">${i + 1}</span><span class="tx"><b>${st.name}</b><span>${open ? esc(st.sub) : 'Clear ' + esc(STAGES[Math.max(0, i - 1)].name) + ' to open'}</span>
      <small>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}${best ? ' · best ' + Math.floor(best / 60) + ':' + String(best % 60).padStart(2, '0') : ''}</small></span></button>`;
  }).join('');
}
$('nPrev').addEventListener('click', () => { selNight--; renderStages(); });
$('nNext').addEventListener('click', () => { selNight++; renderStages(); });
$('stageList').addEventListener('click', e => { const b = e.target.closest('.stage'); if (!b || b.disabled) return; selStage = +b.dataset.i; showScreen('menu'); });

const locked = ch => !owned(ch.id);
const starStr = n => '★'.repeat(n) + '☆'.repeat(MAX_STARS - n);
function renderGirls() {
  if (locked(CHARS[charIdx])) charIdx = 0;
  $('menuStage').textContent = STAGES[selStage].name + ' · Night ' + selNight;
  $('chars').innerHTML = CHARS.map((ch, i) => {
    const gi = girlInfo(ch.id), lk = locked(ch);
    return `<button class="ch${i === charIdx ? ' sel' : ''}${lk ? ' locked' : ''}" data-i="${i}" ${lk ? 'disabled' : ''}><canvas width="152" height="152"></canvas><b>${ch.name}</b>` +
      (lk ? `<span>Locked · ${gi.shards} / ${STAR_COST[0]} shards</span><small>Wish for her in the Character Pod</small>` : `<span class="stars">${starStr(gi.stars)}</span><span>${ch.role} · ${WEAPONS[ch.weapon].name}</span><small>${ch.bonus}</small>`) + `</button>`;
  }).join('');
  drawPortraits(); renderTalents();
}
function drawPortraits() {
  document.querySelectorAll('.ch canvas').forEach((cnv, i) => {
    const c = cnv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 152, 152);
    c.globalAlpha = locked(CHARS[i]) ? 0.35 : 1; drawGirl(c, 76, 98, 3, CHARS[i], realT, 1, false); c.globalAlpha = 1;
  });
}
function renderTalents() {
  const ch = CHARS[charIdx], gi = girlInfo(ch.id), S = SIG[ch.id], sb = starBonus(gi.stars), next = gi.stars < MAX_STARS ? STAR_COST[gi.stars] : 0;
  $('starPanel').innerHTML = `<b>${ch.name} ${starStr(gi.stars)}</b> <small>Stars add +${Math.round(sb.dmg * 100)}% damage and +${sb.hp} health now.</small>` +
    `<div class="shardbar"><i style="width:${next ? Math.min(100, gi.shards / next * 100) : 100}%"></i><span>${gi.stars >= MAX_STARS ? 'Max stars!' : gi.shards + ' / ' + next + ' shards to ' + (gi.stars + 1) + ' ★'}</span></div>` +
    `<div class="row"><button id="starUp" class="toggle" ${canStarUp(ch.id) ? '' : 'disabled'}>${gi.stars >= MAX_STARS ? 'All 10 stars' : 'Star up'}</button></div>` +
    `<div class="sigs">${S.tiers.map((tr, i) => `<div class="sig${gi.stars >= SIG_AT[i] ? ' on' : ''}"><b>${SIG_AT[i]} ★ ${tr[0]}</b><span>${tr[1]}</span></div>`).join('')}<small>Signature upgrades work only on ${esc(WEAPONS[ch.weapon].name)} in ${ch.name}'s hands.</small></div>`;
  $('talents').innerHTML = `<b>${ch.name}'s talents</b> <small>${dust(SAVE.stardust)}</small><div class="row">` + TALENTS.map(t => {
    const own = tal(ch.id, t.id);
    return `<button class="toggle tal" data-t="${t.id}" ${own || SAVE.stardust < t.cost ? 'disabled' : ''} aria-pressed="${!!own}">${t.name}: ${t.desc} · ${own ? 'owned' : t.cost}</button>`;
  }).join('') + '</div>';
}
$('chars').addEventListener('click', e => {
  const b = e.target.closest('.ch'); if (!b || b.disabled) return;
  charIdx = +b.dataset.i; document.querySelectorAll('.ch').forEach((el, i) => el.classList.toggle('sel', i === charIdx)); renderTalents();
});
$('starPanel').addEventListener('click', e => { if (e.target.id === 'starUp' && starUp(CHARS[charIdx].id)) { Snd.init(); Snd.play('evolve'); renderGirls(); } });
$('talents').addEventListener('click', e => { const b = e.target.closest('.tal'); if (!b) return; if (buyTalent(CHARS[charIdx].id, TALENTS.find(t => t.id === b.dataset.t))) { Snd.init(); Snd.play('pick'); renderTalents(); } });
$('start').addEventListener('click', () => { if (!locked(CHARS[charIdx])) startGame(); });

function renderGarden() {
  $('gDust').textContent = dust(SAVE.stardust) + ' · ' + totalStars() + ' stars';
  $('flowers').innerHTML = FLOWERS.map(f => {
    const l = fl(f.id), max = l >= f.max, need = f.stars && totalStars() < f.stars;
    const pips = Array.from({ length: f.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
    return `<div class="flower" style="--c:${f.color}"><span class="ic">${G(f.g)}</span><span class="tx"><b>${f.name}</b><span>${f.desc}</span><span class="pips">${pips}</span></span>
      <button class="toggle bloom" data-f="${f.id}" ${canBloom(f) ? '' : 'disabled'}>${max ? 'In full bloom' : need ? 'Needs ' + f.stars + ' stars' : 'Bloom · ' + bloomCost(f)}</button></div>`;
  }).join('');
}
$('flowers').addEventListener('click', e => { const b = e.target.closest('.bloom'); if (!b) return; if (bloom(FLOWERS.find(f => f.id === b.dataset.f))) { Snd.init(); Snd.play('level'); renderGarden(); } });

function renderRecords() {
  const r = SAVE.records, fast = STAGES.map((st, i) => r.fastest[i] ? st.name + ' ' + Math.floor(r.fastest[i] / 60) + ':' + String(r.fastest[i] % 60).padStart(2, '0') : null).filter(Boolean);
  $('recStats').innerHTML = `<div><b>${r.bestNight}</b>best Night</div><div><b>${r.clears}</b>stages cleared</div><div><b>${r.mostKills}</b>most foes in a run</div><div><b>${totalStars()}</b>stars</div>` +
    `<div class="wide">Fastest clears: ${fast.length ? esc(fast.join(' · ')) : 'none yet'}</div>`;
  const evo = WEAPON_IDS.map(id => { const d = WEAPONS[id], got = SAVE.book.evo[id];
    return `<div class="rec${got ? ' done' : ''}" style="--c:${d.color}"><span class="ic">${G(d.g)}</span><span><b>${got ? d.evo : '???'}</b>${d.name} + ${PASSIVES[d.pas].name}</span></div>`; });
  const fus = (typeof FUSIONS !== 'undefined' ? FUSIONS : []).map(f => { const got = SAVE.book.fusion[f.id];
    return `<div class="rec${got ? ' done' : ''}" style="--c:${f.color}"><span class="ic">${G(f.g)}</span><span><b>${got ? f.name : 'Secret fusion'}</b>${got ? WEAPONS[f.a].evo + ' + ' + WEAPONS[f.b].evo : 'Fuse two evolved weapons to discover it'}</span></div>`; });
  $('recBook').innerHTML = evo.concat(fus).join('');
}

function renderSettings() {
  const m = SAVE.migrated;
  $('saveOrigin').textContent = SAVE.origin === 'migrated' && m ? `This save was upgraded from an earlier version on ${m.date}: all ${m.girls} girls you had stay unlocked at 1 star, old girl levels became shards, your gear is kept, and you got a 50 Wish Petal gift. A copy of the old save is kept in this browser.` : 'New game: Stella starts alone; every other girl joins through the Character Pod.';
  if (SAVE.legacyGear) $('saveOrigin').textContent += ` Build 13 removed ${SAVE.legacyGear.pieces} old gear piece(s) without a weapon set and refunded ${SAVE.legacyGear.dust.toLocaleString()} Stardust.`;
  $('saveCode').value = exportCode(); $('saveMsg').textContent = ''; $('practice').textContent = 'Practice mode: ' + (practice ? 'triple XP' : 'off'); renderDev(); }
$('practice').addEventListener('click', () => { practice = !practice; $('practice').setAttribute('aria-pressed', practice); renderSettings(); });
$('copyCode').addEventListener('click', () => {
  $('saveCode').select();
  navigator.clipboard.writeText($('saveCode').value).then(() => $('saveMsg').textContent = 'Copied. Keep it somewhere safe.', () => $('saveMsg').textContent = 'Select the code above and copy it.');
});
$('loadCode').addEventListener('click', () => { try { importCode($('saveCode').value); $('saveMsg').textContent = 'Progress loaded.'; } catch (err) { $('saveMsg').textContent = 'That code did not work: ' + err.message; } });
let resetArmed = false;
$('resetSave').addEventListener('click', () => {
  if (!resetArmed) { resetArmed = true; $('resetSave').textContent = 'Tap again to erase everything'; setTimeout(() => { resetArmed = false; $('resetSave').textContent = 'Reset progress'; }, 4000); return; }
  SAVE = freshSave(); writeSave(); resetArmed = false; $('resetSave').textContent = 'Reset progress'; renderSettings(); $('saveMsg').textContent = 'Progress reset.';
});

// ---- Developer options (Build 13): tap the build number on the home screen seven times ----
let devTaps = 0, devTapT = 0, devOn = false; try { devOn = localStorage.getItem('sg-dev') === '1'; } catch (_) { }
const devForce = { mid: '', boss: '' };
$('build').addEventListener('click', () => {
  const now = performance.now(); devTaps = now - devTapT < 1500 ? devTaps + 1 : 1; devTapT = now;
  if (devTaps >= 7) { devTaps = 0; devOn = true; try { localStorage.setItem('sg-dev', '1'); } catch (_) { } showScreen('settings'); $('devPanel').scrollIntoView(); }
});
function renderDev() {
  $('devPanel').classList.toggle('hidden', !devOn); if (!devOn) return;
  for (const k of ['mid', 'boss']) $(k === 'mid' ? 'devMid' : 'devBoss').innerHTML = '<option value="">Random</option>' + BOSS_POOLS.map((p, i) =>
    `<optgroup label="${esc(STAGES[i].name)}">${p[k].map(id => `<option value="${id}" ${devForce[k] === id ? 'selected' : ''}>${esc(ETYPES[id].name)}</option>`).join('')}</optgroup>`).join('');
  $('devMsg').textContent = (SAVE.devGrants ? 'Developer grants used on this save: ' + SAVE.devGrants + '. ' : '') + 'A chosen boss is used only when you play its stage.';
}
$('devMid').addEventListener('change', e => { devForce.mid = e.target.value; });
$('devBoss').addEventListener('change', e => { devForce.boss = e.target.value; });
$('devPanel').addEventListener('click', e => {
  const b = e.target.closest('[data-dev]'); if (!b) return; const k = b.dataset.dev;
  if (k === 'hide') { devOn = false; try { localStorage.removeItem('sg-dev'); } catch (_) { } renderDev(); return; }
  if (k === 'petals') SAVE.petals += 1000;
  else if (k === 'dust') SAVE.stardust += 10000;
  else if (k === 'shards') for (const ch of CHARS) addShards(ch.id, 50);
  else if (k === 'pity') SAVE.pity = freshSave().pity;
  else if (k === 'xp') { missions(); SAVE.pass.xp += 1000; }
  else if (k === 'missions') { const M = missions(); for (const m of M.daily.concat(M.weekly)) if (!m.done) addMission(m.k, m.n - m.prog); }
  else if (k === 'seen') { bestiaryAll = true; for (const id in ETYPES) SAVE.seen[id] = 1; }
  SAVE.devGrants = (SAVE.devGrants || 0) + 1; writeSave(); Snd.init(); Snd.play('pick');
  renderSettings(); $('devMsg').textContent = 'Done: ' + b.textContent + '. ' + $('devMsg').textContent;
});
$('goPlay').addEventListener('click', () => { Snd.init(); selNight = SAVE.maxNight; showScreen('stages'); });
$('goGarden').addEventListener('click', () => showScreen('garden'));
$('goGear').addEventListener('click', () => showScreen('gearScreen'));
$('goSummon').addEventListener('click', () => showScreen('summon'));
$('goRecords').addEventListener('click', () => showScreen('records'));
$('goMissions').addEventListener('click', () => showScreen('missionsScreen'));
$('goBestiary').addEventListener('click', () => showScreen('bestiary'));
$('hubDaily').addEventListener('click', () => showScreen('missionsScreen'));
$('goSettings').addEventListener('click', () => showScreen('settings'));
document.querySelectorAll('.back').forEach(b => b.addEventListener('click', () => showScreen('hub')));
document.querySelector('.back2').addEventListener('click', () => showScreen('stages'));
showScreen('hub');
