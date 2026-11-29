// Expansion weapons (4 per new stage), new charms, fusions and the five unlockable girls.
// New weapons are data-driven: B = base form, E = evolved form; genUpdate() runs both.
Object.assign(PASSIVES, {
  lens:      { name: 'Crystal Lens',    g: '◇', color: '#9fd4ff', desc: 'Projectiles fly 10% faster and further' },
  hourglass: { name: 'Hourglass Charm', g: '⧗', color: '#ffd27a', desc: 'Lingering effects last 10% longer' },
  spring:    { name: 'Gear Spring',     g: '§', color: '#e0b050', desc: 'Knock foes back 20% harder' },
  foxtail:   { name: 'Fox Tail',        g: '♢', color: '#ff9f5a', desc: '6% chance for double damage' },
  sugar:     { name: 'Sugar Star',      g: '✧', color: '#ff9ad5', desc: 'Gain 8% more experience' },
  lantern:   { name: 'Lantern Charm',   g: '☼', color: '#fff0a0', desc: 'Take 6% less damage' },
});

function genUpdate(w, dt) {
  const d = WEAPONS[w.id], p = w.evo ? d.E : d.B, L = w.lvl, sc = w.evo ? 1 : 1 + 0.3 * (L - 1);
  const dmg = p.dmg * sc, n = (p.n || 1) + (w.evo ? 0 : Math.floor((L - 1) / 2)) + (p.type === 'orbit' || p.type === 'aura' ? 0 : P.extra);
  if (p.type === 'orbit') {
    const cnt = n + (w.evo ? 0 : P.extra), R = p.R * P.area; w.ang = (w.ang || 0) + dt * p.spd; w.pts = [];
    for (let i = 0; i < cnt; i++) { const a = w.ang + i * TAU / cnt, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R; w.pts.push([x, y]);
      query(x, y, p.size * P.area, e => { if ((e.ht[w.id] || 0) > T) return; e.ht[w.id] = T + 0.35; hit(e, dmg, P.x, P.y, 120); }); }
    return;
  }
  if (p.type === 'aura') {
    w.R = p.R * P.area * (w.evo ? 1 : 1 + 0.08 * (L - 1)); w.cd = (w.cd || 0) - dt; if (w.cd > 0) return; w.cd = p.tick;
    query(P.x, P.y, w.R, e => { hit(e, dmg, P.x, P.y, 0); if (p.slow) e.slow = 0.7; if (p.root) e.root = 0.4; });
    if (p.heal) heal(p.heal);
    return;
  }
  w.cd -= dt; if (w.cd > 0) return;
  w.cd = cdv(p.cd * (w.evo ? 1 : 1 - 0.04 * (L - 1)));
  const base = p.aim === 'facing' ? facing() : aimAt(P.x, P.y, 600), spread = p.spread ?? 0.18;
  const ang = i => p.aim === 'radial' ? i * TAU / n + realT : base + (i - (n - 1) / 2) * spread;
  switch (p.type) {
    case 'shot': case 'boomer': case 'homing':
      for (let i = 0; i < n; i++) fireAt(p.type === 'homing' ? Math.random() * TAU : ang(i), p.sp, { r: p.r * (p.kind === 'crescent' || p.kind === 'punch' ? P.area : 1), dmg, life: p.life, kind: p.kind, color: p.color,
        pierce: p.pierce ?? (p.type === 'shot' ? 0 : 999), knock: p.knock || 50, ex: p.ex ? p.ex * P.area : 0, exd: p.exd, boomer: p.type === 'boomer', homing: p.type === 'homing' ? 5 : 0, spin: Math.random() * TAU });
      break;
    case 'beam':
      for (let i = 0; i < n; i++) beams.push({ x: P.x, y: P.y, a: ang(i), len: p.len, w: p.w * P.area, life: 0.3, max: 0.3, tick: 9, tt: 0, dmg, color: p.color, kind: 'laser' });
      Snd.play('shoot'); break;
    case 'strike': {
      const [vw, vh] = viewHalf();
      for (let i = 0; i < n; i++) { const e = randEnemy(P.x, P.y, Math.max(vw, vh)), x = e ? e.x : P.x + rand(-vw, vw) * 0.7, y = e ? e.y : P.y + rand(-vh, vh) * 0.7, t = p.t || 0.6;
        strikes.push({ x, y, t, max: t, r: p.r * P.area, dmg, color: p.color, dead: false, after: p.leave ? s => zones.push(mkZone({ x: s.x, y: s.y, r: s.r * 0.7, life: 2, tick: 0.4, dmg: dmg * 0.3, kind: 'spike', color: '#c79bff' })) : null }); }
      break; }
    case 'ring':
      for (let i = 0; i < n; i++) rings.push({ x: P.x, y: P.y, r: 10 - i * 70, maxR: p.R * P.area, sp: p.sp, dmg, hit: new Set(), color: p.color, dead: false });
      break;
    case 'zone':
      for (let i = 0; i < n; i++) {
        let x, y;
        if (p.ringAround) { const a = i * TAU / n + realT; x = P.x + Math.cos(a) * 110 * P.area; y = P.y + Math.sin(a) * 110 * P.area; }
        else if (p.line) { const f = facing(); x = P.x + Math.cos(f) * (60 + i * 70); y = P.y + Math.sin(f) * (60 + i * 70); }
        else [x, y] = enemyOrSpot(380);
        zones.push(mkZone({ x, y, r: p.r * P.area, life: p.life, tick: p.tick, dmg, slow: p.slow, root: p.root, kind: p.kind, color: p.color }));
      }
      break;
  }
}
function genDraw(w) {
  const d = WEAPONS[w.id], p = w.evo ? d.E : d.B, c = ctx;
  if (p.type === 'orbit' && w.pts) for (const [x, y] of w.pts) { c.save(); c.translate(x, y); c.rotate(realT * 9); c.fillStyle = w.evo ? '#ffd27a' : p.color;
    for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, -p.size * P.area * 1.3); c.lineTo(5, -p.size * P.area * 0.7); c.lineTo(-5, -p.size * P.area * 0.7); c.fill(); }
    c.beginPath(); c.arc(0, 0, p.size * P.area * 0.75, 0, TAU); c.fill(); c.fillStyle = '#3a2a1a'; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill(); c.restore(); }
  if (p.type === 'aura' && w.R) {
    glowAt(c, P.x, P.y, w.R * 1.1, p.color, w.evo ? 0.3 : 0.2);
    c.strokeStyle = p.color; c.globalAlpha = 0.6; c.lineWidth = 2;
    if (p.kind === 'clock') { c.beginPath(); c.arc(P.x, P.y, w.R, 0, TAU); c.stroke(); c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.moveTo(P.x + Math.cos(a) * w.R * 0.9, P.y + Math.sin(a) * w.R * 0.9); c.lineTo(P.x + Math.cos(a) * w.R, P.y + Math.sin(a) * w.R); }
      c.moveTo(P.x, P.y); c.lineTo(P.x + Math.cos(realT) * w.R * 0.7, P.y + Math.sin(realT) * w.R * 0.7); c.stroke(); }
    else if (p.kind === 'cloud') { c.fillStyle = p.color; c.globalAlpha = 0.18; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + realT * 0.4; c.beginPath(); c.arc(P.x + Math.cos(a) * w.R * 0.7, P.y + Math.sin(a) * w.R * 0.7, w.R * 0.35, 0, TAU); c.fill(); } }
    else { c.setLineDash([3, 9]); c.lineDashOffset = realT * 30; c.beginPath(); c.arc(P.x, P.y, w.R, 0, TAU); c.stroke(); c.setLineDash([]); }
    c.globalAlpha = 1;
  }
}
function genW(id, o) { defW(id, Object.assign({ update: genUpdate, draw: genDraw }, o)); }

genW('prism', { name: 'Crystal Prism Laser', g: '◈', color: '#bfe3ff', pas: 'lens', desc: 'A focused crystal beam toward the nearest foe.', up: 'More damage, faster beams; an extra beam at 3 and 5.',
  evo: 'Rainbow Refraction', evoDesc: 'The beam splits into a fan of rainbow lasers.',
  B: { type: 'beam', cd: 1.6, dmg: 14, len: 420, w: 10, color: '#bfe3ff' }, E: { type: 'beam', cd: 0.8, n: 3, spread: 0.35, dmg: 26, len: 620, w: 16, color: '#e6d0ff' } });
genW('geode', { name: 'Geode Grenade', g: '⬢', color: '#c79bff', pas: 'hourglass', desc: 'Lobs geodes that burst on foes.', up: 'Bigger, stronger bursts; more geodes.',
  evo: 'Amethyst Quake', evoDesc: 'Three huge geodes per throw, each leaving a field of crystal spikes.',
  B: { type: 'strike', cd: 2.2, dmg: 22, r: 56, color: '#c79bff' }, E: { type: 'strike', cd: 1.2, n: 3, dmg: 40, r: 80, color: '#c79bff', leave: true } });
genW('echo', { name: 'Echo Chime', g: '◎', color: '#9fd4ff', pas: 'spring', desc: 'A ringing wave rolls out from you.', up: 'Wider, stronger waves.',
  evo: 'Crystal Chorus', evoDesc: 'Three huge waves ring out in quick succession.',
  B: { type: 'ring', cd: 2.4, dmg: 12, R: 180, sp: 420, color: '#9fd4ff' }, E: { type: 'ring', cd: 1.0, n: 3, dmg: 22, R: 320, sp: 520, color: '#e6f6ff' } });
genW('spikes', { name: 'Crystal Spikes', g: '▲', color: '#9fd4ff', pas: 'foxtail', desc: 'Crystal spikes erupt under foes.', up: 'More damage and more spikes.',
  evo: 'Diamond Garden', evoDesc: 'A ring of diamond spikes keeps erupting all around you.',
  B: { type: 'zone', cd: 2.0, dmg: 9, r: 38, life: 1.2, tick: 0.3, kind: 'spike', color: '#9fd4ff' }, E: { type: 'zone', cd: 1.2, n: 6, dmg: 18, r: 50, life: 1.5, tick: 0.25, kind: 'spike', color: '#e6f6ff', ringAround: true } });
genW('cane', { name: 'Candy Cane Boomerang', g: 'ʃ', color: '#ff5f7a', pas: 'sugar', desc: 'A spinning candy cane that flies out and comes back.', up: 'More damage; an extra cane at 3 and 5.',
  evo: 'Peppermint Tornado', evoDesc: 'Four giant canes whirl out in every direction and back.',
  B: { type: 'boomer', cd: 1.5, dmg: 14, sp: 380, r: 10, life: 1.4, kind: 'cane', color: '#ff5f7a' }, E: { type: 'boomer', cd: 0.9, n: 4, aim: 'radial', dmg: 26, sp: 420, r: 16, life: 1.6, kind: 'cane', color: '#ff5f7a' } });
genW('gumball', { name: 'Gumball Blaster', g: '●', color: '#ff9ad5', pas: 'lens', desc: 'Sprays bouncy gumballs at the nearest foe.', up: 'More damage and more gumballs.',
  evo: 'Gumball Gatling', evoDesc: 'A non-stop stream of rainbow gumballs.',
  B: { type: 'shot', cd: 0.7, n: 2, spread: 0.3, dmg: 6, sp: 420, r: 6, life: 1, kind: 'gum', color: '#ff9ad5' }, E: { type: 'shot', cd: 0.12, n: 2, spread: 0.25, dmg: 9, sp: 520, r: 7, life: 1.1, kind: 'gum', color: '#9ff3e0' } });
genW('cotton', { name: 'Cotton Cloud', g: '☁', color: '#ffd6ec', pas: 'hourglass', desc: 'Sticky cotton-candy clouds slow and hurt foes.', up: 'Bigger, stronger clouds; more of them.',
  evo: 'Cotton Candy Storm', evoDesc: 'A huge candy storm follows you, slowing everything inside.',
  B: { type: 'zone', cd: 2.6, dmg: 5, r: 60, life: 3, tick: 0.4, slow: true, kind: 'cloud', color: '#ffd6ec' }, E: { type: 'aura', R: 170, tick: 0.35, dmg: 12, slow: true, kind: 'cloud', color: '#ffd6ec' } });
genW('sprinkle', { name: 'Sprinkle Rain', g: '⁂', color: '#9ff3e0', pas: 'sugar', desc: 'Showers of sprinkles fall on foes.', up: 'More sprinkles and more damage.',
  evo: 'Rainbow Sprinkle Shower', evoDesc: 'A constant rainbow downpour across the screen.',
  B: { type: 'strike', cd: 1.6, n: 3, dmg: 10, r: 30, t: 0.4, color: '#9ff3e0' }, E: { type: 'strike', cd: 0.1, dmg: 14, r: 36, t: 0.35, color: '#fff2a8' } });
genW('watch', { name: 'Pocket Watch', g: '◷', color: '#ffd27a', pas: 'lantern', desc: 'Slows time for foes close to you.', up: 'Wider field and more damage.',
  evo: 'Eternal Second', evoDesc: 'A vast clock face that freezes foes in place.',
  B: { type: 'aura', R: 90, tick: 0.5, dmg: 4, slow: true, kind: 'clock', color: '#ffd27a' }, E: { type: 'aura', R: 220, tick: 0.4, dmg: 12, root: true, kind: 'clock', color: '#fff2c8' } });
genW('saw', { name: 'Cog Saw', g: '✹', color: '#d9a35b', pas: 'spring', desc: 'A buzzing cog saw circles you.', up: 'More damage; an extra saw at 3 and 5.',
  evo: 'Grinder Galaxy', evoDesc: 'Five golden saws spin in a wide, fast orbit.',
  B: { type: 'orbit', n: 1, R: 95, spd: 3, dmg: 12, size: 14, color: '#d9a35b' }, E: { type: 'orbit', n: 5, R: 130, spd: 4, dmg: 24, size: 18, color: '#ffd27a' } });
genW('steam', { name: 'Steam Vent', g: '≋', color: '#e6e6f0', pas: 'lantern', desc: 'Bursts of steam blast out in front of you.', up: 'Longer, stronger bursts.',
  evo: 'Boiler Burst', evoDesc: 'Scalding rings of steam roll out all around you.',
  B: { type: 'zone', cd: 1.8, n: 2, dmg: 10, r: 40, life: 0.8, tick: 0.2, kind: 'steam', color: '#e6e6f0', line: true }, E: { type: 'ring', cd: 0.8, n: 2, dmg: 24, R: 260, sp: 480, color: '#ffffff' } });
genW('punch', { name: 'Spring Punch', g: '✊', color: '#ffb347', pas: 'foxtail', desc: 'A spring-loaded glove punches straight ahead.', up: 'More damage; extra punches at 3 and 5.',
  evo: 'Mega Spring Fist', evoDesc: 'Three giant fists that smash through everything.',
  B: { type: 'shot', aim: 'facing', cd: 1.2, dmg: 22, sp: 520, r: 14, life: 0.5, pierce: 3, knock: 400, kind: 'punch', color: '#ffb347' }, E: { type: 'shot', aim: 'facing', cd: 0.6, n: 3, spread: 0.5, dmg: 40, sp: 560, r: 22, life: 0.7, pierce: 99, knock: 600, kind: 'punch', color: '#ffd27a' } });
genW('foxfire', { name: 'Fox Fire', g: '♨', color: '#ff9f5a', pas: 'tiara', desc: 'Spirit flames that hunt foes on their own.', up: 'More damage and more flames.',
  evo: 'Nine-Tailed Inferno', evoDesc: 'A swarm of violet spirit flames hunts down everything.',
  B: { type: 'homing', cd: 1.3, n: 2, dmg: 10, sp: 260, r: 7, life: 2.5, kind: 'foxfire', color: '#ff9f5a' }, E: { type: 'homing', cd: 0.5, n: 3, dmg: 18, sp: 320, r: 9, life: 3, kind: 'foxfire', color: '#c79bff' } });
genW('talisman', { name: 'Paper Talisman', g: '▯', color: '#fff4e0', pas: 'mirror', desc: 'Throws a paper seal that bursts on contact.', up: 'More damage and more seals.',
  evo: 'Thousand Seals', evoDesc: 'A ring of seals bursts outward and explodes everywhere.',
  B: { type: 'shot', cd: 1.6, dmg: 8, sp: 340, r: 8, life: 1.4, kind: 'talisman', color: '#fff4e0', ex: 50, exd: 16 }, E: { type: 'shot', aim: 'radial', cd: 1.0, n: 10, dmg: 14, sp: 360, r: 9, life: 1.2, kind: 'talisman', color: '#fff4e0', ex: 70, exd: 28 } });
genW('lanternlight', { name: 'Lantern Light', g: '❂', color: '#ffd27a', pas: 'rose', desc: 'A warm glow burns foes close to you.', up: 'Wider glow and more damage.',
  evo: 'Festival of Lights', evoDesc: 'A huge festival glow that burns foes and heals you.',
  B: { type: 'aura', R: 75, tick: 0.6, dmg: 8, kind: 'lantern', color: '#ffd27a' }, E: { type: 'aura', R: 190, tick: 0.4, dmg: 18, heal: 0.6, kind: 'lantern', color: '#ffe9a0' } });
genW('moonblade', { name: 'Moon Blade', g: '☽', color: '#fff2c8', pas: 'blossom', desc: 'A crescent of moonlight slices straight ahead.', up: 'Bigger, stronger crescents.',
  evo: 'Crescent Eclipse', evoDesc: 'Giant violet crescents fly out in four directions.',
  B: { type: 'shot', aim: 'facing', cd: 1.4, dmg: 18, sp: 420, r: 18, life: 0.9, pierce: 99, kind: 'crescent', color: '#fff2c8' }, E: { type: 'shot', aim: 'radial', cd: 1.0, n: 4, dmg: 34, sp: 460, r: 30, life: 1.1, pierce: 99, kind: 'crescent', color: '#c79bff' } });

// Fusions: two specific evolved weapons merge into one, freeing a slot.
const FUSIONS = [
  { id: 'starfall', a: 'arrows', b: 'comets', name: 'Starfall Requiem', g: '✶', color: '#bfe3ff', desc: 'Supernova beams and a meteor storm at once, stronger than both.' },
  { id: 'starquake', a: 'hammer', b: 'bubbles', name: 'Starquake Fortress', g: '✪', color: '#ffe27a', desc: 'A pearl fortress that answers every slam with a quake.' },
  { id: 'tempest', a: 'ribbons', b: 'sakura', name: 'Spring Tempest', g: '❀', color: '#ffb3d9', desc: 'Rainbow ribbons and a petal blizzard in one whirlwind.' },
  { id: 'nightgarden', a: 'grimoire', b: 'vines', name: 'Eternal Night Garden', g: '✠', color: '#b46bff', desc: 'An eclipse that never fades over a garden of thorns.' },
  { id: 'glitter', a: 'shards', b: 'prism', name: 'Glitter Cascade', g: '◈', color: '#e6d0ff', desc: 'Every laser splits into ricocheting prisms.' },
  { id: 'sugarstorm', a: 'cane', b: 'gumball', name: 'Sugar Rush Hurricane', g: 'ʃ', color: '#ff9ad5', desc: 'Canes and gumballs whirl together in a sweet storm.' },
];
for (const f of FUSIONS) defW('fusion_' + f.id, { name: f.name, g: f.g, color: f.color, evo: f.name, evoDesc: f.desc, desc: f.desc, up: '', pas: null,
  update(w, dt) {
    const old = P.dmgMul; P.dmgMul *= 1.5;
    for (const q of w.parts) WEAPONS[q.id].update(q, dt);
    P.dmgMul = old;
    w.fl = (w.fl ?? 3) - dt;
    if (w.fl <= 0) { w.fl = cdv(4); explode(P.x, P.y, 230 * P.area, 40, f.color, 200); for (let i = 0; i < 14; i++) { const a = i * TAU / 14; part(P.x, P.y, Math.cos(a) * 400, Math.sin(a) * 400, 0.6, 7, f.color, 'star'); } }
  },
  draw(w) { for (const q of w.parts) { const d = WEAPONS[q.id]; if (d.draw) d.draw(q); } },
  drawTop(w) { for (const q of w.parts) { const d = WEAPONS[q.id]; if (d.drawTop) d.drawTop(q); } } });
WEAPON_IDS.length = 0; for (const id in WEAPONS) if (!id.startsWith('fusion_')) WEAPON_IDS.push(id);

// The five unlockable girls (unlock tests run in save.js after each run).
CHARS.push(
  { id: 'gemma', name: 'Gemma', role: 'Crystal dancer', weapon: 'shards', bonus: 'Attacks are 8% bigger', fin: 'Diamond Waltz',
    hair: '#c9b6ff', hair2: '#9a86d8', dress: '#5a7ad8', trim: '#e6f6ff', eye: '#7fd8ff', shoe: '#2a3570', style: 'long', acc: 'crystal',
    apply: p => { p.bArea = 0.08; }, unlock: { text: 'Defeat Crystal Empress Opaline', test: r => r.win && r.stage === 1 } },
  { id: 'coco', name: 'Coco', role: 'Candy chef', weapon: 'cane', bonus: 'Gains 10% more experience', fin: 'Sugar Rush',
    hair: '#8a5a3a', hair2: '#6a3a22', dress: '#ff9ad5', trim: '#ffffff', eye: '#ff5f7a', shoe: '#c0457f', style: 'bob', acc: 'chef',
    apply: p => { p.bXp = 0.1; }, unlock: { text: 'Clear Candy Cloud Kingdom', test: r => r.win && r.stage === 2 } },
  { id: 'ada', name: 'Ada', role: 'Time keeper', weapon: 'watch', bonus: 'Weapons recharge 8% faster', fin: 'Stopped Moment',
    hair: '#d8d8e8', hair2: '#a8a8c0', dress: '#2a3a6a', trim: '#ffd27a', eye: '#ffd27a', shoe: '#1a1c3a', style: 'pony', acc: 'clock',
    apply: p => { p.bCd = 0.92; }, unlock: { text: 'Evolve 3 weapons in one run', test: r => r.evos >= 3 } },
  { id: 'yuzu', name: 'Yuzu', role: 'Shrine fox', weapon: 'foxfire', bonus: 'Moves 8% faster', fin: 'Nine-Tail Blaze',
    hair: '#ffb37a', hair2: '#e08a4a', dress: '#ffffff', trim: '#ff5f5f', eye: '#ff9f5a', shoe: '#c03030', style: 'long', acc: 'foxears',
    apply: p => { p.bSpd = 0.08; }, unlock: { text: 'Clear the Moonlit Shrine', test: r => r.win && r.stage === 4 } },
  { id: 'lumi', name: 'Lumi', role: 'The secret star', weapon: 'comets', bonus: 'Deals 8% more damage', fin: 'Supernova Heart',
    hair: '#fff6d8', hair2: '#ffe9a0', dress: '#ffe27a', trim: '#ffffff', eye: '#b46bff', shoe: '#c79bff', style: 'twin', acc: 'halo',
    apply: p => { p.bDmg = 0.08; }, unlock: { text: 'Reach Night 3', test: () => SAVE.maxNight >= 3 } });
const FINISHERS = { stella: 'Constellation Volley', ivy: 'Blooming Sanctuary', noctia: 'Final Chapter', tinka: 'Overclock Barrage', momo: 'Mega Star Smash' };
for (const ch of CHARS) ch.fin = ch.fin || FINISHERS[ch.id];
