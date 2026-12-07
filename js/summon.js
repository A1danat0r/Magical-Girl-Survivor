// Wish Pods: spend Wish Petals (earned only by playing) on the Character Pod or the Gear Pod.
// Rewards are worked out and saved before any animation plays, so skipping or reloading can never
// lose or repeat them. The animation only shows what is already in the save.
const PULL_COST = 10, PULL10_COST = 100;
// Character Pod: shard bundles in four sizes, and a very rare full character.
const CHAR_ODDS = [
  { rar: 0, shards: 3, p: 0.60 }, { rar: 2, shards: 6, p: 0.28 }, { rar: 3, shards: 12, p: 0.09 },
  { rar: 4, shards: 25, p: 0.024 }, { rar: 5, full: true, p: 0.006 },
];
const CHAR_PITY = 90;          // a full character is guaranteed on the 90th wish without one
const CHAR_EPIC_PITY = 10;     // an Epic or better bundle at least every 10 wishes
const FULL_NEW_BONUS = 20, FULL_DUP_SHARDS = 40;
const FOCUS_SHARE = 0.5;       // half of all shard bundles go to the girl you are wishing for
// Gear Pod: the six rarities. Lucky Sprout nudges the rare end up.
const GEAR_ODDS = [0.50, 0.30, 0.14, 0.045, 0.012, 0.003];
const GEAR_EPIC_PITY = 30;     // an Epic or better piece at least every 30 wishes
function gearOdds() { const k = 1 + 0.1 * fl('lucky'), o = GEAR_ODDS.map((p, i) => i >= 2 ? p * k : p), extra = o.reduce((a, b) => a + b, 0) - 1; o[0] -= extra; return o; }
function roll(odds) { let x = Math.random(); for (let i = 0; i < odds.length; i++) { x -= odds[i]; if (x < 0) return i; } return 0; }
const pct = p => (p * 100 >= 1 ? +(p * 100).toFixed(1) : +(p * 100).toFixed(2)) + '%';

function lockedGirls() { return CHARS.filter(ch => !owned(ch.id)); }
function focusGirl() {
  if (!SAVE.focus || !CHARS.some(c => c.id === SAVE.focus)) { const l = lockedGirls(); SAVE.focus = (l[0] || CHARS[0]).id; }
  return CHARS.find(c => c.id === SAVE.focus);
}
function shardTarget() {
  if (Math.random() < FOCUS_SHARE && shardsToMax(focusGirl().id) > 0) return focusGirl().id;
  const open = CHARS.filter(c => shardsToMax(c.id) > 0);
  return pick(open.length ? open : CHARS).id;
}
function pullChar(forceEpic) {
  const pity = SAVE.pity; pity.char++; pity.charEpic++;
  let i = roll(CHAR_ODDS.map(o => o.p));
  if (pity.char >= CHAR_PITY) i = 4;
  else if (pity.charEpic >= CHAR_EPIC_PITY || forceEpic) i = Math.max(i, 2);
  const o = CHAR_ODDS[i];
  if (o.rar >= 3) pity.charEpic = 0;
  if (o.full) {
    pity.char = 0;
    const f = focusGirl(), lk = lockedGirls(), id = !owned(f.id) ? f.id : lk.length ? pick(lk).id : f.id, wasNew = !owned(id);
    let dust = 0, shards;
    if (wasNew) { const g = girlInfo(id); g.stars = 1; shards = FULL_NEW_BONUS; dust = addShards(id, FULL_NEW_BONUS).dust; }
    else { shards = FULL_DUP_SHARDS; dust = addShards(id, FULL_DUP_SHARDS).dust; }
    return { pod: 'char', rar: 5, full: true, girl: id, isNew: wasNew, shards, dust };
  }
  const id = shardTarget(), r = addShards(id, o.shards);
  return { pod: 'char', rar: o.rar, girl: id, shards: o.shards, joined: r.joined, dust: r.dust };
}
// The Gear Pod wishes for one weapon's set: half of all pieces belong to it, the rest to a random set.
function gearFocus() { if (!SAVE.gearFocus || !GSET[SAVE.gearFocus]) SAVE.gearFocus = CHARS[charIdx] ? CHARS[charIdx].weapon : 'arrows'; return SAVE.gearFocus; }
const SET_FOCUS_SHARE = 0.5;
function pullGear(forceRare) {
  const pity = SAVE.pity; pity.gear++; pity.gearEpic++;
  let rar = roll(gearOdds());
  if (pity.gearEpic >= GEAR_EPIC_PITY) rar = Math.max(rar, 3);
  if (forceRare) rar = Math.max(rar, 2);
  if (rar >= 3) pity.gearEpic = 0;
  const before = SAVE.stardust, it = addGear(pick(GEAR_SLOTS).id, rar, Math.random() < SET_FOCUS_SHARE ? gearFocus() : pick(Object.keys(GSET))), kept = GEAR().inv.includes(it);
  return { pod: 'gear', rar, slot: it.slot, set: it.set, gid: it.id, worn: kept && eqOf()[it.slot] === it.id, salvaged: !kept, dust: SAVE.stardust - before };
}
// The only place rewards are granted: spend, roll, apply, save. Returns the results for the animation.
function doPull(pod, n) {
  const cost = n === 10 ? PULL10_COST : PULL_COST * n;
  if (SAVE.petals < cost) return null;
  SAVE.petals -= cost;
  const res = [];
  for (let i = 0; i < n; i++) {
    const last = n === 10 && i === 9;
    if (pod === 'char') res.push(pullChar(last && !res.some(r => r.rar >= 3)));
    else res.push(pullGear(last && !res.some(r => r.rar >= 2)));
  }
  SAVE.lastPull = { pod, date: todayStr(), res };
  if (typeof addMission === 'function') addMission('wishes', n);
  writeSave();
  return res;
}
const charName = id => CHARS.find(c => c.id === id).name;
function resultText(r) {
  if (r.pod === 'char') {
    if (r.full) return r.isNew ? `${charName(r.girl)} joins you! +${r.shards} bonus shards` : `${charName(r.girl)} again: +${r.shards} shards`;
    return `${charName(r.girl)} +${r.shards} shards` + (r.joined ? ' · joins you!' : '') + (r.dust ? ` · ${r.dust} Stardust (she is at 10 stars)` : '');
  }
  return `${RARITY[r.rar].name} ${slotDef(r.slot).name}` + (r.set && GSET[r.set] ? ' · ' + GSET[r.set].name : '') + (r.salvaged ? ` · bag full, became ${r.dust} Stardust` : r.worn ? ' · now worn' : '');
}

// ---------- Wish Pods screen (Build 14: buttons line up across both pods; "wishing for" opens a picker) ----------
function renderSummon() {
  $('sumPetals').textContent = '❀ ' + SAVE.petals.toLocaleString() + ' Wish Petals';
  $('sumDust').textContent = dust(SAVE.stardust);
  const f = focusGirl(), gi = girlInfo(f.id);
  $('fPick').innerHTML = `<canvas data-girl="${f.id}"></canvas><span><small>Wishing for</small><b>${f.name}</b><small>${gi.stars === 0 ? `Locked · ${gi.shards} / ${STAR_COST[0]}` : gi.stars >= MAX_STARS ? '10 stars: pick another' : `${gi.stars} ★ · ${gi.shards} / ${STAR_COST[gi.stars]}`}</small></span>`;
  drawPortraits($('fPick'));
  const gf = gearFocus(), GS = GSET[gf];
  $('gsPick').style.borderColor = WEAPONS[gf].color;
  $('gsPick').innerHTML = `${ICONS.emblem(gf)}<span><small>Wishing for</small><b style="color:${WEAPONS[gf].color}">${esc(GS.name)}</b><small>${esc(WEAPONS[gf].name)} · ${Math.min(gsCounts()[gf] || 0, 4)}/4 worn</small></span>`;
  $('gsInfo').innerHTML = `<b style="color:${WEAPONS[gf].color}">${esc(GS.name)} set</b> (${esc(WEAPONS[gf].name)}). <b>2 pieces:</b> ${esc(GS.two)} <b>4 pieces:</b> ${esc(GS.four)} +15% damage.`;
  document.querySelectorAll('[data-pull]').forEach(b => { const n = +b.dataset.n; b.disabled = SAVE.petals < (n === 10 ? PULL10_COST : PULL_COST); });
  $('charPity').textContent = `Full girl within ${CHAR_PITY - SAVE.pity.char} wishes`;
  $('gearPity').textContent = `Epic or better within ${GEAR_EPIC_PITY - SAVE.pity.gearEpic} wishes`;
  const names = ['3 shards', '6 shards', '12 shards', '25 shards', 'Full character'];
  $('charOdds').innerHTML = `<ul>${CHAR_ODDS.map((o, i) => `<li style="--c:${RARITY[o.rar].color}"><b>${RARITY[o.rar].name}</b> ${names[i]} · ${pct(o.p)}</li>`).join('')}</ul>
    <p>Half of all shard bundles go to the girl you are wishing for; the rest go to any girl still short of 10 stars. 10 shards bring a new girl into your team. Stars 2 to 5 cost ${STAR_COST.slice(1, 5).join(', ')} shards; stars 6 to 10 cost ${STAR_COST.slice(5).join(', ')}. Big signature upgrades arrive at 5, 7 and 10 stars.</p>
    <p>A full character brings a new girl with ${FULL_NEW_BONUS} bonus shards (your wished-for girl first, if she is locked). If she is already with you it becomes ${FULL_DUP_SHARDS} shards. Shards for a girl at 10 stars become ${OVERFLOW_DUST} Stardust each, so nothing is wasted. ×10 costs ${PULL10_COST} and always includes an Epic or better bundle. An Epic or better bundle comes at least every ${CHAR_EPIC_PITY} wishes (next within ${CHAR_EPIC_PITY - SAVE.pity.charEpic}).</p>`;
  $('gearOdds').innerHTML = `<ul>${gearOdds().map((p, i) => `<li style="--c:${RARITY[i].color}"><b>${RARITY[i].name}</b> ${pct(p)}</li>`).join('')}</ul>
    <p>Each wish gives one piece for a random slot (wand, outfit, ribbon, brooch, tiara, gloves, boots or earrings). Half of all pieces belong to the weapon set you are wishing for; the rest belong to a random weapon's set. Better pieces are worn automatically by the girl chosen for runs. Three of the same slot and rarity merge into the next rarity on the Gear screen. ×10 always has a Rare or better.${fl('lucky') ? ' Lucky Sprout is improving these odds.' : ''}</p>`;
  const lp = SAVE.lastPull;
  $('sumLast').innerHTML = lp ? `<b>Last wish (${lp.pod === 'char' ? 'Character' : 'Gear'} Pod):</b> ${lp.res.map(r => `<span style="color:${RARITY[r.rar].color}">${esc(resultText(r))}</span>`).join(' · ')}` : '';
}
$('oddsBtn').addEventListener('click', () => { const h = $('oddsBox').classList.toggle('hidden'); $('oddsBtn').setAttribute('aria-expanded', !h); if (!h) $('oddsBox').scrollIntoView({ behavior: 'smooth' }); });
document.querySelectorAll('[data-pull]').forEach(b => b.addEventListener('click', () => {
  Snd.init(); const res = doPull(b.dataset.pull, +b.dataset.n); if (!res) return;
  renderSummon(); playSummon(b.dataset.pull, res);
}));

// ---------- Picker: the girl or weapon set a pod wishes for ----------
let pickKind = 'girl';
$('fPick').addEventListener('click', () => { pickKind = 'girl'; showScreen('picker'); });
$('gsPick').addEventListener('click', () => { pickKind = 'set'; showScreen('picker'); });
function renderPicker() {
  if (pickKind === 'girl') {
    const f = focusGirl();
    $('pickTitle').textContent = 'Wish for which girl?';
    $('pickHint').textContent = 'Half of all shard bundles from the Character Pod go to her.';
    $('pickList').className = 'gGrid';
    $('pickList').innerHTML = CHARS.map(c => { const g = girlInfo(c.id), l = g.stars === 0;
      return `<button class="ch${c === f ? ' sel' : ''}${l ? ' locked' : ''}" data-pick="${c.id}"><canvas data-girl="${c.id}" ${l ? 'data-lock="1"' : ''}></canvas><b>${l ? '???' : c.name}</b>` +
        `<span>${l ? `Locked · ${g.shards} / ${STAR_COST[0]}` : g.stars >= MAX_STARS ? '10 stars' : `${g.stars} ★ · ${g.shards} / ${STAR_COST[g.stars]}`}</span></button>`; }).join('');
    drawPortraits($('pickList'));
  } else {
    const gf = gearFocus(), cnt = gsCounts();
    $('pickTitle').textContent = 'Choose a set';
    $('pickHint').textContent = 'Half of all Gear Pod pieces come from the set you pick. Each weapon has its own set and icon.';
    $('pickList').className = 'setGrid';
    $('pickList').innerHTML = WEAPON_IDS.filter(id => GSET[id]).map(id => `<button class="setT${id === gf ? ' sel' : ''}" data-pick="${id}" style="--c:${WEAPONS[id].color}">${ICONS.emblem(id)}<b>${esc(GSET[id].name)}</b><span>${esc(WEAPONS[id].name)}</span>${cnt[id] ? `<small>${cnt[id]}/4 worn</small>` : ''}</button>`).join('');
  }
}
$('pickList').addEventListener('click', e => {
  const b = e.target.closest('[data-pick]'); if (!b) return; const id = b.dataset.pick;
  if (pickKind === 'girl') SAVE.focus = id; else if (GSET[id]) SAVE.gearFocus = id;
  writeSave(); Snd.init(); Snd.play('pick'); showScreen('summon');
});
$('pickBack').addEventListener('click', () => showScreen('summon'));

// ---------- Pod drawing ----------
function drawPod(c, pod, x, y, s, energy, col, t, shakeAmp) {
  const ox = shakeAmp ? Math.sin(t * (30 + 40 * energy)) * shakeAmp : 0, oy = shakeAmp ? Math.cos(t * (23 + 35 * energy)) * shakeAmp * 0.5 : 0;
  c.save(); c.translate(x + ox, y + oy); c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 30, 26, 6, 0, 0, TAU); c.fill();
  if (energy > 0) glowAt(c, 0, 0, 40 + 30 * energy, col, 0.25 + 0.5 * energy);
  if (pod === 'char') {   // a crystal heart egg
    const g = c.createLinearGradient(0, -34, 0, 30); g.addColorStop(0, '#f3e6ff'); g.addColorStop(1, '#b38ae0');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, -2, 22, 30, 0, 0, TAU); c.fill();
    c.strokeStyle = '#ffffff'; c.globalAlpha = 0.6; c.lineWidth = 2; c.beginPath(); c.ellipse(-8, -14, 5, 10, -0.4, 0, TAU); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = '#ff9ad5'; heartPath(c, 0, -2, 7); c.fill();
    c.fillStyle = '#ffe27a'; c.beginPath(); c.roundRect(-14, 22, 28, 8, 3); c.fill();
    if (energy > 0) {   // light leaking through the seams
      c.strokeStyle = col; c.lineWidth = 1 + 2.5 * energy; c.globalAlpha = Math.min(1, energy * 1.4); c.beginPath();
      c.moveTo(-21, 2); for (let i = 1; i <= 8; i++) c.lineTo(-21 + i * 5.25, 2 + (i % 2 ? -4 : 3)); c.moveTo(0, -31); c.lineTo(-3, -22); c.lineTo(2, -14); c.moveTo(10, 14); c.lineTo(6, 22);
      c.stroke(); c.globalAlpha = 1;
    }
  } else {   // a treasure chest
    c.fillStyle = '#8a4a2a'; c.beginPath(); c.roundRect(-26, -4, 52, 32, 4); c.fill();
    c.fillStyle = '#a85a32'; c.beginPath(); c.moveTo(-27, -4); c.lineTo(-27, -14); c.quadraticCurveTo(0, -36, 27, -14); c.lineTo(27, -4); c.closePath(); c.fill();
    c.fillStyle = '#ffd27a'; c.fillRect(-27, -6, 54, 4); c.fillRect(-18, -24, 5, 52); c.fillRect(13, -24, 5, 52);
    c.fillStyle = '#ffe27a'; c.beginPath(); c.roundRect(-5, -5, 10, 12, 2); c.fill(); c.fillStyle = '#3a2214'; c.beginPath(); c.arc(0, 0, 1.8, 0, TAU); c.fill(); c.fillRect(-0.8, 0, 1.6, 4);
    if (energy > 0) { c.strokeStyle = col; c.lineWidth = 1 + 3 * energy; c.globalAlpha = Math.min(1, energy * 1.4); c.beginPath(); c.moveTo(-26, -4.5); c.lineTo(26, -4.5); c.stroke();
      c.globalAlpha = energy * 0.6; c.fillStyle = col; c.beginPath(); c.moveTo(-20, -5); c.lineTo(-30, -40 * energy); c.lineTo(30, -40 * energy); c.lineTo(20, -5); c.fill(); c.globalAlpha = 1; }
  }
  c.restore();
}
function screenTickSummon() {
  if (screen !== 'summon') return;
  document.querySelectorAll('.podcv').forEach(cv => {
    const dpr = maxDPR(), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const k = Math.min(w, h) / 80; drawPod(c, cv.dataset.pod, w / 2, h / 2 + Math.sin(realT * 2) * 2 * k, k, 0.15 + 0.1 * Math.sin(realT * 3), cv.dataset.pod === 'char' ? '#ff9ad5' : '#ffd27a', realT, 0);
  });
}

// ---------- Summon animation ----------
let SFX = null;
const reducedMotion = () => matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function playSummon(pod, res, done) {   // done (Build 15 first wish): called instead of showing the results
  const top = Math.max(...res.map(r => r.rar)), full = res.find(r => r.full), rm = reducedMotion();
  SFX = { pod, res, top, full, rm, done, t: 0, build: rm ? 0.6 : 1.8 + 0.35 * top, phase: 'build', pt: [], col: RARITY[top].color, last: performance.now() };
  $('summonFx').classList.remove('hidden'); $('sumRes').classList.add('hidden'); $('sumSkip').classList.remove('hidden');
  Snd.play('chest'); requestAnimationFrame(sfxFrame);
}
function sfxEnd() { if (!SFX) return; SFX.phase = 'done'; if (SFX.done) { const d = SFX.done; SFX = null; $('summonFx').classList.add('hidden'); d(); return; } showSumResults(); }
function showSumResults() {
  const s = SFX, n = s.res.length, cost = n === 10 ? PULL10_COST : PULL_COST; $('sumSkip').classList.add('hidden');
  const res = s.res.slice().sort((a, b) => b.rar - a.rar);   // best first (Build 14)
  const tile = (r, i) => `<div class="sumtile${i === 0 && n > 1 && r.rar >= 3 ? ' full' : ''}" style="--c:${RARITY[r.rar].color};--d:${s.rm ? 0 : i * 0.08}s"><span class="rl">${RARITY[r.rar].name}</span>` +
    (r.pod === 'char' ? `<canvas data-girl="${r.girl}"></canvas><b class="nm">${charName(r.girl)}</b>` : `${ICONS.item(r.slot, r.set, 76)}<b class="nm">${slotDef(r.slot).name}</b>`) +
    (r.pod === 'char' ? `<span>${r.full ? (r.isNew ? 'joins you!' : '+' + r.shards + ' shards') : '+' + r.shards + ' shards'}${r.joined ? ' · joins you!' : ''}${r.dust ? ' · ✦ ' + r.dust : ''}</span>`
      : `<span style="color:${WEAPONS[r.set] ? WEAPONS[r.set].color : '#fff'}">${r.set && GSET[r.set] ? esc(GSET[r.set].name) : ''}</span><small>${r.salvaged ? 'bag full: ✦ ' + r.dust : r.worn ? 'now worn' : ''}</small>`) + `</div>`;
  $('sumRes').innerHTML = `<h2>${s.full ? (s.full.isNew ? charName(s.full.girl) + ' joins you!' : 'Full character!') : 'Your wish'}</h2><p class="sub">${s.pod === 'char' ? 'Character Pod' : 'Gear Pod'} · ×${n}</p><div class="sumgrid${n > 1 ? '' : ' one'}">` +
    res.map(tile).join('') +
    `</div><p class="hint">Saved. ❀ ${SAVE.petals} Wish Petals left.</p><div class="row2"><button id="sumAgain" class="toggle" ${SAVE.petals < cost ? 'disabled' : ''}>Wish again ×${n}<br><small>❀ ${cost}</small></button><button id="sumOk" class="big">Continue</button></div>`;
  $('sumRes').classList.remove('hidden');
  drawPortraits($('sumRes'));
  $('sumOk').onclick = () => { $('summonFx').classList.add('hidden'); SFX = null; showScreen('summon'); };
  $('sumAgain').onclick = () => { const pod = s.pod, r = doPull(pod, n); if (r) { renderSummon(); playSummon(pod, r); } };
}
$('sumSkip').addEventListener('click', e => { e.stopPropagation(); sfxEnd(); });
$('sfx').addEventListener('click', () => { if (SFX && SFX.phase === 'pose' && SFX.t > 0.8) sfxEnd(); });
function sfxFrame(now) {
  const s = SFX; if (!s || s.phase === 'done') return;
  const dt = Math.min(0.05, (now - s.last) / 1000); s.last = now; s.t += dt;
  const cv = $('sfx'), dpr = maxDPR(), w = innerWidth, h = innerHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.7); g.addColorStop(0, '#2a1a4a'); g.addColorStop(1, '#0c0818');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const k = Math.min(w, h) / 220, cx = w / 2, cy = h * 0.48;
  for (let i = 0; i < 30; i++) { const a = i * 2.4, r = (i * 37) % (Math.max(w, h) * 0.6); c.globalAlpha = 0.3 + 0.3 * Math.sin(s.t * 2 + i); c.fillStyle = '#fff2c8'; c.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2, 2); }
  c.globalAlpha = 1;
  if (s.phase === 'build') {
    const e = Math.min(1, s.t / s.build), col = e > 0.55 ? s.col : '#ffffff';
    drawPod(c, s.pod, cx, cy, k * 2, e, col, s.t, s.rm || !shakeOn ? 0 : e * e * (1.5 + s.top * 1.2));
    if (!s.rm && Math.random() < e * (0.5 + s.top * 0.15)) { const a = Math.random() * TAU; s.pt.push({ x: cx + Math.cos(a) * 160 * k, y: cy + Math.sin(a) * 160 * k, tx: cx, ty: cy, life: 0.6 }); }
    for (const p of s.pt) { p.life -= dt; p.x += (p.tx - p.x) * dt * 4; p.y += (p.ty - p.y) * dt * 4; glowAt(c, p.x, p.y, 6, col === '#ffffff' ? '#ffffff' : s.col, Math.max(0, p.life)); }
    s.pt = s.pt.filter(p => p.life > 0);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.font = `600 ${Math.round(14 * k / 1.2)}px Fredoka, sans-serif`; c.textAlign = 'center';
    c.fillText(s.pod === 'char' ? 'The pod is gathering starlight…' : 'The chest is rattling…', cx, cy + 110 * k);
    if (e >= 1) { s.phase = 'burst'; s.t = 0; Snd.play(s.top >= 3 ? 'evolve' : 'level'); s.burst = []; const n = s.rm ? 0 : 40 + s.top * 25;
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rand(120, 520) * k; s.burst.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.6, 1.4) }); } }
  } else if (s.phase === 'burst') {
    const d = s.rm ? 0.4 : 0.9, p = Math.min(1, s.t / d);
    if (s.top >= 3 && !s.rm) { c.save(); c.translate(cx, cy); c.rotate(s.t * 0.4); c.globalAlpha = 0.35 * (1 - p * 0.5); c.fillStyle = s.col;
      for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); c.beginPath(); c.moveTo(0, 0); c.lineTo(-18 * k, -400 * k); c.lineTo(18 * k, -400 * k); c.fill(); } c.restore(); c.globalAlpha = 1; }
    glowAt(c, cx, cy, (60 + 260 * p) * k, s.col, 0.9 * (1 - p * 0.7));   // one smooth bloom, no strobing
    for (const b of s.burst) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.97; b.vy *= 0.97; if (b.life > 0) glowAt(c, b.x, b.y, 7 * k, s.col, Math.min(1, b.life)); }
    if (p >= 1) { if (s.full) { s.phase = 'sil'; s.t = 0; } else { sfxEnd(); return; } }
  } else if (s.phase === 'sil' || s.phase === 'unveil' || s.phase === 'pose') {
    const ch = CHARS.find(x => x.id === s.full.girl), th = POSE_THEME[ch.id], ps = Math.min(k * 3.3, h / 120), py = cy + 40 * k;
    const bg = c.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.75); bg.addColorStop(0, th[1]); bg.addColorStop(1, th[0]);
    const tt = s.t;
    if (s.phase === 'sil') {
      c.globalAlpha = Math.min(1, tt / 0.6) * 0.5; c.fillStyle = bg; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
      const off = s.off || (s.off = document.createElement('canvas')); off.width = cv.width; off.height = cv.height;
      const o = off.getContext('2d'); o.setTransform(dpr, 0, 0, dpr, 0, 0); drawPose(o, ch, tt, cx, py + (1 - Math.min(1, tt / 1.2)) * 30 * k, ps);
      o.globalCompositeOperation = 'source-in'; o.fillStyle = '#0a0612'; o.fillRect(0, 0, w, h);
      c.save(); c.shadowColor = th[2]; c.shadowBlur = 18 * k; c.drawImage(off, 0, 0, w, h); c.restore();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.font = `600 ${Math.round(16 * k / 1.2)}px Fredoka, sans-serif`; c.textAlign = 'center'; c.fillText('Who could it be…?', cx, h * 0.88);
      if (tt >= (s.rm ? 0.5 : 1.4)) { s.phase = 'unveil'; s.t = 0; Snd.play('evolve'); }
    } else {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.save(); c.translate(cx, cy); c.rotate(tt * 0.15); c.globalAlpha = 0.18; c.fillStyle = th[2]; for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.beginPath(); c.moveTo(0, 0); c.lineTo(-30 * k, -500 * k); c.lineTo(30 * k, -500 * k); c.fill(); } c.restore(); c.globalAlpha = 1;
      const rv = s.phase === 'unveil' ? Math.min(1, tt / (s.rm ? 0.3 : 0.9)) : 1;
      c.save(); c.beginPath(); c.arc(cx, py - 40 * k, Math.max(1, rv * Math.max(w, h)), 0, TAU); c.clip();
      drawPose(c, ch, s.phase === 'pose' ? tt + 1 : tt, cx, py, ps); c.restore();
      if (s.phase === 'unveil') { glowAt(c, cx, py - 40 * k, (40 + 300 * rv) * k, th[2], 0.6 * (1 - rv)); if (rv >= 1) { s.phase = 'pose'; s.t = 0; } }
      else {   // name sweeps in on a ribbon
        const sw = s.rm ? 1 : Math.min(1, tt / 0.5), ease = 1 - (1 - sw) ** 3, bx = w * (1 - ease) + 0;
        c.save(); c.translate(bx, 0); c.fillStyle = th[2]; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(0, h * 0.8); c.lineTo(w, h * 0.77); c.lineTo(w, h * 0.87); c.lineTo(0, h * 0.9); c.fill(); c.globalAlpha = 1;
        c.fillStyle = th[0]; c.font = `700 ${Math.round(34 * k / 1.2)}px Fredoka, sans-serif`; c.textAlign = 'center'; c.fillText(ch.name, w / 2, h * 0.855);
        c.restore();
        c.fillStyle = '#ffffff'; c.font = `600 ${Math.round(14 * k / 1.2)}px Fredoka, sans-serif`; c.textAlign = 'center';
        c.fillText(s.full.isNew ? ch.role + ' · joins you!' : 'Already with you · +' + s.full.shards + ' shards', w / 2, h * 0.94);
        c.fillText('★ FULL CHARACTER ★', w / 2, h * 0.08);
        if (tt > 0.8) { c.globalAlpha = 0.5 + 0.3 * Math.sin(tt * 3); c.fillText('Tap to continue', w / 2, h * 0.13); c.globalAlpha = 1; }
      }
    }
  }
  requestAnimationFrame(sfxFrame);
}
