// Build 15: eighteen more girls, one for every base weapon that had no girl yet. They join the Character Pod
// like every girl but Stella. Their evolutions are the same girl powered up, so no new girls for evolutions or fusions.
// Each bonus is real: plain stat fields where game.js already has one (bArea, bSpd, bHp), otherwise one of the
// small hooks below. Hooks are installed once per page by g2Install() (called from sigStart in signature.js), and
// every hook does nothing unless the girl being played set its field in apply() or post().
CHARS.push(
  { id: 'lulu', name: 'Lulu', role: 'Ribbon gymnast', weapon: 'ribbons', bonus: 'Orbiting weapons spin 10% faster', fin: 'Rainbow Encore',
    hair: '#b9a4ff', hair2: '#9682e0', dress: '#9fe8d8', trim: '#ffb3d9', eye: '#ff7ab8', shoe: '#e6d0ff', style: 'bun', acc: 'gymribbon',
    apply: p => { p.g2spin = 1.1; } },
  { id: 'mimi', name: 'Mimi', role: 'Pop idol', weapon: 'heart', bonus: 'Defeating foes sometimes heals 1 health', fin: 'Heartbeat Finale',
    hair: '#ff7ab8', hair2: '#e0559a', dress: '#ffffff', trim: '#ff4f8a', eye: '#ff4f8a', shoe: '#ff4f8a', style: 'heart', acc: 'idol',
    apply: p => { p.g2kill = e => { if (Math.random() < 0.08) heal(1); }; } },
  { id: 'marina', name: 'Marina', role: 'Seaside dreamer', weapon: 'bubbles', bonus: 'Takes 6% less damage', fin: 'Pearl Tide Lullaby',
    hair: '#7fc4e8', hair2: '#5a9cc8', dress: '#3a8fc0', trim: '#ffffff', eye: '#3fc8c0', shoe: '#f0d8b0', style: 'wavy', acc: 'shell',
    apply: p => { p.g2hurt = 0.94; } },
  { id: 'hana', name: 'Hana', role: 'Blossom swordmaiden', weapon: 'sakura', bonus: 'Attacks are 8% bigger', fin: 'Spring Gale Waltz',
    hair: '#f4a6c0', hair2: '#d8809e', dress: '#c84a6a', trim: '#ffe0ea', eye: '#c84a6a', shoe: '#5a2a3a', style: 'hime', acc: 'sakura',
    apply: p => { p.bArea = 0.08; } },
  { id: 'noelle', name: 'Noelle', role: 'Winter choir girl', weapon: 'bell', bonus: 'Gathers gems from further away', fin: 'Midnight Carol',
    hair: '#ffe9b0', hair2: '#e0c080', dress: '#b8283a', trim: '#ffffff', eye: '#2f8f5f', shoe: '#5a1a22', style: 'curly', acc: 'bells',
    apply: p => { p.g2post = p => { p.pickup *= 1.3; }; } },
  { id: 'iris', name: 'Iris', role: 'Light scholar', weapon: 'prism', bonus: 'Beams deal 10% more damage', fin: 'Spectrum Shine',
    hair: '#4a5a9a', hair2: '#33406a', dress: '#6a5ac8', trim: '#fff2a8', eye: '#7fd8ff', shoe: '#2a2a50', style: 'braid', acc: 'monocle',
    apply: p => { p.g2beam = 1.1; } },
  { id: 'opal', name: 'Opal', role: 'Cave explorer', weapon: 'geode', bonus: '+10% damage against armoured foes', fin: 'Motherlode',
    hair: '#8a5ad0', hair2: '#6a3ab0', dress: '#d0903a', trim: '#ffcf4a', eye: '#c79bff', shoe: '#5a3a22', style: 'bob', acc: 'hardhat',
    apply: p => { p.g2vs = e => e.armor ? 1.1 : 1; } },
  { id: 'wren', name: 'Wren', role: 'Quiet songbird', weapon: 'echo', bonus: 'Attacks knock foes back further', fin: 'Resonant Hush',
    hair: '#a07a5a', hair2: '#7a5a40', dress: '#9fd4ff', trim: '#ffffff', eye: '#5a8ac0', shoe: '#4a6a8a', style: 'feather', acc: 'chimes',
    apply: p => { p.g2post = p => { p.knockMul *= 1.25; }; } },
  { id: 'quinn', name: 'Quinn', role: 'Crystal gardener', weapon: 'spikes', bonus: 'Ground effects last 10% longer', fin: 'Diamond Bloom',
    hair: '#2f6a7a', hair2: '#1f4a5a', dress: '#8fd0b0', trim: '#ffffff', eye: '#3fb8a8', shoe: '#3a5a4a', style: 'bob', acc: 'sunhat',
    apply: p => { p.g2post = p => { p.dur *= 1.1; }; } },
  { id: 'pippa', name: 'Pippa', role: 'Arcade kid', weapon: 'gumball', bonus: 'Shots have a small chance to fire twice', fin: 'Jackpot Barrage',
    hair: '#7ae0c8', hair2: '#4ac0a8', dress: '#ff5f7a', trim: '#ffe27a', eye: '#ff5f7a', shoe: '#3a3a5a', style: 'side', acc: 'cap',
    apply: p => { p.g2twice = 0.1; } },
  { id: 'nimbus', name: 'Nimbus', role: 'Sleepy cloud', weapon: 'cotton', bonus: 'Foes near her move 8% slower', fin: 'Sweet Dreams Squall',
    hair: '#eef3ff', hair2: '#c8d4f4', dress: '#b8c4ff', trim: '#ffffff', eye: '#8a9ad8', shoe: '#8a9ad8', style: 'fluffy', acc: 'nightcap',
    apply: p => { p.g2slow = 0.92; } },
  { id: 'sunny', name: 'Sunny', role: 'Ice-cream skater', weapon: 'sprinkle', bonus: 'Moves 8% faster', fin: 'Sundae Supreme',
    hair: '#ff7a7a', hair2: '#d85050', dress: '#7fd8ff', trim: '#ffffff', eye: '#ff6f8f', shoe: '#ff9ad5', style: 'buns2', acc: 'waitress',
    apply: p => { p.bSpd = 0.08; } },
  { id: 'rivet', name: 'Rivet', role: 'Tomboy mechanic', weapon: 'saw', bonus: 'Orbiting weapons are 10% bigger', fin: 'Full Throttle',
    hair: '#4a4a5a', hair2: '#2a2a38', dress: '#3a6ac0', trim: '#ffcf4a', eye: '#ffb347', shoe: '#3a2a22', style: 'spiky', acc: 'welder',
    apply: p => { p.g2area = { ribbons: 1.1, saw: 1.1 }; } },
  { id: 'kiki', name: 'Kiki', role: 'Steampunk tea witch', weapon: 'steam', bonus: 'Clouds and vents are 12% bigger', fin: 'Tea Time Tempest',
    hair: '#b06a4a', hair2: '#8a4a30', dress: '#4a3a5a', trim: '#d9a35b', eye: '#d9a35b', shoe: '#2a1a22', style: 'wavy', acc: 'tophat',
    apply: p => { p.g2area = { cotton: 1.12, steam: 1.12 }; } },
  { id: 'bo', name: 'Bo', role: 'Jack-in-the-box boxer', weapon: 'punch', bonus: '+15 health and stronger knockback', fin: 'Pop Goes the Champion',
    hair: '#3a6ae0', hair2: '#2a4ab0', dress: '#ff5f5f', trim: '#ffe27a', eye: '#3a6ae0', shoe: '#ffffff', style: 'coil', acc: 'headband',
    apply: p => { p.bHp = 15; p.g2post = p => { p.knockMul *= 1.2; }; } },
  { id: 'shiori', name: 'Shiori', role: 'Shrine calligrapher', weapon: 'talisman', bonus: 'Shots pierce 1 more foe', fin: 'Ten Thousand Strokes',
    hair: '#3a6f7a', hair2: '#24505a', dress: '#3b4a7a', trim: '#9fe0c8', eye: '#3fb3a0', shoe: '#1f2a44', style: 'pony', acc: 'brushpin',
    apply: p => { p.g2pierce = 1; } },
  { id: 'akari', name: 'Akari', role: 'Lantern keeper', weapon: 'lanternlight', bonus: 'Glows reach 12% further', fin: 'Lantern Parade',
    hair: '#2a2a4a', hair2: '#1a1a32', dress: '#2a3a7a', trim: '#ffd27a', eye: '#ffb347', shoe: '#8a2a2a', style: 'bun', acc: 'lanternpin',
    apply: p => { p.g2area = { lanternlight: 1.12, bell: 1.12, watch: 1.12 }; } },
  { id: 'kagura', name: 'Kagura', role: 'Moonlit blade dancer', weapon: 'moonblade', bonus: 'Deals 10% more damage to bosses', fin: 'Moonrise Cut',
    hair: '#e8ecf8', hair2: '#b8c0d8', dress: '#2a2a5a', trim: '#c79bff', eye: '#c79bff', shoe: '#1a1a3a', style: 'pony', acc: 'crescent',
    apply: p => { p.g2vs = e => e.boss ? 1.1 : 1; } });

// ---------- Weapon-level hooks ----------
// Wraps every weapon (not fusions, whose parts are already wrapped) once, at load, so the hooks also work after
// evolution and inside fusions:
//  g2area[id]: that weapon is bigger (P.area scaled while it updates and draws)
//  g2spin:     orbiting weapons turn faster (their angle advances further each frame)
//  g2twice:    chance for each new shot to be fired again at a slight angle
//  g2pierce:   new shots pierce extra foes
const G2_ORBITS = ['ribbons', 'saw', 'drones'];
for (const id in WEAPONS) {
  if (id.startsWith('fusion_')) continue;
  const d = WEAPONS[id], up = d.update, orbit = G2_ORBITS.includes(id);
  const scaled = fn => fn && function (w) { const k = P.g2area && P.g2area[id]; if (!k) return fn.call(this, w); const a = P.area; P.area *= k; try { fn.call(this, w); } finally { P.area = a; } };
  d.update = function (w, dt) {
    if (!(P.g2area || P.g2spin || P.g2twice || P.g2pierce)) return up.call(this, w, dt);
    const k = P.g2area && P.g2area[id], a = P.area, ang = w.ang || 0, n0 = bullets.length;
    if (k) P.area *= k;
    try { up.call(this, w, dt); } finally { P.area = a; }
    if (orbit && P.g2spin && w.ang !== undefined) w.ang = ang + (w.ang - ang) * P.g2spin;
    if (P.g2twice || P.g2pierce) for (let i = n0, n = bullets.length; i < n; i++) {
      const b = bullets[i];
      if (P.g2pierce && b.pierce < 99) b.pierce += P.g2pierce;
      if (P.g2twice && !b.g2dup && bullets.length < 600 && Math.random() < P.g2twice) {
        const s = rand(-0.14, 0.14), c = Math.cos(s), sn = Math.sin(s), o = Object.assign({}, b, { hit: new Set(), g2dup: true, sub: true });
        o.vx = b.vx * c - b.vy * sn; o.vy = b.vx * sn + b.vy * c; bullets.push(o);
      }
    }
  };
  if (d.draw) d.draw = scaled(d.draw);
  if (d.drawTop) d.drawTop = scaled(d.drawTop);
}

// ---------- Game-level hooks ----------
// game.js declares these functions after this file loads, so they are wrapped on the first run instead.
//  g2vs(e):  damage multiplier against a foe (armoured foes, bosses)
//  g2beam:   beam damage multiplier, applied once per beam
//  g2kill(e): called when a foe is defeated
//  g2hurt:   damage taken multiplier
//  g2slow:   foes within 150 px move at this fraction of their speed
//  g2post(P): runs after every stat recalculation (pickup range, knockback, effect duration)
let g2Done = false;
function g2Install() {
  if (g2Done) return; g2Done = true;
  const _hit = hit, _kill = kill, _hurt = hurtMul, _recalc = recalc, _seg = segHit, _ue = updateEnemies;
  window.hit = function (e, d, ox, oy, f) { if (P.g2vs) d *= P.g2vs(e); return _hit(e, d, ox, oy, f); };
  window.kill = function (e) { _kill(e); if (P.g2kill) P.g2kill(e); };
  window.hurtMul = function () { return _hurt() * (P.g2hurt || 1); };
  window.recalc = function () { _recalc(); if (P.g2post) P.g2post(P); };
  window.segHit = function (bm) { if (P.g2beam && !bm.g2) { bm.g2 = true; bm.dmg *= P.g2beam; } return _seg(bm); };
  window.updateEnemies = function (dt) {
    if (!P.g2slow) return _ue(dt);
    const near = [], R2 = 150 * 150;
    for (const e of enemies) if (!e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < R2) { e.spd *= P.g2slow; near.push(e); }
    try { _ue(dt); } finally { for (const e of near) e.spd /= P.g2slow; }
  };
}

// ---------- Hair and accessories (drawGirl in draw.js calls these for the new styles and accessories) ----------
// Girl units: head centred at (0, -17), radius 10; she faces +x.
function drawHairBack2(c, ch, t, moving) {
  const sw = Math.sin(t * 6) * (moving ? 0.25 : 0.07);
  c.fillStyle = ch.hair2;
  switch (ch.style) {
    case 'bun': c.beginPath(); c.arc(-3, -28, 6, 0, TAU); c.fill(); break;
    case 'buns2': c.beginPath(); c.arc(-8.5, -26, 5.5, 0, TAU); c.arc(8.5, -26, 5.5, 0, TAU); c.fill(); break;
    case 'heart': for (const sd of [-1, 1]) { c.save(); c.translate(sd * 11, -20); c.rotate(sd * 0.3 + sw); heartPath(c, sd * 3, 6, 6.5); c.fill(); c.restore(); } break;
    case 'wavy': c.beginPath(); c.moveTo(-11, -20);
      for (let i = 0; i <= 6; i++) c.lineTo(-12 - Math.sin(i * 1.6 + t * 2) * 1.6, -18 + i * 3.6);
      c.quadraticCurveTo(0, 6, 12, 4); for (let i = 6; i >= 0; i--) c.lineTo(12 + Math.sin(i * 1.6 + t * 2) * 1.6, -18 + i * 3.6);
      c.closePath(); c.fill(); break;
    case 'hime': c.fillRect(-12, -20, 24, 22); break;
    case 'curly': for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(sd * (11 + (i % 2)), -17 + i * 5.5 + Math.sin(t * 3 + i) * 0.5, 4, 0, TAU); c.fill(); } break;
    case 'braid': { c.save(); c.translate(-8, -12); c.rotate(0.15 + sw * 0.5); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-1, i * 5, 3.6, 3.2, 0, 0, TAU); c.fill(); }
      c.fillStyle = '#fff2a8'; c.fillRect(-3, 18, 4, 2.5); c.restore(); break; }
    case 'fluffy': c.beginPath(); for (const [x, y, r] of [[-11, -22, 6], [-12, -13, 6], [-8, -6, 5], [11, -22, 6], [12, -13, 6], [8, -6, 5], [0, -28, 7]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); break;
    case 'side': c.save(); c.translate(-10, -24); c.rotate(-0.8 + sw); c.beginPath(); c.ellipse(-3, 8, 4.5, 10, 0, 0, TAU); c.fill(); c.restore(); break;
    case 'feather': for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 9, -20); c.lineTo(sd * 16, -16 + sw * 4); c.lineTo(sd * 10, -13); c.lineTo(sd * 15, -10 + sw * 4); c.lineTo(sd * 9, -8); c.fill(); } break;
    case 'coil': c.save(); c.translate(-3, -26); c.rotate(-0.5 + sw); c.strokeStyle = ch.hair2; c.lineWidth = 2.2; c.beginPath();   // springy ponytail
      for (let i = 0; i <= 30; i++) { const u = i / 30; c.lineTo(Math.sin(u * TAU * 3) * 3, -u * 11 * (1 + Math.sin(t * 5) * 0.1)); } c.stroke();
      c.fillStyle = ch.hair2; c.beginPath(); c.arc(0, -12 * (1 + Math.sin(t * 5) * 0.1), 3, 0, TAU); c.fill(); c.restore(); break;
  }
}
function drawAcc2(c, ch, t, moving) {
  // front parts of some hairstyles first, so the accessory sits on top
  c.fillStyle = ch.hair;
  if (ch.style === 'hime') { c.fillRect(-11.5, -17, 3.5, 15); c.fillRect(8, -17, 3.5, 15); c.fillStyle = ch.hair2; c.fillRect(-11.5, -3, 3.5, 1.5); c.fillRect(8, -3, 3.5, 1.5); }
  if (ch.style === 'spiky') { c.beginPath(); c.moveTo(-10, -24); for (let i = 0; i < 5; i++) { c.lineTo(-10 + i * 4 + 2, -32 - (i % 2) * 2); c.lineTo(-10 + i * 4 + 4, -27); } c.lineTo(10, -24); c.fill(); }
  if (ch.style === 'bun') { c.fillStyle = ch.hair; c.beginPath(); c.arc(-3, -29, 4.6, 0, TAU); c.fill(); }
  switch (ch.acc) {
    case 'gymribbon': {   // pink bow on her bun and a ribbon swirl around her head
      c.fillStyle = '#ff7ab8'; c.beginPath(); c.moveTo(-3, -29); c.lineTo(-9, -33); c.lineTo(-8, -26); c.closePath(); c.moveTo(-3, -29); c.lineTo(3, -34); c.lineTo(3, -26); c.closePath(); c.fill();
      c.strokeStyle = '#ff9ac8'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 20; i++) { const a = t * 3 + i * 0.3; c.lineTo(Math.cos(a) * (13 + i * 0.15), -24 + Math.sin(a) * 4 + i * 0.1); } c.stroke(); break; }
    case 'idol':   // headset mic and a heart clip
      c.strokeStyle = '#3a2a3a'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -18, 11.5, -2.6, -0.4); c.stroke();
      c.beginPath(); c.moveTo(10.5, -15); c.quadraticCurveTo(11, -9, 6.5, -8.5); c.stroke(); c.fillStyle = '#3a2a3a'; c.beginPath(); c.arc(6, -8.5, 1.5, 0, TAU); c.fill();
      c.fillStyle = '#ff4f8a'; heartPath(c, -6, -26, 3.5); c.fill(); break;
    case 'shell':   // two scallop shells and a pearl
      for (const [x, y, col] of [[-7, -25, '#ffc0cc'], [7, -26, '#fff0e0']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + 3); c.arc(x, y + 1, 4, Math.PI * 1.1, Math.PI * 1.9); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(160,90,110,.6)'; c.lineWidth = 0.6; c.beginPath(); for (let k = -1; k <= 1; k++) { c.moveTo(x, y + 3); c.lineTo(x + k * 2.4, y - 2.4); } c.stroke(); }
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -27.5, 1.6, 0, TAU); c.fill(); break;
    case 'sakura':   // blossom hairpin with two dangling petals
      flowerAt(c, 7, -25, 4.5, '#ffc0dd'); c.fillStyle = '#ff8fb8';
      for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(9 + i * 2.5, -19 + i * 3 + Math.sin(t * 3 + i) * 0.6, 1.4, 2, 0.3, 0, TAU); c.fill(); } break;
    case 'bells':   // red bow with two golden bells
      c.fillStyle = '#d02a3a'; c.beginPath(); c.moveTo(4, -27); c.lineTo(-2, -31); c.lineTo(-2, -23); c.closePath(); c.moveTo(4, -27); c.lineTo(10, -31); c.lineTo(10, -23); c.closePath(); c.fill();
      c.fillStyle = '#ffd27a'; for (const x of [1.5, 6.5]) { const k = Math.sin(t * 4 + x) * 0.6; c.beginPath(); c.arc(x + k, -21.5, 2.2, Math.PI, 0); c.lineTo(x + k + 2.8, -19.5); c.lineTo(x + k - 2.8, -19.5); c.fill(); } break;
    case 'monocle':   // rainbow goggles pushed up, a prism monocle on one eye
      c.fillStyle = '#5a4a7a'; c.fillRect(-10.5, -25, 21, 2.6);
      ['#ff7a9c', '#ffe27a', '#7fd8ff'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(-5 + i * 5, -24, 2.6, 0, TAU); c.fill(); });
      c.strokeStyle = '#ffd27a'; c.lineWidth = 1; c.beginPath(); c.arc(5.2, -14.5, 3.8, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(8.5, -12.5); c.quadraticCurveTo(10, -6, 7, -3); c.stroke();
      c.fillStyle = 'rgba(200,240,255,.35)'; c.beginPath(); c.arc(5.2, -14.5, 3.4, 0, TAU); c.fill(); break;
    case 'hardhat':   // yellow hard hat with crystals and a lamp
      c.fillStyle = '#ffcf4a'; c.beginPath(); c.arc(0, -22, 11, Math.PI, 0); c.fill(); c.fillRect(-13, -23, 26, 3);
      c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(0, -28, 2.6, 0, TAU); c.fill();
      c.fillStyle = '#c79bff'; c.beginPath(); c.moveTo(-8, -27); c.lineTo(-6.5, -34); c.lineTo(-4.5, -27); c.fill(); c.fillStyle = '#9fd4ff'; c.beginPath(); c.moveTo(5, -27); c.lineTo(7, -33); c.lineTo(9, -26.5); c.fill(); break;
    case 'chimes': {   // a little wind chime hanging from a feather clip
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(-7, -27, 2, 5, -0.6, 0, TAU); c.fill();
      c.strokeStyle = '#9fd4ff'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(8, -26); c.lineTo(8, -23); c.stroke();
      c.fillStyle = '#9fd4ff'; c.fillRect(5, -23.5, 6, 1.2);
      for (let i = 0; i < 3; i++) { const sw = Math.sin(t * 3 + i) * 0.7; c.fillStyle = i % 2 ? '#e6f6ff' : '#bfe3ff'; c.fillRect(5.3 + i * 2 + sw, -22, 1.2, 3 + (i % 2) * 1.5); } break; }
    case 'sunhat':   // wide straw sun hat with a crystal flower
      c.fillStyle = '#f0d8a0'; c.beginPath(); c.ellipse(0, -25, 15, 3.6, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -26, 8, Math.PI, 0); c.fill();
      c.fillStyle = '#7fc8a0'; c.fillRect(-8, -28, 16, 2.4);
      c.fillStyle = '#9ff3ff'; c.beginPath(); c.moveTo(6, -31); c.lineTo(8.5, -28); c.lineTo(6, -25); c.lineTo(3.5, -28); c.fill(); break;
    case 'cap':   // backwards cap with a star sticker
      c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(0, -22, 10.8, Math.PI, 0); c.fill(); c.fillRect(-14, -23, 7, 2.6);
      c.fillStyle = '#ff5f7a'; starPath(c, 3, -26, 3, 1.3); c.fill(); c.fillStyle = '#7ae0c8'; c.beginPath(); c.arc(-3, -27, 1.6, 0, TAU); c.fill(); break;
    case 'nightcap': {   // floppy nightcap with a pompom, and sleepy half-closed eyes
      c.fillStyle = '#9fb0f0'; c.beginPath(); c.moveTo(-10, -24); c.quadraticCurveTo(0, -38, 13, -30 + Math.sin(t * 2) * 1.5); c.lineTo(8, -24); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(13, -30 + Math.sin(t * 2) * 1.5, 2.6, 0, TAU); c.fill(); c.fillRect(-10.5, -25.5, 20, 2.8);
      c.fillStyle = '#ffe6d8'; c.beginPath(); c.ellipse(-2.6, -14.6, 2.5, 3.3, 0, Math.PI, 0); c.ellipse(5.2, -14.6, 2.5, 3.3, 0, Math.PI, 0); c.fill();
      c.strokeStyle = '#6a5a8a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-5, -14.6); c.lineTo(-0.2, -14.6); c.moveTo(2.8, -14.6); c.lineTo(7.6, -14.6); c.stroke(); break; }
    case 'waitress':   // frilly headband with a cherry, and roller skate wheels
      c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(-8 + i * 4 + 2, -27); c.arc(-8 + i * 4, -27, 2, 0, TAU); } c.fill();
      c.strokeStyle = '#4a8a3a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(5, -30); c.quadraticCurveTo(6, -34, 8, -35); c.stroke(); c.fillStyle = '#e02a4a'; c.beginPath(); c.arc(5, -29.5, 2, 0, TAU); c.fill();
      c.fillStyle = '#ffe27a'; for (const x of [-4.8, -1.8, 2, 5]) { c.beginPath(); c.arc(x, 15.4, 1.3, 0, TAU); c.fill(); } break;
    case 'welder':   // dark welding goggles on her forehead and an oil smudge
      c.fillStyle = '#5a5a6a'; c.fillRect(-10.5, -25, 21, 2.8);
      c.fillStyle = '#2a3a3a'; c.strokeStyle = '#a0a0b0'; c.lineWidth = 1.2; for (const x of [-4, 4]) { c.beginPath(); c.roundRect(x - 3.4, -27.5, 6.8, 5, 1.5); c.fill(); c.stroke(); }
      c.fillStyle = 'rgba(70,60,60,.45)'; c.beginPath(); c.ellipse(-6, -10, 2, 1, 0.3, 0, TAU); c.fill(); break;
    case 'tophat':   // tall witch's top hat with a brass gear
      c.fillStyle = '#2a1a2a'; c.beginPath(); c.ellipse(0, -26, 13, 3, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-7, -27); c.lineTo(-5.5, -39); c.lineTo(6.5, -40); c.lineTo(7, -27); c.fill();
      c.fillStyle = '#d9a35b'; c.fillRect(-7, -31, 14, 2.4); gearPath(c, 6, -31, 3.4, t); c.fill(); c.fillStyle = '#2a1a2a'; c.beginPath(); c.arc(6, -31, 1.2, 0, TAU); c.fill(); break;
    case 'headband':   // sporty headband with a star
      c.fillStyle = '#ffffff'; c.fillRect(-10.8, -24.5, 21.6, 3.2); c.fillStyle = '#ff5f5f'; c.fillRect(-10.8, -23.6, 21.6, 1.2);
      c.fillStyle = '#ffe27a'; starPath(c, -8, -23, 3, 1.3); c.fill(); break;
    case 'brushpin':   // calligraphy brush through her hair and a jade tassel
      c.strokeStyle = '#8a5a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-10, -22); c.lineTo(4, -34); c.stroke();
      c.fillStyle = '#1a1a2a'; c.beginPath(); c.ellipse(5.5, -35.3, 1.6, 2.8, 0.85, 0, TAU); c.fill();
      c.fillStyle = '#9fe0c8'; c.beginPath(); c.arc(-9, -23, 1.8, 0, TAU); c.fill(); c.fillRect(-9.6, -22, 1.2, 5); c.fillRect(-8.4, -22, 1, 4.2); break;
    case 'lanternpin': {   // a tiny paper lantern on a hairpin, glowing
      const y = -27 + Math.sin(t * 2) * 0.5; glowAt(c, 6, y, 7, '#ffd27a', 0.55);
      c.fillStyle = '#ff7a4a'; c.beginPath(); c.ellipse(6, y, 3, 3.8, 0, 0, TAU); c.fill(); c.fillStyle = '#2a2a2a'; c.fillRect(4.5, y - 4.4, 3, 1.2); c.fillRect(4.5, y + 3.2, 3, 1.2);
      c.fillStyle = '#ffe27a'; c.fillRect(5.4, y - 1, 1.2, 2.4); break; }
    case 'crescent':   // crescent moon hairpin
      glowAt(c, 7, -27, 7, '#fff2c8', 0.5); c.fillStyle = '#fff2c8'; c.beginPath(); c.arc(7, -27, 4.6, -2.4 - 1.3, -2.4 + 1.3); c.arc(7 - Math.cos(-2.4) * 1.9, -27 - Math.sin(-2.4) * 1.9, 3.9, -2.4 + 1.2, -2.4 - 1.2, true); c.fill();
      c.fillStyle = '#c79bff'; c.beginPath(); c.arc(-6, -26, 1.6, 0, TAU); c.fill(); break;
  }
}
