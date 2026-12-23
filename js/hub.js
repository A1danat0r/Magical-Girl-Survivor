// Home screens: hub, stage select, girl select with talents, Wish Garden, records, settings.
const SCREENS = ['hub', 'stages', 'menu', 'garden', 'gearScreen', 'summon', 'records', 'settings', 'missionsScreen', 'bestiary', 'picker', 'firstWish'];
let screen = 'hub', selStage = 0, selNight = 1, girlsFrom = 'hub';
function hideScreens() { for (const id of SCREENS) $(id).classList.add('hidden'); screen = null; }
function showScreen(id) {
  if (SAVE.fw && id !== 'settings') id = 'firstWish';   // Build 15: a new player makes her first wish before anything else (Settings stays open for backup codes)
  hideScreens(); screen = id; $(id).classList.remove('hidden'); $(id).scrollTop = 0;
  ({ hub: renderHub, stages: renderStages, menu: renderGirls, garden: renderGarden, records: renderRecords, settings: renderSettings, gearScreen: renderGear, summon: renderSummon, missionsScreen: renderMissions, bestiary: renderBestiary, picker: renderPicker, firstWish: renderFirstWish })[id]();
}
// Build 15: folding sections (Settings, the gear screen's worn sets). Tap the heading to open or close.
document.addEventListener('click', e => {
  const h = e.target.closest('.foldHead'); if (!h) return;
  const f = h.closest('.fold'), open = f.classList.toggle('open'); h.setAttribute('aria-expanded', open);
});
function setFold(f, open) { f.classList.toggle('open', open); f.querySelector('.foldHead').setAttribute('aria-expanded', open); }
const dust = n => '✦ ' + n.toLocaleString() + ' Stardust';
const locked = ch => !owned(ch.id);
const starStr = n => '★'.repeat(n) + '☆'.repeat(MAX_STARS - n);
// The chosen girl is remembered in the save (Build 14), so Play goes straight to the stages with her.
function chosenGirl() { if (!CHARS[charIdx] || locked(CHARS[charIdx])) charIdx = Math.max(0, CHARS.findIndex(c => !locked(c))); return CHARS[charIdx]; }
function chooseGirl(i) { if (!CHARS[i] || locked(CHARS[i])) return; charIdx = i; SAVE.girl = CHARS[i].id; writeSave(); }
{ const i = CHARS.findIndex(c => c.id === SAVE.girl); if (i >= 0) charIdx = i; }
// A girl drawn on a small canvas: portraits on the Girls screen, the "playing as" cards and the Wish Pods.
function drawPortraits(root) {
  root.querySelectorAll('canvas[data-girl]').forEach(cv => {
    const w = cv.clientWidth || 64, dpr = maxDPR(); if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr); }
    const c = cv.getContext('2d'), ch = CHARS.find(x => x.id === cv.dataset.girl); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, w);
    if (cv.dataset.lock) c.filter = 'brightness(0) opacity(.5)';
    glowAt(c, w / 2, w * 0.45, w * 0.42, ch.trim, 0.25); drawGirl(c, w / 2, w * 0.68, w / 46, ch, realT, 1, false); c.filter = 'none';
  });
}
function girlChip(slim) {
  const ch = chosenGirl(), gi = girlInfo(ch.id);
  return `<canvas data-girl="${ch.id}"></canvas><span><b>${ch.name}</b><small>${starStr(gi.stars)}</small>` +
    (slim ? '<small class="dim">Tap to change</small>' : `<small class="dim">${ch.role} · ${esc(WEAPONS[ch.weapon].name)}</small>`) + `</span>` + (slim ? '' : '<span class="toggle">Change</span>');
}

function renderHub() {
  $('hubDust').textContent = dust(SAVE.stardust); $('hubPetals').textContent = '❀ ' + SAVE.petals.toLocaleString() + ' Wish Petals';
  $('hubBest').textContent = 'Best: Night ' + SAVE.records.bestNight + ', ' + STAGES[SAVE.records.bestStage].name;
  $('hubGirl').innerHTML = girlChip(false); drawPortraits($('hubGirl'));
  const M = missions(), n = claimable();
  const row = m => { const f = Math.min(1, m.prog / m.n);
    return `<div class="mline${m.done ? ' done' : ''}"><b>${esc(MISSION_KINDS[m.k].text(m.n))}</b><span>${m.done ? 'Done' : Math.min(m.prog, m.n).toLocaleString() + ' / ' + m.n.toLocaleString()}</span><i>${m.done ? '✓' : ''}</i><span class="mbar"><i style="width:${f * 100}%"></i></span></div>`; };
  $('hubDaily').innerHTML = `<h3>Today's missions <small>See all ›</small></h3>` + M.daily.map(row).join('') +
    (n ? `<p class="hl">${n} Starlight Pass reward${n > 1 ? 's' : ''} to claim!</p>` : '') +
    (!saveOK ? '<p class="hl">This browser is not keeping saves. Use Settings to copy a backup code.</p>' : '');
  $('mBadge').textContent = n; $('mBadge').classList.toggle('hidden', !n); $('goMissions').classList.toggle('hot', !!n);
}

// Stage select (Build 14): tap a stage to choose it, then Start with the girl shown in the bar.
function renderStages() {
  selNight = clamp(selNight, 1, SAVE.maxNight);
  if (!stageOpen(selNight, selStage)) selStage = 0;
  $('nLabel').textContent = 'Night ' + selNight;
  $('nPrev').disabled = selNight <= 1; $('nNext').disabled = selNight >= SAVE.maxNight;
  const tw = twistsFor(selNight);
  $('nTwists').innerHTML = tw.length ? '<b>Twists:</b> ' + tw.map(t => esc(TWISTS[t].name) + ' (' + esc(TWISTS[t].desc.toLowerCase()) + ')').join(' · ') : 'Night 1: no twists yet. Clear all ' + (STAGES.length === 10 ? 'ten' : STAGES.length) + ' stages to start Night 2.';
  if (curseLvl()) $('nTwists').innerHTML += ' · <b>' + CURSE.g + ' ' + CURSE.name + ' level ' + curseLvl() + ':</b> +' + Math.round(CURSE.step * 100 * curseLvl()) + '% foes, foe strength and rewards';
  $('stageList').innerHTML = STAGES.map((st, i) => {
    const open = stageOpen(selNight, i), stars = SAVE.stars[starKey(selNight, i)] || 0, best = SAVE.records.fastest[i];
    return `<button class="stage${open ? '' : ' locked'}${open && i === selStage ? ' pick' : ''}" data-i="${i}" ${open ? '' : 'disabled'} aria-pressed="${open && i === selStage}" style="--c:${st.color}">
      <span class="num">${i + 1}</span><span class="tx"><b>${st.name}</b><span>${open ? esc(st.sub) : 'Clear ' + esc(STAGES[Math.max(0, i - 1)].name) + ' to open'}</span></span>
      <span class="stRight"><small>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</small><span>${best ? 'Best ' + Math.floor(best / 60) + ':' + String(best % 60).padStart(2, '0') : 'Best –'}</span></span></button>`;
  }).join('');
  $('stGirl').innerHTML = girlChip(true); drawPortraits($('stGirl'));
}
$('nPrev').addEventListener('click', () => { selNight--; renderStages(); });
$('nNext').addEventListener('click', () => { selNight++; renderStages(); });
$('stageList').addEventListener('click', e => { const b = e.target.closest('.stage'); if (!b || b.disabled) return; selStage = +b.dataset.i; Snd.play('pick'); renderStages(); });
$('start').addEventListener('click', () => { if (stageOpen(selNight, selStage) && !locked(chosenGirl())) startGame(); });

// Girls screen (Build 14): every girl in a grid, then the one being looked at: her stars, signature upgrades and talents together.
let girlView = 0, girlTab = 'starPanel';
const openGirls = from => { girlsFrom = from; girlView = CHARS.indexOf(chosenGirl()); showScreen('menu'); };
$('stGirl').addEventListener('click', () => openGirls('stages'));
$('hubGirl').addEventListener('click', () => openGirls('hub'));
$('goGirls').addEventListener('click', () => openGirls('hub'));
function renderGirls() {
  const vi = girlView, ch = CHARS[vi], gi = girlInfo(ch.id), lk = locked(ch), W_ = WEAPONS[ch.weapon];
  $('girlsDust').textContent = dust(SAVE.stardust);
  $('chars').innerHTML = CHARS.map((c, i) => { const g = girlInfo(c.id), l = locked(c);
    return `<button class="ch${i === vi ? ' view' : ''}${i === charIdx ? ' sel' : ''}${l ? ' locked' : ''}" data-i="${i}" aria-pressed="${i === vi}"><canvas data-girl="${c.id}" ${l ? 'data-lock="1"' : ''}></canvas><b>${l ? '???' : c.name}</b>` +
      (l ? `<span>${g.shards} / ${STAR_COST[0]} shards</span><span class="sh"><i style="width:${Math.min(100, g.shards / STAR_COST[0] * 100)}%"></i></span>` : `<span class="stars">${starStr(g.stars)}</span><span>${c.role}</span>`) + `</button>`; }).join('');
  $('girlHero').style.setProperty('--c', W_.color);
  $('girlHero').innerHTML = `<div class="hero"><canvas data-girl="${ch.id}" ${lk ? 'data-lock="1"' : ''}></canvas><div><b>${lk ? '???' : ch.name}</b><span class="stars">${starStr(gi.stars)}</span>` +
    (lk ? `<p>Not with you yet: ${gi.shards} / ${STAR_COST[0]} shards. Wish for her in the Character Pod.</p>` : `<p>${ch.role}</p><p class="wp">${G(W_.g)} ${esc(W_.name)}</p><p class="bonus">${ch.bonus}</p>`) + `</div></div>`;
  const S = SIG[ch.id], sb = starBonus(gi.stars), next = gi.stars < MAX_STARS ? STAR_COST[gi.stars] : 0;
  $('starPanel').innerHTML = `<h3>Stars <small>+${Math.round(sb.dmg * 100)}% damage · +${sb.hp} health</small></h3>` +
    `<div class="shardbar"><i style="width:${next ? Math.min(100, gi.shards / next * 100) : 100}%"></i><span>${gi.stars >= MAX_STARS ? 'Max stars!' : gi.shards + ' / ' + next + ' shards to ' + (gi.stars + 1) + ' ★'}</span></div>` +
    `<div class="row"><button id="starUp" class="toggle" ${canStarUp(ch.id) ? '' : 'disabled'}>${gi.stars >= MAX_STARS ? 'All 10 stars' : 'Star up'}</button><button id="wishHer" class="toggle">Wish for her ›</button></div>`;
  $('sigPanel').innerHTML = `<h3>Signature upgrades <small>${esc(W_.name)} only</small></h3><div class="sigTrack">` +
    S.tiers.map((tr, i) => `<div class="sig${gi.stars >= SIG_AT[i] ? ' on' : ''}"><em>${SIG_AT[i]} ★</em><span><b>${tr[0]}</b><br>${tr[1]}</span></div>`).join('') + `</div>`;
  $('talents').innerHTML = `<h3>Talents <small>${dust(SAVE.stardust)}</small></h3>` + TALENTS.map(t => { const own = tal(ch.id, t.id);
    return `<div class="talRow"><span><b>${t.name}</b><small>${t.desc}</small></span><button class="toggle tal" data-t="${t.id}" aria-pressed="${!!own}" ${own || lk || SAVE.stardust < t.cost ? 'disabled' : ''}>${own ? '✓ Owned' : '✦ ' + t.cost}</button></div>`; }).join('');
  const P4 = GEAR_SLOTS.map(sl => equipped(sl.id, ch.id)), wn = gsCounts(ch.id)[ch.weapon] || 0, GS = GSET[ch.weapon];
  $('gearPanel').innerHTML = `<h3>Gear <small>her own</small></h3><div class="wornRow">` +
    P4.map((it, i) => it ? `<span class="it worn" style="--c:${RARITY[it.rar].color}">${ICONS.item(it.slot, it.set)}<span class="rn">${RARITY[it.rar].name}</span><span class="lv">Lv ${it.lvl}</span></span>`
      : `<span class="it" style="--c:#555555"><b>${G(GEAR_SLOTS[i].g)}</b><span class="rn">Empty</span></span>`).join('') + `</div>` +
    (GS ? `<p><b style="color:${W_.color}">${esc(GS.name)} set</b> (her weapon): ${Math.min(wn, 4)}/4 worn.${wn >= 2 ? ' ✓ ' + esc(GS.two) : ' 2 pieces: ' + esc(GS.two)}</p>` : '');
  document.querySelectorAll('#girlTabs [data-gtab]').forEach(b => { const on = b.dataset.gtab === girlTab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); $(b.dataset.gtab).classList.toggle('hidden', !on); });
  const toStages = girlsFrom === 'stages';
  $('choose1').textContent = lk ? 'Not with you yet' : vi !== charIdx ? 'Choose ' + ch.name : toStages ? 'Back to stages' : 'Chosen ✓';
  $('choose1').disabled = lk || (vi === charIdx && !toStages); $('girlGear').disabled = lk;
  drawPortraits($('menu'));
}
$('girlTabs').addEventListener('click', e => { const b = e.target.closest('[data-gtab]'); if (!b) return; girlTab = b.dataset.gtab; Snd.init(); Snd.play('pick'); renderGirls(); });
$('chars').addEventListener('click', e => { const b = e.target.closest('.ch'); if (!b) return; girlView = +b.dataset.i; Snd.init(); Snd.play('pick'); renderGirls(); });
$('starPanel').addEventListener('click', e => {
  if (e.target.id === 'starUp' && starUp(CHARS[girlView].id)) { Snd.init(); Snd.play('evolve'); renderGirls(); }
  if (e.target.id === 'wishHer') { SAVE.focus = CHARS[girlView].id; writeSave(); showScreen('summon'); }
});
$('talents').addEventListener('click', e => { const b = e.target.closest('.tal'); if (!b) return; if (buyTalent(CHARS[girlView].id, TALENTS.find(t => t.id === b.dataset.t))) { Snd.init(); Snd.play('pick'); renderGirls(); } });
$('choose1').addEventListener('click', () => {
  if (girlView !== charIdx) { chooseGirl(girlView); Snd.init(); Snd.play('pick'); }
  if (girlsFrom === 'stages') showScreen('stages'); else renderGirls();
});
$('girlGear').addEventListener('click', () => { eqGirl = ownedGirls().indexOf(CHARS[girlView]); showScreen('gearScreen'); });
document.querySelector('.back2').addEventListener('click', () => showScreen(girlsFrom === 'stages' ? 'stages' : 'hub'));

// Wish Garden (Build 14): one row per flower, the bloom button on the right.
function renderGarden() {
  $('gDust').textContent = dust(SAVE.stardust); $('gStars').textContent = '★ ' + totalStars() + ' stars';
  const c = SAVE.curse || { on: false, lvl: 1 }, cl = curseLvl(), pct = Math.round(CURSE.step * 100 * (c.lvl || 1));
  const lv = Array.from({ length: CURSE.max }, (_, i) => `<button class="toggle cLvl${i + 1 === (c.lvl || 1) ? ' on' : ''}" data-l="${i + 1}" aria-pressed="${i + 1 === (c.lvl || 1)}" aria-label="Curse level ${i + 1}">${i + 1}</button>`).join('');
  const curseRow = `<div class="flower curse${cl ? ' active' : ''}" style="--c:${CURSE.color}"><span class="ic">${G(CURSE.g)}</span><span class="tx"><b>${CURSE.name}<small class="lvl">${cl ? 'On, level ' + cl : 'Off'}</small></b>
      <span>Level ${c.lvl || 1}: +${pct}% foes, and foes have +${pct}% health, speed and damage. +${pct}% Stardust and Wish Petals from runs. Free to change.</span><span class="cLvls">${lv}</span></span>
      <button class="toggle bloom cTog" aria-pressed="${!!cl}">${cl ? 'Turn<br>off' : 'Turn<br>on'}</button></div>`;
  $('flowers').innerHTML = curseRow + FLOWERS.map(f => {
    const l = fl(f.id), max = l >= f.max, need = f.stars && totalStars() < f.stars;
    const pips = Array.from({ length: f.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
    return `<div class="flower" style="--c:${f.color}"><span class="ic">${G(f.g)}</span><span class="tx"><b>${f.name}<small class="lvl">${l} / ${f.max}</small></b><span>${f.desc}</span><span class="pips">${pips}</span></span>
      <button class="toggle bloom" data-f="${f.id}" ${canBloom(f) ? '' : 'disabled'}>${max ? 'Full<br>bloom' : need ? 'Needs<br>' + f.stars + ' ★' : 'Bloom<br>✦ ' + bloomCost(f)}</button></div>`;
  }).join('');
}
$('flowers').addEventListener('click', e => {   // Build 19: the curse row changes a setting, it costs nothing
  const c = SAVE.curse || (SAVE.curse = { on: false, lvl: 1 }), lb = e.target.closest('.cLvl');
  if (lb) { c.lvl = +lb.dataset.l; c.on = true; writeSave(); Snd.init(); Snd.play('pick'); renderGarden(); return; }
  if (e.target.closest('.cTog')) { c.on = !c.on; writeSave(); Snd.init(); Snd.play('pick'); renderGarden(); return; }
}, true);
$('flowers').addEventListener('click', e => { const b = e.target.closest('.bloom'); if (!b || b.classList.contains('cTog')) return; if (bloom(FLOWERS.find(f => f.id === b.dataset.f))) { Snd.init(); Snd.play('level'); renderGarden(); } });

function renderRecords() {
  const r = SAVE.records, fast = STAGES.map((st, i) => r.fastest[i] ? st.name + ' ' + Math.floor(r.fastest[i] / 60) + ':' + String(r.fastest[i] % 60).padStart(2, '0') : null).filter(Boolean);
  $('recStats').innerHTML = `<div><b>${r.bestNight}</b>best Night</div><div><b>${r.clears}</b>stages cleared</div><div><b>${r.mostKills}</b>most foes in a run</div><div><b>${totalStars()}</b>stars</div>` +
    `<div class="wide">Fastest clears: ${fast.length ? esc(fast.join(' · ')) : 'none yet'}</div>`;
  const evo = WEAPON_IDS.map(id => { const d = WEAPONS[id], got = SAVE.book.evo[id];
    return `<div class="rec${got ? ' done' : ''}" style="--c:${d.color}"><span class="ic">${G(d.g)}</span><span><b>${got ? d.evo : '???'}</b>${d.name} + ${PASSIVES[d.pas].name}</span></div>`; });
  const fus = (typeof FUSIONS !== 'undefined' ? FUSIONS : []).map(f => { const got = SAVE.book.fusion[f.id];
    return `<div class="rec${got ? ' done' : ''}" style="--c:${f.color}"><span class="ic">${G(f.g)}</span><span><b>${got ? f.name : 'Secret fusion'}</b>${got ? WEAPONS[f.a].evo + ' + ' + WEAPONS[f.b].evo : 'Fuse two evolved weapons to discover it'}</span></div>`; });
  $('recBook').innerHTML = evo.concat(fus).join('');
  $('recBookN').textContent = (Object.keys(SAVE.book.evo).length + Object.keys(SAVE.book.fusion).length) + ' / ' + (evo.length + fus.length) + ' found';
}

function renderSettings() {
  const m = SAVE.migrated;
  $('saveOrigin').textContent = SAVE.origin === 'migrated' && m ? `This save was upgraded from an earlier version on ${m.date}: all ${m.girls} girls you had stay unlocked at 1 star, old girl levels became shards, your gear is kept, and you got a 50 Wish Petal gift. A copy of the old save is kept in this browser.` : SAVE.fw ? 'New game: make your first wish to meet your first girl. Every other girl joins through the Character Pod.' : SAVE.firstWish ? 'New game: your first wish brought your first girl; every other girl joins through the Character Pod.' : 'New game: Stella started alone; every other girl joins through the Character Pod.';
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
  if (devTaps >= 7) { devTaps = 0; devOn = true; try { localStorage.setItem('sg-dev', '1'); } catch (_) { } showScreen('settings'); setFold($('devPanel'), true); $('devPanel').scrollIntoView(); }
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
  const cr = e.target.closest('[data-crowd]'); if (cr) { Snd.init(); selStage = 0; selNight = 1; crowdTest = +cr.dataset.crowd; startGame(); return; }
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
$('fwLoad').addEventListener('click', () => { showScreen('settings'); setFold(document.querySelector('[data-fold="backup"]'), true); });
showScreen('hub');   // a new player is sent to her first wish instead (see showScreen)
