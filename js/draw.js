// All the hand-drawn art: girls, monsters, forest floor and weapon visuals. No image files.

let glowK = 1;   // "Cooler" effects shrink the glows on her shots and particles in a crowd (game.js)
function glowAt(c, x, y, r, color, a = 1) {
  r *= glowK;
  c.globalAlpha = a; c.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
}
function starPath(c, x, y, R, r, n = 5, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, d = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  c.closePath();
}
function heartPath(c, x, y, s) {
  c.beginPath(); c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.6, y - s * 1.25, x, y - s * 0.4);
  c.bezierCurveTo(x + s * 0.6, y - s * 1.25, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  c.closePath();
}

// ---------- The girls ----------
function drawGirl(c, x, y, s, ch, t, dir, moving, hurt) {
  c.save(); c.translate(x, y); c.scale(s * dir, s);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 14, 13, 4.5, 0, 0, TAU); c.fill();
  const bob = moving ? -Math.abs(Math.sin(t * 11)) * 2.5 : Math.sin(t * 2.5) * 0.8;
  c.translate(0, bob);
  // back hair
  c.fillStyle = ch.hair2;
  if (ch.style === 'long') { c.beginPath(); c.ellipse(0, -12, 12.5, 16, 0, 0, TAU); c.fill(); }
  if (ch.style === 'twin') {
    const sw = Math.sin(t * 6) * (moving ? 0.25 : 0.08);
    for (const sd of [-1, 1]) { c.save(); c.translate(sd * 10, -20); c.rotate(sd * 0.35 + sw); c.beginPath(); c.ellipse(sd * 3, 9, 5, 11, 0, 0, TAU); c.fill(); c.restore(); }
  }
  if (ch.style === 'pony') { c.save(); c.translate(-9, -22); c.rotate(-0.5 + Math.sin(t * 6) * (moving ? 0.25 : 0.06)); c.beginPath(); c.ellipse(-4, 8, 5, 12, 0, 0, TAU); c.fill(); c.restore(); }
  if (typeof drawHairBack2 === 'function') drawHairBack2(c, ch, t, moving);   // Build 15 girls' hairstyles (girls2.js)
  // legs and shoes
  c.fillStyle = '#fff4f0'; c.fillRect(-5, 6, 3.5, 7); c.fillRect(1.5, 6, 3.5, 7);
  c.fillStyle = ch.shoe; c.fillRect(-5.8, 11.5, 5, 3); c.fillRect(1, 11.5, 5, 3);
  // dress
  c.fillStyle = ch.dress; c.beginPath(); c.moveTo(-5, -8); c.lineTo(5, -8); c.lineTo(11.5, 8); c.quadraticCurveTo(0, 11.5, -11.5, 8); c.closePath(); c.fill();
  c.strokeStyle = ch.trim; c.lineWidth = 2; c.beginPath(); c.moveTo(-11.5, 8); c.quadraticCurveTo(0, 11.5, 11.5, 8); c.stroke();
  c.fillStyle = ch.trim; c.beginPath(); c.moveTo(-3.5, -7); c.lineTo(0, -3); c.lineTo(3.5, -7); c.closePath(); c.fill();
  // hands
  c.fillStyle = '#ffe6d8'; c.beginPath(); c.arc(-8.5, 0, 2.3, 0, TAU); c.arc(8.5, 0, 2.3, 0, TAU); c.fill();
  // head
  c.fillStyle = '#ffe6d8'; c.beginPath(); c.arc(0, -17, 10, 0, TAU); c.fill();
  // fringe and side locks
  c.fillStyle = ch.hair; c.beginPath(); c.arc(0, -18, 10.8, Math.PI, 0);
  c.lineTo(10.8, -14); c.lineTo(6.5, -12.5); c.lineTo(3.5, -15.5); c.lineTo(0.5, -12); c.lineTo(-3, -15.5); c.lineTo(-6.5, -12.5); c.lineTo(-10.8, -14); c.closePath(); c.fill();
  c.fillRect(-11, -17, 3, ch.style === 'bob' || ch.style === 'spiky' ? 8 : 11); c.fillRect(8, -17, 3, ch.style === 'bob' || ch.style === 'spiky' ? 8 : 11);
  // eyes
  c.fillStyle = ch.eye; c.beginPath(); c.ellipse(-2.6, -14.5, 2.1, 3, 0, 0, TAU); c.ellipse(5.2, -14.5, 2.1, 3, 0, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-2, -15.6, 0.9, 0, TAU); c.arc(5.8, -15.6, 0.9, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,120,150,.45)'; c.beginPath(); c.ellipse(-6.5, -11, 2.2, 1.3, 0, 0, TAU); c.ellipse(8.5, -11, 2.2, 1.3, 0, 0, TAU); c.fill();
  c.strokeStyle = '#a0505a'; c.lineWidth = 0.9; c.beginPath(); c.arc(1.5, -10.5, 1.4, 0.2, Math.PI - 0.2); c.stroke();
  // accessory
  switch (ch.acc) {
    case 'star': c.fillStyle = '#ffe27a'; starPath(c, 7, -26, 4.5, 2); c.fill(); break;
    case 'leaf':
      c.fillStyle = '#4fbf6a'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(i * 4.2, -27 + Math.abs(i) * 1.4, 2, 3.6, i * 0.4, 0, TAU); c.fill(); }
      c.fillStyle = '#ff9ac8'; c.beginPath(); c.arc(5, -26, 2.4, 0, TAU); c.fill(); break;
    case 'bow':
      c.fillStyle = '#1a1024'; c.beginPath(); c.moveTo(0, -27); c.lineTo(-8, -31); c.lineTo(-7, -23); c.closePath(); c.moveTo(0, -27); c.lineTo(8, -31); c.lineTo(7, -23); c.closePath(); c.fill();
      c.fillStyle = '#c79bff'; c.beginPath(); c.arc(0, -27, 2, 0, TAU); c.fill(); break;
    case 'goggles':
      c.fillStyle = '#6a4024'; c.fillRect(-10.5, -24, 21, 3);
      c.fillStyle = '#7ff0e0'; c.strokeStyle = '#d9a35b'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(-4, -23.5, 3.4, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(4, -23.5, 3.4, 0, TAU); c.fill(); c.stroke(); break;
    case 'crystal': c.fillStyle = '#e6f6ff'; c.beginPath(); c.moveTo(-8, -26); c.lineTo(-4, -33); c.lineTo(0, -27); c.lineTo(4, -35); c.lineTo(8, -26); c.closePath(); c.fill(); c.fillStyle = '#7fd8ff'; c.beginPath(); c.arc(4, -31, 1.8, 0, TAU); c.fill(); break;
    case 'chef': c.fillStyle = '#ffffff'; c.fillRect(-7, -32, 14, 6); c.beginPath(); c.arc(-4, -34, 5, 0, TAU); c.arc(4, -34, 5, 0, TAU); c.arc(0, -37, 5, 0, TAU); c.fill(); c.fillStyle = '#ff5f7a'; c.beginPath(); c.arc(8, -22, 2.4, 0, TAU); c.fill(); break;
    case 'clock': c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(7, -25, 4.5, 0, TAU); c.fill(); c.strokeStyle = '#2a3a6a'; c.lineWidth = 1; c.beginPath(); c.moveTo(7, -25); c.lineTo(7, -28); c.moveTo(7, -25); c.lineTo(9, -25); c.stroke(); break;
    case 'foxears': c.fillStyle = '#ffb37a'; c.beginPath(); c.moveTo(-10, -22); c.lineTo(-8, -34); c.lineTo(-2, -26); c.closePath(); c.moveTo(10, -22); c.lineTo(8, -34); c.lineTo(2, -26); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-8, -24); c.lineTo(-7.5, -30); c.lineTo(-4, -26); c.closePath(); c.moveTo(8, -24); c.lineTo(7.5, -30); c.lineTo(4, -26); c.closePath(); c.fill(); break;
    case 'halo': c.strokeStyle = '#ffe27a'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -32, 9, 3, 0, 0, TAU); c.stroke(); c.fillStyle = '#ffe27a'; starPath(c, -9, -24, 3.5, 1.5); c.fill(); break;
    case 'bigbow':
      c.fillStyle = '#ff5fa0'; c.beginPath(); c.moveTo(0, -28); c.lineTo(-11, -34); c.lineTo(-10, -22); c.closePath(); c.moveTo(0, -28); c.lineTo(11, -34); c.lineTo(10, -22); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -28, 2.6, 0, TAU); c.fill(); break;
    default: if (typeof drawAcc2 === 'function') drawAcc2(c, ch, t, moving);   // Build 15 girls' accessories (girls2.js)
  }
  c.restore();
}

// ---------- Monsters ----------
function drawEnemy(e, t) {
  const c = ctx, r = e.r, fl = e.flash > 0;
  c.save(); c.translate(e.rx ?? e.x, e.ry ?? e.y);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, r * 0.85, r * 0.9, r * 0.3, 0, 0, TAU); c.fill();
  const face = e.face ?? (e.x > P.x ? -1 : 1);
  switch (e.type) {
    case 'slime': {
      const sq = 1 + Math.sin(t * 5 + e.ph) * 0.08;
      c.fillStyle = fl ? '#9d84d6' : '#6a4fa0'; c.beginPath(); c.ellipse(0, 2, r * sq, r * 0.85 / sq, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-r * 0.35, -r * 0.3, r * 0.3, r * 0.18, -0.5, 0, TAU); c.fill();
      eyes(c, r, face, '#fff', '#2a1440'); break;
    }
    case 'bat': {
      const f = Math.sin(t * 18 + e.ph);
      c.fillStyle = fl ? '#6c5a94' : '#3d2d5c';
      c.beginPath(); c.moveTo(-3, -2); c.lineTo(-r * 1.9, -r * 0.4 - f * r * 0.7); c.lineTo(-r * 1.2, r * 0.4); c.closePath();
      c.moveTo(3, -2); c.lineTo(r * 1.9, -r * 0.4 - f * r * 0.7); c.lineTo(r * 1.2, r * 0.4); c.closePath(); c.fill();
      c.beginPath(); c.arc(0, 0, r * 0.75, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(-r * 0.6, -r * 0.4); c.lineTo(-r * 0.4, -r * 1.1); c.lineTo(-r * 0.1, -r * 0.6); c.moveTo(r * 0.6, -r * 0.4); c.lineTo(r * 0.4, -r * 1.1); c.lineTo(r * 0.1, -r * 0.6); c.fill();
      c.fillStyle = '#ff5a7a'; c.beginPath(); c.arc(-r * 0.28 + face, -r * 0.05, r * 0.16, 0, TAU); c.arc(r * 0.28 + face, -r * 0.05, r * 0.16, 0, TAU); c.fill(); break;
    }
    case 'stump': {
      c.fillStyle = fl ? '#9a755c' : '#6d4c3a'; c.beginPath(); c.roundRect(-r * 0.85, -r * 0.7, r * 1.7, r * 1.5, r * 0.35); c.fill();
      c.fillStyle = fl ? '#c4a080' : '#a07a5c'; c.beginPath(); c.ellipse(0, -r * 0.7, r * 0.85, r * 0.3, 0, 0, TAU); c.fill();
      c.strokeStyle = '#6d4c3a'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -r * 0.7, r * 0.45, r * 0.15, 0, 0, TAU); c.stroke();
      c.fillStyle = '#4fa86b'; c.beginPath(); c.ellipse(-r * 0.45, -r * 0.75, r * 0.35, r * 0.18, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffd34f'; c.beginPath(); c.arc(-r * 0.3 + face * 2, -r * 0.05, r * 0.14, 0, TAU); c.arc(r * 0.3 + face * 2, -r * 0.05, r * 0.14, 0, TAU); c.fill();
      c.strokeStyle = '#2a1a12'; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * 0.25, r * 0.35); c.lineTo(r * 0.25, r * 0.35); c.stroke(); break;
    }
    case 'owl': {
      glowAt(c, 0, 0, r * 2.2, '#8a4fd0', 0.5);
      const f = Math.sin(t * 6) * 0.3;
      c.fillStyle = fl ? '#4d3f7a' : '#2b2147';
      c.beginPath(); c.ellipse(-r * 0.95, r * 0.1, r * 0.35, r * 0.7, 0.4 + f, 0, TAU); c.ellipse(r * 0.95, r * 0.1, r * 0.35, r * 0.7, -0.4 - f, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0, 0, r, r * 1.05, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(-r * 0.75, -r * 0.6); c.lineTo(-r * 0.6, -r * 1.35); c.lineTo(-r * 0.25, -r * 0.85); c.moveTo(r * 0.75, -r * 0.6); c.lineTo(r * 0.6, -r * 1.35); c.lineTo(r * 0.25, -r * 0.85); c.fill();
      c.fillStyle = '#4a3a70'; c.beginPath(); c.ellipse(0, r * 0.35, r * 0.6, r * 0.55, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(-r * 0.38, -r * 0.25, r * 0.28, 0, TAU); c.arc(r * 0.38, -r * 0.25, r * 0.28, 0, TAU); c.fill();
      c.fillStyle = '#2a0a30'; c.beginPath(); c.arc(-r * 0.38 + face * 3, -r * 0.25, r * 0.13, 0, TAU); c.arc(r * 0.38 + face * 3, -r * 0.25, r * 0.13, 0, TAU); c.fill();
      c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(-5, -r * 0.05); c.lineTo(5, -r * 0.05); c.lineTo(0, r * 0.15); c.closePath(); c.fill(); break;
    }
    case 'queen': {
      glowAt(c, 0, 0, r * 2.4, '#ff5f9a', 0.5);
      c.fillStyle = fl ? '#7a2a52' : '#4a1230'; c.beginPath(); c.moveTo(-r * 0.3, -r * 0.3); c.lineTo(r * 0.3, -r * 0.3); c.lineTo(r * 0.95, r * 0.9); c.quadraticCurveTo(0, r * 1.15, -r * 0.95, r * 0.9); c.closePath(); c.fill();
      c.fillStyle = '#ff7aa8'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * r * 0.38, r * 0.85, r * 0.12, 0, TAU); c.fill(); }
      c.fillStyle = fl ? '#fff0f5' : '#f3d6e0'; c.beginPath(); c.arc(0, -r * 0.55, r * 0.42, 0, TAU); c.fill();
      c.fillStyle = '#2a0a1a'; c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.5, r * 0.36, 0, Math.PI, 0); c.fill();
      c.fillRect(-r * 0.5, -r * 0.65, r * 0.16, r * 0.7); c.fillRect(r * 0.34, -r * 0.65, r * 0.16, r * 0.7);
      c.fillStyle = '#3f8f4f'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * r * 0.13 - 3, -r * 0.92); c.lineTo(i * r * 0.13, -r * 1.25 + Math.abs(i) * 3); c.lineTo(i * r * 0.13 + 3, -r * 0.92); c.fill(); }
      c.fillStyle = '#ff2f6a'; c.beginPath(); c.arc(-r * 0.15 + face * 2, -r * 0.52, r * 0.07, 0, TAU); c.arc(r * 0.15 + face * 2, -r * 0.52, r * 0.07, 0, TAU); c.fill(); break;
    }
    default: drawMonster(c, e, t, r, face);
  }
  c.restore();
}
function eyes(c, r, face, white, pupil) {
  c.fillStyle = white; c.beginPath(); c.arc(-r * 0.33, -r * 0.1, r * 0.22, 0, TAU); c.arc(r * 0.33, -r * 0.1, r * 0.22, 0, TAU); c.fill();
  c.fillStyle = pupil; c.beginPath(); c.arc(-r * 0.33 + face * 1.5, -r * 0.05, r * 0.11, 0, TAU); c.arc(r * 0.33 + face * 1.5, -r * 0.05, r * 0.11, 0, TAU); c.fill();
  c.strokeStyle = pupil; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-r * 0.55, -r * 0.42); c.lineTo(-r * 0.15, -r * 0.3); c.moveTo(r * 0.55, -r * 0.42); c.lineTo(r * 0.15, -r * 0.3); c.stroke();
}

// ---------- Forest floor ----------
const FLOWER_COLS = ['#ffb3d9', '#bfe3ff', '#fff2a8', '#e6d0ff', '#ffc9a8'];
function drawGround(c, cx, cy, hw, hh) {
  const TS = 200;
  const x0 = Math.floor((cx - hw) / TS), x1 = Math.floor((cx + hw) / TS), y0 = Math.floor((cy - hh) / TS), y1 = Math.floor((cy + hh) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const bx = tx * TS, by = ty * TS, h = (k) => hsh(tx, ty, k), G0 = STAGE.ground, dec = G0.decor;
    if (h(1) < 0.5) glowAt(c, bx + h(2) * TS, by + h(3) * TS, 160, G0.patch, 0.55);
    const tr = terrainAt(tx, ty, STAGE.gimmick); if (tr) drawTerrain(c, tr);
    if (dec !== 'trees') { drawDecor(c, dec, bx, by, h); continue; }
    c.strokeStyle = G0.grass; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 4; i++) {
      const gx = bx + h(10 + i) * TS, gy = by + h(20 + i) * TS;
      c.moveTo(gx - 4, gy); c.lineTo(gx - 7, gy - 8); c.moveTo(gx, gy); c.lineTo(gx, gy - 10); c.moveTo(gx + 4, gy); c.lineTo(gx + 7, gy - 7);
    }
    c.stroke();
    if (h(4) < 0.6) {
      const fx = bx + h(30) * TS, fy = by + h(31) * TS; c.fillStyle = FLOWER_COLS[(h(32) * FLOWER_COLS.length) | 0];
      c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.moveTo(fx + Math.cos(a) * 3.5 + 2.6, fy + Math.sin(a) * 3.5); c.arc(fx + Math.cos(a) * 3.5, fy + Math.sin(a) * 3.5, 2.6, 0, TAU); } c.fill();
      c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(fx, fy, 1.8, 0, TAU); c.fill();
    }
    if (h(5) < 0.22) {
      const mx = bx + h(40) * TS, my = by + h(41) * TS, col = h(42) < 0.5 ? '#ff8fc8' : '#7ff0e0';
      glowAt(c, mx, my - 6, 26, col, 0.45);   // static: the floor is cached
      c.fillStyle = '#f0e6d8'; c.fillRect(mx - 2, my - 6, 4, 7);
      c.fillStyle = col; c.beginPath(); c.ellipse(mx, my - 6, 7, 5, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(mx - 2.5, my - 8, 1.1, 0, TAU); c.arc(mx + 2.5, my - 9, 0.9, 0, TAU); c.fill();
    }
    if (h(6) < 0.25) { c.fillStyle = '#2a4a48'; c.beginPath(); c.ellipse(bx + h(50) * TS, by + h(51) * TS, 9, 6, 0, 0, TAU); c.fill(); }
    if (h(7) < 0.11) {
      const tx2 = bx + 40 + h(60) * (TS - 80), ty2 = by + 40 + h(61) * (TS - 80);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(tx2, ty2 + 18, 34, 10, 0, 0, TAU); c.fill();
      c.fillStyle = '#3a2a26'; c.fillRect(tx2 - 6, ty2 - 6, 12, 26);
      c.fillStyle = '#0f3a2e'; c.beginPath(); c.arc(tx2, ty2 - 22, 32, 0, TAU); c.arc(tx2 - 22, ty2 - 8, 22, 0, TAU); c.arc(tx2 + 22, ty2 - 8, 22, 0, TAU); c.fill();
      c.fillStyle = '#17543f'; c.beginPath(); c.arc(tx2 - 6, ty2 - 30, 20, 0, TAU); c.arc(tx2 + 14, ty2 - 16, 14, 0, TAU); c.fill();
      c.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) glowAt(c, tx2 + (h(62 + i) - 0.5) * 50, ty2 - 30 + (h(65 + i) - 0.5) * 30, 7, '#ffe27a', 0.9);
    }
  }
}

// ---------- Weapon pieces ----------
function drawBook(x, y, evo) {
  const c = ctx, s = evo ? 1.4 : 1;
  glowAt(c, x, y, 26 * s, evo ? '#7a2fd0' : '#b46bff', 0.6);
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(realT * 2) * 0.12);
  c.fillStyle = '#2a1440'; c.beginPath(); c.moveTo(-13, -9); c.lineTo(0, -6); c.lineTo(13, -9); c.lineTo(13, 8); c.lineTo(0, 11); c.lineTo(-13, 8); c.closePath(); c.fill();
  c.fillStyle = '#f3e8ff'; c.beginPath(); c.moveTo(-11, -7); c.lineTo(-1, -4.5); c.lineTo(-1, 8.5); c.lineTo(-11, 6); c.closePath(); c.moveTo(11, -7); c.lineTo(1, -4.5); c.lineTo(1, 8.5); c.lineTo(11, 6); c.closePath(); c.fill();
  c.strokeStyle = '#b46bff'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-9, -3 + i * 3.5); c.lineTo(-3, -1.5 + i * 3.5); c.moveTo(3, -1.5 + i * 3.5); c.lineTo(9, -3 + i * 3.5); } c.stroke();
  c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(0, -8, 2, 0, TAU); c.fill();
  c.restore();
}
function drawGear(x, y, r, a, evo) {
  const c = ctx;
  glowAt(c, x, y, r * 3, evo ? '#7ff0e0' : '#5fc8c0', evo ? 0.8 : 0.5);
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = '#d9a35b'; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.fillRect(-r * 0.22, -r * 1.3, r * 0.44, r * 0.5); }
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.fillStyle = evo ? '#e8fffb' : '#7ff0e0'; c.beginPath(); c.arc(0, 0, r * 0.45, 0, TAU); c.fill();
  c.restore();
}
function drawBriar(x, y, R, spin) {
  const c = ctx;
  glowAt(c, x, y, R * 1.15, '#3fa86b', 0.35);
  c.save(); c.translate(x, y); c.rotate(spin);
  c.strokeStyle = '#2f7a48'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
  c.strokeStyle = '#5fbf6a'; c.lineWidth = 3; c.beginPath();
  for (let i = 0; i <= 64; i++) { const a = i * TAU / 64, d = R + Math.sin(i * 1.7) * 6; i ? c.lineTo(Math.cos(a) * d, Math.sin(a) * d) : c.moveTo(Math.cos(a) * d, Math.sin(a) * d); } c.stroke();
  c.fillStyle = '#9be08a';
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; c.save(); c.rotate(a); c.beginPath(); c.moveTo(R - 4, -3); c.lineTo(R + 12, 0); c.lineTo(R - 4, 3); c.fill(); c.restore(); }
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + 0.2, fx = Math.cos(a) * R, fy = Math.sin(a) * R;
    c.fillStyle = '#ffb3d9'; c.beginPath(); for (let k = 0; k < 5; k++) { const b = k * TAU / 5 + spin * 2; c.moveTo(fx + Math.cos(b) * 5 + 4, fy + Math.sin(b) * 5); c.arc(fx + Math.cos(b) * 5, fy + Math.sin(b) * 5, 4, 0, TAU); } c.fill();
    c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(fx, fy, 2.5, 0, TAU); c.fill();
  }
  c.restore();
}
function drawDome(x, y, R) {
  const c = ctx;
  const g = c.createRadialGradient(x - R * 0.3, y - R * 0.4, R * 0.1, x, y, R);
  g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(0.7, 'rgba(160,215,255,.10)'); g.addColorStop(1, 'rgba(190,230,255,.35)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(230,245,255,.65)'; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R * 0.82, -2.4, -1.6); c.stroke();
  for (let i = 0; i < 6; i++) { const a = realT * 0.8 + i * TAU / 6; glowAt(c, x + Math.cos(a) * R, y + Math.sin(a) * R, 9, '#e8f6ff', 0.9); }
}
function drawRibbon(x, y, cx, cy, R, a, evo, i, ri) {
  const c = ctx, col = evo ? `hsl(${(i * 50 + ri * 25 + realT * 120) % 360},95%,72%)` : '#ff8fc8';
  c.strokeStyle = col; c.lineCap = 'round';
  c.globalAlpha = 0.35; c.lineWidth = 10 * P.area; c.beginPath(); c.arc(cx, cy, R, a - (ri ? -0.7 : 0.7), a, !!ri); c.stroke();
  c.globalAlpha = 1; c.lineWidth = 5 * P.area; c.beginPath(); c.arc(cx, cy, R, a - (ri ? -0.35 : 0.35), a, !!ri); c.stroke();
  c.fillStyle = col; c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, -6); c.lineTo(-7, 6); c.closePath(); c.moveTo(0, 0); c.lineTo(7, -6); c.lineTo(7, 6); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 2.2, 0, TAU); c.fill(); c.restore();
}

// ---------- Stage decor and terrain (part of the cached floor) ----------
function drawDecor(c, dec, bx, by, h) {
  const x1 = bx + h(30) * 200, y1 = by + h(31) * 200, x2 = bx + h(40) * 200, y2 = by + h(41) * 200;
  if (dec === 'crystals') {
    for (let i = 0; i < 3; i++) { const x = bx + h(10 + i) * 200, y = by + h(20 + i) * 200; c.fillStyle = i % 2 ? '#3a4a8a' : '#4a5aa0'; c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 3, y); c.lineTo(x, y + 2); c.lineTo(x - 3, y); c.fill(); }
    if (h(4) < 0.5) { glowAt(c, x1, y1 - 6, 18, h(5) < 0.5 ? '#9fd4ff' : '#c79bff', 0.5); c.fillStyle = h(5) < 0.5 ? '#9fd4ff' : '#c79bff'; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x1 + k * 5 - 3, y1); c.lineTo(x1 + k * 5, y1 - 12 + Math.abs(k) * 4); c.lineTo(x1 + k * 5 + 3, y1); c.fill(); } }
    if (h(6) < 0.25) { c.fillStyle = '#242a50'; c.beginPath(); c.ellipse(x2, y2, 12, 7, 0, 0, TAU); c.fill(); }
  } else if (dec === 'candy') {
    const cols = ['#ff9ad5', '#9ff3e0', '#fff2a8', '#c9a6ff'];
    for (let i = 0; i < 5; i++) { c.fillStyle = cols[i % 4]; c.save(); c.translate(bx + h(10 + i) * 200, by + h(20 + i) * 200); c.rotate(h(50 + i) * TAU); c.fillRect(-4, -1.2, 8, 2.4); c.restore(); }
    if (h(4) < 0.22) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x1, y1 + 2, 14, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#fff4f0'; c.fillRect(x1 - 2, y1 - 26, 4, 28);
      c.fillStyle = cols[(h(5) * 4) | 0]; c.beginPath(); c.arc(x1, y1 - 32, 14, 0, TAU); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(x1, y1 - 32, 8, 0.5, 4.5); c.stroke(); }
    if (h(6) < 0.3) { c.fillStyle = '#ffd6ec'; c.beginPath(); c.arc(x2, y2, 9, 0, TAU); c.arc(x2 + 9, y2 + 2, 7, 0, TAU); c.arc(x2 - 9, y2 + 2, 7, 0, TAU); c.fill(); }
  } else if (dec === 'gears') {
    c.fillStyle = '#3a3242'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(bx + 20 + i * 52, by + 20, 2.5, 0, TAU); c.fill(); }
    if (h(4) < 0.35) { const r = 12 + h(5) * 14; c.fillStyle = '#5a4a3a'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.save(); c.translate(x1, y1); c.rotate(a); c.fillRect(-3, -r - 5, 6, 7); c.restore(); }
      c.beginPath(); c.arc(x1, y1, r, 0, TAU); c.fill(); c.fillStyle = STAGE.ground.base; c.beginPath(); c.arc(x1, y1, r * 0.4, 0, TAU); c.fill(); }
    if (h(6) < 0.25) { c.strokeStyle = '#4a4052'; c.lineWidth = 3; c.beginPath(); c.moveTo(x2 - 30, y2); c.lineTo(x2 + 30, y2); c.stroke(); }
  } else if (dec === 'shrine') {
    if (h(3) < 0.5) { c.fillStyle = '#262c58'; c.fillRect(bx + 60, by + h(8) * 160, 60, 26); c.strokeStyle = '#1d2244'; c.lineWidth = 2; c.strokeRect(bx + 60, by + h(8) * 160, 60, 26); }
    for (let i = 0; i < 4; i++) { c.fillStyle = '#ffb3d9'; c.beginPath(); c.ellipse(bx + h(10 + i) * 200, by + h(20 + i) * 200, 3, 1.6, h(30 + i) * 3, 0, TAU); c.fill(); }
    if (h(4) < 0.16) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x1, y1 + 4, 14, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#8a8aa0'; c.fillRect(x1 - 4, y1 - 18, 8, 22); c.fillRect(x1 - 11, y1 - 30, 22, 12); c.fillRect(x1 - 13, y1 - 34, 26, 5);
      glowAt(c, x1, y1 - 24, 18, '#ffd27a', 0.8); }
  } else drawDecor2(c, dec, bx, by, h);   // Build 15 stages (stages2.js)
}
function drawTerrain(c, t) {
  if (t.k === 'crystal') {
    glowAt(c, t.x, t.y, t.r * 2.2, '#7fb8ff', 0.45);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(t.x, t.y + t.r * 0.6, t.r, t.r * 0.35, 0, 0, TAU); c.fill();
    const cols = ['#bfe3ff', '#9fd4ff', '#e6d0ff'];
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.42, L = t.r * (k === 2 ? 1.6 : 1.1); c.fillStyle = cols[k % 3];
      c.beginPath(); c.moveTo(t.x + Math.cos(a + 1.57) * 6, t.y + Math.sin(a + 1.57) * 6); c.lineTo(t.x + Math.cos(a) * L, t.y + Math.sin(a) * L); c.lineTo(t.x - Math.cos(a + 1.57) * 6, t.y - Math.sin(a + 1.57) * 6); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.stroke();
  } else if (t.k === 'sticky') {
    c.fillStyle = 'rgba(255,120,190,.35)'; c.beginPath(); c.ellipse(t.x, t.y, t.r, t.r * 0.75, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(t.x - t.r * 0.3, t.y - t.r * 0.25, t.r * 0.25, t.r * 0.1, -0.3, 0, TAU); c.fill();
  } else if (t.k === 'belt') {
    c.fillStyle = '#3a3a44'; c.fillRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
    c.strokeStyle = '#e0b050'; c.lineWidth = 2; c.strokeRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
    c.strokeStyle = '#ffd27a'; c.lineWidth = 3; c.beginPath();
    for (let i = -2; i <= 2; i++) { const cx = t.x + t.dx * i * 26 + (t.dy ? 0 : 0), cy = t.y + t.dy * i * 10, px = -t.dy, py = t.dx;
      c.moveTo(cx - t.dx * 6 + px * 8, cy - t.dy * 6 + py * 8); c.lineTo(cx + t.dx * 4, cy + t.dy * 4); c.lineTo(cx - t.dx * 6 - px * 8, cy - t.dy * 6 - py * 8); }
    c.stroke();
  } else drawTerrain2(c, t);   // Build 15 stages (stages2.js)
}
function drawChest(c, x, y) {
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + 12, 16, 5, 0, 0, TAU); c.fill();
  c.fillStyle = '#c0457f'; c.beginPath(); c.roundRect(x - 14, y - 6, 28, 18, 4); c.fill();
  c.fillStyle = '#ff7ab8'; c.beginPath(); c.roundRect(x - 15, y - 14, 30, 10, 5); c.fill();
  c.fillStyle = '#ffe27a'; c.fillRect(x - 2.5, y - 14, 5, 26); c.beginPath(); c.arc(x, y - 3, 4, 0, TAU); c.fill();
}
// ---------- New monsters and generic bosses ----------
function drawMonster(c, e, t, r, face) {
  const col = e.pc;
  const pf = e.puff > 0 ? 1 + e.puff * 0.6 : 1;   // a little squash when it shoots
  switch (e.type) {
    case 'spore': {   // Puffcap: a pink spotted mushroom that puffs rings of spores
      c.fillStyle = '#f3e6d8'; c.beginPath(); c.roundRect(-r * 0.45, -r * 0.1, r * 0.9, r * 0.95, r * 0.3); c.fill();
      c.save(); c.scale(pf, 1 / pf); c.fillStyle = col; c.beginPath(); c.ellipse(0, -r * 0.2, r * 1.05, r * 0.75, 0, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = '#fff4fa'; for (const [x, y, q] of [[-0.5, -0.55, 0.18], [0.15, -0.75, 0.15], [0.6, -0.4, 0.14]]) { c.beginPath(); c.arc(x * r, y * r, q * r, 0, TAU); c.fill(); } c.restore();
      c.fillStyle = '#3a1a2a'; c.beginPath(); c.arc(-r * 0.2 + face, r * 0.3, 1.8, 0, TAU); c.arc(r * 0.2 + face, r * 0.3, 1.8, 0, TAU); c.fill();
      c.fillStyle = '#ff8fb8'; c.beginPath(); c.arc(-r * 0.36, r * 0.48, 1.6, 0, TAU); c.arc(r * 0.36, r * 0.48, 1.6, 0, TAU); c.fill(); break; }
    case 'cupcake': {   // Cupcake Popper: frosting swirl with a cherry that fires sprinkles
      c.fillStyle = '#d9a066'; c.beginPath(); c.moveTo(-r * 0.8, -r * 0.05); c.lineTo(r * 0.8, -r * 0.05); c.lineTo(r * 0.6, r * 0.85); c.lineTo(-r * 0.6, r * 0.85); c.closePath(); c.fill();
      c.strokeStyle = '#b07a44'; c.lineWidth = 1.2; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * r * 0.28, 0); c.lineTo(i * r * 0.22, r * 0.8); } c.stroke();
      c.save(); c.scale(1 / pf, pf); c.fillStyle = col; c.beginPath(); c.arc(-r * 0.4, -r * 0.2, r * 0.45, 0, TAU); c.arc(r * 0.4, -r * 0.2, r * 0.45, 0, TAU); c.arc(0, -r * 0.55, r * 0.55, 0, TAU); c.fill();
      c.fillStyle = '#ff3f6a'; c.beginPath(); c.arc(0, -r * 1.1, r * 0.22, 0, TAU); c.fill(); c.restore();
      for (let i = 0; i < 5; i++) { c.fillStyle = ['#9ff3e0', '#fff2a8', '#c9a6ff'][i % 3]; c.fillRect(-r * 0.6 + i * r * 0.3, -r * 0.45 + (i % 2) * 4, 3, 1.5); }
      c.fillStyle = '#3a2244'; c.beginPath(); c.arc(-r * 0.25 + face, r * 0.3, 1.8, 0, TAU); c.arc(r * 0.25 + face, r * 0.3, 1.8, 0, TAU); c.fill(); break; }
    case 'cuckoo': {   // Cuckoo Gunner: a wind-up clock bird with a little brass beak
      const f = Math.sin(t * 14 + e.ph);
      c.fillStyle = '#5a6a7a'; c.beginPath(); c.ellipse(-r * 0.8, -r * 0.1, r * 0.6, r * (0.3 + 0.2 * f), -0.5, 0, TAU); c.ellipse(r * 0.8, -r * 0.1, r * 0.6, r * (0.3 + 0.2 * f), 0.5, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.fill();
      c.fillStyle = '#fff4e0'; c.beginPath(); c.arc(0, r * 0.15, r * 0.45, 0, TAU); c.fill();
      c.strokeStyle = '#3a2a1a'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, r * 0.15); c.lineTo(0, -r * 0.1); c.moveTo(0, r * 0.15); c.lineTo(r * 0.2, r * 0.15); c.stroke();
      c.fillStyle = '#d9a35b'; c.beginPath(); c.moveTo(face * r * 0.7, -r * 0.35); c.lineTo(face * r * (1.1 + 0.2 * (pf - 1)), -r * 0.25); c.lineTo(face * r * 0.7, -r * 0.15); c.fill();
      c.fillStyle = '#1a2a3a'; c.beginPath(); c.arc(face * r * 0.35, -r * 0.4, 2, 0, TAU); c.fill();
      c.strokeStyle = '#d9a35b'; c.lineWidth = 2; c.beginPath(); c.arc(0, -r * 1.05, r * 0.22, 0, TAU); c.stroke(); break; }
    case 'crab': c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r, r * 0.75, 0, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 3; c.beginPath();
      for (const sd of [-1, 1]) { c.moveTo(sd * r * 0.8, 0); c.lineTo(sd * r * 1.4, -r * 0.5 + Math.sin(t * 8 + e.ph) * 3); } c.stroke();
      c.fillStyle = '#e6f6ff'; c.beginPath(); c.moveTo(-4, -r * 0.6); c.lineTo(0, -r * 1.3); c.lineTo(4, -r * 0.6); c.fill(); eyes(c, r, face, '#fff', '#1a1c3a'); break;
    case 'wisp': glowAt(c, 0, 0, r * 2.2, '#9fd4ff', 0.6); c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * 0.8, Math.PI, 0); c.quadraticCurveTo(r * 0.6, r * 1.2, 0, r * 0.9 + Math.sin(t * 6 + e.ph) * 3); c.quadraticCurveTo(-r * 0.6, r * 1.2, -r * 0.8, 0); c.fill();
      c.fillStyle = '#2a3570'; c.beginPath(); c.arc(-r * 0.3 + face, -r * 0.1, 2.2, 0, TAU); c.arc(r * 0.3 + face, -r * 0.1, 2.2, 0, TAU); c.fill(); break;
    case 'golem': c.fillStyle = col; c.beginPath(); c.moveTo(-r, r * 0.6); c.lineTo(-r * 0.8, -r * 0.6); c.lineTo(0, -r); c.lineTo(r * 0.8, -r * 0.6); c.lineTo(r, r * 0.6); c.closePath(); c.fill();
      c.fillStyle = '#e6d0ff'; c.beginPath(); c.moveTo(-r * 0.3, -r * 0.2); c.lineTo(0, -r * 0.75); c.lineTo(r * 0.3, -r * 0.2); c.fill(); c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(-r * 0.3 + face * 2, r * 0.05, 2.6, 0, TAU); c.arc(r * 0.3 + face * 2, r * 0.05, 2.6, 0, TAU); c.fill(); break;
    case 'hopper': { const sq = (T + e.ph) % 1.2 < 0.3 ? 0.8 : 1.08; c.fillStyle = col; c.beginPath(); c.moveTo(-r * sq, r * 0.7); c.quadraticCurveTo(-r * sq, -r / sq, 0, -r / sq); c.quadraticCurveTo(r * sq, -r / sq, r * sq, r * 0.7); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-r * 0.5 + i * r * 0.33, -r * 0.4 + (i % 2) * 5, 1.5, 0, TAU); c.fill(); } eyes(c, r, face, '#fff', '#3a2244'); break; }
    case 'sour': c.fillStyle = col; c.beginPath(); c.arc(-r * 0.5, 0, r * 0.6, 0, TAU); c.arc(r * 0.5, 0, r * 0.6, 0, TAU); c.arc(0, -r * 0.35, r * 0.7, 0, TAU); c.fill();
      c.fillStyle = '#3a5a22'; c.beginPath(); c.arc(-r * 0.3 + face, -r * 0.2, 2.2, 0, TAU); c.arc(r * 0.3 + face, -r * 0.2, 2.2, 0, TAU); c.fill(); c.strokeStyle = '#3a5a22'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, r * 0.25, 4, Math.PI + 0.3, -0.3); c.stroke(); break;
    case 'knight': c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = '#6a3a1a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(Math.cos(i * 2.4) * r * 0.55, Math.sin(i * 2.4) * r * 0.55, 2.5, 0, TAU); c.fill(); }
      c.fillStyle = '#c0c0d0'; c.beginPath(); c.roundRect(face * r * 0.6 - 5, -r * 0.6, 10, r * 1.2, 4); c.fill(); eyes(c, r * 0.8, face, '#fff', '#3a2010'); break;
    case 'mouse': c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r, r * 0.7, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(-r * 0.5, -r * 0.6, r * 0.4, 0, TAU); c.arc(r * 0.5, -r * 0.6, r * 0.4, 0, TAU); c.fill();
      c.strokeStyle = '#d9a35b'; c.lineWidth = 2; c.beginPath(); c.moveTo(-face * r, 0); c.lineTo(-face * r * 1.5, -r * 0.4); c.stroke(); c.fillStyle = '#2a2232'; c.beginPath(); c.arc(face * r * 0.4, -r * 0.1, 1.6, 0, TAU); c.fill(); break;
    case 'sentry': c.fillStyle = '#5a4a3a'; c.beginPath(); c.arc(0, r * 0.3, r, Math.PI, 0); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, -r * 0.1, r * 0.6, 0, TAU); c.fill();
      c.fillStyle = '#ff5a5a'; c.beginPath(); c.arc(0, -r * 0.1, r * 0.25, 0, TAU); c.fill(); break;
    case 'moth': { const f = Math.sin(t * 16 + e.ph); c.fillStyle = col; c.beginPath(); c.ellipse(-r * 0.8, -2, r * 0.8, r * (0.5 + 0.2 * f), -0.4, 0, TAU); c.ellipse(r * 0.8, -2, r * 0.8, r * (0.5 + 0.2 * f), 0.4, 0, TAU); c.fill();
      c.fillStyle = '#5a4a3a'; c.beginPath(); c.ellipse(0, 0, r * 0.35, r * 0.8, 0, 0, TAU); c.fill(); c.fillStyle = '#7ff0e0'; c.beginPath(); c.arc(-3, -r * 0.4, 2, 0, TAU); c.arc(3, -r * 0.4, 2, 0, TAU); c.fill(); break; }
    case 'fox': c.fillStyle = '#2a1a3a'; c.beginPath(); c.ellipse(0, 2, r, r * 0.75, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-r * 0.7, -r * 0.3); c.lineTo(-r * 0.5, -r * 1.2); c.lineTo(-r * 0.1, -r * 0.5); c.moveTo(r * 0.7, -r * 0.3); c.lineTo(r * 0.5, -r * 1.2); c.lineTo(r * 0.1, -r * 0.5); c.fill();
      glowAt(c, -face * r, r * 0.3, r, col, 0.7); c.fillStyle = col; c.beginPath(); c.arc(-r * 0.35 + face * 1.5, -r * 0.05, 2.2, 0, TAU); c.arc(r * 0.35 + face * 1.5, -r * 0.05, 2.2, 0, TAU); c.fill(); break;
    case 'lantern': glowAt(c, 0, 0, r * 2, '#ffd27a', 0.6); c.fillStyle = '#ffeec8'; c.beginPath(); c.ellipse(0, 0, r * 0.8, r, 0, 0, TAU); c.fill(); c.strokeStyle = '#c0457f'; c.lineWidth = 1.5;
      c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(-r * 0.8, i * r * 0.4); c.lineTo(r * 0.8, i * r * 0.4); } c.stroke(); c.fillStyle = '#3a1a2a'; c.beginPath(); c.arc(-r * 0.25, -r * 0.2, 2, 0, TAU); c.arc(r * 0.25, -r * 0.2, 2, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0, r * 0.25, 3, 4, 0, 0, TAU); c.fill(); break;
    case 'guardian': c.fillStyle = col; c.beginPath(); c.roundRect(-r * 0.8, -r * 0.6, r * 1.6, r * 1.4, r * 0.3); c.fill(); c.beginPath(); c.arc(0, -r * 0.6, r * 0.6, Math.PI, 0); c.fill();
      c.fillStyle = '#6a6a7a'; c.beginPath(); c.arc(-r * 0.25, -r * 0.55, r * 0.15, 0, TAU); c.arc(r * 0.25, -r * 0.55, r * 0.15, 0, TAU); c.fill(); c.fillStyle = '#4fbf6a'; c.beginPath(); c.ellipse(r * 0.4, -r * 0.9, r * 0.3, r * 0.12, 0, 0, TAU); c.fill(); break;
    default: if (!drawMonster2(c, e, t, r, face)) drawBossGeneric(c, e, t, r, face);   // Build 15 foes (stages2.js)
  }
}
function drawBossGeneric(c, e, t, r, face) {
  const col = e.pc;
  const L = ETYPES[e.type].look || {}, bob = L.body ? Math.sin(t * 3 + e.ph) * 0.03 : 0;
  glowAt(c, 0, 0, r * 2.3, col, e.enraged ? 0.8 : 0.45);
  if (L.acc && /wings|fins|mane|whips|veil/.test(L.acc)) drawBossLook(c, e, t, r, face);   // behind the body
  c.fillStyle = col; c.beginPath();
  if (L.body === 'tall') c.ellipse(0, 0, r * 0.82, r * (1.08 + bob), 0, 0, TAU);
  else if (L.body === 'wide') c.ellipse(0, r * 0.08, r * 1.15, r * (0.8 + bob), 0, 0, TAU);
  else if (L.body === 'cloud') { c.arc(-r * 0.5, r * 0.1, r * 0.55, 0, TAU); c.arc(r * 0.5, r * 0.1, r * 0.55, 0, TAU); c.arc(0, -r * 0.2, r * 0.7, 0, TAU); }
  else c.ellipse(0, 0, r, r * (0.95 + bob), 0, 0, TAU);
  c.fill();
  if (L.c2 && L.body !== 'cloud') { c.fillStyle = L.c2; c.globalAlpha = 0.35; c.beginPath(); c.ellipse(0, r * 0.38, r * 0.55, r * 0.38, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }   // a soft tummy patch
  else { c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, r * 0.35, r * 0.7, r * 0.45, 0, 0, TAU); c.fill(); }
  if (L.acc && !(/wings|fins|mane|whips|veil/.test(L.acc))) drawBossLook(c, e, t, r, face);
  if (L.acc === 'mask') return;   // the mask has its own eyes
  if (L.eyes === 'sleepy') { c.strokeStyle = e.enraged ? '#ff2f4a' : '#2a1440'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(-r * 0.32, -r * 0.22, r * 0.13, 0.2, Math.PI - 0.2); c.moveTo(r * 0.45, -r * 0.2); c.arc(r * 0.32, -r * 0.22, r * 0.13, 0.2, Math.PI - 0.2); c.stroke(); blush(c, r); return; }
  if (L.eyes === 'one') { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -r * 0.15, r * 0.24, 0, TAU); c.fill(); c.fillStyle = e.enraged ? '#ff2f4a' : '#2a1440'; c.beginPath(); c.arc(face * 4, -r * 0.13, r * 0.12, 0, TAU); c.fill(); blush(c, r); return; }
  switch (e.type) {
    case 'mole': c.fillStyle = '#e6f6ff'; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * r * 0.25 - 6, -r * 0.7); c.lineTo(k * r * 0.25, -r * 1.25 + Math.abs(k) * 8); c.lineTo(k * r * 0.25 + 6, -r * 0.7); c.fill(); }
      c.fillStyle = '#ff9ad5'; c.beginPath(); c.arc(face * 6, r * 0.05, 7, 0, TAU); c.fill(); break;
    case 'empress': c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-r * 0.5, -r * 0.75); c.lineTo(-r * 0.3, -r * 1.25); c.lineTo(0, -r * 0.85); c.lineTo(r * 0.3, -r * 1.25); c.lineTo(r * 0.5, -r * 0.75); c.fill();
      c.fillStyle = '#9fd4ff'; c.beginPath(); c.arc(0, -r * 1.0, 5, 0, TAU); c.fill(); break;
    case 'ogre': c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-r * 0.6, -r * 0.8, r * 0.25, 0, TAU); c.arc(r * 0.6, -r * 0.8, r * 0.25, 0, TAU); c.fill(); break;
    case 'baron': c.fillStyle = '#2a1410'; c.fillRect(-r * 0.45, -r * 1.45, r * 0.9, r * 0.6); c.fillRect(-r * 0.7, -r * 0.9, r * 1.4, r * 0.15);
      c.strokeStyle = '#ffe27a'; c.lineWidth = 2; c.beginPath(); c.arc(r * 0.35, -r * 0.15, 8, 0, TAU); c.stroke(); break;
    case 'clockboss': c.fillStyle = '#fff4e0'; c.beginPath(); c.arc(0, -r * 0.15, r * 0.55, 0, TAU); c.fill(); c.strokeStyle = '#3a2a1a'; c.lineWidth = 3; c.beginPath();
      c.moveTo(0, -r * 0.15); c.lineTo(Math.cos(t) * r * 0.4, -r * 0.15 + Math.sin(t) * r * 0.4); c.moveTo(0, -r * 0.15); c.lineTo(Math.cos(t / 12) * r * 0.25, -r * 0.15 + Math.sin(t / 12) * r * 0.25); c.stroke(); break;
    case 'machinist': c.save(); c.rotate(t * 0.8); c.fillStyle = '#d9a35b'; for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); c.fillRect(-5, -r * 1.25, 10, r * 0.3); } c.restore();
      c.fillStyle = '#ff5a5a'; c.beginPath(); c.arc(-r * 0.3, -r * 0.2, 6, 0, TAU); c.arc(r * 0.3, -r * 0.2, 6, 0, TAU); c.fill(); break;
    case 'foxes': c.fillStyle = col; c.beginPath(); c.moveTo(-r * 0.7, -r * 0.4); c.lineTo(-r * 0.5, -r * 1.3); c.lineTo(-r * 0.1, -r * 0.6); c.moveTo(r * 0.7, -r * 0.4); c.lineTo(r * 0.5, -r * 1.3); c.lineTo(r * 0.1, -r * 0.6); c.fill();
      c.fillStyle = '#fff2c8'; c.beginPath(); c.arc(0, -r * 0.55, 6, 0, TAU); c.fill(); break;
    case 'witch': c.fillStyle = '#2a1440'; c.beginPath(); c.moveTo(-r * 0.9, -r * 0.6); c.lineTo(r * 0.9, -r * 0.6); c.lineTo(r * 0.1, -r * 1.7); c.closePath(); c.fill();
      c.fillStyle = '#fff2c8'; c.beginPath(); c.arc(r * 0.25, -r * 0.95, 7, 0, TAU); c.fill(); c.fillStyle = '#2a1440'; c.beginPath(); c.arc(r * 0.3 + 3, -r * 0.97, 6, 0, TAU); c.fill(); break;
  }
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-r * 0.32, -r * 0.2, r * 0.16, 0, TAU); c.arc(r * 0.32, -r * 0.2, r * 0.16, 0, TAU); c.fill();
  c.fillStyle = e.enraged ? '#ff2f4a' : '#2a1440'; c.beginPath(); c.arc(-r * 0.32 + face * 3, -r * 0.18, r * 0.08, 0, TAU); c.arc(r * 0.32 + face * 3, -r * 0.18, r * 0.08, 0, TAU); c.fill();
  if (L.eyes === 'star') { c.fillStyle = '#ffffff'; starPath(c, -r * 0.32 + face * 3 - 2, -r * 0.24, 3, 1.3); c.fill(); starPath(c, r * 0.32 + face * 3 - 2, -r * 0.24, 3, 1.3); c.fill(); }
  if (L.body) blush(c, r);
}
function blush(c, r) { c.fillStyle = 'rgba(255,122,168,.45)'; c.beginPath(); c.ellipse(-r * 0.5, r * 0.05, r * 0.12, r * 0.07, 0, 0, TAU); c.ellipse(r * 0.5, r * 0.05, r * 0.12, r * 0.07, 0, 0, TAU); c.fill(); }
