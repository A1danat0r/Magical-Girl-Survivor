// Core loop: state, input, spawning, combat systems, rendering, HUD and menus.
const BUILD = 'Build 7 (Firefox experiment)';
const cv = document.getElementById('c'), screenCtx = cv.getContext('2d', { alpha: false });
let ctx = screenCtx;   // the drawing target; swapped to an off-screen buffer when buffered drawing is on   // opaque canvas: less compositor work on Android
const $ = id => document.getElementById(id);
let W = 0, H = 0, DPR = 1, Z = 1;
// Draw at the screen's real pixel density (up to 3x). Drawing at 2x and letting the phone stretch it
// resampled every scrolled frame differently, which showed as flickering trees and foliage.
function resize() {
  if (W === innerWidth && H === innerHeight && DPR === Math.min(window.devicePixelRatio || 1, 3)) return;
  DPR = Math.min(window.devicePixelRatio || 1, 3); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  Z = clamp(Math.min(W, H) / 620, 0.55, 1.25);
}
addEventListener('resize', resize); resize();

// ---------- State ----------
let state = 'menu';            // menu | play | level | pause | evolve | end
let P = null, charIdx = 0, practice = false;
let enemies = [], bullets = [], ebullets = [], zones = [], strikes = [], rings = [], beams = [], parts = [], gems = [], pickups = [], fx = [];
let shakeOn = true, lightFx = false, buffered = /Firefox/i.test(navigator.userAgent);
try { shakeOn = localStorage.getItem('sg-shake') !== 'off'; lightFx = localStorage.getItem('sg-fx') === 'light'; const b = localStorage.getItem('sg-buf'); if (b) buffered = b === 'on'; } catch (_) { }
let T = 0, realT = 0, kills = 0, shake = 0, flash = 0, eclipse = 0, slowmo = 0, camX = 0, camY = 0;
let pending = 0, spawnAcc = 0, stirDone = false, owlDone = false, queenDone = false, swarmIdx = 0, winT = 0, banner = null, evoState = null, choices = [], cardsReadyAt = 0;
const MAXE = 290;

// ---------- Spatial grid ----------
const CELL = 90, grid = new Map();
const gkey = (cx, cy) => ((cx & 0xffff) << 16) | (cy & 0xffff);
function buildGrid() {
  grid.clear();
  for (const e of enemies) {
    if (e.dead) continue;
    const k = gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e);
  }
}
function query(x, y, r, fn) {
  const pad = r + 60, x0 = Math.floor((x - pad) / CELL), x1 = Math.floor((x + pad) / CELL), y0 = Math.floor((y - pad) / CELL), y1 = Math.floor((y + pad) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    const a = grid.get(gkey(cx, cy)); if (!a) continue;
    for (const e of a) {
      if (e.dead) continue;
      const dx = e.x - x, dy = e.y - y, rr = r + e.r;
      if (dx * dx + dy * dy < rr * rr) fn(e, dx, dy);
    }
  }
}
function nearest(x, y, R, skip) {
  let b = null, bd = R * R;
  for (const e of enemies) {
    if (e.dead || (skip && skip.has(e))) continue;
    const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; b = e; }
  }
  return b;
}
function randEnemy(x, y, R) {
  for (let i = 0; i < 12 && enemies.length; i++) {
    const e = enemies[(Math.random() * enemies.length) | 0];
    if (!e.dead && (e.x - x) ** 2 + (e.y - y) ** 2 < R * R) return e;
  }
  return null;
}

// ---------- Combat helpers ----------
function hit(e, d, ox, oy, f = 0) {
  if (e.dead) return;
  d *= P.dmgMul; e.hp -= d;   // no colour flash: under constant aura damage it read as blinking
  if (f && !e.boss) { const dx = e.x - ox, dy = e.y - oy, l = Math.hypot(dx, dy) || 1; e.kx += dx / l * f; e.ky += dy / l * f; }
  Snd.play('hit');
  if (e.hp <= 0) kill(e);
}
function explode(x, y, r, d, color, f = 60) {
  query(x, y, r, e => hit(e, d, x, y, f));
  burst(x, y, color, 8, r * 2.2);
  fx.push({ k: 'boom', x, y, r, t: 0, max: 0.3, color });
  Snd.play('boom');
}
function heal(n) { P.hp = Math.min(P.maxHp, P.hp + n); }
function mkZone(o) { o.tt = 0; o.max = o.life; o.dead = false; return o; }
function shoot(o) {
  const b = Object.assign({ x: P.x, y: P.y, vx: 0, vy: 0, r: 5, dmg: 5, pierce: 0, life: 1, kind: 'dot', color: '#ffffff', knock: 40, bounce: 0, ex: 0, curl: 0, trail: 0, tt: 0, dead: false }, o);
  b.hit = new Set();
  if (bullets.length < 650) bullets.push(b);
  return b;
}
function fireAt(a, sp, o) { return shoot(Object.assign({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }, o)); }
function part(x, y, vx, vy, life, size, color, k = 's') { if (parts.length < (lightFx ? 200 : 750)) parts.push({ x, y, vx, vy, life, max: life, size, color, k, rot: Math.random() * TAU }); }
function burst(x, y, color, n, sp, k = 's') { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = Math.random() * sp; part(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.3, 0.7), rand(2, 4), color, k); } }
function addGem(x, y, v) {
  if (gems.length > 380) {   // merge into a nearby gem so experience never strands far away
    let best = null, bd = Infinity;
    for (let i = 0; i < 10; i++) { const g = gems[(Math.random() * gems.length) | 0], d = (g.x - x) ** 2 + (g.y - y) ** 2; if (d < bd) { bd = d; best = g; } }
    best.v += v; best.x = x; best.y = y; return;
  }
  gems.push({ x, y, v, m: false, sp: 0, dead: false });
}
function kill(e) {
  e.dead = true; kills++;
  burst(e.x, e.y, e.pc, e.boss ? 80 : 6, e.boss ? 360 : 120);
  if (e.boss) {
    for (let i = 0; i < 40; i++) addGem(e.x + rand(-70, 70), e.y + rand(-70, 70), 6);
    pickups.push({ k: 'heart', x: e.x - 30, y: e.y, dead: false }, { k: 'magnet', x: e.x + 30, y: e.y, dead: false });
    shake = 16; flash = 0.7; Snd.play('boss');
    if (e.final) { winT = 2.5; showBanner('The grove is saved!', 'The Withering Queen fades into petals'); }
  } else {
    addGem(e.x, e.y, e.xp);
    if (Math.random() < 0.004) pickups.push({ k: 'heart', x: e.x, y: e.y, dead: false });
    if (Math.random() < 0.0015) pickups.push({ k: 'magnet', x: e.x, y: e.y, dead: false });
  }
}
function showBanner(text, sub = '') { banner = { text, sub, t: 3.2 }; }

// ---------- Player stats ----------
function recalc() {
  const g = k => P.pas[k] || 0;
  P.cdMul = P.bCd * (1 - 0.08 * g('moon'));
  P.area = 1 + P.bArea + 0.1 * g('blossom');
  P.pickup = 95 * (1 + 0.3 * g('clover'));
  P.speed = 165 * (1 + P.bSpd + 0.06 * g('clover'));
  P.dmgMul = (1 + P.bDmg + 0.12 * g('tiara')) * P.bonusDmg;
  P.extra = Math.ceil(g('mirror') / 2);
  const old = P.maxHp; P.maxHp = 100 + P.bHp + 20 * g('rose'); if (P.maxHp > old) P.hp += P.maxHp - old;
  P.regen = P.bRegen + 0.35 * g('rose');
}
const needFor = L => Math.floor(4 + L * 2.2 + L * L * 0.045);

// ---------- Enemies ----------
function spawn(type, x, y) {
  const d = ETYPES[type], hm = d.boss ? 1 : 1 + T / 90;
  const e = { type, x, y, hp: d.hp * hm, max: d.hp * hm, spd: d.spd * (d.boss ? 1 : 1 + Math.min(T / 600, 0.35)), dmg: d.dmg, r: d.r, xp: d.xp, pc: d.pc,
    boss: !!d.boss, final: !!d.final, name: d.name, kx: 0, ky: 0, flash: -1, root: 0, slow: 0, ph: Math.random() * TAU, ht: {}, cd: 2.5, cd2: 6, dead: false };
  enemies.push(e); return e;
}
function edgeSpot() {
  const a = Math.random() * TAU, R = Math.hypot(W / Z, H / Z) / 2 + 40;
  return [P.x + Math.cos(a) * R, P.y + Math.sin(a) * R];
}
function pickType() { const r = Math.random(); return T > 150 && r < 0.18 ? 'stump' : T > 50 && r < 0.45 ? 'bat' : 'slime'; }
function spawner(dt) {
  const rate = (queenDone ? 0.6 : 1) * (1 + T / 22);
  spawnAcc += rate * dt;
  while (spawnAcc >= 1) { spawnAcc--; if (enemies.length < MAXE) { const [x, y] = edgeSpot(); spawn(pickType(), x, y); } }
  if (swarmIdx < SWARMS.length && T >= SWARMS[swarmIdx]) {
    swarmIdx++; showBanner('A swarm closes in!');
    const n = 28 + swarmIdx * 6, R = Math.max(W, H) / Z / 2 + 30, type = swarmIdx % 2 ? 'bat' : 'slime';
    for (let i = 0; i < n; i++) { const a = i * TAU / n; spawn(type, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R); }
  }
  if (!owlDone && T >= OWL_AT) { owlDone = true; const [x, y] = edgeSpot(); spawn('owl', x, y); showBanner('Nightmare Owl!', 'A boss swoops in'); Snd.play('boss'); }
  if (!queenDone && T >= QUEEN_AT) { queenDone = true; const [x, y] = edgeSpot(); spawn('queen', x, y); showBanner('The Withering Queen!', 'Defeat her to save the grove'); Snd.play('boss'); }
  if (!stirDone && T >= QUEEN_AT - 10) { stirDone = true; showBanner('Something stirs in the grove...'); }
}
function bossAI(e, dt, ux, uy) {
  e.cd -= dt;
  if (e.type === 'owl') {
    if (e.cd <= 0) {
      e.cd = 3; e.ph += 0.4;
      for (let i = 0; i < 14; i++) { const a = e.ph + i * TAU / 14; ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, r: 8, dmg: 12, life: 5, color: '#b46bff', dead: false }); }
      if (Math.random() < 0.4) { e.kx = ux * 520; e.ky = uy * 520; }
    }
  } else if (e.type === 'queen') {
    if (e.cd <= 0) {
      e.cd = 2.2; e.ph += 0.5;
      for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 6; i++) {
        const a = e.ph + arm * TAU / 3 + i * 0.12, sp = 130 + i * 18;
        ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, dmg: 14, life: 5, color: '#ff5f9a', dead: false });
      }
    }
    e.cd2 -= dt;
    if (e.cd2 <= 0) { e.cd2 = 7; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; spawn('slime', P.x + Math.cos(a) * 380, P.y + Math.sin(a) * 380); } }
  }
}
function updateEnemies(dt) {
  const recycle = Math.hypot(W / Z, H / Z) / 2 + 320, dec = Math.exp(-8 * dt);
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const sp = d < e.r + P.r * 0.8 ? 0 : e.spd * (e.root > 0 ? 0.15 : e.slow > 0 ? 0.5 : 1);   // stop at her edge
    e.root -= dt; e.slow -= dt; e.flash -= dt;
    e.x += (ux * sp + e.kx) * dt; e.y += (uy * sp + e.ky) * dt; e.kx *= dec; e.ky *= dec;
    if (d < e.r + P.r) { P.hp -= e.dmg * dt * P.shield; P.hurtT = 0.15; Snd.play('hurt'); }
    if (e.boss) bossAI(e, dt, ux, uy);
    if (d > recycle) { const [x, y] = edgeSpot(); e.x = x; e.y = y; }   // bosses too, so they can't be outrun
  }
}
// Gentle crowd spacing. Pushing apart by half the overlap every frame (and only within one grid cell)
// made packed enemies shudder back and forth each frame; a small, capped nudge that also checks
// neighbouring cells lets crowds settle instead.
function nudge(p, q) {
  const dx = q.x - p.x, dy = q.y - p.y, rr = p.r + q.r, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr || d2 < 0.01) return;
  const dd = Math.sqrt(d2), m = Math.min((rr - dd) * 0.2, 1.2) / dd;
  if (!p.boss) { p.x -= dx * m; p.y -= dy * m; }
  if (!q.boss) { q.x += dx * m; q.y += dy * m; }
}
const NEIGH = [[1, 0], [0, 1], [1, 1], [1, -1]];
function separate() {
  for (const [k, a] of grid) {
    const n = Math.min(a.length, 24), cx = (k >>> 16) & 0xffff, cy = k & 0xffff;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) nudge(a[i], a[j]);
    for (const [ox, oy] of NEIGH) {
      const b = grid.get((((cx + ox) & 0xffff) << 16) | ((cy + oy) & 0xffff)); if (!b) continue;
      const m = Math.min(b.length, 24);
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) nudge(a[i], b[j]);
    }
  }
}

// Enemies are drawn at a smoothed position, so tiny back-and-forth nudges inside a crowd don't show
// as shimmer; eyes switch sides only after a clear move (they used to flip every frame for an enemy
// right above or below her).
function smoothDraw(dt) {
  const k = 1 - Math.exp(-12 * dt);
  for (const e of enemies) {
    if (e.rx === undefined || Math.abs(e.x - e.rx) + Math.abs(e.y - e.ry) > 60) { e.rx = e.x; e.ry = e.y; }
    else { e.rx += (e.x - e.rx) * k; e.ry += (e.y - e.ry) * k; }
    const dx = P.x - e.rx;
    if (e.face === undefined) e.face = dx >= 0 ? 1 : -1; else if (dx > 12) e.face = 1; else if (dx < -12) e.face = -1;
  }
}

// ---------- Systems ----------
function updateBullets(dt) {
  for (const b of bullets) {
    if (b.dead) continue;
    b.life -= dt;
    if (b.life <= 0) { b.dead = true; if (b.pop) b.pop(b); continue; }
    if (b.curl) { const c = Math.cos(b.curl * dt), s = Math.sin(b.curl * dt), vx = b.vx * c - b.vy * s; b.vy = b.vx * s + b.vy * c; b.vx = vx; }
    if (b.wob !== undefined) { b.wob += dt * 3; b.vx *= 0.99; b.vy *= 0.99; b.x += Math.cos(b.wob) * 12 * dt; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.trail) { b.tt -= dt; if (b.tt <= 0) { b.tt = b.trail; b.onTrail(b); } }
    query(b.x, b.y, b.r, e => {
      if (b.dead || b.hit.has(e)) return;
      b.hit.add(e);
      hit(e, b.dmg, b.x - b.vx * 0.02, b.y - b.vy * 0.02, b.knock);
      if (b.ex) explode(b.x, b.y, b.ex, b.exd || b.dmg * 0.6, b.color);
      if (b.popOnHit) { b.dead = true; if (b.pop) b.pop(b); return; }
      if (b.bounce > 0) {
        b.bounce--;
        const n = nearest(b.x, b.y, 420, b.hit);
        if (n) { const sp = Math.hypot(b.vx, b.vy), a = Math.atan2(n.y - b.y, n.x - b.x); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.life = Math.max(b.life, 0.8); part(b.x, b.y, 0, 0, 0.3, 6, '#ffffff', 'star'); }
        else b.dead = true;
        return;
      }
      if (--b.pierce < 0) b.dead = true;
    });
  }
}
function segHit(bm) {
  const ex = Math.cos(bm.a), ey = Math.sin(bm.a);
  for (const e of enemies) {
    if (e.dead) continue;
    const rx = e.x - bm.x, ry = e.y - bm.y, t = rx * ex + ry * ey;
    if (t < 0 || t > bm.len) continue;
    const px = rx - ex * t, py = ry - ey * t, rr = bm.w / 2 + e.r;
    if (px * px + py * py < rr * rr) hit(e, bm.dmg, bm.x, bm.y, bm.kind === 'nova' ? 50 : 20);
  }
}
function updateMisc(dt) {
  for (const bm of beams) {
    bm.life -= dt; if (bm.life <= 0) { bm.dead = true; continue; }
    if (bm.follow) { bm.x = P.x; bm.y = P.y; }
    if (bm.spin) bm.a += bm.spin * dt;
    bm.tt -= dt; if (bm.tt <= 0) { bm.tt = bm.tick; segHit(bm); }
  }
  for (const z of zones) {
    z.life -= dt; if (z.life <= 0) { z.dead = true; continue; }
    z.tt -= dt;
    if (z.tt <= 0) { z.tt += z.tick; query(z.x, z.y, z.r, e => { hit(e, z.dmg, z.x, z.y, 0); if (z.root) e.root = 0.45; if (z.slow) e.slow = 0.6; }); }
  }
  for (const s of strikes) {
    s.t -= dt;
    if (s.t <= 0) { s.dead = true; explode(s.x, s.y, s.r, s.dmg, s.color, 120); burst(s.x, s.y, '#fff2a8', 6, 200, 'star'); }
  }
  for (const r of rings) {
    r.r += r.sp * dt; if (r.r >= r.maxR) { r.dead = true; continue; }
    query(r.x, r.y, r.r, (e, dx, dy) => {
      if (r.hit.has(e)) return;
      if (Math.hypot(dx, dy) > r.r - 34 - e.r) { r.hit.add(e); hit(e, r.dmg, r.x, r.y, 320); }
    });
  }
  for (const b of ebullets) {
    b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.life <= 0) { b.dead = true; continue; }
    if ((b.x - P.x) ** 2 + (b.y - P.y) ** 2 < (b.r + P.r) ** 2) { b.dead = true; P.hp -= b.dmg * P.shield; P.hurtT = 0.2; Snd.play('hurt'); }
  }
  const pr2 = P.pickup * P.pickup;
  for (const g of gems) {
    const dx = P.x - g.x, dy = P.y - g.y, d2 = dx * dx + dy * dy;
    if (!g.m && (d2 < pr2 || d2 > 1.6e6)) g.m = true;   // stray gems far behind drift back to you
    if (g.m) {
      g.sp += 1100 * dt; const d = Math.sqrt(d2) || 1, st = Math.min(d, (g.sp + 120) * dt);
      g.x += dx / d * st; g.y += dy / d * st;
      if (d < P.r + 8) { g.dead = true; P.xp += g.v * (practice ? 3 : 1); Snd.play('gem'); }
    }
  }
  for (const p of pickups) {
    if ((p.x - P.x) ** 2 + (p.y - P.y) ** 2 < (P.r + 18) ** 2) {
      p.dead = true;
      if (p.k === 'heart') { heal(35); burst(P.x, P.y, '#ff7a9c', 14, 160); }
      else { for (const g of gems) g.m = true; burst(P.x, P.y, '#ffe27a', 14, 160, 'star'); }
      Snd.play('pick');
    }
  }
  while (P.xp >= P.need) { P.xp -= P.need; P.lvl++; P.need = needFor(P.lvl); pending++; }
}
function updateParts(dt) {
  for (const p of parts) {
    p.life -= dt; if (p.life <= 0) { p.dead = true; continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.rot += dt * 4;
    if (p.k === 'petal') p.vy += 20 * dt;
  }
  for (const f of fx) { f.t += dt; if (f.t >= f.max) f.dead = true; }
  sweep(parts); sweep(fx);
}

// ---------- Input ----------
const joy = { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 }, keys = {};
cv.addEventListener('pointerdown', e => {
  if (state !== 'play' || joy.on) return;
  Object.assign(joy, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY });
  try { cv.setPointerCapture(e.pointerId); } catch (_) { }
});
cv.addEventListener('pointermove', e => {
  if (!joy.on || e.pointerId !== joy.id) return;
  joy.x = e.clientX; joy.y = e.clientY;
  const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy), M = 70;
  if (d > M) { joy.ox = joy.x - dx / d * M; joy.oy = joy.y - dy / d * M; }   // the base follows your thumb
});
const joyEnd = e => { if (e.pointerId === joy.id) { joy.on = false; joy.id = null; } };
cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd);
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if (k === 'escape' || k === 'p') togglePause();
  if (state === 'level' && ['1', '2', '3'].includes(k)) choose(+k - 1);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });
function inputVec() {
  if (joy.on) {
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy);
    if (d < 6) return [0, 0];
    const m = Math.min(1, d / 55); return [dx / d * m, dy / d * m];
  }
  let x = 0, y = 0;
  if (keys.a || keys.arrowleft) x--; if (keys.d || keys.arrowright) x++;
  if (keys.w || keys.arrowup) y--; if (keys.s || keys.arrowdown) y++;
  const d = Math.hypot(x, y); return d ? [x / d, y / d] : [0, 0];
}

// ---------- Update ----------
function update(dt) {
  T += dt;
  const [ix, iy] = inputVec();
  P.moving = ix || iy;
  if (P.moving) { P.x += ix * P.speed * dt; P.y += iy * P.speed * dt; const l = Math.hypot(ix, iy); P.fx = ix / l; P.fy = iy / l; if (Math.abs(ix) > 0.15) P.dir = ix < 0 ? -1 : 1; }
  heal(P.regen * dt); P.hurtT -= dt;
  spawner(dt);
  updateEnemies(dt);
  buildGrid(); separate(); smoothDraw(dt);
  eclipse = Math.max(0, eclipse - dt * 2);
  for (const w of P.weapons) WEAPONS[w.id].update(w, dt);
  updateBullets(dt); updateMisc(dt); updateParts(dt);
  for (const a of [enemies, bullets, ebullets, zones, strikes, rings, beams, gems, pickups]) sweep(a);
  if (banner && (banner.t -= dt) <= 0) banner = null;
  if (P.hp <= 0) { P.hp = 0; endGame(false); return; }
  if (winT > 0 && (winT -= dt) <= 0) { endGame(true); return; }
  if (pending > 0) openLevel();
}

// ---------- Rendering ----------
// ---------- Cached forest floor ----------
// The floor never changes, so it is painted once into a large offscreen image and slid into place
// at whole-pixel offsets each frame, instead of redrawing ~40 tiles of trees, grass and light patches.
const GM = 320;                                   // device-pixel margin around the screen
const gcv = document.createElement('canvas'), gctx = gcv.getContext('2d', { alpha: false });
let gZ = 0, gDPR = 0, gTx = 0, gTy = 0, groundPaints = 0;
function paintGround(cx, cy) {
  const w = Math.round(W * DPR) + GM * 2, h = Math.round(H * DPR) + GM * 2, s = DPR * Z;
  if (gcv.width !== w || gcv.height !== h) { gcv.width = w; gcv.height = h; }
  gZ = Z; gDPR = DPR; gTx = Math.round(w / 2 - cx * s); gTy = Math.round(h / 2 - cy * s);
  gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.fillStyle = '#143a31'; gctx.fillRect(0, 0, w, h);
  gctx.setTransform(s, 0, 0, s, gTx, gTy);
  drawGround(gctx, cx, cy, w / s / 2 + 200, h / s / 2 + 200);   // wide margin so light patches never pop in
  groundPaints++;
}
// Buffered drawing (experiment for Firefox on Android, where the game flickers but Chrome is smooth):
// draw the whole frame off-screen, then copy it to the visible canvas in one step, so a half-drawn
// frame can never be shown. On by default in Firefox; switchable in the pause menu.
const bcv = document.createElement('canvas'); let bctx = null;
function render() {
  if (!buffered) { renderScene(); return; }
  if (!bctx || bcv.width !== cv.width || bcv.height !== cv.height) { bcv.width = cv.width; bcv.height = cv.height; bctx = bcv.getContext('2d', { alpha: false }); }
  ctx = bctx;
  try { renderScene(); } finally { ctx = screenCtx; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bcv, 0, 0);
}
function renderScene() {
  // The camera sits exactly on the player. Per-frame easing judders when phone frame times are uneven.
  if (P) { camX = P.x; camY = P.y; } else { camX = realT * 18; camY = Math.sin(realT * 0.2) * 60; }
  // Shake is a smooth wobble (no random per-frame jumps, which read as flicker and double images).
  const sk = shakeOn ? shake : 0, sx = sk * Math.sin(realT * 47), sy = sk * Math.cos(realT * 39);
  // Snap the world to whole device pixels so thin lines don't shimmer as you move.
  const Tx = Math.round(DPR * (W / 2 - camX * Z + sx)), Ty = Math.round(DPR * (H / 2 - camY * Z + sy));
  let ox = Tx - gTx, oy = Ty - gTy;
  if (gZ !== Z || gDPR !== DPR || ox > 0 || oy > 0 || ox + gcv.width < cv.width || oy + gcv.height < cv.height) { paintGround(camX, camY); ox = Tx - gTx; oy = Ty - gTy; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(gcv, ox, oy);
  ctx.setTransform(DPR * Z, 0, 0, DPR * Z, Tx, Ty);
  const hw = W / Z / 2 + 60, hh = H / Z / 2 + 60;
  const vis = (x, y, r) => Math.abs(x - camX) < hw + r && Math.abs(y - camY) < hh + r;
  drawFireflies(hw, hh);
  if (!P) return;

  for (const z of zones) if (vis(z.x, z.y, z.r)) drawZone(z);
  for (const s of strikes) {
    const p = 1 - s.t / s.max;
    ctx.strokeStyle = s.color; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 0.18; ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * p, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  for (const g of gems) if (vis(g.x, g.y, 10)) {
    const col = g.v >= 10 ? '#ff9ad5' : g.v >= 3 ? '#9dff9d' : '#8fd8ff', s = g.v >= 10 ? 7 : g.v >= 3 ? 6 : 4.5;
    if (!lightFx) glowAt(ctx, g.x, g.y, s * 2.6, col, 0.55);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(g.x, g.y - s); ctx.lineTo(g.x + s * 0.7, g.y); ctx.lineTo(g.x, g.y + s); ctx.lineTo(g.x - s * 0.7, g.y); ctx.closePath(); ctx.fill();
  }
  for (const p of pickups) {
    const y = p.y + Math.sin(realT * 4) * 3;
    glowAt(ctx, p.x, y, 26, p.k === 'heart' ? '#ff7a9c' : '#ffe27a', 0.7);
    ctx.fillStyle = p.k === 'heart' ? '#ff5f8a' : '#ffe27a';
    p.k === 'heart' ? heartPath(ctx, p.x, y, 9) : starPath(ctx, p.x, y, 11, 5); ctx.fill();
  }
  for (const w of P.weapons) { const d = WEAPONS[w.id]; if (d.draw) d.draw(w); }
  for (const e of enemies) if (vis(e.x, e.y, e.r * 2)) drawEnemy(e, realT);
  if (P.hurtT > 0) glowAt(ctx, P.x, P.y - 8, 34, '#ff3f6a', 0.5 * Math.min(1, P.hurtT / 0.15));
  drawGirl(ctx, P.x, P.y, 1.15, P.ch, realT, P.dir, P.moving);
  const bw = 34, hpP = clamp(P.hp / P.maxHp, 0, 1);
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(P.x - bw / 2, P.y + 22, bw, 4.5);
  ctx.fillStyle = hpP > 0.35 ? '#7dff9a' : '#ff5f7a'; ctx.fillRect(P.x - bw / 2, P.y + 22, bw * hpP, 4.5);
  for (const w of P.weapons) { const d = WEAPONS[w.id]; if (d.drawTop) d.drawTop(w); }

  ctx.globalCompositeOperation = 'lighter';
  for (const bm of beams) drawBeam(bm);
  for (const b of bullets) if (vis(b.x, b.y, b.r + 20)) drawBullet(b);
  ctx.globalCompositeOperation = 'source-over';
  for (const b of ebullets) if (vis(b.x, b.y, 12)) { glowAt(ctx, b.x, b.y, b.r * 2.4, b.color, 0.9); ctx.fillStyle = '#2a0a30'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.55, 0, TAU); ctx.fill(); }
  for (const s of strikes) {
    const p = 1 - s.t / s.max, x = s.x + 160 * (1 - p), y = s.y - 320 * (1 - p);
    ctx.strokeStyle = s.color; ctx.lineWidth = 4; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(x + 40, y - 80); ctx.lineTo(x, y); ctx.stroke(); ctx.globalAlpha = 1;
    glowAt(ctx, x, y, 22, s.color, 1); ctx.fillStyle = '#fff'; starPath(ctx, x, y, 8, 3.5); ctx.fill();
  }
  for (const r of rings) {
    const a = 1 - r.r / r.maxR;
    ctx.strokeStyle = r.color; ctx.globalAlpha = a; ctx.lineWidth = 12 * a + 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
  for (const f of fx) drawFx(f);
  ctx.globalCompositeOperation = 'lighter';
  for (const p of parts) drawPart(p);
  ctx.globalCompositeOperation = 'source-over';

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (eclipse > 0) drawEclipse();
  if (flash > 0) { ctx.fillStyle = `rgba(255,250,240,${Math.min(0.85, flash)})`; ctx.fillRect(0, 0, W, H); }
  if (state === 'evolve') drawEvolve();
  else drawHUD();
}
function drawFireflies(hw, hh) {
  if (lightFx) return;
  for (let i = 0; i < 26; i++) {
    const w = hw * 2, h = hh * 2;
    const wx = hsh(i, 0, 7) * w + realT * 14 * (hsh(i, 1, 7) - 0.5) * 4, wy = hsh(i, 2, 7) * h + Math.sin(realT * 0.7 + i) * 30 - realT * 6;
    const x = camX - hw + ((wx - (camX - hw)) % w + w) % w, y = camY - hh + ((wy - (camY - hh)) % h + h) % h;   // drift with the world, wrap off-screen
    glowAt(ctx, x, y, 10, i % 3 ? '#e8ff9a' : '#ffd6f0', 0.35 + 0.35 * Math.sin(realT * 3 + i * 1.7));
  }
}
function drawZone(z) {
  const p = z.life / z.max, grow = Math.min(1, (1 - p) * 6), fade = Math.min(1, z.life / 0.3), c = ctx;
  if (z.kind === 'vine') {
    c.globalAlpha = 0.25 * fade; c.fillStyle = '#3fa86b'; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.fill();
    c.globalAlpha = fade; c.strokeStyle = '#2f7a48'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7 + z.x, bx = z.x + Math.cos(a) * z.r * 0.6, by = z.y + Math.sin(a) * z.r * 0.6;
      c.moveTo(bx, by); c.quadraticCurveTo(bx + 8, by - 12 * grow, bx + 2, by - 22 * grow);
    }
    c.stroke();
    c.fillStyle = '#9be08a'; for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + z.x, bx = z.x + Math.cos(a) * z.r * 0.6 + 2, by = z.y + Math.sin(a) * z.r * 0.6 - 22 * grow; c.beginPath(); c.moveTo(bx - 3, by + 4); c.lineTo(bx, by - 5); c.lineTo(bx + 3, by + 4); c.fill(); }
    c.fillStyle = '#ffb3d9'; c.beginPath(); c.arc(z.x, z.y - 4, 3.5 * grow, 0, TAU); c.fill();
    c.globalAlpha = 1;
  } else {
    glowAt(c, z.x, z.y, z.r * 1.2, '#7a2fd0', 0.45 * fade);
    c.globalAlpha = 0.8 * fade; c.strokeStyle = '#d9a6ff'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(z.x, z.y, z.r * grow, 0, TAU); c.stroke();
    c.save(); c.translate(z.x, z.y); c.rotate(realT * 0.25);
    c.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 2 * TAU / 5, d = z.r * 0.78 * grow; i ? c.lineTo(Math.cos(a) * d, Math.sin(a) * d) : c.moveTo(Math.cos(a) * d, Math.sin(a) * d); } c.stroke();
    c.setLineDash([4, 6]); c.beginPath(); c.arc(0, 0, z.r * 0.86 * grow, 0, TAU); c.stroke(); c.setLineDash([]);
    c.restore(); c.globalAlpha = 1;
  }
}
function drawBullet(b) {
  const c = ctx;
  switch (b.kind) {
    case 'arrow': {
      const l = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / l, uy = b.vy / l;
      c.strokeStyle = b.color; c.lineWidth = b.r * 0.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(b.x - ux * 26, b.y - uy * 26); c.lineTo(b.x, b.y); c.stroke();
      glowAt(c, b.x, b.y, b.r * 3, b.color, 0.9); c.fillStyle = '#fff'; starPath(c, b.x, b.y, b.r, b.r * 0.45); c.fill(); break;
    }
    case 'bolt': glowAt(c, b.x, b.y, 12, '#7ff0e0', 1); c.fillStyle = '#e8fffb'; c.beginPath(); c.arc(b.x, b.y, 2.5, 0, TAU); c.fill(); break;
    case 'shard': {
      c.fillStyle = `hsl(${(b.hue + realT * 200) % 360},100%,72%)`;
      c.save(); c.translate(b.x, b.y); c.rotate(realT * 8 + b.hue); c.beginPath(); c.moveTo(0, -b.r * 1.5); c.lineTo(b.r * 0.8, 0); c.lineTo(0, b.r * 1.5); c.lineTo(-b.r * 0.8, 0); c.closePath(); c.fill(); c.restore();
      glowAt(c, b.x, b.y, b.r * 2.6, '#9ff3ff', 0.6); break;
    }
    case 'heart': glowAt(c, b.x, b.y, b.r * 2.6, '#ff6fae', 0.9); c.fillStyle = '#ffd0e6'; heartPath(c, b.x, b.y, b.r * 0.8); c.fill(); break;
    case 'bubble': {
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = 'rgba(210,240,255,.85)'; c.lineWidth = 2; c.fillStyle = 'rgba(160,215,255,.18)';
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.22, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter'; break;
    }
    case 'petal': {
      c.fillStyle = b.color; c.save(); c.translate(b.x, b.y); c.rotate(b.spin + realT * 5);
      c.beginPath(); c.ellipse(0, 0, b.r, b.r * 0.55, 0, 0, TAU); c.fill(); c.restore(); break;
    }
    default: glowAt(c, b.x, b.y, b.r * 2.5, b.color, 1);
  }
}
function drawBeam(bm) {
  const c = ctx, p = bm.life / bm.max, ex = bm.x + Math.cos(bm.a) * bm.len, ey = bm.y + Math.sin(bm.a) * bm.len;
  c.lineCap = 'round';
  if (bm.kind === 'nova') {
    const a = Math.min(1, p * 3);
    c.globalAlpha = 0.35 * a; c.strokeStyle = '#7a5cff'; c.lineWidth = bm.w * 1.8; c.beginPath(); c.moveTo(bm.x, bm.y); c.lineTo(ex, ey); c.stroke();
    c.globalAlpha = 0.7 * a; c.strokeStyle = bm.color; c.lineWidth = bm.w; c.stroke();
    c.globalAlpha = a; c.strokeStyle = '#ffffff'; c.lineWidth = bm.w * 0.35; c.stroke();
    c.globalAlpha = 1; glowAt(c, bm.x, bm.y, bm.w * 2.5, '#bfe3ff', a);
    if (Math.random() < 0.6) { const t = Math.random() * bm.len; part(bm.x + Math.cos(bm.a) * t, bm.y + Math.sin(bm.a) * t, rand(-80, 80), rand(-80, 80), 0.5, 6, pick(['#ffffff', '#bfe3ff', '#ffe27a']), 'star'); }
  } else {
    c.globalAlpha = p / 1; c.strokeStyle = bm.color; c.lineWidth = bm.w; c.beginPath(); c.moveTo(bm.x, bm.y); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = bm.w * 0.35; c.stroke(); c.globalAlpha = 1;
  }
}
function drawFx(f) {
  const c = ctx, p = f.t / f.max;
  if (f.k === 'swing') {
    const a0 = f.a - 1.25, a1 = f.a - 1.25 + 2.5 * Math.min(1, p * 2);
    c.globalAlpha = 0.5 * (1 - p); c.fillStyle = f.color;
    c.beginPath(); c.moveTo(f.x, f.y); c.arc(f.x, f.y, f.r, a0, a1); c.closePath(); c.fill();
    c.globalAlpha = 1 - p; c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y, f.r, a0, a1); c.stroke();
    const hx = f.x + Math.cos(a1) * f.r * 0.85, hy = f.y + Math.sin(a1) * f.r * 0.85;
    c.fillStyle = f.star ? '#ffe27a' : '#ff8fc8';
    if (f.star) { starPath(c, hx, hy, 20, 9, 5, a1); c.fill(); } else { c.save(); c.translate(hx, hy); c.rotate(a1); c.beginPath(); c.roundRect(-10, -14, 20, 28, 6); c.fill(); c.restore(); }
    c.globalAlpha = 1;
  } else if (f.k === 'boom') {
    glowAt(c, f.x, f.y, f.r * (0.6 + p), f.color, 0.8 * (1 - p));
    c.globalAlpha = 1 - p; c.strokeStyle = f.color; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, f.r * (0.3 + 0.7 * p), 0, TAU); c.stroke(); c.globalAlpha = 1;
  } else if (f.k === 'pulse') {
    c.globalAlpha = 0.7 * (1 - p); c.strokeStyle = f.color; c.lineWidth = 5; c.beginPath(); c.arc(f.x, f.y, f.r * p, 0, TAU); c.stroke(); c.globalAlpha = 1;
  } else if (f.k === 'ring') {
    c.globalAlpha = 1 - p; c.strokeStyle = f.color; c.lineWidth = 30 * (1 - p) + 2; c.beginPath(); c.arc(f.x, f.y, f.r * p, 0, TAU); c.stroke(); c.globalAlpha = 1;
  }
}
function drawPart(p) {
  const c = ctx, a = p.life / p.max;
  if (p.k === 's') { if (!lightFx) glowAt(c, p.x, p.y, p.size * 2.5, p.color, a); return; }
  c.globalAlpha = a; c.fillStyle = p.color;
  if (p.k === 'star') { starPath(c, p.x, p.y, p.size, p.size * 0.42, 4, p.rot); c.fill(); }
  else if (p.k === 'note') { c.beginPath(); c.ellipse(p.x, p.y, p.size * 0.6, p.size * 0.45, -0.4, 0, TAU); c.fill(); c.fillRect(p.x + p.size * 0.45, p.y - p.size * 1.8, 1.8, p.size * 1.8); }
  else if (p.k === 'rune') { c.strokeStyle = p.color; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, p.size, 0, TAU); c.moveTo(p.x - p.size, p.y); c.lineTo(p.x + p.size, p.y); c.moveTo(p.x, p.y - p.size); c.lineTo(p.x, p.y + p.size); c.stroke(); }
  else if (p.k === 'petal') { c.beginPath(); c.ellipse(p.x, p.y, p.size, p.size * 0.5, p.rot, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}
function drawEclipse() {
  const c = ctx, mx = W / 2, my = Math.min(H * 0.22, 160);
  c.fillStyle = `rgba(24,4,48,${0.5 * eclipse})`; c.fillRect(0, 0, W, H);
  c.globalAlpha = eclipse; glowAt(c, mx, my, 120, '#b46bff', 1);
  c.fillStyle = '#fff2c8'; c.beginPath(); c.arc(mx, my, 46, 0, TAU); c.fill();
  c.fillStyle = '#12061f'; c.beginPath(); c.arc(mx + 10 * (1 - eclipse), my, 44, 0, TAU); c.fill();
  c.globalAlpha = 1;
}
function drawHUD() {
  const c = ctx;
  c.fillStyle = 'rgba(20,8,40,.65)'; c.fillRect(0, 0, W, 10);
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#ff7ab8'); g.addColorStop(1, '#b46bff');
  c.fillStyle = g; c.fillRect(0, 0, W * clamp(P.xp / P.need, 0, 1), 10);
  c.fillStyle = '#fff'; c.textBaseline = 'top'; c.font = '600 18px Fredoka, sans-serif';
  c.textAlign = 'left'; c.fillText('Lv ' + P.lvl, 12, 16);
  c.textAlign = 'center'; const tm = Math.floor(T); c.fillText(String(Math.floor(tm / 60)).padStart(2, '0') + ':' + String(tm % 60).padStart(2, '0'), W / 2, 16);
  c.font = '14px Fredoka, sans-serif'; c.textAlign = 'right'; c.fillText(kills + ' defeated', W - 66, 20);
  // weapon and charm slots
  let x = 12, y = 42; const s = 30;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < MAX_WEAPONS; i++) {
    const w = P.weapons[i], d = w && WEAPONS[w.id];
    c.fillStyle = 'rgba(20,8,40,.6)'; c.beginPath(); c.roundRect(x, y, s, s, 8); c.fill();
    if (d) {
      c.strokeStyle = w.evo ? `hsl(${(realT * 160) % 360},100%,70%)` : d.color; c.lineWidth = w.evo ? 2.5 : 1.5; c.stroke();
      c.fillStyle = d.color; c.font = '17px Fredoka, sans-serif'; c.fillText(G(d.g), x + s / 2, y + s / 2 - 1);
      c.fillStyle = '#fff'; c.font = '600 10px Fredoka, sans-serif'; c.fillText(w.evo ? '★' : w.lvl, x + s - 5, y + s - 5);
    }
    x += s + 4;
  }
  x = 12; y += s + 4;
  for (const id in P.pas) {
    const d = PASSIVES[id];
    c.fillStyle = 'rgba(20,8,40,.6)'; c.beginPath(); c.arc(x + 11, y + 11, 11, 0, TAU); c.fill();
    c.fillStyle = d.color; c.font = '13px Fredoka, sans-serif'; c.fillText(G(d.g), x + 11, y + 11);
    c.fillStyle = '#fff'; c.font = '600 9px Fredoka, sans-serif'; c.fillText(P.pas[id], x + 20, y + 20);
    x += 26;
  }
  // boss bar
  const boss = enemies.find(e => e.boss && !e.dead);
  if (boss) {
    const bw = Math.min(W - 40, 420), bx = (W - bw) / 2, by = H - 46;
    c.fillStyle = 'rgba(20,8,40,.75)'; c.beginPath(); c.roundRect(bx, by, bw, 14, 7); c.fill();
    c.fillStyle = boss.pc; c.beginPath(); c.roundRect(bx, by, bw * clamp(boss.hp / boss.max, 0, 1), 14, 7); c.fill();
    c.fillStyle = '#fff'; c.font = '600 15px Fredoka, sans-serif'; c.textBaseline = 'bottom'; c.fillText(boss.name, W / 2, by - 3);
  }
  if (banner) {
    const a = Math.min(1, banner.t * 2, (3.2 - banner.t) * 4);
    c.globalAlpha = a; c.textBaseline = 'middle'; c.font = `700 ${Math.min(40, W / 12)}px Fredoka, sans-serif`;
    c.lineWidth = 6; c.strokeStyle = '#2a1440'; c.strokeText(banner.text, W / 2, H * 0.3); c.fillStyle = '#ffe27a'; c.fillText(banner.text, W / 2, H * 0.3);
    if (banner.sub) { c.font = '17px Fredoka, sans-serif'; c.lineWidth = 4; c.strokeText(banner.sub, W / 2, H * 0.3 + 32); c.fillStyle = '#fff'; c.fillText(banner.sub, W / 2, H * 0.3 + 32); }
    c.globalAlpha = 1;
  }
  if (joy.on && state === 'play') {
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(joy.ox, joy.oy, 56, 0, TAU); c.stroke();
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.min(56, Math.hypot(dx, dy)), l = Math.hypot(dx, dy) || 1;
    c.fillStyle = 'rgba(255,170,215,.55)'; c.beginPath(); c.arc(joy.ox + dx / l * d, joy.oy + dy / l * d, 24, 0, TAU); c.fill();
  }
}

// ---------- Evolution cinematic ----------
function doEvolve(w) {
  const d = WEAPONS[w.id];
  w.evo = true; w.cd = 0;
  if (w.id === 'bubbles') P.shield = 0.6;
  P.evos.push(d.evo);
  evoState = { t: 0, name: d.evo, from: d.name, color: d.color, done: false };
  state = 'evolve'; joy.on = false; Snd.play('evolve');
}
function updateEvolve(rdt) {
  const s = evoState; s.t += rdt;
  if (s.t < 1.5 && Math.random() < 0.9) { const a = Math.random() * TAU, r = rand(120, 260); part(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, -Math.cos(a) * r * 2, -Math.sin(a) * r * 2, 0.45, 6, pick([s.color, '#ffffff', '#ffe27a']), 'star'); }
  if (!s.done && s.t >= 1.5) {
    s.done = true; flash = 1; shake = 18;
    buildGrid();
    query(P.x, P.y, 560, e => { if (e.boss) hit(e, 900, P.x, P.y, 0); else kill(e); });
    for (let i = 0; i < 160; i++) { const a = Math.random() * TAU, sp = rand(100, 900); part(P.x, P.y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.6, 1.3), rand(4, 9), pick([s.color, '#ffffff', '#ffe27a', '#ff9ac8', '#9fd4ff']), pick(['star', 's', 'star'])); }
    fx.push({ k: 'ring', x: P.x, y: P.y, r: 700, t: 0, max: 0.8, color: s.color });
    sweep(enemies);
  }
  if (s.t >= 2.7) { evoState = null; state = 'play'; slowmo = 0.7; if (pending > 0) openLevel(); }
}
function drawEvolve() {
  const c = ctx, s = evoState, t = s.t, px = W / 2 + (P.x - camX) * Z, py = H / 2 + (P.y - camY) * Z;
  const k = Math.min(1, t * 2);
  c.fillStyle = `rgba(16,4,32,${0.65 * k * (s.done ? Math.max(0, 1 - (t - 1.5) * 1.2) : 1)})`; c.fillRect(0, 0, W, H);
  c.save(); c.translate(px, py); c.rotate(t * 0.8); c.globalCompositeOperation = 'lighter';
  const L = Math.hypot(W, H);
  for (let i = 0; i < 18; i++) {
    c.rotate(TAU / 18); c.globalAlpha = 0.18 * k * (s.done ? Math.max(0, 1 - (t - 1.5)) : 1);
    c.fillStyle = i % 2 ? s.color : '#ffffff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, -L * 0.06); c.lineTo(L, L * 0.06); c.closePath(); c.fill();
  }
  c.restore(); c.globalAlpha = 1;
  if (!s.done) { glowAt(c, px, py, 60 + t * 60, s.color, 0.9); glowAt(c, px, py, 40 + t * 30, '#ffffff', 0.8); }
  c.globalCompositeOperation = 'source-over';
  const pop = t < 0.4 ? t / 0.4 : 1, sc = 0.6 + 0.4 * (1 - (1 - pop) ** 3) + (s.done ? Math.min(0.15, (t - 1.5) * 0.3) : 0);
  c.save(); c.translate(W / 2, H * 0.72); c.scale(sc, sc); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '600 18px Fredoka, sans-serif'; c.fillStyle = '#ffffff'; c.globalAlpha = pop; c.fillText(s.from + ' evolves into', 0, -40);
  c.font = `700 ${Math.min(52, W / 10)}px Fredoka, sans-serif`; c.lineWidth = 8; c.strokeStyle = '#2a1440'; c.strokeText(s.name, 0, 0);
  const g = c.createLinearGradient(-200, 0, 200, 0); g.addColorStop(0, '#ff9ac8'); g.addColorStop(0.5, '#ffe27a'); g.addColorStop(1, '#9fd4ff');
  c.fillStyle = g; c.fillText(s.name, 0, 0); c.restore(); c.globalAlpha = 1;
}

// ---------- Level-up ----------
function makeChoices() {
  const out = P.weapons.filter(w => !w.evo && w.lvl >= MAX_WLVL && (P.pas[WEAPONS[w.id].pas] || 0) > 0).slice(0, 1).map(w => ({ t: 'evo', id: w.id }));
  const pool = [];
  for (const w of P.weapons) if (!w.evo && w.lvl < MAX_WLVL) pool.push({ t: 'w', id: w.id, wt: 3 });
  if (P.weapons.length < MAX_WEAPONS) for (const id of WEAPON_IDS) if (!P.weapons.some(w => w.id === id)) pool.push({ t: 'w', id, wt: 1.3 });
  for (const id in PASSIVES) if ((P.pas[id] || 0) < MAX_PLVL) pool.push({ t: 'p', id, wt: P.weapons.some(w => WEAPONS[w.id].pas === id && !w.evo) ? 2.4 : 1.1 });
  while (out.length < 3 && pool.length) {
    let r = Math.random() * pool.reduce((a, b) => a + b.wt, 0), i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].wt; if (r <= 0) break; }
    out.push(pool.splice(i, 1)[0]);
  }
  if (out.length < 3) out.push({ t: 'treat' });
  return out;
}
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function cardHTML(c, i) {
  let g, name, tag, desc, extra, color, cls = 'card';
  if (c.t === 'evo') {
    const d = WEAPONS[c.id]; cls += ' evo'; g = d.g; color = d.color; name = d.evo; tag = 'Evolution!'; desc = d.evoDesc; extra = d.name + ' + ' + PASSIVES[d.pas].name;
  } else if (c.t === 'w') {
    const d = WEAPONS[c.id], w = P.weapons.find(x => x.id === c.id); g = d.g; color = d.color; name = d.name;
    tag = w ? 'Level ' + (w.lvl + 1) + (w.lvl + 1 === MAX_WLVL ? ' (max)' : '') : 'New weapon';
    desc = w ? d.up : d.desc; extra = 'Evolves with ' + PASSIVES[d.pas].name + ' into ' + d.evo;
  } else if (c.t === 'p') {
    const d = PASSIVES[c.id], l = P.pas[c.id] || 0; g = d.g; color = d.color; name = d.name; tag = l ? 'Level ' + (l + 1) : 'New charm'; desc = d.desc;
    extra = 'Evolves ' + WEAPON_IDS.filter(id => WEAPONS[id].pas === c.id).map(id => WEAPONS[id].name).join(' and ');
  } else { g = '♨'; color = '#ffc9a8'; name = 'Sweet Treat'; tag = 'Snack break'; desc = 'Restore 40 health and gain 4% damage.'; extra = 'Everything else is maxed!'; }
  return `<button class="${cls}" data-i="${i}" style="--c:${color}"><span class="ic">${G(g)}</span><span class="tx"><i>${esc(tag)}</i><b>${esc(name)}</b><span>${esc(desc)}</span><small>${esc(extra)}</small></span></button>`;
}
function openLevel() {
  state = 'level'; joy.on = false; joy.id = null;
  choices = makeChoices();
  $('lvlTitle').textContent = choices[0].t === 'evo' ? 'Evolution ready!' : 'Level ' + (P.lvl - pending + 1) + '!';
  $('cards').innerHTML = choices.map(cardHTML).join('');
  $('lvl').classList.remove('hidden'); $('pbtn').classList.add('hidden');
  cardsReadyAt = performance.now() + 350;      // stop a stray tap from picking a card by accident
  Snd.play('level');
}
function choose(i) {
  if (state !== 'level' || performance.now() < cardsReadyAt || !choices[i]) return;
  const c = choices[i]; pending--;
  $('lvl').classList.add('hidden'); $('pbtn').classList.remove('hidden');
  if (c.t === 'evo') { doEvolve(P.weapons.find(w => w.id === c.id)); return; }
  if (c.t === 'w') { const w = P.weapons.find(x => x.id === c.id); if (w) w.lvl++; else P.weapons.push({ id: c.id, lvl: 1, cd: 0.3 }); }
  else if (c.t === 'p') { P.pas[c.id] = (P.pas[c.id] || 0) + 1; recalc(); }
  else { heal(40); P.bonusDmg += 0.04; recalc(); }
  Snd.play('pick');
  if (pending > 0) openLevel(); else state = 'play';
}
$('cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) choose(+b.dataset.i); });

// ---------- Menus ----------
function buildMenu() {
  $('chars').innerHTML = CHARS.map((ch, i) => `<button class="ch${i === charIdx ? ' sel' : ''}" data-i="${i}"><canvas width="152" height="152"></canvas><b>${ch.name}</b><span>${ch.role} · ${WEAPONS[ch.weapon].name}</span><small>${ch.bonus}</small></button>`).join('');
  drawPortraits();
}
function drawPortraits() {
  document.querySelectorAll('.ch canvas').forEach((cnv, i) => {
    const c = cnv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 152, 152);
    drawGirl(c, 76, 98, 3, CHARS[i], realT, 1, false, false);
  });
}
$('chars').addEventListener('click', e => {
  const b = e.target.closest('.ch'); if (!b) return;
  charIdx = +b.dataset.i;
  document.querySelectorAll('.ch').forEach((el, i) => el.classList.toggle('sel', i === charIdx));
});
$('chars').addEventListener('dblclick', e => { if (e.target.closest('.ch')) startGame(); });
$('practice').addEventListener('click', () => { practice = !practice; $('practice').setAttribute('aria-pressed', practice); $('practice').textContent = 'Practice mode: ' + (practice ? 'triple XP' : 'off'); });
$('start').addEventListener('click', () => startGame());
$('pbtn').addEventListener('click', togglePause);
$('resume').addEventListener('click', togglePause);
$('shake').addEventListener('click', () => { shakeOn = !shakeOn; $('shake').textContent = 'Screen shake: ' + (shakeOn ? 'on' : 'off'); try { localStorage.setItem('sg-shake', shakeOn ? 'on' : 'off'); } catch (_) { } });
$('buf').addEventListener('click', () => { buffered = !buffered; $('buf').textContent = 'Buffered drawing: ' + (buffered ? 'on' : 'off'); try { localStorage.setItem('sg-buf', buffered ? 'on' : 'off'); } catch (_) { } });
$('fx').addEventListener('click', () => { lightFx = !lightFx; $('fx').textContent = 'Effects: ' + (lightFx ? 'light' : 'full'); try { localStorage.setItem('sg-fx', lightFx ? 'light' : 'full'); } catch (_) { } });
$('sound').addEventListener('click', () => { Snd.muted = !Snd.muted; $('sound').textContent = 'Sound: ' + (Snd.muted ? 'off' : 'on'); });
$('quit').addEventListener('click', () => { $('pause').classList.add('hidden'); toMenu(); });
$('again').addEventListener('click', () => startGame());
$('choose').addEventListener('click', toMenu);

function togglePause() {
  if (state === 'play') {
    state = 'pause'; joy.on = false; joy.id = null;
    $('book').innerHTML = WEAPON_IDS.map(id => {
      const d = WEAPONS[id], w = P.weapons.find(x => x.id === id), cls = w ? (w.evo ? 'rec done' : 'rec own') : 'rec';
      const st = w ? (w.evo ? ' · evolved!' : ' · Lv ' + w.lvl + (P.pas[d.pas] ? ', charm held' : '')) : '';
      return `<div class="${cls}" style="--c:${d.color}"><span class="ic">${G(d.g)}</span><span><b>${d.evo}</b>${d.name} + ${PASSIVES[d.pas].name}${st}</span></div>`;
    }).join('');
    $('perf').textContent = BUILD + ' · ' + (/Firefox/i.test(navigator.userAgent) ? 'Firefox' : 'not Firefox') + ' · ' + frameStats();
    $('pause').classList.remove('hidden'); $('pbtn').classList.add('hidden');
  } else if (state === 'pause') {
    state = 'play'; $('pause').classList.add('hidden'); $('pbtn').classList.remove('hidden');
  }
}
function toMenu() {
  state = 'menu'; P = null;
  for (const id of ['lvl', 'pause', 'end']) $(id).classList.add('hidden');
  $('pbtn').classList.add('hidden'); $('menu').classList.remove('hidden'); buildMenu();
}
function startGame() {
  Snd.init();
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); } catch (_) { }
  const ch = CHARS[charIdx];
  P = { x: 0, y: 0, r: 14, ch, hp: 100, maxHp: 100, xp: 0, lvl: 1, need: needFor(1), fx: 1, fy: 0, dir: 1, moving: false,
    weapons: [{ id: ch.weapon, lvl: 1, cd: 0.3 }], pas: {}, bCd: 1, bArea: 0, bSpd: 0, bDmg: 0, bHp: 0, bRegen: 0, bonusDmg: 1, shield: 1, hurtT: 0, evos: [] };
  ch.apply(P); recalc(); P.hp = P.maxHp;
  enemies = []; bullets = []; ebullets = []; zones = []; strikes = []; rings = []; beams = []; parts = []; gems = []; pickups = []; fx = [];
  T = 0; kills = 0; shake = 0; flash = 0; eclipse = 0; slowmo = 0; camX = 0; camY = 0; pending = 0; spawnAcc = 0;
  stirDone = false; owlDone = false; queenDone = false; swarmIdx = 0; winT = 0; banner = null; evoState = null;
  for (const id of ['menu', 'lvl', 'pause', 'end']) $(id).classList.add('hidden');
  $('pbtn').classList.remove('hidden');
  state = 'play'; showBanner(ch.name + ', transform!', 'Drag anywhere to move');
}
function endGame(win) {
  state = 'end'; joy.on = false;
  $('pbtn').classList.add('hidden');
  $('endTitle').textContent = win ? 'The grove is saved!' : 'Stardust fades...';
  $('endSub').textContent = win ? P.ch.name + ' defeated the Withering Queen.' : P.ch.name + ' was overwhelmed. Try another build!';
  const tm = Math.floor(T);
  $('endStats').innerHTML = `<div><b>${Math.floor(tm / 60)}:${String(tm % 60).padStart(2, '0')}</b>survived</div><div><b>${P.lvl}</b>level</div><div><b>${kills}</b>defeated</div>` +
    `<div class="wide">${P.evos.length ? 'Evolutions: ' + P.evos.join(', ') : 'No evolutions this run. Max a weapon and pick up its charm.'}</div>`;
  $('end').classList.remove('hidden');
  if (win) Snd.play('win');
}

// ---------- Main loop ----------
let lastT = performance.now(), portraitT = 0;
const ftimes = new Float32Array(180); let fti = 0;
function frameStats() {
  const a = Array.from(ftimes).filter(v => v > 0 && v < 1000); if (!a.length) return '';
  const avg = a.reduce((x, y) => x + y, 0) / a.length, slow = a.filter(v => v > avg * 1.6).length;
  return `${Math.round(1000 / avg)} fps, slowest frame ${Math.round(Math.max(...a))} ms, ${slow} hitches in the last ${a.length} frames`;
}
function frame(now) {
  const raw = now - lastT, rdt = Math.min(0.05, raw / 1000); lastT = now; realT += rdt;
  ftimes[fti++ % ftimes.length] = raw;
  shake = Math.max(0, shake - 30 * rdt); flash = Math.max(0, flash - 1.5 * rdt);
  if (state === 'play') { let dt = Math.min(rdt, 0.033); if (slowmo > 0) { slowmo -= rdt; dt *= 0.45; } update(dt); }
  else if (state === 'evolve') { updateEvolve(rdt); updateParts(rdt); }
  render();
  if (state === 'menu' && (portraitT += rdt) > 0.05) { portraitT = 0; drawPortraits(); }
  requestAnimationFrame(frame);
}
$('shake').textContent = 'Screen shake: ' + (shakeOn ? 'on' : 'off');
$('fx').textContent = 'Effects: ' + (lightFx ? 'light' : 'full');
$('buf').textContent = 'Buffered drawing: ' + (buffered ? 'on' : 'off');
$('build').textContent = BUILD;
buildMenu();
requestAnimationFrame(frame);
// Test hook for automated checks; harmless in play.
window.__sg = { get state() { return state; }, get P() { return P; }, get T() { return T; }, choose, startGame, get enemies() { return enemies; }, get choices() { return choices; }, set cardsReadyAt(v) { cardsReadyAt = v; },
  get groundPaints() { return groundPaints; }, build: BUILD,
  step(n, dt = 1 / 30) { for (let i = 0; i < n; i++) { if (state === 'play') update(dt); else if (state === 'evolve') { updateEvolve(dt); updateParts(dt); } else if (state === 'level') { cardsReadyAt = 0; choose(0); } else break; } render(); } };
