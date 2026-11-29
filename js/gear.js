// Gear: four slots, six rarities, levels, merging three copies into the next rarity, drops from bosses.
const GEAR_SLOTS = [
  { id: 'wand',   name: 'Wand',   g: '⚚', stat: 'damage', special: 'Every 10th hit casts a free starburst' },
  { id: 'outfit', name: 'Outfit', g: '♕', stat: 'health', special: 'Taking damage drops a healing petal' },
  { id: 'ribbon', name: 'Ribbon', g: '∞', stat: 'speed and pickup range', special: 'Gems give 5% more experience' },
  { id: 'brooch', name: 'Brooch', g: '❁', stat: 'recharge speed', special: 'Start every run with a random charm' },
];
const RARITY = [
  { name: 'Common', color: '#e8e8f0' }, { name: 'Uncommon', color: '#8df0a0' }, { name: 'Rare', color: '#7fb8ff' },
  { name: 'Epic', color: '#c79bff' }, { name: 'Legendary', color: '#ffd27a' }, { name: 'Mythic', color: '#ff9ad5' },
];
const GEAR = () => SAVE.gear;
const slotDef = id => GEAR_SLOTS.find(s => s.id === id);
const gearName = it => RARITY[it.rar].name + ' ' + slotDef(it.slot).name;
function gearPower(it) { return 1.4 ** it.rar * (1 + 0.1 * (it.lvl - 1)); }
function gearStatText(it) {
  const p = gearPower(it);
  return { wand: '+' + (3 * p).toFixed(1) + '% damage', outfit: '+' + Math.round(8 * p) + ' health', ribbon: '+' + (2 * p).toFixed(1) + '% speed, +' + (5 * p).toFixed(0) + '% pickup', brooch: '+' + (2 * p).toFixed(1) + '% recharge' }[it.slot];
}
function equipped(slot) { const id = GEAR().eq[slot]; return GEAR().inv.find(i => i.id === id); }
function gearBonus() {
  const b = { dmg: 0, hp: 0, speed: 0, pickup: 0, cd: 0, xp: 0 };
  for (const s of GEAR_SLOTS) { const it = equipped(s.id); if (!it) continue; const p = gearPower(it);
    if (s.id === 'wand') b.dmg += 0.03 * p; if (s.id === 'outfit') b.hp += Math.round(8 * p);
    if (s.id === 'ribbon') { b.speed += 0.02 * p; b.pickup += 0.05 * p; if (it.rar >= 3) b.xp += 0.05; }
    if (s.id === 'brooch') b.cd += 0.02 * p; }
  b.cd = Math.min(b.cd, 0.35);
  return b;
}
function gearStart() {
  const w = equipped('wand'), o = equipped('outfit'), br = equipped('brooch');
  P.gearWand = !!(w && w.rar >= 3); P.gearOutfit = !!(o && o.rar >= 3); P.hitN = 0;
  if (br && br.rar >= 3) { const id = pick(Object.keys(PASSIVES)); P.pas[id] = 1; recalc(); }
}
function addGear(slot, rar) {
  const g = GEAR(), it = { id: g.next++, slot, rar, lvl: 1 }; g.inv.push(it);
  if (!g.eq[slot] || equipped(slot).rar < rar) g.eq[slot] = it.id;   // auto-equip upgrades
  while (g.inv.length > 60) {   // full bag: lowest unequipped piece becomes Stardust
    const eqIds = Object.values(g.eq), low = g.inv.filter(i => !eqIds.includes(i.id)).sort((a, b) => a.rar - b.rar)[0]; if (!low) break;
    g.inv.splice(g.inv.indexOf(low), 1); SAVE.stardust += 20 * (low.rar + 1);
  }
  return it;
}
// After a run: one piece per boss defeated plus one for a clear, at most 3. Rarity rises every 3 Nights.
function gearDrops(r) {
  const n = Math.min(3, r.bosses + (r.win ? 1 : 0)), base = Math.floor((r.night - 1) / 3), luck = 0.03 * fl('lucky'), out = [];
  for (let i = 0; i < n; i++) {
    const x = Math.random(), rar = Math.min(5, base + (x > 0.98 - luck ? 3 : x > 0.88 - luck ? 2 : x > 0.6 - luck ? 1 : 0));
    const it = addGear(pick(GEAR_SLOTS).id, rar); out.push(gearName(it) + ' (' + gearStatText(it) + ')');
  }
  writeSave(); return out;
}
const upCost = it => 40 * it.lvl * (it.rar + 1);
function mergeSet(it) { return GEAR().inv.filter(i => i.slot === it.slot && i.rar === it.rar); }
const mergeCost = it => it.rar >= 3 ? 250 * (it.rar - 2) : 0;
function canMerge(it) { return it.rar < 5 && mergeSet(it).length >= 3 && SAVE.stardust >= mergeCost(it); }
function doMerge(it) {
  if (!canMerge(it)) return null;
  const g = GEAR(), eqIds = Object.values(g.eq), set = mergeSet(it).sort((a, b) => (eqIds.includes(b.id) - eqIds.includes(a.id)) || b.lvl - a.lvl).slice(0, 3);
  const wasEq = set.some(i => eqIds.includes(i.id)); SAVE.stardust -= mergeCost(it);
  g.inv = g.inv.filter(i => !set.includes(i));
  const nu = { id: g.next++, slot: it.slot, rar: it.rar + 1, lvl: Math.max(...set.map(i => i.lvl)) }; g.inv.push(nu);
  if (wasEq || !equipped(it.slot)) g.eq[it.slot] = nu.id;
  writeSave(); return nu;
}

let gearSel = null;
function renderGear() {
  const g = GEAR();
  if (!g.starter) { g.starter = 1; for (const s of GEAR_SLOTS) addGear(s.id, 0); writeSave(); }
  $('gearDust').textContent = dust(SAVE.stardust);
  const tile = (it, extra = '') => `<button class="gi${gearSel === it.id ? ' sel' : ''}" data-id="${it.id}" style="--c:${RARITY[it.rar].color}"><b>${G(slotDef(it.slot).g)}</b>${RARITY[it.rar].name}<br>Lv ${it.lvl}${extra}</button>`;
  $('gearEq').innerHTML = GEAR_SLOTS.map(s => { const it = equipped(s.id); return it ? tile(it, '<br><small>worn</small>') : `<div class="gi" style="--c:#555"><b>${G(s.g)}</b>${s.name}<br>empty</div>`; }).join('');
  $('gearHint').textContent = 'Bosses drop gear. Three of the same slot and rarity merge into the next rarity. Epic and better pieces add a special power.';
  const order = GEAR_SLOTS.map(s => s.id);
  $('gearInv').innerHTML = g.inv.slice().sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot) || b.rar - a.rar || b.lvl - a.lvl).map(it => tile(it)).join('');
  const it = g.inv.find(i => i.id === gearSel);
  if (!it) { $('gearDetail').innerHTML = '<p class="hint">Tap a piece to see it.</p>'; return; }
  const eq = equipped(it.slot) === it, ms = mergeSet(it).length;
  $('gearDetail').innerHTML = `<b style="color:${RARITY[it.rar].color}">${gearName(it)} · level ${it.lvl}</b><span>${gearStatText(it)}${it.rar >= 3 ? ' · ' + slotDef(it.slot).special : ''}</span>
    <div class="row"><button class="toggle" data-act="equip" ${eq ? 'disabled' : ''}>${eq ? 'Worn' : 'Wear'}</button>
    <button class="toggle" data-act="up" ${it.lvl >= 10 || SAVE.stardust < upCost(it) ? 'disabled' : ''}>${it.lvl >= 10 ? 'Max level' : 'Upgrade · ' + upCost(it)}</button>
    <button class="toggle" data-act="merge" ${canMerge(it) ? '' : 'disabled'}>Merge 3 (${ms} owned)${mergeCost(it) ? ' · ' + mergeCost(it) : ''}</button></div>`;
}
$('gearEq').addEventListener('click', e => { const b = e.target.closest('.gi[data-id]'); if (b) { gearSel = +b.dataset.id; renderGear(); } });
$('gearInv').addEventListener('click', e => { const b = e.target.closest('.gi[data-id]'); if (b) { gearSel = +b.dataset.id; renderGear(); } });
$('gearDetail').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return; const g = GEAR(), it = g.inv.find(i => i.id === gearSel); if (!it) return;
  Snd.init();
  if (b.dataset.act === 'equip') g.eq[it.slot] = it.id;
  if (b.dataset.act === 'up' && it.lvl < 10 && SAVE.stardust >= upCost(it)) { SAVE.stardust -= upCost(it); it.lvl++; Snd.play('pick'); }
  if (b.dataset.act === 'merge') { const nu = doMerge(it); if (nu) { gearSel = nu.id; Snd.play('evolve'); } }
  writeSave(); renderGear();
});
