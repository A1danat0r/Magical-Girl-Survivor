// Signature reveal poses for the full-character summon. Each girl is drawn with drawGirl plus her own props,
// in girl units (the body spans about y -37 to 14). theme = her reveal colours.
const POSE_THEME = {
  stella: ['#1b2466', '#3b4cc0', '#ffe27a'], ivy: ['#123a26', '#3fa86b', '#ffb3d9'], noctia: ['#1a0f2a', '#3a1f4f', '#c79bff'],
  tinka: ['#14302f', '#2f8f8f', '#ffb347'], momo: ['#4a2340', '#ff8fc8', '#ffcf4a'], gemma: ['#1a1c3a', '#5a7ad8', '#9ff3ff'],
  coco: ['#3a2244', '#ff9ad5', '#ffffff'], ada: ['#141a33', '#2a3a6a', '#ffd27a'], yuzu: ['#3a1a14', '#c03030', '#ff9f5a'], lumi: ['#2a1f3a', '#c79bff', '#ffe27a'],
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
    default: girl();
  }
  c.restore();
}
