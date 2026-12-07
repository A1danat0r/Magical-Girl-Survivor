// Gear (Build 16): eight slots, six rarities, levels, merging three copies into the next rarity. New pieces come
// from the Gear Pod (summon.js). Each girl has her own loadout, and a piece can be worn by only one girl at a time.
const GEAR_SLOTS = [
  { id: 'wand',     name: 'Wand',     g: '⚚', stat: 'damage',                  special: 'Every 10th hit casts a free starburst' },
  { id: 'outfit',   name: 'Outfit',   g: '♕', stat: 'health',                  special: 'Taking damage drops a healing petal' },
  { id: 'ribbon',   name: 'Ribbon',   g: '∞', stat: 'less damage taken',       special: 'Below half health, take 10% less damage' },
  { id: 'brooch',   name: 'Brooch',   g: '❁', stat: 'recharge speed',          special: 'Start every run with a random charm' },
  { id: 'tiara',    name: 'Tiara',    g: '♔', stat: 'experience',              special: '+1 banish every run' },
  { id: 'gloves',   name: 'Gloves',   g: '☜', stat: 'attack size',             special: '+5% critical hit chance' },
  { id: 'boots',    name: 'Boots',    g: '➹', stat: 'speed and pickup range',  special: 'Every 15 s, a 2 s burst of +30% speed' },
  { id: 'earrings', name: 'Earrings', g: '✧', stat: 'luck (better chests)',     special: '+1 level-up reroll every run' },
];
const GEAR_MAX = 120;   // bag size (was 60 while gear was shared)
// Per-slot stat per point of gear power: wand % damage, outfit health, ribbon % less damage taken, brooch % recharge,
// tiara % experience, gloves % attack size, boots % speed (+2.5x that as % pickup), earrings % chest luck.
const GEAR_STAT = { wand: 3, outfit: 8, ribbon: 1.5, brooch: 2, tiara: 2.5, gloves: 2, boots: 2, earrings: 1 };
const GEAR_CAP = { cd: 0.35, dr: 0.3 };
const RARITY = [
  { name: 'Common', color: '#e8e8f0' }, { name: 'Uncommon', color: '#8df0a0' }, { name: 'Rare', color: '#7fb8ff' },
  { name: 'Epic', color: '#c79bff' }, { name: 'Legendary', color: '#ffd27a' }, { name: 'Mythic', color: '#ff9ad5' },
];
const GEAR = () => SAVE.gear;
const slotDef = id => GEAR_SLOTS.find(s => s.id === id);
const setName = it => it && it.set && GSET[it.set] ? GSET[it.set].name : '';
const gearName = it => RARITY[it.rar].name + ' ' + slotDef(it.slot).name + (setName(it) ? ' · ' + setName(it) : '');
// Whose gear: the girl chosen for runs unless a girl is named (the Gear screen names the girl it shows).
const gearGirl = () => (CHARS[charIdx] || CHARS[0]).id;
function eqMaps() { const g = GEAR(); return g.eqBy || (g.eqBy = {}); }
function eqOf(gid = gearGirl()) { return eqMaps()[gid] || {}; }
function wornBy(id) { const m = eqMaps(); for (const gid in m) for (const s in m[gid]) if (m[gid][s] === id) return gid; return null; }
function allWornIds() { const m = eqMaps(), o = []; for (const gid in m) for (const s in m[gid]) o.push(m[gid][s]); return o; }
function wear(it, gid = gearGirl()) {   // takes the piece off any other girl first
  const m = eqMaps(); for (const o in m) for (const s in m[o]) if (m[o][s] === it.id) delete m[o][s];
  (m[gid] || (m[gid] = {}))[it.slot] = it.id;
}
const girlName = gid => (CHARS.find(c => c.id === gid) || { name: gid }).name;
// Weapon sets (gearsets.js): a piece belongs to one weapon's set. Attuning moves a piece to the set the
// Gear Pod is wishing for, so older pieces and lucky rarities are never wasted.
const attuneCost = it => 120 * (it.rar + 1);
const setN = n => Math.min(n, 4) + '/4';
function setSummary(gid) {
  const cnt = gsCounts(gid), ids = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
  if (!ids.length) return 'No weapon set worn yet. Two pieces of one weapon\'s set change how that weapon attacks; four add more and +15% damage for it. With eight slots she can wear two four-piece sets.';
  return ids.map(id => { const n = cnt[id], S = GSET[id];
    return `<b>${esc(S.name)}</b> (${esc(WEAPONS[id].name)}) ${setN(n)}: ` + (n >= 2 ? '✓ ' : '') + esc(S.two) + (n >= 4 ? ' ✓ ' + esc(S.four) + ' +15% damage.' : ' At 4: ' + esc(S.four)); }).join('<br>');
}
function gearPower(it) { return 1.4 ** it.rar * (1 + 0.1 * (it.lvl - 1)); }
function gearStatText(it) {
  const v = GEAR_STAT[it.slot] * gearPower(it), f = x => x.toFixed(1);
  return { wand: '+' + f(v) + '% damage', outfit: '+' + Math.round(v) + ' health', ribbon: f(v) + '% less damage taken', brooch: '+' + f(v) + '% recharge',
    tiara: '+' + f(v) + '% experience', gloves: '+' + f(v) + '% attack size', boots: '+' + f(v) + '% speed, +' + (v * 2.5).toFixed(0) + '% pickup', earrings: '+' + f(v) + '% chest luck' }[it.slot];
}
function equipped(slot, gid = gearGirl()) { const id = eqOf(gid)[slot]; return id === undefined ? undefined : GEAR().inv.find(i => i.id === id); }
function gearBonus(gid = gearGirl()) {
  const b = { dmg: 0, hp: 0, speed: 0, pickup: 0, cd: 0, xp: 0, area: 0, dr: 0, luck: 0 };
  for (const s of GEAR_SLOTS) { const it = equipped(s.id, gid); if (!it) continue; const v = GEAR_STAT[s.id] * gearPower(it) / 100;
    if (s.id === 'wand') b.dmg += v; if (s.id === 'outfit') b.hp += Math.round(v * 100);
    if (s.id === 'ribbon') b.dr += v; if (s.id === 'brooch') b.cd += v;
    if (s.id === 'tiara') b.xp += v; if (s.id === 'gloves') b.area += v;
    if (s.id === 'boots') { b.speed += v; b.pickup += v * 2.5; } if (s.id === 'earrings') b.luck += v; }
  b.cd = Math.min(b.cd, GEAR_CAP.cd); b.dr = Math.min(b.dr, GEAR_CAP.dr);
  return b;
}
// Special powers of Epic and better pieces, switched on at the start of a run for the girl playing it.
function gearStart() {
  starterKit();
  const gid = P.ch.id, sp = id => { const it = equipped(id, gid); return !!(it && it.rar >= 3); };
  P.gearWand = sp('wand'); P.gearOutfit = sp('outfit'); P.gearRibbon = sp('ribbon'); P.gearBoots = sp('boots'); P.bootT = 15; P.bootOn = 0; P.hitN = 0;
  if (sp('tiara')) P.banishes++;
  if (sp('earrings')) P.rerolls++;
  P.gearCrit = sp('gloves') ? 0.05 : 0;
  if (sp('brooch')) { const id = pick(Object.keys(PASSIVES)); P.pas[id] = 1; }
  recalc();
}
// Build 15: new players start with no gear at all; pieces come only from the Gear Pod. (Builds 11 to 14 gave a
// common starter kit here; saves that already have it keep it, as gear is never taken away.)
function starterKit() { }
function addGear(slot, rar, set) {
  const g = GEAR(), it = { id: g.next++, slot, rar, lvl: 1 }; if (set) it.set = set; g.inv.push(it);
  const cur = equipped(slot); if (!cur || cur.rar < rar) wear(it);   // the chosen girl wears an upgrade (or fills an empty slot)
  while (g.inv.length > GEAR_MAX) {   // full bag: lowest unworn piece becomes Stardust
    const eqIds = allWornIds(), low = g.inv.filter(i => !eqIds.includes(i.id)).sort((a, b) => a.rar - b.rar)[0]; if (!low) break;
    g.inv.splice(g.inv.indexOf(low), 1); SAVE.stardust += 20 * (low.rar + 1);
  }
  return it;
}
const upCost = it => 40 * it.lvl * (it.rar + 1);
function mergeSet(it) { return GEAR().inv.filter(i => i.slot === it.slot && i.rar === it.rar); }
const mergeCost = it => it.rar >= 3 ? 250 * (it.rar - 2) : 0;
function canMerge(it) { return it.rar < 5 && mergeSet(it).length >= 3 && SAVE.stardust >= mergeCost(it); }
function doMerge(it, gid = gearGirl()) {
  if (!canMerge(it)) return null;
  const g = GEAR(), eqIds = allWornIds(), set = [it, ...mergeSet(it).filter(i => i !== it).sort((a, b) => (eqIds.includes(b.id) - eqIds.includes(a.id)) || b.lvl - a.lvl)].slice(0, 3);
  const owner = set.map(i => wornBy(i.id)).find(Boolean); SAVE.stardust -= mergeCost(it);
  const m = eqMaps(); for (const o in m) for (const s in m[o]) if (set.some(i => i.id === m[o][s])) delete m[o][s];
  g.inv = g.inv.filter(i => !set.includes(i));
  const nu = { id: g.next++, slot: it.slot, rar: it.rar + 1, lvl: Math.max(...set.map(i => i.lvl)) }; if (it.set) nu.set = it.set; g.inv.push(nu);   // keeps the weapon set of the piece you merged from
  if (owner) wear(nu, owner); else if (!equipped(it.slot, gid)) wear(nu, gid);
  writeSave(); return nu;
}

// ---------- Equipment screen (Build 16): a smaller girl in the middle, four slots each side, the bag below ----------
let gearSel = null, eqSlot = 'wand', eqGirl = 0, gearFilter = 'all';
// Body point (in girl units) each slot's line points to. Left column top to bottom: tiara, earrings, brooch, outfit;
// right column: ribbon, wand, gloves, boots.
const GEAR_ANCHOR = { tiara: [0, -38], earrings: [-8, -24], brooch: [0, -6], outfit: [-7, 6], ribbon: [-6, -31], wand: [11, -1], gloves: [-11, -1], boots: [3, 15] };
const statVal = it => it ? GEAR_STAT[it.slot] * gearPower(it) : 0;
const statUnit = slot => ({ wand: '% damage', outfit: ' health', ribbon: '% less damage', brooch: '% recharge', tiara: '% experience', gloves: '% size', boots: '% speed', earrings: '% luck' }[slot]);
const fmtStat = (slot, v) => (slot === 'outfit' ? Math.round(v) : v.toFixed(1)) + statUnit(slot);
function ownedGirls() { return CHARS.filter(ch => owned(ch.id)); }
const eqGirlId = () => { const girls = ownedGirls(); return girls.length ? girls[((eqGirl % girls.length) + girls.length) % girls.length].id : gearGirl(); };
function renderGear() {
  const g = GEAR();
  starterKit();
  const girls = ownedGirls(); if (!girls.length) return;   // only before the first wish, which no screen shows
  eqGirl = ((eqGirl % girls.length) + girls.length) % girls.length;
  const gid = girls[eqGirl].id, eq = eqOf(gid);
  $('eqName').textContent = girls[eqGirl].name + ' ' + '★'.repeat(girlInfo(gid).stars);
  $('gearDust').textContent = dust(SAVE.stardust);
  document.querySelectorAll('#gearScreen .slot').forEach(b => {
    const sd = slotDef(b.dataset.slot), it = equipped(sd.id, gid);
    b.classList.toggle('sel', sd.id === eqSlot);
    b.style.setProperty('--c', it ? RARITY[it.rar].color : '#555');
    b.setAttribute('aria-label', sd.name + ': ' + (it ? RARITY[it.rar].name + ' level ' + it.lvl : 'empty'));
    b.innerHTML = (it ? ICONS.item(it.slot, it.set, 28) : `<b>${G(sd.g)}</b>`) + `<span>${sd.name}</span><small>${it ? ['Com', 'Unc', 'Rare', 'Epic', 'Leg', 'Myth'][it.rar] + ' · Lv ' + it.lvl : 'empty'}</small>`;
  });
  const cnt = gsCounts(gid), worn = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
  $('gearSetsN').textContent = worn.length ? worn.length + ' set' + (worn.length > 1 ? 's' : '') + (worn.some(id => cnt[id] >= 2) ? ' · bonus on ✓' : '') : 'none yet';
  $('gearSetText').innerHTML = setSummary(gid);
  $('gearSets').innerHTML = worn.map(id => `<span style="--c:${WEAPONS[id].color}">${ICONS.emblem(id)} ${esc(GSET[id].name)} ${setN(cnt[id])}${cnt[id] >= 4 ? ' ✓✓' : cnt[id] >= 2 ? ' ✓' : ''}</span>`).join('');   // ✓ = 2-piece bonus on, ✓✓ = 4-piece
  $('gearHint').innerHTML = 'Each girl has her own gear, and a piece can be worn by one girl at a time. Three of the same slot and rarity merge into the next rarity.' +
    (worn.length ? '' : ' Two pieces of one weapon\'s set change how that weapon attacks; four add more and +15% damage for it.');
  const pg = SAVE.gearPerGirl; if (pg) $('gearHint').innerHTML += `<br><small>Update: gear is now per girl. The pieces that were worn went to ${esc(girlName(pg.girl))}.</small>`;
  const lg = SAVE.legacyGear; if (lg) $('gearHint').innerHTML += `<br><small>Update: ${lg.pieces} old piece${lg.pieces > 1 ? 's' : ''} without a weapon set ${lg.pieces > 1 ? 'were' : 'was'} turned into ✦ ${lg.dust.toLocaleString()} Stardust (${esc(lg.date)}).</small>`;
  const tabs = [['all', '✦', 'All', g.inv.length]].concat(GEAR_SLOTS.map(s => [s.id, s.g, s.name, g.inv.filter(i => i.slot === s.id).length]));
  $('gearTabs').innerHTML = tabs.map(([id, gl, nm, n]) => `<button class="toggle${id === gearFilter ? ' on' : ''}" data-filter="${id}" aria-pressed="${id === gearFilter}">${G(gl)} ${nm} ${n}</button>`).join('');
  const mine = Object.values(eq), others = allWornIds().filter(id => !mine.includes(id));
  const list = g.inv.filter(i => gearFilter === 'all' || i.slot === gearFilter).sort((a, b) => b.rar - a.rar || b.lvl - a.lvl || a.slot.localeCompare(b.slot) || String(a.set).localeCompare(String(b.set)));
  let it = g.inv.find(i => i.id === gearSel && (gearFilter === 'all' || i.slot === gearFilter));
  if (!it) it = (gearFilter !== 'all' && equipped(gearFilter, gid)) || (gearFilter === 'all' && equipped(eqSlot, gid)) || list[0];
  $('gearInv').innerHTML = list.length ? list.map(x => { const w = mine.includes(x.id), o = !w && others.includes(x.id);
    return `<button class="it${w ? ' worn' : ''}${o ? ' other' : ''}${x === it ? ' sel' : ''}" data-id="${x.id}" style="--c:${RARITY[x.rar].color}" aria-label="${esc(gearName(x))} level ${x.lvl}${o ? ', worn by ' + esc(girlName(wornBy(x.id))) : ''}">` +
      `${ICONS.item(x.slot, x.set)}<span class="rn">${RARITY[x.rar].name}</span><span class="lv">Lv ${x.lvl}</span>${w ? '<span class="wo">✓</span>' : o ? `<span class="wo ot">${esc(girlName(wornBy(x.id)).slice(0, 1))}</span>` : ''}</button>`; }).join('')
    : '<p class="hint">No pieces here yet. Try the Gear Pod.</p>';
  if (!it) { $('gearDetail').innerHTML = '<p class="hint">Tap a piece to see it.</p>'; return; }
  gearSel = it.id;
  const cur = equipped(it.slot, gid), isWorn = cur === it, owner = wornBy(it.id), ms = mergeSet(it).length, dv = statVal(it) - statVal(cur);
  const cmp = isWorn ? 'She is wearing this.' : `Worn: ${cur ? RARITY[cur.rar].name + ' Lv ' + cur.lvl + ', ' + fmtStat(it.slot, statVal(cur)) : 'nothing'} → <b class="${dv >= 0 ? 'up' : 'down'}">${dv >= 0 ? '▲ +' : '▼ '}${fmtStat(it.slot, dv)}</b>` +
    `${it.rar >= 3 && !(cur && cur.rar >= 3) ? ' · adds its special power' : ''}${cur && cur.rar >= 3 && it.rar < 3 ? ' · loses the special power' : ''}` +
    (owner && owner !== gid ? `<br><b>${esc(girlName(owner))} is wearing this.</b> Wearing it here takes it from her.` : '');
  const S = it.set && GSET[it.set], foc = gearFocus(), canAtt = it.set !== foc && SAVE.stardust >= attuneCost(it);
  const setLine = S ? `<span class="setline" style="--c:${WEAPONS[it.set].color}"><span class="setChip left"><span style="--c:${WEAPONS[it.set].color}">${ICONS.emblem(it.set)} ${esc(S.name)} set · ${setN(cnt[it.set] || 0)} worn</span></span>For ${esc(WEAPONS[it.set].name)}. 2 pieces: ${esc(S.two)} 4 pieces: ${esc(S.four)} +15% damage.</span>`
    : '<span class="setline">No weapon set (an older piece). Attune it to give it one.</span>';
  $('gearDetail').style.setProperty('--c', RARITY[it.rar].color);
  $('gearDetail').innerHTML = `<div class="det"><span class="big84">${ICONS.item(it.slot, it.set)}</span><div><b class="nm">${RARITY[it.rar].name} ${slotDef(it.slot).name}</b>` +
    `<p>Level ${it.lvl} · ${gearStatText(it)}${it.rar >= 3 ? ' · ' + slotDef(it.slot).special : ''}</p><p class="cmp">${cmp}</p></div>${setLine}
    <div class="acts"><button class="big" data-act="equip" ${isWorn ? 'disabled' : ''}>${isWorn ? 'Worn' : owner && owner !== gid ? 'Take and wear' : 'Wear'}</button>
    <button class="toggle" data-act="up" ${it.lvl >= 10 || SAVE.stardust < upCost(it) ? 'disabled' : ''}>${it.lvl >= 10 ? 'Max level' : 'Upgrade · ✦ ' + upCost(it)}</button>
    <button class="toggle" data-act="merge" ${canMerge(it) ? '' : 'disabled'}>${it.rar >= 5 ? 'Top rarity' : 'Merge 3 (' + ms + ' owned)' + (mergeCost(it) ? ' · ✦ ' + mergeCost(it) : '')}</button>
    <button class="toggle" data-act="attune" ${canAtt ? '' : 'disabled'}>${it.set === foc ? 'In the ' + esc(GSET[foc].name) + ' set' : 'Attune to ' + esc(GSET[foc].name) + ' · ✦ ' + attuneCost(it)}</button></div>
    <small class="hint">Attuning uses the set chosen on the Gear Pod.</small></div>`;
}
// The girl with lines from each slot button to the part of her it dresses; redrawn each frame while open.
function drawEquip() {
  const cv = $('eqCv'); if (!cv || !cv.clientWidth) return;
  const dpr = maxDPR(), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const girls = ownedGirls(); if (!girls.length) return;
  const ch = girls[(eqGirl + girls.length) % girls.length], s = Math.min(h / 66, w * 0.4 / 34), cx = w / 2, cy = h * 0.66;
  glowAt(c, cx, cy - 12 * s, 34 * s, ch.trim, 0.35);
  drawGirl(c, cx, cy, s, ch, realT, 1, false);
  const box = cv.getBoundingClientRect();
  document.querySelectorAll('#gearScreen .slot').forEach(b => {
    const id = b.dataset.slot, it = equipped(id, ch.id), r = b.getBoundingClientRect(), [ax, ay] = GEAR_ANCHOR[id];
    const px = cx + ax * s, py = cy + ay * s, left = r.left < box.left + w / 2, by = r.top - box.top + r.height / 2;
    const col = it ? RARITY[it.rar].color : '#666666', sel = id === eqSlot;
    c.strokeStyle = col; c.globalAlpha = sel ? 0.95 : 0.4; c.lineWidth = sel ? 2.5 : 1.5; c.setLineDash(sel ? [] : [4, 5]);
    c.beginPath(); c.moveTo(left ? r.right - box.left : r.left - box.left, by); c.lineTo(px, py); c.stroke(); c.setLineDash([]);
    glowAt(c, px, py, (sel ? 14 : 8) + (sel ? Math.sin(realT * 4) * 3 : 0), col, sel ? 0.9 : 0.5);
    c.fillStyle = col; c.beginPath(); c.arc(px, py, sel ? 3.5 : 2.5, 0, TAU); c.fill(); c.globalAlpha = 1;
  });
}
function screenTickGear() { if (screen === 'gearScreen') drawEquip(); }
document.querySelectorAll('#gearScreen .slot').forEach(b => b.addEventListener('click', () => { eqSlot = gearFilter = b.dataset.slot; gearSel = null; renderGear(); }));
$('gearTabs').addEventListener('click', e => { const b = e.target.closest('button[data-filter]'); if (b) { gearFilter = b.dataset.filter; if (gearFilter !== 'all') eqSlot = gearFilter; gearSel = null; renderGear(); } });
$('eqPrev').addEventListener('click', () => { eqGirl--; gearSel = null; renderGear(); });
$('eqNext').addEventListener('click', () => { eqGirl++; gearSel = null; renderGear(); });
$('gearInv').addEventListener('click', e => { const b = e.target.closest('.it[data-id]'); if (b) { gearSel = +b.dataset.id; const it = GEAR().inv.find(i => i.id === gearSel); if (it) eqSlot = it.slot; renderGear(); } });
$('gearDetail').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return; const g = GEAR(), it = g.inv.find(i => i.id === gearSel); if (!it) return;
  Snd.init();
  if (b.dataset.act === 'equip') { wear(it, eqGirlId()); Snd.play('pick'); }
  if (b.dataset.act === 'up' && it.lvl < 10 && SAVE.stardust >= upCost(it)) { SAVE.stardust -= upCost(it); it.lvl++; Snd.play('pick'); }
  if (b.dataset.act === 'attune' && it.set !== gearFocus() && SAVE.stardust >= attuneCost(it)) { SAVE.stardust -= attuneCost(it); it.set = gearFocus(); Snd.play('evolve'); }
  if (b.dataset.act === 'merge') { const nu = doMerge(it, eqGirlId()); if (nu) { gearSel = nu.id; Snd.play('evolve'); } }
  writeSave(); renderGear();
});
