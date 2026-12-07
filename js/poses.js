// Signature reveal poses for the full-character summon. Each girl is drawn with drawGirl plus her own props,
// in girl units (the body spans about y -37 to 14). theme = her reveal colours.
const POSE_THEME = {
  stella: ['#1b2466', '#3b4cc0', '#ffe27a'], ivy: ['#123a26', '#3fa86b', '#ffb3d9'], noctia: ['#1a0f2a', '#3a1f4f', '#c79bff'],
  tinka: ['#14302f', '#2f8f8f', '#ffb347'], momo: ['#4a2340', '#ff8fc8', '#ffcf4a'], gemma: ['#1a1c3a', '#5a7ad8', '#9ff3ff'],
  coco: ['#3a2244', '#ff9ad5', '#ffffff'], ada: ['#141a33', '#2a3a6a', '#ffd27a'], yuzu: ['#3a1a14', '#c03030', '#ff9f5a'], lumi: ['#2a1f3a', '#c79bff', '#ffe27a'],
  // Build 15 girls
  lulu: ['#2a2244', '#9fe8d8', '#ffb3d9'], mimi: ['#3a1430', '#ff4f8a', '#ffffff'], marina: ['#0f2a40', '#3a8fc0', '#bfe6ff'],
  hana: ['#3a1424', '#c84a6a', '#ffc0dd'], noelle: ['#2a1018', '#b8283a', '#ffe27a'], iris: ['#18183a', '#6a5ac8', '#e6d0ff'],
  opal: ['#241a30', '#8a5ad0', '#ffcf4a'], wren: ['#14243a', '#9fd4ff', '#ffffff'], quinn: ['#10302a', '#2f6a7a', '#9ff3ff'],
  pippa: ['#2a1430', '#ff5f7a', '#7ae0c8'], nimbus: ['#1a2040', '#b8c4ff', '#ffffff'], sunny: ['#302030', '#7fd8ff', '#ff9ad5'],
  rivet: ['#1a1e2a', '#3a6ac0', '#ffb347'], kiki: ['#221a28', '#4a3a5a', '#d9a35b'], bo: ['#2a1420', '#ff5f5f', '#ffe27a'],
  shiori: ['#10202a', '#2f5f6a', '#e8f6f0'], akari: ['#141a34', '#2a3a7a', '#ffd27a'], kagura: ['#10102a', '#2a2a5a', '#fff2c8'],
};
function gearPath(c, x, y, r, a, teeth = 8) {
  c.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const ang = a + i * Math.PI / teeth, rr = i % 2 ? r * 0.78 : r; c.lineTo(x + Math.cos(ang - 0.18) * rr, y + Math.sin(ang - 0.18) * rr); c.lineTo(x + Math.cos(ang + 0.18) * rr, y + Math.sin(ang + 0.18) * rr); }
  c.closePath();
}
function flowerAt(c, x, y, r, col) { c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.55, r * 0.35, a, 0, TAU); c.fill(); } c.fillStyle = '#fff2a8'; c.beginPath(); c.arc(x, y, r * 0.3, 0, TAU); c.fill(); }

// Draws the pose centred at (x, y) with scale s. t = seconds, for idle motion.
function drawPose(c, ch, t, x, y, s) {
  const th = POSE_THEME[ch.id] || ['#222', ch.dress, ch.trim];
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  const girl = (dx = 0, dy = 0) => drawGirl(c, dx, dy, 1, ch, t, 1, false);
  switch (ch.id) {
    case 'stella': {   // mid-leap, bow drawn upward, a huge starlight arrow forming
      const lift = -8 - Math.sin(t * 2) * 2; c.translate(0, lift); c.rotate(-0.12);
      const k = Math.min(1, t / 1.2);
      c.strokeStyle = '#fff3b0'; c.lineWidth = 3; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(-4, 4); c.lineTo(-4 + 22 * k, 4 - 78 * k); c.stroke(); c.globalAlpha = 1;
      glowAt(c, -4 + 22 * k, 4 - 78 * k, 16, '#ffe27a', 0.9); c.fillStyle = '#ffffff'; starPath(c, -4 + 22 * k, 4 - 78 * k, 7, 3); c.fill();
      girl();
      c.strokeStyle = '#ffd76a'; c.lineWidth = 2.6; c.beginPath(); c.arc(9, -10, 17, -2.3, 0.75); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(9 + Math.cos(-2.3) * 17, -10 + Math.sin(-2.3) * 17); c.lineTo(-2, 2); c.lineTo(9 + Math.cos(0.75) * 17, -10 + Math.sin(0.75) * 17); c.stroke();
      for (let i = 0; i < 7; i++) { const a = t * 0.8 + i * TAU / 7; c.fillStyle = '#ffe27a'; starPath(c, Math.cos(a) * 30, -12 + Math.sin(a) * 22, 2.4, 1); c.fill(); }
      break; }
    case 'ivy': {   // vines spiralling up around her, blooming
      for (let k = 0; k < 5; k++) {
        c.strokeStyle = k % 2 ? '#3fa86b' : '#5fc07a'; c.lineWidth = 2.4; c.beginPath();
        for (let u = 0; u <= 1.001; u += 0.05) { const a = k * TAU / 5 + u * 4.2 + t * 0.6, r = 10 + u * 26; c.lineTo(Math.cos(a) * r, 12 - u * 50 + Math.sin(a) * r * 0.35); }
        c.stroke();
        const a = k * TAU / 5 + 4.2 + t * 0.6, bl = 0.6 + 0.4 * Math.sin(t * 2 + k);
        flowerAt(c, Math.cos(a) * 36, -38 + Math.sin(a) * 12, 4.5 * bl, k % 2 ? '#ffb3d9' : '#ff8fc8');
      }
      girl();
      for (let i = 0; i < 6; i++) { const a = t * 1.2 + i; c.fillStyle = '#9be08a'; c.beginPath(); c.ellipse(Math.cos(a) * 24, -6 + Math.sin(a * 1.3) * 18, 2.2, 1.2, a, 0, TAU); c.fill(); }
      break; }
    case 'noctia': {   // floating cross-legged, open grimoire, fluttering pages
      c.translate(0, -6 + Math.sin(t * 2) * 2);
      glowAt(c, 0, -6, 40, '#7a2fd0', 0.5);
      girl();
      c.fillStyle = ch.dress; c.beginPath(); c.ellipse(0, 10, 13, 4.5, 0, 0, TAU); c.fill();
      c.fillStyle = ch.shoe; c.beginPath(); c.ellipse(-11, 10, 3.5, 2, 0.3, 0, TAU); c.ellipse(11, 10, 3.5, 2, -0.3, 0, TAU); c.fill();
      c.fillStyle = '#3a1f4f'; c.beginPath(); c.moveTo(-11, 4); c.lineTo(0, 6); c.lineTo(11, 4); c.lineTo(11, -4); c.lineTo(0, -2); c.lineTo(-11, -4); c.fill();
      c.fillStyle = '#fff4e0'; c.beginPath(); c.moveTo(-10, 3); c.lineTo(-0.5, 5); c.lineTo(-0.5, -2.5); c.lineTo(-10, -4); c.fill(); c.beginPath(); c.moveTo(10, 3); c.lineTo(0.5, 5); c.lineTo(0.5, -2.5); c.lineTo(10, -4); c.fill();
      glowAt(c, 0, 0, 12, '#d9a6ff', 0.8);
      for (let i = 0; i < 7; i++) { const a = t * 0.9 + i * TAU / 7, px = Math.cos(a) * 28, py = -14 + Math.sin(a) * 16; c.save(); c.translate(px, py); c.rotate(a); c.scale(Math.cos(t * 6 + i), 1); c.fillStyle = '#fff4e0'; c.fillRect(-3, -4, 6, 8); c.fillStyle = '#c79bff'; c.fillRect(-2, -2, 4, 0.8); c.restore(); }
      break; }
    case 'tinka': {   // gears clicking behind her, adjusting her glasses smugly
      const tick = Math.floor(t * 4) * 0.25;
      c.fillStyle = '#d9a35b'; gearPath(c, -17, -24, 11, tick); c.fill(); c.fillStyle = '#7ff0e0'; gearPath(c, 14, -30, 7.5, -tick * 1.5); c.fill(); c.fillStyle = '#c06a30'; gearPath(c, 19, -9, 6, tick * 2); c.fill();
      c.fillStyle = '#26222c'; for (const [gx, gy, r] of [[-17, -24, 3.5], [14, -30, 2.5], [19, -9, 2]]) { c.beginPath(); c.arc(gx, gy, r, 0, TAU); c.fill(); }
      girl();
      c.strokeStyle = '#d9a35b'; c.lineWidth = 1; c.beginPath(); c.arc(-2.6, -14.5, 3.6, 0, TAU); c.moveTo(8.8, -14.5); c.arc(5.2, -14.5, 3.6, 0, TAU); c.moveTo(1, -15); c.lineTo(1.6, -15); c.stroke();
      const gl = (t * 0.7) % 1; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-5 + gl * 5, -17); c.lineTo(-3 + gl * 5, -13); c.stroke();
      c.fillStyle = '#ffe6d8'; c.beginPath(); c.arc(3, -10.5, 2.4, 0, TAU); c.fill(); c.strokeStyle = '#ffe6d8'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(3, -11); c.lineTo(1.4, -15); c.stroke();
      c.strokeStyle = '#a0505a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-1, -10.2); c.quadraticCurveTo(1, -9.6, 2.6, -10.9); c.stroke();
      break; }
    case 'momo': {   // massive hammer on her shoulder, confident grin
      c.save(); c.translate(-12, -31); c.rotate(-0.55 + Math.sin(t * 2) * 0.03);
      c.fillStyle = '#ffcf4a'; c.beginPath(); c.roundRect(-14, -8, 28, 16, 4); c.fill(); c.strokeStyle = '#e0a020'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#ff5fa0'; starPath(c, 0, 0, 6, 2.6); c.fill(); c.restore();
      c.strokeStyle = '#8a5a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(9, 2); c.lineTo(-10, -28); c.stroke();
      girl();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(1.5, -11, 2.6, 0, Math.PI); c.fill(); c.strokeStyle = '#a0505a'; c.lineWidth = 0.9; c.beginPath(); c.arc(1.5, -11, 2.6, 0, Math.PI); c.closePath(); c.stroke();
      c.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; starPath(c, 20 + Math.cos(a) * 4, -24 + Math.sin(a) * 4, 2, 0.9); c.fill(); }
      break; }
    case 'gemma': {   // pirouette on a crystal, a ring of diamonds around her
      const ring = (front) => { for (let i = 0; i < 8; i++) { const a = t * 1.4 + i * TAU / 8, z = Math.sin(a); if ((z > 0) !== front) continue;
        const dx = Math.cos(a) * 26, dy = -6 + z * 7; glowAt(c, dx, dy, 7, '#9ff3ff', 0.6); c.fillStyle = `hsl(${(i * 45 + t * 60) % 360},90%,85%)`; c.beginPath(); c.moveTo(dx, dy - 5); c.lineTo(dx + 3.4, dy); c.lineTo(dx, dy + 5); c.lineTo(dx - 3.4, dy); c.fill(); } };
      c.fillStyle = '#bfe3ff'; c.globalAlpha = 0.8; c.beginPath(); c.moveTo(-12, 16); c.lineTo(-6, 12); c.lineTo(6, 12); c.lineTo(12, 16); c.lineTo(0, 22); c.fill(); c.globalAlpha = 1;
      ring(false); c.save(); c.scale(0.9 + 0.1 * Math.cos(t * 2.2), 1); girl(); c.restore(); ring(true);
      break; }
    case 'coco': {   // giant candy cane staff, sweets floating, sprinkles falling
      for (let i = 0; i < 14; i++) { const y0 = ((t * 30 + i * 17) % 70) - 45; c.fillStyle = ['#ff9ad5', '#9ff3e0', '#ffe27a', '#ffffff'][i % 4]; c.save(); c.translate(-30 + i * 4.6, y0); c.rotate(i); c.fillRect(-1.6, -0.6, 3.2, 1.2); c.restore(); }
      c.lineWidth = 3.4; c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(13, 14); c.lineTo(13, -30); c.arc(8, -30, 5, 0, Math.PI, true); c.stroke();
      c.strokeStyle = '#ff5f7a'; c.setLineDash([2.5, 3]); c.beginPath(); c.moveTo(13, 14); c.lineTo(13, -30); c.arc(8, -30, 5, 0, Math.PI, true); c.stroke(); c.setLineDash([]);
      girl();
      for (let i = 0; i < 5; i++) { const a = t * 1.1 + i * TAU / 5, px = Math.cos(a) * 30, py = -12 + Math.sin(a) * 18;
        if (i % 2) { c.fillStyle = ['#ff9ad5', '#b8f27a', '#ffd27a'][i % 3]; c.beginPath(); c.arc(px, py + 1.5, 4, Math.PI, 0); c.lineTo(px + 4, py + 2.5); c.lineTo(px - 4, py + 2.5); c.fill(); }
        else { c.fillStyle = '#ff7ab8'; c.beginPath(); c.ellipse(px, py, 3.5, 2.6, 0, 0, TAU); c.fill(); c.fillStyle = '#ffd6ec'; c.beginPath(); c.moveTo(px - 3, py); c.lineTo(px - 7, py - 2.5); c.lineTo(px - 7, py + 2.5); c.moveTo(px + 3, py); c.lineTo(px + 7, py - 2.5); c.lineTo(px + 7, py + 2.5); c.fill(); } }
      break; }
    case 'ada': {   // a giant clock face behind, holding out her pocket watch
      c.globalAlpha = 0.55; c.fillStyle = '#fff2c8'; c.beginPath(); c.arc(0, -12, 34, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = '#2a3a6a'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.moveTo(Math.cos(a) * 29, -12 + Math.sin(a) * 29); c.lineTo(Math.cos(a) * 33, -12 + Math.sin(a) * 33); } c.stroke();
      c.lineWidth = 2; c.beginPath(); c.moveTo(0, -12); c.lineTo(Math.cos(t * 0.5 - 1.6) * 18, -12 + Math.sin(t * 0.5 - 1.6) * 18); c.moveTo(0, -12); c.lineTo(Math.cos(t * 3) * 26, -12 + Math.sin(t * 3) * 26); c.stroke();
      girl();
      const sw = Math.sin(t * 2.4) * 0.4, wx = 12 + Math.sin(sw) * 9, wy = 2 + Math.cos(sw) * 9;
      c.strokeStyle = '#ffd27a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(10, -1); c.lineTo(wx, wy); c.stroke();
      glowAt(c, wx, wy, 8, '#ffd27a', 0.7); c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(wx, wy, 4, 0, TAU); c.fill(); c.fillStyle = '#fff8e0'; c.beginPath(); c.arc(wx, wy, 2.8, 0, TAU); c.fill();
      c.strokeStyle = '#2a3a6a'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx, wy - 2); c.moveTo(wx, wy); c.lineTo(wx + 1.5, wy); c.stroke();
      break; }
    case 'yuzu': {   // nine fox tails fanned out, fox flames circling
      for (let i = 0; i < 9; i++) { const a = -2.75 + i * 0.3 + Math.sin(t * 2 + i) * 0.05; c.save(); c.translate(0, 2); c.rotate(a - Math.PI / 2);
        c.fillStyle = '#ffb37a'; c.beginPath(); c.ellipse(0, 18, 5, 15, 0, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 30, 3.4, 4.6, 0, 0, TAU); c.fill(); c.restore(); }
      girl();
      for (let i = 0; i < 9; i++) { const a = t * 1.3 + i * TAU / 9; glowAt(c, Math.cos(a) * 32, -10 + Math.sin(a) * 20, 7, i % 2 ? '#c79bff' : '#ff9f5a', 0.85); }
      c.fillStyle = '#ffe6d8'; c.beginPath(); c.arc(10, -6, 2.4, 0, TAU); c.fill(); c.fillStyle = '#ffe6d8'; c.beginPath(); c.moveTo(9, -8); c.lineTo(10, -12); c.lineTo(11.5, -8); c.fill();
      break; }
    case 'lumi': {   // wings of light, a heart supernova behind
      c.save(); c.translate(0, -10); c.rotate(t * 0.2); c.globalAlpha = 0.35; c.fillStyle = '#ffe27a';
      for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(-3, -48); c.lineTo(3, -48); c.fill(); } c.restore(); c.globalAlpha = 1;
      glowAt(c, 0, -10, 34, '#ff9ad5', 0.7); c.fillStyle = 'rgba(255,154,213,.55)'; heartPath(c, 0, -12, 22); c.fill();
      c.translate(0, Math.sin(t * 2) * 1.5);
      for (const sd of [-1, 1]) { c.fillStyle = 'rgba(255,246,216,.75)'; c.beginPath(); c.moveTo(sd * 5, -6); c.quadraticCurveTo(sd * 30, -34 + Math.sin(t * 3) * 3, sd * 26, -2); c.quadraticCurveTo(sd * 18, 2, sd * 5, -2); c.fill(); }
      girl();
      for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1, sx = 40 - p * 80, sy = -50 + p * 40; c.strokeStyle = 'rgba(255,226,122,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 10, sy - 5); c.stroke(); glowAt(c, sx, sy, 4, '#ffffff', 0.9); }
      break; }
    // ---- Build 15 girls ----
    case 'lulu': {   // on one toe mid-spin, two ribbon wands drawing spirals around her
      for (let k = 0; k < 2; k++) { c.strokeStyle = k ? '#ff9ac8' : '#9fe8d8'; c.lineWidth = 2.4; c.beginPath();
        for (let u = 0; u <= 1.001; u += 0.03) { const a = t * 2.2 + k * Math.PI + u * 7, r = 8 + u * 28; c.lineTo(Math.cos(a) * r, -12 + Math.sin(a) * r * 0.55 - u * 14); } c.stroke(); }
      c.save(); c.scale(0.85 + 0.15 * Math.cos(t * 3), 1); girl(0, -3); c.restore();
      c.strokeStyle = '#e6d0ff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-9, -3); c.lineTo(-18, -16); c.moveTo(9, -3); c.lineTo(18, -18); c.stroke();
      for (let i = 0; i < 5; i++) { const a = t * 1.5 + i * TAU / 5; c.fillStyle = '#fff2a8'; starPath(c, Math.cos(a) * 32, -14 + Math.sin(a) * 18, 2.2, 1); c.fill(); }
      break; }
    case 'mimi': {   // idol pose on a little stage, mic up, spotlight and hearts
      c.globalAlpha = 0.3; c.fillStyle = '#fff2f8'; c.beginPath(); c.moveTo(-6, -60); c.lineTo(6, -60); c.lineTo(22, 16); c.lineTo(-22, 16); c.fill(); c.globalAlpha = 1;
      c.fillStyle = '#ff4f8a'; c.beginPath(); c.ellipse(0, 15, 20, 4, 0, 0, TAU); c.fill();
      girl();
      c.strokeStyle = '#3a2a3a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(8.5, 0); c.lineTo(13, -12); c.stroke(); c.fillStyle = '#ff9ac8'; c.beginPath(); c.arc(13.5, -13.5, 3, 0, TAU); c.fill();
      for (let i = 0; i < 6; i++) { const p = (t * 0.5 + i / 6) % 1; c.globalAlpha = 1 - p; c.fillStyle = i % 2 ? '#ff6fae' : '#ffd0e6'; heartPath(c, -26 + i * 10, -10 - p * 40, 3.5); c.fill(); } c.globalAlpha = 1;
      break; }
    case 'marina': {   // under her sea-glass parasol, bubbles rising
      c.fillStyle = 'rgba(159,216,255,.3)'; c.beginPath(); c.ellipse(0, 14, 26, 5, 0, 0, TAU); c.fill();
      girl();
      c.strokeStyle = '#e6f6ff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(8.5, 0); c.lineTo(4, -34); c.stroke();
      c.fillStyle = 'rgba(127,216,200,.8)'; c.beginPath(); c.moveTo(-18, -32); c.quadraticCurveTo(3, -50, 26, -34); c.quadraticCurveTo(4, -38, -18, -32); c.fill();
      c.fillStyle = 'rgba(191,230,255,.7)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-18 + i * 11, -32 - i * 0.6); c.quadraticCurveTo(-12 + i * 11, -38, -7 + i * 11, -34 - (i === 3 ? 0 : 1)); c.fill(); }
      for (let i = 0; i < 7; i++) { const p = (t * 0.35 + i / 7) % 1, x = Math.sin(i * 2.3) * 28, y = 10 - p * 60; c.globalAlpha = 1 - p; c.strokeStyle = '#d2f0ff'; c.lineWidth = 0.9; c.beginPath(); c.arc(x, y, 2 + (i % 3), 0, TAU); c.stroke(); } c.globalAlpha = 1;
      break; }
    case 'hana': {   // blade drawn low, paper parasol behind, petals sweeping past
      c.strokeStyle = '#8a5a3a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-12, -30); c.lineTo(-8.5, 0); c.stroke();
      c.fillStyle = '#ffe0ea'; c.beginPath(); c.arc(-12, -30, 18, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill();
      c.strokeStyle = '#c84a6a'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.05 + i * 0.18); c.moveTo(-12, -30); c.lineTo(-12 + Math.cos(a) * 18, -30 + Math.sin(a) * 18); } c.stroke();
      girl();
      c.strokeStyle = '#e8ecf8'; c.lineWidth = 2; c.beginPath(); c.moveTo(9, 0); c.lineTo(30, 8); c.stroke(); c.strokeStyle = '#5a2a3a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(6, -1); c.lineTo(9, 0); c.stroke();
      for (let i = 0; i < 12; i++) { const p = (t * 0.4 + i / 12) % 1, x = 34 - p * 70, y = -40 + i * 4 + Math.sin(t * 2 + i) * 4; c.fillStyle = i % 2 ? '#ffc0dd' : '#ffffff'; c.beginPath(); c.ellipse(x, y, 2.6, 1.5, t * 3 + i, 0, TAU); c.fill(); }
      break; }
    case 'noelle': {   // raising her bell staff, snow and golden notes
      for (let i = 0; i < 14; i++) { const y = ((t * 12 + i * 9) % 70) - 50; c.fillStyle = '#ffffff'; c.globalAlpha = 0.8; c.beginPath(); c.arc(-32 + i * 5, y, 1.1, 0, TAU); c.fill(); } c.globalAlpha = 1;
      c.strokeStyle = '#d9a35b'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(11, 12); c.lineTo(11, -30); c.stroke();
      girl();
      const sw = Math.sin(t * 4) * 0.3; c.save(); c.translate(11, -30); c.rotate(sw); glowAt(c, 0, 4, 12, '#ffe27a', 0.7);
      c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(0, 2, 5, Math.PI, 0); c.lineTo(6.5, 7); c.lineTo(-6.5, 7); c.fill(); c.fillStyle = '#c08a3a'; c.beginPath(); c.arc(0, 8, 1.5, 0, TAU); c.fill(); c.restore();
      for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; c.globalAlpha = 1 - p; c.fillStyle = '#ffe27a'; c.beginPath(); c.ellipse(16 + i * 5, -32 - p * 20, 2, 1.5, -0.4, 0, TAU); c.fill(); c.fillRect(17.5 + i * 5, -38 - p * 20, 0.8, 6); } c.globalAlpha = 1;
      break; }
    case 'iris': {   // holding up a prism, a rainbow fanning out of it
      girl();
      for (let i = 0; i < 6; i++) { c.strokeStyle = `hsl(${i * 55},95%,72%)`; c.globalAlpha = 0.75; c.lineWidth = 2.4; c.beginPath(); c.moveTo(14, -16); c.lineTo(46, -40 + i * 6 + Math.sin(t * 2) * 2); c.stroke(); } c.globalAlpha = 1;
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-30, -6); c.lineTo(14, -16); c.stroke();
      glowAt(c, 14, -16, 12, '#e6d0ff', 0.8); c.fillStyle = '#e6f6ff'; c.beginPath(); c.moveTo(14, -23); c.lineTo(20, -12); c.lineTo(8, -12); c.fill();
      c.fillStyle = '#ffe6d8'; c.beginPath(); c.arc(12, -9, 2.3, 0, TAU); c.fill();
      c.fillStyle = '#6a5ac8'; c.save(); c.translate(-14, 6); c.rotate(-0.2); c.fillRect(-6, -4, 12, 8); c.fillStyle = '#fff4e0'; c.fillRect(-5, -3, 10, 1.5); c.restore();
      break; }
    case 'opal': {   // pickaxe up, standing on a split geode full of crystals
      c.fillStyle = '#6a5a7a'; c.beginPath(); c.arc(0, 18, 24, Math.PI, 0); c.fill(); c.fillStyle = '#3a2a4a'; c.beginPath(); c.arc(0, 18, 19, Math.PI, 0); c.fill();
      for (let i = 0; i < 7; i++) { const x = -15 + i * 5, h = 6 + (i % 3) * 3; c.fillStyle = i % 2 ? '#c79bff' : '#e6d0ff'; c.beginPath(); c.moveTo(x - 2.5, 16); c.lineTo(x, 16 - h); c.lineTo(x + 2.5, 16); c.fill(); }
      girl(0, -6);
      c.save(); c.translate(10, -8); c.rotate(-0.6 + Math.sin(t * 3) * 0.15); c.strokeStyle = '#8a5a3a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -20); c.stroke();
      c.strokeStyle = '#a0a0b0'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, -10, 10, -2.2, -0.9); c.stroke(); c.restore();
      for (let i = 0; i < 5; i++) { const a = t * 1.2 + i * TAU / 5; glowAt(c, Math.cos(a) * 30, -14 + Math.sin(a) * 16, 6, i % 2 ? '#c79bff' : '#9fd4ff', 0.8); }
      break; }
    case 'wren': {   // eyes closed singing, songbirds and rings of sound
      for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1; c.globalAlpha = 1 - p; c.strokeStyle = '#bfe3ff'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -14, 12 + p * 30, 0, TAU); c.stroke(); } c.globalAlpha = 1;
      girl();
      c.fillStyle = '#ffe6d8'; c.beginPath(); c.ellipse(-2.6, -14.6, 2.5, 3.3, 0, 0, TAU); c.ellipse(5.2, -14.6, 2.5, 3.3, 0, 0, TAU); c.fill();
      c.strokeStyle = '#5a4a6a'; c.lineWidth = 0.9; c.beginPath(); c.arc(-2.6, -15.5, 2, 0.3, Math.PI - 0.3); c.moveTo(7.2, -14.5); c.arc(5.2, -15.5, 2, 0.3, Math.PI - 0.3); c.stroke();
      c.fillStyle = '#a0505a'; c.beginPath(); c.ellipse(1.5, -10, 1.3, 1.6, 0, 0, TAU); c.fill();
      for (let i = 0; i < 2; i++) { const a = t * 1.3 + i * Math.PI, x = Math.cos(a) * 28, y = -24 + Math.sin(a) * 10, f = Math.sin(t * 14 + i) * 3;
        c.fillStyle = '#a07a5a'; c.beginPath(); c.ellipse(x, y, 4, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#7a5a40'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y - 3 - f); c.lineTo(x + 2, y - 1); c.fill(); c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(x + 4, y - 1); c.lineTo(x + 6.5, y); c.lineTo(x + 4, y + 1); c.fill(); }
      break; }
    case 'quinn': {   // watering a crystal garden that sprouts gems
      for (let i = 0; i < 5; i++) { const x = 16 + i * 4, h = 4 + 4 * Math.max(0, Math.sin(t * 1.5 - i * 0.5)) + (i % 2) * 3; c.fillStyle = i % 2 ? '#9ff3ff' : '#e6f6ff'; c.beginPath(); c.moveTo(x - 2, 14); c.lineTo(x, 14 - h); c.lineTo(x + 2, 14); c.fill(); }
      girl();
      c.fillStyle = '#7fc8a0'; c.beginPath(); c.roundRect(6, -4, 10, 8, 2); c.fill(); c.strokeStyle = '#7fc8a0'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(15, -2); c.lineTo(21, -8); c.stroke(); c.beginPath(); c.arc(10, -4, 4, Math.PI, 0); c.stroke();
      for (let i = 0; i < 5; i++) { const p = (t * 1.2 + i / 5) % 1; glowAt(c, 22 + p * 4, -8 + p * 20, 3, '#9ff3ff', 1 - p); }
      break; }
    case 'pippa': {   // blaster up, prize-machine backpack, gumballs bouncing
      c.fillStyle = '#ff5f7a'; c.beginPath(); c.roundRect(-18, -16, 12, 18, 3); c.fill(); c.fillStyle = 'rgba(230,246,255,.85)'; c.beginPath(); c.arc(-12, -18, 7, 0, TAU); c.fill();
      for (let i = 0; i < 5; i++) { c.fillStyle = `hsl(${i * 70},90%,70%)`; c.beginPath(); c.arc(-14 + (i % 3) * 2.5, -20 + Math.floor(i / 3) * 3, 1.6, 0, TAU); c.fill(); }
      girl();
      c.fillStyle = '#ffe27a'; c.beginPath(); c.roundRect(6, -6, 14, 6, 2); c.fill(); c.fillStyle = '#7ae0c8'; c.fillRect(19, -5, 4, 4); c.fillStyle = '#ff9ad5'; starPath(c, 10, -3, 2, 0.9); c.fill();
      for (let i = 0; i < 6; i++) { const p = (t * 0.9 + i / 6) % 1, x = 24 + p * 22, y = -3 - Math.abs(Math.sin(p * Math.PI * 2)) * 14; c.fillStyle = `hsl(${i * 60},90%,70%)`; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
      break; }
    case 'nimbus': {   // napping on a cotton cloud, little z's floating up
      c.translate(0, Math.sin(t * 1.5) * 1.5);
      c.fillStyle = '#ffffff'; c.beginPath(); for (const [x, y, r] of [[-16, 12, 8], [-5, 10, 10], [8, 11, 9], [18, 13, 7], [0, 15, 9]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill();
      girl(0, -4);
      c.fillStyle = '#ffe6d8'; c.beginPath(); c.ellipse(-2.6, -18.6, 2.5, 3.3, 0, 0, TAU); c.ellipse(5.2, -18.6, 2.5, 3.3, 0, 0, TAU); c.fill();
      c.strokeStyle = '#6a5a8a'; c.lineWidth = 0.9; c.beginPath(); c.arc(-2.6, -19.5, 2, 0.3, Math.PI - 0.3); c.moveTo(7.2, -18.5); c.arc(5.2, -19.5, 2, 0.3, Math.PI - 0.3); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); for (const [x, y, r] of [[-12, 10, 6], [12, 10, 6]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill();
      c.fillStyle = '#8a9ad8'; c.font = '700 7px Fredoka, sans-serif'; c.textAlign = 'center';
      for (let i = 0; i < 3; i++) { const p = (t * 0.4 + i / 3) % 1; c.globalAlpha = 1 - p; c.fillText('z', 12 + p * 14, -30 - p * 22); } c.globalAlpha = 1;
      break; }
    case 'sunny': {   // skating past on one foot, holding up a tall sundae
      for (let i = 0; i < 4; i++) { c.strokeStyle = ['#ff9ad5', '#9ff3e0', '#ffe27a', '#bfe3ff'][i]; c.globalAlpha = 0.6; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8, 4 + i * 3); c.lineTo(-38 - Math.sin(t * 4 + i) * 3, 4 + i * 3); c.stroke(); } c.globalAlpha = 1;
      c.save(); c.rotate(0.12); girl(); c.restore();
      c.fillStyle = '#e6f6ff'; c.beginPath(); c.moveTo(10, -8); c.lineTo(18, -8); c.lineTo(15, -1); c.lineTo(13, -1); c.fill();
      for (const [y, col] of [[-11, '#ffd6ec'], [-16, '#fff6e0'], [-21, '#c8946a']]) { c.fillStyle = col; c.beginPath(); c.arc(14, y, 4.6, 0, TAU); c.fill(); }
      c.fillStyle = '#e02a4a'; c.beginPath(); c.arc(14, -27, 2, 0, TAU); c.fill();
      for (let i = 0; i < 8; i++) { c.fillStyle = ['#ff9ad5', '#9ff3e0', '#ffe27a'][i % 3]; c.save(); c.translate(10 + (i % 4) * 3, -12 - Math.floor(i / 4) * 6); c.rotate(i); c.fillRect(-1, -0.4, 2, 0.8); c.restore(); }
      break; }
    case 'rivet': {   // spinning a giant wrench, cog saws whirring behind
      const tk = t * 3; c.fillStyle = '#d9a35b'; gearPath(c, -18, -20, 10, tk); c.fill(); c.fillStyle = '#ffd27a'; gearPath(c, 19, -28, 7, -tk * 1.4); c.fill();
      c.fillStyle = '#26222c'; c.beginPath(); c.arc(-18, -20, 3, 0, TAU); c.arc(19, -28, 2.2, 0, TAU); c.fill();
      girl();
      c.save(); c.translate(10, -2); c.rotate(-0.9 + Math.sin(t * 2) * 0.1); c.fillStyle = '#a0a0b0'; c.fillRect(-1.6, -24, 3.2, 24);
      c.beginPath(); c.arc(0, -26, 5.5, 0, TAU); c.fill(); c.fillStyle = POSE_THEME.rivet[0]; c.fillRect(-2, -32, 4, 6); c.restore();
      for (let i = 0; i < 5; i++) { const a = t * 6 + i; c.fillStyle = '#ffb347'; c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 9 + i); c.fillRect(20 + Math.cos(a) * 6, -10 + Math.sin(a) * 6, 1.6, 1.6); } c.globalAlpha = 1;
      break; }
    case 'kiki': {   // pouring from a whistling teapot, steam curling into a spiral
      c.strokeStyle = 'rgba(240,240,250,.75)'; c.lineWidth = 3; c.beginPath();
      for (let u = 0; u <= 1.001; u += 0.04) { const a = u * 9 + t * 2, r = 4 + u * 16; c.lineTo(20 + Math.cos(a) * r * 0.6, -18 - u * 30 + Math.sin(a) * r * 0.3); } c.stroke();
      girl();
      c.fillStyle = '#d9a35b'; c.beginPath(); c.ellipse(14, -4, 6.5, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#4a3a5a'; c.beginPath(); c.arc(14, -9, 1.6, 0, TAU); c.fill();
      c.strokeStyle = '#d9a35b'; c.lineWidth = 2; c.beginPath(); c.moveTo(19, -5); c.quadraticCurveTo(23, -6, 22, -12); c.moveTo(9, -6); c.quadraticCurveTo(5, -3, 9, 0); c.stroke();
      c.fillStyle = '#fff4e0'; c.beginPath(); c.roundRect(-20, 4, 8, 6, 2); c.fill(); c.fillStyle = '#c8946a'; c.fillRect(-19, 5, 6, 1.6);
      break; }
    case 'bo': {   // bursting out of a jack-in-the-box on her spring, gloves up
      const bounce = Math.abs(Math.sin(t * 3)) * 6;
      c.fillStyle = '#ff5f5f'; c.fillRect(-14, 8, 28, 14); c.fillStyle = '#ffe27a'; starPath(c, 0, 15, 4, 1.8); c.fill(); c.fillStyle = '#3a6ae0'; c.fillRect(-16, 6, 32, 3);
      c.strokeStyle = '#a0a0b0'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24; c.lineTo(Math.sin(u * TAU * 4) * 6, 7 - u * (12 + bounce)); } c.stroke();
      girl(0, -18 - bounce);
      for (const sd of [-1, 1]) { c.fillStyle = '#ff5f5f'; c.beginPath(); c.arc(sd * 12, -24 - bounce, 4.6, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(sd * 12 - 3.5, -20.5 - bounce, 7, 2); }
      break; }
    case 'shiori': {   // a huge ink brush mid-stroke, a seal character forming in the air
      c.strokeStyle = 'rgba(30,30,50,.85)'; c.lineWidth = 4.5; const k = Math.min(1, (t % 3) / 1.5);
      c.beginPath(); c.moveTo(-34, -40); c.quadraticCurveTo(-30 + 40 * k, -50, -30 + 60 * k, -36 + 10 * k); c.stroke();
      for (let i = 0; i < 4; i++) { const a = t * 0.8 + i * TAU / 4; c.save(); c.translate(Math.cos(a) * 30, -10 + Math.sin(a) * 18); c.rotate(a); c.fillStyle = '#fff4e0'; c.fillRect(-2.5, -4.5, 5, 9); c.fillStyle = '#c03030'; c.fillRect(-1.2, -2.5, 2.4, 5); c.restore(); }
      girl();
      c.strokeStyle = '#8a5a3a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(10, 10); c.lineTo(20, -36); c.stroke();
      c.fillStyle = '#1a1a2a'; c.beginPath(); c.ellipse(21, -40, 2.6, 5, 0.2, 0, TAU); c.fill(); c.fillStyle = '#9fe0c8'; c.fillRect(17.5, -34, 4, 2);
      break; }
    case 'akari': {   // holding up a glowing lantern, fireflies all around
      girl();
      c.strokeStyle = '#2a2a2a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(9, 0); c.lineTo(14, -14); c.lineTo(14, -18); c.stroke();
      glowAt(c, 14, -24, 18, '#ffd27a', 0.8); c.fillStyle = '#ff7a4a'; c.beginPath(); c.ellipse(14, -24, 6, 7.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#2a2a2a'; c.fillRect(10.5, -32, 7, 2); c.fillRect(10.5, -18, 7, 2); c.fillStyle = '#ffe27a'; c.fillRect(13, -27, 2, 6);
      for (let i = 0; i < 10; i++) { const a = t * 0.7 + i * 1.7, x = Math.cos(a) * (18 + (i % 4) * 5), y = -14 + Math.sin(a * 1.3) * 22; glowAt(c, x, y, 4, '#fff2a0', 0.5 + 0.5 * Math.sin(t * 4 + i)); }
      break; }
    case 'kagura': {   // fan open, blade raised before a full moon
      c.fillStyle = 'rgba(255,242,200,.25)'; c.beginPath(); c.arc(0, -18, 32, 0, TAU); c.fill(); glowAt(c, 0, -18, 36, '#fff2c8', 0.4);
      girl();
      c.strokeStyle = '#e8ecf8'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-24, -32); c.stroke(); c.strokeStyle = '#c79bff'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-8, 2); c.lineTo(-10, -2); c.stroke();
      c.save(); c.translate(10, -1); c.rotate(-0.5 + Math.sin(t * 2) * 0.1); c.fillStyle = '#e8ecf8'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 12, -2.4, -0.7); c.closePath(); c.fill();
      c.strokeStyle = '#b8c0d8'; c.lineWidth = 0.6; c.beginPath(); for (let i = 0; i <= 5; i++) { const a = -2.4 + i * 0.34; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); } c.stroke(); c.restore();
      for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1, a = -1.2 + p * 3; c.globalAlpha = 1 - p; c.strokeStyle = '#c79bff'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -10, 26 + i * 4, a, a + 0.9); c.stroke(); } c.globalAlpha = 1;
      break; }
    default: girl();
  }
  c.restore();
}
