// Core loop: state, input, spawning, combat systems, rendering, HUD and menus.
const BUILD = 'Build 20 (cooler running, trial)';
const cv = document.getElementById('c'), screenCtx = cv.getContext('2d', { alpha: false });
let ctx = screenCtx;   // the drawing target; swapped to an off-screen buffer when buffered drawing is on   // opaque canvas: less compositor work on Android
const $ = id => document.getElementById(id);
let W = 0, H = 0, DPR = 1, Z = 1;
// Draw at the screen's real pixel density (up to 3x). Drawing at 2x and letting the phone stretch it
// resampled every scrolled frame differently, which showed as flickering trees and foliage.
// Phone saver (Build 13, on by default) caps this at 2x: about 40% fewer pixels to fill on a typical 2.6-3x phone.
let phoneSaver = true; try { phoneSaver = localStorage.getItem('sg-saver') !== 'off'; } catch (_) { }
const maxDPR = () => Math.min(window.devicePixelRatio || 1, phoneSaver ? 2 : 3);
function resize() {
  if (W === innerWidth && H === innerHeight && DPR === maxDPR()) return;
  DPR = maxDPR(); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  Z = clamp(Math.min(W, H) / 620, 0.55, 1.25);
}
addEventListener('resize', resize); resize();

// ---------- State ----------
let state = 'menu';            // menu | play | level | pause | evolve | end
let P = null, charIdx = 0, practice = false;
let enemies = [], bullets = [], ebullets = [], zones = [], strikes = [], rings = [], beams = [], parts = [], gems = [], pickups = [], fx = [];
let shakeOn = true, lightFx = false, coolFx = false, stampFoes = false, buffered = /Firefox/i.test(navigator.userAgent);
let dmgNums = true, enemyBars = true;   // settings: floating damage numbers, health bars over hurt foes
let fast2x = false;   // 2x game speed: the world updates twice per frame (menus and animations stay at normal speed)
try { shakeOn = localStorage.getItem('sg-shake') !== 'off'; { const f = localStorage.getItem('sg-fx'); lightFx = f === 'light'; coolFx = f === 'cooler'; } stampFoes = localStorage.getItem('sg-foeart') === 'stamp'; const b = localStorage.getItem('sg-buf'); if (b) buffered = b === 'on';
  dmgNums = localStorage.getItem('sg-dnum') !== 'off'; enemyBars = localStorage.getItem('sg-ebar') !== 'off'; fast2x = localStorage.getItem('sg-speed') === '2'; } catch (_) { }
// Damage attribution for the pause-menu breakdown: the weapon whose attack is being processed right now.
// Everything a weapon creates is tagged with its id (src), so explosions and splits count for it too.
let curSrc = null, dmgTexts = [];
let stSoft = false;   // Build 18: true while a gentle hit lands (damage over time, lulling clouds): it does not wake a sleeping foe or shatter a frozen one (status.js)
const MAX_CHARMS = 6;   // charms are capped like the six weapon slots
let T = 0, realT = 0, kills = 0, shake = 0, flash = 0, eclipse = 0, slowmo = 0, camX = 0, camY = 0;
let pending = 0, spawnAcc = 0, stirDone = false, owlDone = false, queenDone = false, swarmIdx = 0, winT = 0, banner = null, evoState = null, choices = [], cardsReadyAt = 0;
// Run context: which stage and Night, multipliers, twists, and per-run counters.
let RUN = null, STAGE = STAGES[0], hazards = [], beamsMoon = [], coins = 0, bossKills = 0, eliteT = 0, moonT = 0, standT = 0, banishMode = false;
const MAXE = 290;   // foes alive at once; the Nightshade Curse raises it 20% a level (maxAlive)
let maxAlive = MAXE;
// "Cooler" effects (between full and light): full effects until the screen gets crowded, then fewer particles and
// damage numbers and smaller glows on shots and particles. Foes, warnings and enemy shots always look the same.
const CROWD_AT = 250;
const crowded = () => coolFx && enemies.length > CROWD_AT;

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
      if (e.dead || e.fan) continue;   // Build 18: Mimi's charmed fans are on her side, so weapons look past them
      const dx = e.x - x, dy = e.y - y, rr = r + e.r;
      if (dx * dx + dy * dy < rr * rr) fn(e, dx, dy);
    }
  }
}
function nearest(x, y, R, skip) {
  let b = null, bd = R * R;
  for (const e of enemies) {
    if (e.dead || e.fan || (skip && skip.has(e))) continue;
    const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; b = e; }
  }
  return b;
}
function randEnemy(x, y, R) {
  for (let i = 0; i < 12 && enemies.length; i++) {
    const e = enemies[(Math.random() * enemies.length) | 0];
    if (!e.dead && !e.fan && (e.x - x) ** 2 + (e.y - y) ** 2 < R * R) return e;
  }
  return null;
}

// ---------- Combat helpers ----------
function hit(e, d, ox, oy, f = 0) {
  if (e.dead) return;
  d *= P.dmgMul * (P.moonlit > 0 ? 1.3 : 1) * (e.armor || 1) * srcMul(curSrc);
  const lh = P.lbHit && curSrc ? P.lbHit[curSrc] : null, cc = P.critOff ? 0 : P.crit + (lh ? lh.crit : 0);   // Build 19: limit-break crit and knockback, per weapon
  let crit = false; if (cc && Math.random() < cc) { d *= 2; crit = true; }
  f *= P.knockMul * (lh ? lh.knock : 1); const dealt = Math.min(d, Math.max(0, e.hp)); e.hp -= d;   // no colour flash: under constant aura damage it read as blinking
  if (curSrc) P.dmgBy[curSrc] = (P.dmgBy[curSrc] || 0) + dealt;
  if (dmgNums) dmgNum(e, dealt, crit);
  if (f && !e.boss && !e.heavy) { const dx = e.x - ox, dy = e.y - oy, l = Math.hypot(dx, dy) || 1; e.kx += dx / l * f; e.ky += dy / l * f; }
  Snd.play('hit');
  if (P.gearWand && ++P.hitN % 10 === 0) { const x = e.x, y = e.y; setTimeout(() => { if (P && state === 'play') explode(x, y, 55, 12, '#ffe27a', 40); }, 0); }   // Epic wand starburst
  if (e.hp <= 0) kill(e);
}
// Per-weapon damage bonus from a full gear set (gearsets.js); fusions use the better of their two parts.
function srcMul(id) { return id ? (P.gmul && P.gmul[id] || 1) * (P.lbDmg && P.lbDmg[id] || 1) : 1; }   // gear set and limit break, per weapon
// Damage numbers: each foe shows at most one number every 0.25 s (adding up the hits in between), so a
// crowd under an aura doesn't turn into a wall of text.
function dmgNum(e, d, crit) {
  e.dnA = (e.dnA || 0) + d; if (crit) e.dnC = true;
  if ((e.dnT || 0) > realT && e.hp > 0) return;
  if (e.dnA >= 1 && dmgTexts.length < (lightFx ? 40 : crowded() ? 30 : 90)) dmgTexts.push({ x: (e.rx ?? e.x) + rand(-6, 6), y: (e.ry ?? e.y) - e.r - 4, v: Math.round(e.dnA), crit: !!e.dnC, t: 0 });
  e.dnA = 0; e.dnC = false; e.dnT = realT + 0.25;
}
function explode(x, y, r, d, color, f = 60, fn = null) {   // fn(e): Build 18, runs on every foe the blast hits (statuses)
  query(x, y, r, e => { hit(e, d, x, y, f); if (fn) fn(e); });
  burst(x, y, color, 8, r * 2.2);
  fx.push({ k: 'boom', x, y, r, t: 0, max: 0.3, color });
  Snd.play('boom');
}
function hurtMul() { return P.trans > 0 ? 0 : P.shield * (1 - 0.06 * (P.pas.lantern || 0)) * (1 - (P.meta.dr || 0)) * (P.gearRibbon && P.hp < P.maxHp / 2 ? 0.9 : 1); }   // ribbons: less damage taken (Build 16)
function heal(n) { P.hp = Math.min(P.maxHp, P.hp + n); }
function mkZone(o) { if (!o.src) o.src = curSrc; o.life *= P.dur; o.tt = 0; o.max = o.life; o.dead = false; return o; }
function shoot(o) {
  const b = Object.assign({ x: P.x, y: P.y, vx: 0, vy: 0, r: 5, dmg: 5, pierce: 0, life: 1, kind: 'dot', color: '#ffffff', knock: 40, bounce: 0, ex: 0, curl: 0, trail: 0, tt: 0, dead: false }, o);
  if (!b.src) b.src = curSrc;
  b.hit = new Set(); b.vx *= P.projSpd; b.vy *= P.projSpd; b.life *= P.projSpd; b.life0 = b.life;
  if (bullets.length < 650) bullets.push(b);
  return b;
}
function fireAt(a, sp, o) { return shoot(Object.assign({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }, o)); }
function part(x, y, vx, vy, life, size, color, k = 's') { if (parts.length < (lightFx ? 200 : crowded() ? 250 : 750)) parts.push({ x, y, vx, vy, life, max: life, size, color, k, rot: Math.random() * TAU }); }
function burst(x, y, color, n, sp, k = 's') { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = Math.random() * sp; part(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.3, 0.7), rand(2, 4), color, k); } }
function addGem(x, y, v) {
  if (gems.length > 380) {   // merge into a nearby gem so experience never strands far away
    let best = null, bd = Infinity;
    for (let i = 0; i < 10; i++) { const g = gems[(Math.random() * gems.length) | 0], d = (g.x - x) ** 2 + (g.y - y) ** 2; if (d < bd) { bd = d; best = g; } }
    best.v += v; best.x = x; best.y = y; return;
  }
  gems.push({ x, y, v, m: false, sp: 0, dead: false });
}
function addCoin(x, y, v) { gems.push({ x, y, v, coin: true, m: false, sp: 0, dead: false }); }
function kill(e) {
  e.dead = true; kills++;
  if (P.sigKill) P.sigKill(e);
  burst(e.x, e.y, e.pc, e.boss ? 80 : 6, e.boss ? 360 : 120);
  if (e.beh === 'split' && !e.small) for (let i = 0; i < 2; i++) { const c = spawn(e.type, e.x + rand(-12, 12), e.y + rand(-12, 12)); c.small = true; c.r *= 0.7; c.hp = c.max = e.max * 0.35; c.xp = 0; }
  if (e.beh === 'burst') for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, r: 6, dmg: 6 * RUN.dmgMul, life: 3, color: '#ffb347', dead: false }); }
  if (KILL2[e.beh]) KILL2[e.beh](e);   // Build 15: shots some new foes leave when defeated (stages2.js)
  if (RUN.twists.includes('bursting') && !e.boss && e.r < 16 && Math.random() < 0.3) hazards.push({ x: e.x, y: e.y, r: 24, life: 3, max: 3, dps: 8 * RUN.dmgMul, color: '#b8f27a', dead: false });
  if (e.elite) RUN.elites = (RUN.elites || 0) + 1;
  if (e.elite) { for (let i = 0; i < 4; i++) addCoin(e.x + rand(-40, 40), e.y + rand(-40, 40), 2); for (let i = 0; i < 6; i++) addGem(e.x + rand(-40, 40), e.y + rand(-40, 40), 5); pickups.push({ k: 'chest', x: e.x, y: e.y, dead: false }); showBanner('Elite defeated!', 'It dropped a treasure chest'); }
  if (e.boss) {
    bossKills++;
    for (let i = 0; i < 40; i++) addGem(e.x + rand(-70, 70), e.y + rand(-70, 70), 6);
    for (let i = 0; i < 8; i++) addCoin(e.x + rand(-60, 60), e.y + rand(-60, 60), 1);
    pickups.push({ k: 'heart', x: e.x - 30, y: e.y, dead: false }, { k: 'magnet', x: e.x + 30, y: e.y, dead: false });
    if (!e.final) pickups.push({ k: 'chest', x: e.x, y: e.y + 30, dead: false });
    shake = 16; flash = 0.7; Snd.play('boss');
    if (e.final && !enemies.some(o => o.final && !o.dead)) { winT = 2.5; showBanner(STAGE.win, e.name + ' is defeated'); }
  } else {
    addGem(e.x, e.y, e.xp);
    if (!e.small && Math.random() < 0.01) addCoin(e.x + 6, e.y, 1);
    if (Math.random() < 0.004) pickups.push({ k: 'heart', x: e.x, y: e.y, dead: false });
    if (Math.random() < 0.0015) pickups.push({ k: 'magnet', x: e.x, y: e.y, dead: false });
  }
}
function showBanner(text, sub = '') { banner = { text, sub, t: 3.2 }; }

// ---------- Player stats ----------
function recalc() {
  const g = k => P.pas[k] || 0;
  const M = P.meta;   // permanent bonuses from the Wish Garden, talents, girl level and gear
  P.cdMul = P.bCd * (1 - 0.08 * g('moon')) * (1 - M.cd);
  P.area = 1 + P.bArea + 0.1 * g('blossom') + M.area;
  P.pickup = 95 * (1 + 0.3 * g('clover') + M.pickup);
  P.speed = 165 * (1 + P.bSpd + 0.06 * g('clover') + M.speed);
  P.dmgMul = (1 + P.bDmg + 0.12 * g('tiara') + M.dmg) * P.bonusDmg;
  P.extra = Math.ceil(g('mirror') / 2);
  const old = P.maxHp; P.maxHp = 100 + P.bHp + 20 * g('rose') + M.hp; if (P.maxHp > old) P.hp += P.maxHp - old;
  P.regen = P.bRegen + 0.35 * g('rose');
  P.projSpd = 1 + 0.1 * g('lens'); P.dur = 1 + 0.1 * g('hourglass'); P.knockMul = 1 + 0.2 * g('spring'); P.crit = 0.06 * g('foxtail') + (P.gearCrit || 0);
  P.xpMul = 1 + M.xp + P.bXp + 0.08 * g('sugar');
}
const needFor = L => Math.floor(4 + L * 2.2 + L * L * 0.045);

// ---------- Enemies ----------
function spawn(type, x, y) {
  const d = ETYPES[type], hm = d.boss ? RUN.nightHp : (1 + T / 90) * RUN.hpMul;   // boss health is set per stage; only Nights scale it
  const fast = (d.flyer && RUN.twists.includes('restless') ? 1.3 : 1) * (RUN.spdMul || 1);   // spdMul: the Nightshade Curse
  const e = { type, x, y, hp: d.hp * hm, max: d.hp * hm, spd: d.spd * (d.boss ? 1 : 1 + Math.min(T / 600, 0.35)) * fast, dmg: d.dmg * RUN.dmgMul, r: d.r, xp: d.xp, pc: d.pc,
    boss: !!d.boss, final: !!d.final, name: d.name, beh: d.beh, pat: d.pat, pi: 0, kx: 0, ky: 0, flash: -1, root: 0, ph: Math.random() * TAU, ht: {}, cd: 2.5 + Math.random(), cd2: 6, bt: Math.random() * 2, side: Math.random() < 0.5 ? -1 : 1, flyer: !!d.flyer, dead: false };
  if (d.beh === 'armor') e.armor = 0.5;
  if (d.beh === 'shield') { e.armor = 0.6; e.heavy = true; }
  if (d.beh === 'tank' || d.boss) e.heavy = true;
  if (RUN.met) RUN.met[type] = 1;   // for the bestiary
  enemies.push(e); return e;
}
function makeElite(e) { e.elite = true; e.hp = e.max = e.max * 12; e.r *= 1.5; e.dmg *= 1.5; e.heavy = true; e.name = 'Elite ' + e.name; return e; }
// Foes appear just off screen. Moonlit Shrine spawns them 25% further out (STAGE.far) for breathing room.
const spawnR = () => (Math.hypot(W / Z, H / Z) / 2 + 40) * (STAGE.far || 1);
function edgeSpot() {
  const a = Math.random() * TAU, R = spawnR();
  return [P.x + Math.cos(a) * R, P.y + Math.sin(a) * R];
}
let aliveOf = {};
function pickType() {
  const pool = STAGE.enemies.filter(([t, t0]) => T >= t0 && !(ETYPES[t].max && (aliveOf[t] || 0) >= ETYPES[t].max)); let r = Math.random() * pool.reduce((a, p) => a + p[2], 0);
  for (const [type, , w] of pool) { r -= w; if (r <= 0) return type; }
  return pool[0][0];
}
function spawner(dt) {
  const rate = (queenDone ? 0.6 : 1) * (1 + T / 22) * RUN.spawnMul;
  spawnAcc += rate * dt;
  if (spawnAcc >= 1) { aliveOf = {}; for (const e of enemies) if (!e.dead) aliveOf[e.type] = (aliveOf[e.type] || 0) + 1; }
  while (spawnAcc >= 1) {
    spawnAcc--; if (enemies.length >= maxAlive) continue;
    const type = pickType(), [x, y] = edgeSpot(); aliveOf[type] = (aliveOf[type] || 0) + 1;
    if (ETYPES[type].beh === 'swarm') { for (let i = 0; i < 5; i++) spawn(type, x + rand(-30, 30), y + rand(-30, 30)); spawnAcc -= 2; }
    else if (ETYPES[type].beh === 'turret') { const a = Math.random() * TAU, d = rand(240, 340); spawn(type, P.x + Math.cos(a) * d, P.y + Math.sin(a) * d); }
    else spawn(type, x, y);
  }
  eliteT += dt;
  if (eliteT >= (RUN.twists.includes('elitehour') ? 60 : 120)) { eliteT = 0; const [x, y] = edgeSpot(); makeElite(spawn(pickType() === 'sentry' ? STAGE.enemies[0][0] : pickType(), x, y)); showBanner('An elite appears!', 'Defeat it for a treasure chest'); }
  if (swarmIdx < SWARMS.length && T >= SWARMS[swarmIdx]) {
    swarmIdx++; showBanner('A swarm closes in!');
    const n = Math.round((28 + swarmIdx * 6) * curseMul(RUN.curse || 0)), R = (Math.max(W, H) / Z / 2 + 30) * (STAGE.far || 1), type = STAGE.swarm[swarmIdx % 2];
    for (let i = 0; i < n; i++) { const a = i * TAU / n; spawn(type, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R); }
  }
  const bossIn = t => { const n = ETYPES[t].count || 1; for (let i = 0; i < n; i++) { const [x, y] = edgeSpot(); spawn(t, x, y); } showBanner(ETYPES[t].name + '!', ETYPES[t].final ? 'Defeat the stage boss to clear ' + STAGE.name : 'A mid-boss arrives'); Snd.play('boss'); };
  if (!owlDone && T >= OWL_AT) { owlDone = true; bossIn(RUN.mid); }
  if (!queenDone && T >= QUEEN_AT) { queenDone = true; bossIn(RUN.boss); }
  if (!stirDone && T >= QUEEN_AT - 10) { stirDone = true; showBanner('Something stirs in ' + STAGE.name + '...'); }
}
function eshot(x, y, a, sp, dmg, color) { const b = { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, dmg: dmg * RUN.dmgMul, life: 5, color, dead: false }; ebullets.push(b); return b; }
function bossAI(e, dt, ux, uy) {
  if (RUN.twists.includes('bloodmoon') && !e.enraged && e.hp < e.max / 2) { e.enraged = true; showBanner(e.name + ' is furious!'); }
  e.cd -= dt * (e.enraged ? 1.6 : 1);
  if (e.cd > 0) return;
  bossPattern(e, e.pat[e.pi++ % e.pat.length], ux, uy);   // patterns live in bosses.js
}
function oldBossAI(e, dt, ux, uy) {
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
  const recycle = spawnR() + 280, dec = Math.exp(-8 * dt);
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    let sp = d < e.r + P.r * 0.8 ? 0 : e.spd * (e.root > 0 ? 0.15 : 1);   // stop at her edge; root is Ivy's snag
    e.root -= dt; if (e.snagImm > 0) e.snagImm -= dt; e.flash -= dt; e.bt -= dt;
    if (e.st && stNoFire(e)) e.bt = Math.max(e.bt + dt, 0.05);   // Build 18: a held, Sealed or charmed foe does not count down to its next shot (status.js)
    let mx = ux, my = uy;
    switch (e.beh) {
      case 'ranged': if (d < 210) { mx = -ux; my = -uy; } else if (d < 260) sp = 0; if (e.bt <= 0) { e.bt = 2.6; eshot(e.x, e.y, Math.atan2(uy, ux), 150, 7, '#c9f2ff'); } break;
      case 'hop': { const c = (T + e.ph) % 1.2; sp = c < 0.3 ? 250 : 0; break; }
      case 'poison': if (e.bt <= 0) { e.bt = 1.6; hazards.push({ x: e.x, y: e.y, r: 24, life: 3, max: 3, dps: 8 * RUN.dmgMul, color: '#b8f27a', dead: false }); } break;
      case 'turret': sp = 0; if (e.bt <= 0) { e.bt = 2.2; eshot(e.x, e.y, Math.atan2(uy, ux), 170, 8, '#ffd27a'); } break;
      case 'dive': if (e.bt <= 0) { e.bt = 3; e.kx = ux * 380; e.ky = uy * 380; } break;
      // Shadow Fox: vanishes, and 0.45 s later reappears 165 px from her (was 130 px with no warning). A
      // marker shows where it will land, and it can't hurt her while it is gone.
      case 'blink':
        if (e.bl > 0) { sp = 0; e.bl -= dt; if (e.bl <= 0) { e.hide = false; e.x = e.bx; e.y = e.by; e.rx = e.x; e.ry = e.y; burst(e.x, e.y, '#ff9f5a', 8, 120); } break; }
        if (e.bt <= 0 && d < 500) { e.bt = 3.6; burst(e.x, e.y, '#ff9f5a', 8, 120); const a = Math.random() * TAU; e.bx = P.x + Math.cos(a) * 165; e.by = P.y + Math.sin(a) * 165; e.bl = 0.45; e.hide = true; sp = 0; }
        break;
      case 'spore': if (e.bt <= 0 && d < 420) { e.bt = 4.2; e.ph += 0.6; for (let i = 0; i < 5; i++) eshot(e.x, e.y, e.ph + i * TAU / 5, 75, 6, '#ff8fc8'); e.puff = 0.3; } break;
      case 'lob': if (d < 200) { mx = -ux; my = -uy; } else if (d < 250) sp = 0; if (e.bt <= 0 && d < 460) { e.bt = 2.8; const a = Math.atan2(uy, ux); for (const o of [-0.28, 0, 0.28]) eshot(e.x, e.y, a + o, 135, 7, '#ff9ad5'); e.puff = 0.3; } break;
      case 'gunner': {
        const want = d > 290 ? 1 : d < 220 ? -1 : 0; mx = -uy * e.side * 0.8 + ux * want * 0.7; my = ux * e.side * 0.8 + uy * want * 0.7;
        const l = Math.hypot(mx, my) || 1; mx /= l; my /= l;
        if (e.bt <= 0 && d < 480) { e.bt = 3.2; e.burst = 3; e.bT = 0; }
        if (e.burst > 0 && (e.bT -= dt) <= 0) { e.burst--; e.bT = 0.16; eshot(e.x, e.y, Math.atan2(uy, ux), 175, 6, '#7ff0e0'); e.puff = 0.15; }
        break; }
      default: if (BEH2[e.beh]) { const o = BEH2[e.beh](e, dt, d, ux, uy, sp); if (o) { mx = o[0]; my = o[1]; sp = o[2]; } }   // Build 15 foes (stages2.js)
    }
    if (e.st) { const o = stMove(e, mx, my, sp, dt); if (o) { mx = o[0]; my = o[1]; sp = o[2]; } }   // Build 18: statuses steer or stop the foe (status.js)
    e.x += (mx * sp + e.kx) * dt; e.y += (my * sp + e.ky) * dt; e.kx *= dec; e.ky *= dec;
    if (!e.boss && !e.flyer) pushOutOfSolids(e, e.r * 0.8);
    if (e.puff > 0) e.puff -= dt;
    if (STAGE.gimmick === 'crystals' && !e.boss) terrainNear(e.x, e.y, t => { const ox = e.x - t.x, oy = e.y - t.y, dd = Math.hypot(ox, oy) || 1, m = t.r + e.r - dd; if (m > 0) { e.x += ox / dd * m; e.y += oy / dd * m; } }, 'crystals');
    if (d < e.r + P.r && !e.hide && !e.fan) { P.hp -= e.dmg * dt * hurtMul(); P.hurtT = 0.15; Snd.play('hurt'); }
    if (e.boss && e.pat && !(e.st && stBossHeld(e))) bossAI(e, dt, ux, uy);   // Build 18: a Stopped boss's attack timer waits too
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
    curSrc = b.src || null;
    b.life -= dt;
    if (b.life <= 0) { b.dead = true; if (b.pop) b.pop(b); continue; }
    if (b.curl) { const c = Math.cos(b.curl * dt), s = Math.sin(b.curl * dt), vx = b.vx * c - b.vy * s; b.vy = b.vx * s + b.vy * c; b.vx = vx; }
    if (b.boomer && b.life < b.life0 / 2) { if (!b.back) { b.back = true; b.hit.clear(); } const dx = P.x - b.x, dy = P.y - b.y, l = Math.hypot(dx, dy) || 1, sp = Math.hypot(b.vx, b.vy); b.vx = dx / l * sp; b.vy = dy / l * sp; if (l < 20) { b.dead = true; continue; } }
    if (b.homing) { b.ht2 = (b.ht2 || 0) - dt; if (b.ht2 <= 0) { b.ht2 = 0.2; b.tg = nearest(b.x, b.y, 500); } if (b.tg && !b.tg.dead) { const want = Math.atan2(b.tg.y - b.y, b.tg.x - b.x), cur = Math.atan2(b.vy, b.vx); let da = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)); da = clamp(da, -b.homing * dt, b.homing * dt); const sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(cur + da) * sp; b.vy = Math.sin(cur + da) * sp; } }
    if (b.wob !== undefined) { b.wob += dt * 3; b.vx *= 0.99; b.vy *= 0.99; b.x += Math.cos(b.wob) * 12 * dt; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (STAGE.gimmick === 'crystals' && !b.ghost) terrainNear(b.x, b.y, t => { const ox = b.x - t.x, oy = b.y - t.y, dd = Math.hypot(ox, oy) || 1; if (dd < t.r + b.r) { const nx = ox / dd, ny = oy / dd, dot = b.vx * nx + b.vy * ny; if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; b.hit.clear(); } b.x = t.x + nx * (t.r + b.r); b.y = t.y + ny * (t.r + b.r); } }, 'crystals');
    if (b.trail) { b.tt -= dt; if (b.tt <= 0) { b.tt = b.trail; b.onTrail(b); } }
    query(b.x, b.y, b.r, e => {
      if (b.dead || b.hit.has(e)) return;
      b.hit.add(e);
      hit(e, b.dmg, b.x - b.vx * 0.02, b.y - b.vy * 0.02, b.knock);
      { const sh = b.stHit || KIND_HIT[b.kind]; if (sh) sh(b, e); }   // Build 18: the status a shot applies, kept apart from onHit, which star upgrades replace
      if (b.onHit) b.onHit(b, e);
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
  curSrc = null;
}
function segHit(bm) {
  const ex = Math.cos(bm.a), ey = Math.sin(bm.a);
  for (const e of enemies) {
    if (e.dead || e.fan) continue;
    const rx = e.x - bm.x, ry = e.y - bm.y, t = rx * ex + ry * ey;
    if (t < 0 || t > bm.len) continue;
    const px = rx - ex * t, py = ry - ey * t, rr = bm.w / 2 + e.r;
    if (px * px + py * py < rr * rr) { hit(e, bm.dmg, bm.x, bm.y, bm.kind === 'nova' ? 50 : 20); if (bm.snag) snag(e); if (bm.stHit) bm.stHit(bm, e); }
  }
}
// Build 17: snag. Holds a foe briefly instead of rooting it for good: 0.45 s normal, 0.25 s heavy or elite, 0.12 s boss.
// After 1.5 s held in total a foe breaks free and is immune for 2 s; the count starts again after 2 s without a snag.
const SNAG = { normal: 0.45, tough: 0.25, boss: 0.12 }, SNAG_MAX = 1.5, SNAG_IMMUNE = 2;
function snag(e) {
  if (e.dead || e.snagImm > 0) return false;
  if (e.snagLast === undefined || T - e.snagLast > 2) e.snagSum = 0;
  const dur = e.boss ? SNAG.boss : e.heavy || e.elite ? SNAG.tough : SNAG.normal;
  e.snagSum = (e.snagSum || 0) + Math.max(0, dur - Math.max(0, e.root));   // only the new held time counts
  e.snagLast = T;
  if (e.snagSum >= SNAG_MAX) { e.snagImm = SNAG_IMMUNE; e.snagSum = 0; e.root = 0; return false; }
  e.root = Math.max(e.root, dur); return true;
}
// A lane zone is a strip from (z.x, z.y) along angle z.seg.a for z.seg.len px, half-width z.r.
function inLane(z, e) {
  const ux = Math.cos(z.seg.a), uy = Math.sin(z.seg.a), dx = e.x - z.x, dy = e.y - z.y;
  const t = Math.max(0, Math.min(z.seg.len, dx * ux + dy * uy)), px = dx - ux * t, py = dy - uy * t, rr = z.r + e.r;
  return px * px + py * py <= rr * rr;
}
function updateMisc(dt) {
  for (const bm of beams) {
    bm.life -= dt; if (bm.life <= 0) { bm.dead = true; continue; }
    curSrc = bm.src || null;
    if (bm.follow) { bm.x = P.x; bm.y = P.y; }
    if (bm.spin) bm.a += bm.spin * dt;
    bm.tt -= dt; if (bm.tt <= 0) { bm.tt = bm.tick; segHit(bm); }
  }
  for (const z of zones) {
    curSrc = z.src || null;
    z.life -= dt; if (z.life <= 0) { z.dead = true; if (z.onEnd) z.onEnd(z); continue; }
    if (z.seek) { const e = nearest(z.x, z.y, 320); if (e) { const dx = e.x - z.x, dy = e.y - z.y, l = Math.hypot(dx, dy) || 1; z.x += dx / l * z.seek * dt; z.y += dy / l * z.seek * dt; } }
    z.tt -= dt;
    if (z.tt <= 0) { z.tt += z.tick; const zf = (e, dx, dy) => { if (z.dmg) { stSoft = !!z.lull; hit(e, z.dmg, z.x, z.y, 0); stSoft = false; } if (z.snag) snag(e); if (z.stHit) z.stHit(z, e);
      if (z.pull && !e.heavy && !e.boss) { const l = Math.hypot(dx, dy) || 1; e.kx -= dx / l * z.pull; e.ky -= dy / l * z.pull; }   // Hexbound set
      if (e.dead && z.onKill) z.onKill(z, e); };
      if (z.seg) { for (const e of enemies) if (!e.dead && !e.fan && inLane(z, e)) zf(e, e.x - z.x, e.y - z.y); } else query(z.x, z.y, z.r, zf); }
  }
  for (const s of strikes) {
    curSrc = s.src || null;
    s.t -= dt;
    if (s.single && s.t > 0 && s.target && !s.target.dead) { s.x = s.target.x; s.y = s.target.y; }   // the marker follows its foe
    if (s.t <= 0 && s.single) {   // Build 17: a comet that hits one foe, no blast
      s.dead = true; const t = s.target && !s.target.dead && (s.target.x - s.x) ** 2 + (s.target.y - s.y) ** 2 < 1600 ? s.target : nearest(s.x, s.y, 30);
      if (t) { hit(t, s.dmg, s.x, s.y, 0); if (s.stHit) s.stHit(s, t); }
      fx.push({ k: 'boom', x: s.x, y: s.y, r: 22, t: 0, max: 0.25, color: s.color }); burst(s.x, s.y, '#fff2a8', 6, 200, 'star'); Snd.play('boom'); if (s.after) s.after(s);
    } else if (s.t <= 0) { s.dead = true; explode(s.x, s.y, s.r, s.dmg, s.color, 120, s.stHit ? e => s.stHit(s, e) : null); burst(s.x, s.y, '#fff2a8', 6, 200, 'star'); if (s.after) s.after(s); }
  }
  for (const r of rings) {
    r.r += r.sp * dt; if (r.r >= r.maxR) { r.dead = true; continue; } if (r.r <= 0) continue;   // staggered rings start below zero
    curSrc = r.src || null;
    query(r.x, r.y, r.r, (e, dx, dy) => {
      if (r.hit.has(e)) return;
      if (Math.hypot(dx, dy) > r.r - 34 - e.r) { r.hit.add(e); hit(e, r.dmg, r.x, r.y, r.knock ?? 320); if (r.stHit) r.stHit(r, e); }
    });
  }
  curSrc = null;
  for (const b of ebullets) {
    b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.turn) { const c = Math.cos(b.turn * dt), s = Math.sin(b.turn * dt), vx = b.vx; b.vx = vx * c - b.vy * s; b.vy = vx * s + b.vy * c; }   // curving shots
    if (b.drag) { const k = Math.max(0, 1 - b.drag * dt); b.vx *= k; b.vy *= k; }   // mines slow to a stop
    if (b.split !== undefined && (b.split -= dt) <= 0) { b.dead = true; for (let i = 0; i < b.splitN; i++) eshot(b.x, b.y, i * TAU / b.splitN, 150, b.dmg / RUN.dmgMul * 0.8, b.color); continue; }
    if (b.life <= 0) { b.dead = true; continue; }
    if ((b.x - P.x) ** 2 + (b.y - P.y) ** 2 < (b.r + P.r) ** 2) { b.dead = true; P.hp -= b.dmg * hurtMul(); P.hurtT = 0.2; Snd.play('hurt'); }
  }
  for (const h of hazards) { h.life -= dt; if (h.life <= 0) { h.dead = true; continue; } if ((h.x - P.x) ** 2 + (h.y - P.y) ** 2 < (h.r + P.r * 0.6) ** 2) { P.hp -= h.dps * dt * hurtMul(); P.hurtT = 0.15; } }
  if (STAGE.gimmick === 'moonbeam') {
    moonT -= dt; if (moonT <= 0) { moonT = 8; const a = Math.random() * TAU; beamsMoon.push({ x: P.x + Math.cos(a) * 150, y: P.y + Math.sin(a) * 150, r: 70, life: 6, max: 6, dead: false }); }
    for (const m of beamsMoon) { m.life -= dt; if (m.life <= 0) m.dead = true; else if ((m.x - P.x) ** 2 + (m.y - P.y) ** 2 < m.r * m.r) P.moonlit = 5; }
    sweep(beamsMoon);
  }
  P.moonlit = Math.max(0, (P.moonlit || 0) - dt);
  if (RUN.twists.includes('thorny')) { standT = P.moving ? 0 : standT + dt; if (standT > 1.5) { P.hp -= 8 * RUN.dmgMul * dt * hurtMul(); P.hurtT = 0.15; } }
  const pr2 = P.pickup * P.pickup;
  for (const g of gems) {
    const dx = P.x - g.x, dy = P.y - g.y, d2 = dx * dx + dy * dy;
    if (!g.m && (d2 < pr2 || d2 > 1.6e6)) g.m = true;   // stray gems far behind drift back to you
    if (g.m) {
      g.sp += 1100 * dt; const d = Math.sqrt(d2) || 1, st = Math.min(d, (g.sp + 120) * dt);
      g.x += dx / d * st; g.y += dy / d * st;
      if (d < P.r + 8) { g.dead = true; if (g.coin) coins += g.v; else { P.xp += g.v * (practice ? 3 : 1) * P.xpMul; if (P.trans <= 0) P.meter = Math.min(METER, P.meter + g.v); } Snd.play('gem'); }
    }
  }
  for (const p of pickups) {
    if (!p.sol) { p.sol = true; pushOutOfSolids(p, 22); }   // never drop a chest inside a tree
    if ((p.x - P.x) ** 2 + (p.y - P.y) ** 2 < (P.r + 18) ** 2) {
      p.dead = true;
      if (p.k === 'heart') { heal(35); burst(P.x, P.y, '#ff7a9c', 14, 160); }
      else if (p.k === 'petal') { heal(10); burst(P.x, P.y, '#ffb3d9', 8, 120); }
      else if (p.k === 'chest') { if (state === 'play') openChest(); else P.chestQ++; }   // a second chest waits its turn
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
  for (const n of dmgTexts) { n.t += dt; n.y -= 32 * dt; if (n.t >= 0.7) n.dead = true; }
  sweep(parts); sweep(fx); sweep(dmgTexts);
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
  if (P.gearBoots) { P.bootOn -= dt; if ((P.bootT -= dt) <= 0) { P.bootT = 15; P.bootOn = 2; } }   // Epic+ boots: a 2 s burst every 15 s
  const base = P.speed * (P.bootOn > 0 ? 1.3 : 1); let spd = base;
  if (STAGE.gimmick === 'sticky') terrainNear(P.x, P.y, t => { if ((t.x - P.x) ** 2 + (t.y - P.y) ** 2 < t.r * t.r) spd = base * 0.55; }, 'sticky');
  if (P.moving) { P.x += ix * spd * dt; P.y += iy * spd * dt; const l = Math.hypot(ix, iy); P.fx = ix / l; P.fy = iy / l; if (Math.abs(ix) > 0.15) P.dir = ix < 0 ? -1 : 1; }
  if (STAGE.gimmick === 'conveyor') terrainNear(P.x, P.y, t => { if (Math.abs(P.x - t.x) < t.w / 2 && Math.abs(P.y - t.y) < t.h / 2) { P.x += t.dx * 95 * dt; P.y += t.dy * 95 * dt; } }, 'conveyor');
  stageTick2(dt, ix, iy, spd);   // Build 15 terrain: tide, wind, rides, ice, ink and pages (stages2.js)
  pushOutOfSolids(P, P.r);   // trees, lollipops and stone lanterns are solid
  if (STAGE.gimmick === 'crystals') terrainNear(P.x, P.y, t => { const ox = P.x - t.x, oy = P.y - t.y, dd = Math.hypot(ox, oy) || 1, m = t.r + P.r - dd; if (m > 0) { P.x += ox / dd * m; P.y += oy / dd * m; } }, 'crystals');
  heal(P.regen * dt);
  P.petalCd = (P.petalCd || 0) - dt; if (P.gearOutfit && P.hurtT > 0.1 && P.petalCd <= 0) { P.petalCd = 4; pickups.push({ k: 'petal', x: P.x + rand(-60, 60), y: P.y + rand(-60, 60), dead: false }); }
  P.hurtT -= dt;
  if (P.trans > 0) { P.trans -= dt; if (Math.random() < 0.5) part(P.x + rand(-14, 14), P.y + rand(-30, 10), 0, -60, 0.6, 5, pick(['#ff9ac8', '#ffe27a', '#9fd4ff']), 'star'); if (P.trans <= 0) showBanner('Transformation ends'); }
  $('tbtn').classList.toggle('hidden', !(P.meter >= METER && P.trans <= 0));
  if (crowdTest) crowdFill(); else spawner(dt);
  updateEnemies(dt);
  buildGrid(); separate(); smoothDraw(dt);
  eclipse = Math.max(0, eclipse - dt * 2);
  for (const w of P.weapons) {   // tag what each weapon fires so its damage counts for it
    curSrc = w.id; const n0 = [bullets.length, zones.length, strikes.length, rings.length, beams.length];
    if (w.lb) lbRun(w, () => WEAPONS[w.id].update(w, dt)); else WEAPONS[w.id].update(w, dt);
    [bullets, zones, strikes, rings, beams].forEach((a, i) => { for (let k = n0[i]; k < a.length; k++) if (!a[k].src) a[k].src = w.id; });
  }
  curSrc = null;
  updateBullets(dt); updateMisc(dt); updateParts(dt); updateLasers(dt);   // lasers.js
  for (const a of [enemies, bullets, ebullets, zones, strikes, rings, beams, gems, pickups, hazards]) sweep(a);
  if (banner && (banner.t -= dt) <= 0) banner = null;
  if (window.__god || crowdTest) P.hp = P.maxHp;   // automated tests only
  if (P.hp <= 0) { if (P.revives > 0) { P.revives--; P.hp = P.maxHp * 0.3; flash = 0.8; buildGrid(); query(P.x, P.y, 400, e => { if (!e.boss) kill(e); }); showBanner('Second Wind!', 'Back on your feet'); } else { P.hp = 0; endGame(false); return; } }
  if (winT > 0 && (winT -= dt) <= 0) { endGame(true); return; }
  if (pending > 0 && state === 'play') openLevel();   // never on top of a chest (that overlap froze the game)
}

// ---------- Rendering ----------
// ---------- Cached forest floor ----------
// The floor never changes, so it is painted once into a large offscreen image and slid into place
// at whole-pixel offsets each frame, instead of redrawing ~40 tiles of trees, grass and light patches.
const GM = 320;                                   // device-pixel margin around the screen
const gcv = document.createElement('canvas'), gctx = gcv.getContext('2d', { alpha: false });
let gZ = 0, gDPR = 0, gTx = 0, gTy = 0, groundPaints = 0, gStage = null;
function paintGround(cx, cy) {
  const w = Math.round(W * DPR) + GM * 2, h = Math.round(H * DPR) + GM * 2, s = DPR * Z;
  if (gcv.width !== w || gcv.height !== h) { gcv.width = w; gcv.height = h; }
  gZ = Z; gDPR = DPR; gTx = Math.round(w / 2 - cx * s); gTy = Math.round(h / 2 - cy * s);
  gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.fillStyle = STAGE.ground.base; gctx.fillRect(0, 0, w, h); gStage = STAGE;
  gctx.setTransform(s, 0, 0, s, gTx, gTy);
  drawGround(gctx, cx, cy, w / s / 2 + 200, h / s / 2 + 200);   // wide margin so light patches never pop in
  groundPaints++;
}
// Buffered drawing (experiment for Firefox on Android, where the game flickers but Chrome is smooth):
// draw the whole frame off-screen, then copy it to the visible canvas in one step, so a half-drawn
// frame can never be shown. On by default in Firefox; switchable in the pause menu.
const bcv = document.createElement('canvas'); let bctx = null;
// ---------- Pre-drawn stamps (Build 19, to keep phones cooler) ----------
// Gems are among the most numerous things on screen. Each kind is drawn once into a small canvas at the
// screen's real pixel scale, then stamped with one drawImage: the same look as the glow plus shape drawn each frame.
const stampCache = new Map(); let stampScale = 0, stampFx = null;
function stamp(key, R, paint) {
  const sc = DPR * Z;
  if (sc !== stampScale || lightFx !== stampFx) { stampCache.clear(); stampScale = sc; stampFx = lightFx; }
  let cv = stampCache.get(key);
  if (!cv) {
    cv = document.createElement('canvas'); const px = Math.max(2, Math.ceil(R * 2 * sc)); cv.width = cv.height = px; cv.R = R;
    const c = cv.getContext('2d'), k = px / (R * 2); c.setTransform(k, 0, 0, k, R * k, R * k); paint(c);   // stamp centre = (0, 0)
    stampCache.set(key, cv);
  }
  return cv;
}
const GEM_LOOK = [['#8fd8ff', 4.5], ['#9dff9d', 6], ['#ff9ad5', 7]];
function gemSprite(k) {
  const [col, s] = GEM_LOOK[k];
  return stamp('g' + k, s * 2.6, c => {
    if (!lightFx) glowAt(c, 0, 0, s * 2.6, col, 0.55);
    c.fillStyle = col; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.7, 0); c.lineTo(0, s); c.lineTo(-s * 0.7, 0); c.closePath(); c.fill();
  });
}
// ---------- Pre-drawn foes (trial: Gloomdrop, Hush Bat and Grumble Stump; developer option, off by default) ----------
// Each pose is painted once, by the normal drawing code, into one shared image and then stamped. All three foes move
// only with sin(speed * time + phase), so a pose is picked by that value: `n` steps from -1 to 1. The steps are about
// a pixel or less on screen, so the movement still looks smooth. Facing side and hit flash have their own poses.
const FOE_ART = { slime: { w: 5, n: 8, hw: 1.2, up: 1.1, dn: 1.3 }, bat: { w: 18, n: 16, hw: 2, up: 1.3, dn: 1.2 }, stump: { w: 0, n: 1, hw: 1, up: 1.15, dn: 1.25 } };
const foeAtlas = document.createElement('canvas'), foeCells = {}; let foeScale = 0, foeRow = 0;
function paintFoes(type) {
  const a = FOE_ART[type], r = ETYPES[type].r, k = foeScale, cw = Math.ceil(a.hw * 2 * r * k) + 4, ch = Math.ceil((a.up + a.dn) * r * k) + 4, ox = cw / 2, oy = Math.round(a.up * r * k) + 2;
  const per = Math.floor(foeAtlas.width / cw), c = foeAtlas.getContext('2d'), keep = ctx;
  foeCells[type] = { cw, ch, per, y0: foeRow, ox, oy };
  ctx = c;   // drawEnemy paints on the current target
  try {
    for (let i = 0; i < a.n * 4; i++) {
      const v = a.n > 1 ? ((i >> 2) + 0.5) / a.n * 2 - 1 : 0;
      c.setTransform(k, 0, 0, k, (i % per) * cw + ox, foeRow + Math.floor(i / per) * ch + oy);
      drawEnemy({ type, x: 0, y: 0, r, ph: Math.asin(v), face: i & 1 ? 1 : -1, flash: i & 2 ? 1 : 0 }, 0);
    }
  } finally { ctx = keep; }
  foeRow += Math.ceil(a.n * 4 / per) * ch;
}
function stampFoe(e, t) {   // false: this foe has no pre-drawn art (or is an elite), so draw it the normal way
  const a = FOE_ART[e.type]; if (!a || e.r !== ETYPES[e.type].r) return false;
  if (foeScale !== DPR * Z) {   // the screen's real pixel scale changed: start the image again
    foeScale = DPR * Z; foeRow = 0; for (const k in foeCells) delete foeCells[k];
    foeAtlas.width = 1024; foeAtlas.height = 1024;
  }
  if (!foeCells[e.type]) paintFoes(e.type);
  const s = foeCells[e.type], pose = a.n > 1 ? Math.min(a.n - 1, Math.floor((Math.sin(t * a.w + e.ph) + 1) / 2 * a.n)) : 0;
  const face = e.face ?? (e.x > P.x ? -1 : 1), i = pose * 4 + (e.flash > 0 ? 2 : 0) + (face > 0 ? 1 : 0), k = foeScale;
  ctx.drawImage(foeAtlas, (i % s.per) * s.cw, s.y0 + Math.floor(i / s.per) * s.ch, s.cw, s.ch, (e.rx ?? e.x) - s.ox / k, (e.ry ?? e.y) - s.oy / k, s.cw / k, s.ch / k);
  return true;
}
// ---------- Crowd test (developer option): a fixed crowd on screen, to compare heat and frame rate on a real phone ----------
// The foes never die, she can't be hurt, six evolved weapons fire, and the run saves nothing.
let crowdTest = 0;
const CROWD_FOES = ['slime', 'slime', 'bat', 'stump'];
function crowdSpot() {
  const hw = W / Z / 2 - 10, hh = H / Z / 2 - 10; let x, y;
  do { x = rand(-hw, hw); y = rand(-hh, hh); } while (x * x + y * y < 90 * 90);
  return [P.x + x, P.y + y];
}
function crowdFill() {
  const hw = W / Z / 2, hh = H / Z / 2;
  while (enemies.length < crowdTest) { const e = spawn(CROWD_FOES[enemies.length % CROWD_FOES.length], ...crowdSpot()); e.dmg = 0; e.hp = e.max = 1e9; }
  for (const e of enemies) { e.hp = e.max; if (Math.abs(e.x - P.x) > hw || Math.abs(e.y - P.y) > hh) { [e.x, e.y] = crowdSpot(); e.rx = e.x; e.ry = e.y; } }
}
function crowdStart() {
  for (const id of WEAPON_IDS) { if (P.weapons.length >= 6) break; if (!P.weapons.some(w => w.id === id)) P.weapons.push({ id, lvl: 5, cd: 0.3, t0: 0 }); }
  for (const w of P.weapons) { w.lvl = 5; w.evo = true; }
  recalc(); showBanner('Crowd test', crowdTest + ' foes. Nothing from this run is saved');
}
function drawCrowdStats() {
  const c = ctx; c.textAlign = 'center'; c.textBaseline = 'top'; c.font = '600 13px Fredoka, sans-serif'; c.fillStyle = '#fff';
  c.fillText(enemies.length + ' foes · foe art ' + (stampFoes ? 'pre-drawn' : 'live') + ' · effects ' + fxName(), W / 2, H - 92);
  c.fillText(frameStats().split(',').slice(0, 2).join(','), W / 2, H - 74);
}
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
  if (gStage !== STAGE || gZ !== Z || gDPR !== DPR || ox > 0 || oy > 0 || ox + gcv.width < cv.width || oy + gcv.height < cv.height) { paintGround(camX, camY); ox = Tx - gTx; oy = Ty - gTy; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(gcv, ox, oy);
  ctx.setTransform(DPR * Z, 0, 0, DPR * Z, Tx, Ty);
  const hw = W / Z / 2 + 60, hh = H / Z / 2 + 60;
  const vis = (x, y, r) => Math.abs(x - camX) < hw + r && Math.abs(y - camY) < hh + r;
  drawFireflies(hw, hh);
  if (!P) return;

  for (const m of beamsMoon) { const a = Math.min(1, m.life, (m.max - m.life) * 2); glowAt(ctx, m.x, m.y, m.r * 1.3, '#fff2c8', 0.35 * a); ctx.strokeStyle = 'rgba(255,242,200,' + 0.7 * a + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.stroke(); }
  drawStage2(ctx, vis);   // Build 15: wind streaks, floating pages, carousel horses (stages2.js)
  for (const h of hazards) if (vis(h.x, h.y, h.r)) { ctx.globalAlpha = 0.45 * Math.min(1, h.life); ctx.fillStyle = h.color; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r * 0.7, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  if (RUN && RUN.twists.includes('thorny') && standT > 0.8) { ctx.strokeStyle = '#7a3a4a'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.moveTo(P.x + Math.cos(a) * 16, P.y + 10 + Math.sin(a) * 6); ctx.lineTo(P.x + Math.cos(a) * 26, P.y + 4 + Math.sin(a) * 9 - Math.min(1, standT - 0.8) * 10); } ctx.stroke(); }
  for (const z of zones) if (vis(z.seg ? z.x + Math.cos(z.seg.a) * z.seg.len / 2 : z.x, z.seg ? z.y + Math.sin(z.seg.a) * z.seg.len / 2 : z.y, z.seg ? z.seg.len / 2 + z.r : z.r)) drawZone(z);
  for (const s of strikes) {
    const p = 1 - s.t / s.max;
    ctx.strokeStyle = s.color; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 0.18; ctx.fillStyle = s.color; ctx.beginPath(); if (s.heart) heartPath(ctx, s.x, s.y, s.r * p * 0.9); else ctx.arc(s.x, s.y, s.r * p, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  for (const g of gems) if (vis(g.x, g.y, 10)) {
    if (g.coin) { ctx.fillStyle = '#ffd34f'; ctx.beginPath(); ctx.arc(g.x, g.y, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff2a8'; ctx.beginPath(); ctx.arc(g.x - 1.5, g.y - 1.5, 2, 0, TAU); ctx.fill(); continue; }
    const k = g.v >= 10 ? 2 : g.v >= 3 ? 1 : 0, sp = gemSprite(k), R = sp.R; ctx.drawImage(sp, g.x - R, g.y - R, R * 2, R * 2);   // Build 19: one stamp, not a glow and a path
  }
  for (const p of pickups) {
    const y = p.y + Math.sin(realT * 4) * 3;
    glowAt(ctx, p.x, y, 26, p.k === 'heart' ? '#ff7a9c' : '#ffe27a', 0.7);
    if (p.k === 'chest') { drawChest(ctx, p.x, y); continue; }
    ctx.fillStyle = p.k === 'heart' ? '#ff5f8a' : p.k === 'petal' ? '#ffb3d9' : '#ffe27a';
    p.k === 'heart' || p.k === 'petal' ? heartPath(ctx, p.x, y, p.k === 'petal' ? 6 : 9) : starPath(ctx, p.x, y, 11, 5); ctx.fill();
  }
  for (const w of P.weapons) { const d = WEAPONS[w.id]; if (d.draw) { if (w.lb) lbRun(w, () => d.draw(w)); else d.draw(w); } }
  for (const e of enemies) if (e.hide) { const k = 1 - e.bl / 0.45; ctx.strokeStyle = '#ff9f5a'; ctx.globalAlpha = 0.4 + 0.5 * k; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(e.bx, e.by, e.r * (2.2 - 1.2 * k), 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  for (const e of enemies) if (!e.hide && vis(e.x, e.y, e.r * 2)) { if (e.elite) glowAt(ctx, e.rx ?? e.x, e.ry ?? e.y, e.r * 2.4, '#ffe27a', 0.6); if (!stampFoes || !stampFoe(e, realT)) drawEnemy(e, realT); }
  if (P.moonlit > 0) glowAt(ctx, P.x, P.y - 8, 40, '#fff2c8', 0.5);
  if (P.hurtT > 0) glowAt(ctx, P.x, P.y - 8, 34, '#ff3f6a', 0.5 * Math.min(1, P.hurtT / 0.15));
  if (P.trans > 0) glowAt(ctx, P.x, P.y - 10, 52, P.ch.hair, 0.7 + 0.2 * Math.sin(realT * 10));
  drawGirl(ctx, P.x, P.y, P.trans > 0 ? 1.4 : 1.15, P.ch, realT, P.dir, P.moving);
  for (const w of P.weapons) { const d = WEAPONS[w.id]; if (d.drawTop) { if (w.lb) lbRun(w, () => d.drawTop(w)); else d.drawTop(w); } }

  const calm = crowded();
  ctx.globalCompositeOperation = 'lighter'; if (calm) glowK = 0.75;
  for (const bm of beams) drawBeam(bm);
  for (const b of bullets) if (vis(b.x, b.y, b.r + 20)) drawBullet(b);
  ctx.globalCompositeOperation = 'source-over'; glowK = 1;
  for (const f of fx) if (f.k === 'arc') drawFx(f);   // Star Bell beats sit under enemy shots
  for (const b of ebullets) if (vis(b.x, b.y, 12)) { glowAt(ctx, b.x, b.y, b.r * 2.4, b.color, 0.9); ctx.fillStyle = '#2a0a30'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.55, 0, TAU); ctx.fill(); }
  for (const s of strikes) {
    const p = 1 - s.t / s.max, x = s.x + 160 * (1 - p), y = s.y - 320 * (1 - p);
    ctx.strokeStyle = s.color; ctx.lineWidth = 4; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(x + 40, y - 80); ctx.lineTo(x, y); ctx.stroke(); ctx.globalAlpha = 1;
    glowAt(ctx, x, y, 22, s.color, 1); ctx.fillStyle = '#fff'; starPath(ctx, x, y, 8, 3.5); ctx.fill();
  }
  for (const r of rings) {
    if (r.r <= 0) continue;
    const a = 1 - r.r / r.maxR;
    ctx.strokeStyle = r.color; ctx.globalAlpha = a; ctx.lineWidth = 12 * a + 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
  for (const f of fx) if (f.k !== 'arc') drawFx(f);
  ctx.globalCompositeOperation = 'lighter'; if (calm) glowK = 0.75;
  for (const p of parts) drawPart(p);
  glowK = 1;
  ctx.globalCompositeOperation = 'source-over';
  drawLasers();   // Build 16: laser warnings and beams sit above every weapon effect (lasers.js)
  if (enemyBars) for (const e of enemies) if (!e.boss && !e.hide && e.hp < e.max && vis(e.x, e.y, e.r)) {
    const x = e.rx ?? e.x, y = (e.ry ?? e.y) + e.r + 5, w = Math.max(18, e.r * 1.6), f = clamp(e.hp / e.max, 0, 1);
    ctx.fillStyle = 'rgba(20,8,40,.7)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = e.elite ? '#ffe27a' : '#ff7aa8'; ctx.fillRect(x - w / 2, y, w * f, 3);
  }
  if (dmgNums && dmgTexts.length) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const n of dmgTexts) { const a = Math.min(1, (0.7 - n.t) * 4), sc = n.crit ? 1.35 : 1, pop = 1 + 0.4 * Math.max(0, 1 - n.t * 8);
      ctx.globalAlpha = a; ctx.font = `700 ${Math.round(12 * sc * pop)}px Fredoka, sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1440'; ctx.strokeText(n.v, n.x, n.y);
      ctx.fillStyle = n.crit ? '#ffe27a' : '#ffffff'; ctx.fillText(n.v, n.x, n.y); }
    ctx.globalAlpha = 1;
  }
  // Her health bar is drawn last in the world, so no weapon effect or crowd can hide it.
  { const bw = 38, hpP = clamp(P.hp / P.maxHp, 0, 1), by = P.y + 22;
    ctx.fillStyle = 'rgba(20,8,40,.85)'; ctx.beginPath(); ctx.roundRect(P.x - bw / 2 - 1.5, by - 1.5, bw + 3, 8, 3); ctx.fill();
    ctx.fillStyle = hpP > 0.35 ? '#7dff9a' : '#ff5f7a'; ctx.beginPath(); ctx.roundRect(P.x - bw / 2, by, Math.max(0.01, bw * hpP), 5, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(P.x - bw / 2 - 1.5, by - 1.5, bw + 3, 8, 3); ctx.stroke(); }

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (eclipse > 0) drawEclipse();
  if (flash > 0) { ctx.fillStyle = `rgba(255,250,240,${Math.min(0.85, flash)})`; ctx.fillRect(0, 0, W, H); }
  if (state === 'evolve') drawEvolve();
  else drawHUD();
  if (crowdTest) drawCrowdStats();
}
function drawFireflies(hw, hh) {
  if (lightFx) return;
  for (let i = 0; i < 26; i++) {
    const w = hw * 2, h = hh * 2;
    const wx = hsh(i, 0, 7) * w + realT * 14 * (hsh(i, 1, 7) - 0.5) * 4, wy = hsh(i, 2, 7) * h + Math.sin(realT * 0.7 + i) * 30 - realT * 6;
    const x = camX - hw + ((wx - (camX - hw)) % w + w) % w, y = camY - hh + ((wy - (camY - hh)) % h + h) % h;   // drift with the world, wrap off-screen
    glowAt(ctx, x, y, 10, STAGE.ground.fly[i % 3 ? 0 : 1], 0.35 + 0.35 * Math.sin(realT * 3 + i * 1.7));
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
  } else if (z.kind === 'spike') {
    c.globalAlpha = fade; c.fillStyle = z.color; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + z.x, bx = z.x + Math.cos(a) * z.r * 0.5, by = z.y + Math.sin(a) * z.r * 0.5; c.beginPath(); c.moveTo(bx - 5, by + 4); c.lineTo(bx, by - 20 * grow); c.lineTo(bx + 5, by + 4); c.fill(); }
    c.globalAlpha = 1;
  } else if (z.kind === 'lane' && z.seg) {   // Build 17: green bramble strip with thorns
    const L = z.seg.len * Math.min(1, grow * 1.5);
    c.save(); c.translate(z.x, z.y); c.rotate(z.seg.a);
    c.globalAlpha = 0.22 * fade; c.fillStyle = z.color || '#3fa86b'; c.fillRect(0, -z.r, L, z.r * 2);
    c.globalAlpha = fade; c.strokeStyle = '#2f7a48'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0);
    for (let x = 0; x < L; x += 16) c.lineTo(x + 8, (x / 16 % 2 ? -1 : 1) * z.r * 0.45); c.stroke();
    c.fillStyle = '#9be08a'; for (let x = 10; x < L; x += 22) { const sg = (x / 22 | 0) % 2 ? -1 : 1; c.beginPath(); c.moveTo(x - 3, sg * z.r * 0.3); c.lineTo(x, sg * z.r * 0.9); c.lineTo(x + 3, sg * z.r * 0.3); c.fill(); }
    c.restore(); c.globalAlpha = 1;
  } else if (z.kind === 'pillar') {   // blue-white crystal column
    glowAt(c, z.x, z.y, z.r * 1.2, '#bfe3ff', 0.3 * fade); c.globalAlpha = fade; c.fillStyle = z.color || '#e6f6ff';
    const h = z.r * 1.6 * grow; c.beginPath(); c.moveTo(z.x - z.r * 0.5, z.y + 4); c.lineTo(z.x - z.r * 0.28, z.y - h * 0.8); c.lineTo(z.x, z.y - h); c.lineTo(z.x + z.r * 0.28, z.y - h * 0.8); c.lineTo(z.x + z.r * 0.5, z.y + 4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(143,216,255,0.6)'; c.beginPath(); c.moveTo(z.x, z.y - h); c.lineTo(z.x + z.r * 0.28, z.y - h * 0.8); c.lineTo(z.x + z.r * 0.5, z.y + 4); c.lineTo(z.x, z.y + 4); c.closePath(); c.fill();
    c.globalAlpha = 1;
  } else if (z.kind === 'well') {   // soft ring spiralling inward
    glowAt(c, z.x, z.y, z.r * 1.1, z.color || '#c8a0ff', 0.3 * fade); c.strokeStyle = z.color || '#c8a0ff'; c.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) { const k = (realT * 0.8 + i / 3) % 1; c.globalAlpha = 0.8 * fade * (1 - k); c.beginPath(); c.arc(z.x, z.y, z.r * (1 - k * 0.85), 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  } else if (z.kind === 'gear') {
    c.globalAlpha = fade; drawGear(z.x, z.y, z.r * 0.45 * grow, realT * 5, true); c.globalAlpha = 1;
  } else if (z.kind === 'stardust') {
    glowAt(c, z.x, z.y, z.r, '#ffe27a', 0.35 * fade); c.globalAlpha = fade; c.fillStyle = '#fff2a8';
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + realT * 0.8; starPath(c, z.x + Math.cos(a) * z.r * 0.55, z.y + Math.sin(a) * z.r * 0.55, 4, 1.8); c.fill(); }
    c.globalAlpha = 1;
  } else if (z.kind === 'cloud' || z.kind === 'steam') {
    c.globalAlpha = 0.35 * fade; c.fillStyle = z.color; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + realT * 0.5; c.beginPath(); c.arc(z.x + Math.cos(a) * z.r * 0.45, z.y + Math.sin(a) * z.r * 0.35, z.r * 0.5 * grow, 0, TAU); c.fill(); }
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
    case 'hammer': { c.save(); c.translate(b.x, b.y); c.rotate(realT * 12); glowAt(c, 0, 0, b.r * 2, '#ffb347', 0.5);
      c.fillStyle = '#8a5a3a'; c.fillRect(-2, -b.r * 1.2, 4, b.r * 1.6); c.fillStyle = '#ffcf4a'; c.beginPath(); c.roundRect(-b.r, -b.r * 1.5, b.r * 2, b.r * 0.9, 3); c.fill();
      c.fillStyle = '#ff5fa0'; starPath(c, 0, -b.r * 1.05, b.r * 0.35, b.r * 0.15); c.fill(); c.restore(); break; }
    case 'bolt': glowAt(c, b.x, b.y, 12, '#7ff0e0', 1); c.fillStyle = '#e8fffb'; c.beginPath(); c.arc(b.x, b.y, 2.5, 0, TAU); c.fill(); break;
    case 'shard': {
      c.fillStyle = `hsl(${(b.hue + realT * 200) % 360},100%,72%)`;
      c.save(); c.translate(b.x, b.y); c.rotate(realT * 8 + b.hue); c.beginPath(); c.moveTo(0, -b.r * 1.5); c.lineTo(b.r * 0.8, 0); c.lineTo(0, b.r * 1.5); c.lineTo(-b.r * 0.8, 0); c.closePath(); c.fill(); c.restore();
      glowAt(c, b.x, b.y, b.r * 2.6, '#9ff3ff', 0.6); break;
    }
    case 'wave': {   // Star Bell wave: a glowing crescent rolling ahead, drawn across its travel direction
      const a = Math.atan2(b.vy, b.vx), fade = Math.min(1, b.life / 0.15);
      glowAt(c, b.x, b.y, b.r * 2.2, b.color, 0.5 * fade);
      c.save(); c.translate(b.x, b.y); c.rotate(a); c.globalAlpha = fade; c.lineCap = 'round';
      c.strokeStyle = b.color; c.lineWidth = 6; c.beginPath(); c.arc(-b.r * 0.9, 0, b.r * 1.5, -1.1, 1.1); c.stroke();
      c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath(); c.arc(-b.r * 0.9, 0, b.r * 1.5, -1.1, 1.1); c.stroke(); c.restore(); c.globalAlpha = 1; break;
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
    case 'cane': c.save(); c.translate(b.x, b.y); c.rotate(realT * 14); c.strokeStyle = '#ffffff'; c.lineWidth = b.r * 0.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, b.r); c.lineTo(0, -b.r * 0.3); c.arc(b.r * 0.45, -b.r * 0.3, b.r * 0.45, Math.PI, 0); c.stroke();
      c.strokeStyle = b.color; c.setLineDash([3, 4]); c.stroke(); c.setLineDash([]); c.restore(); break;
    case 'gum': c.fillStyle = `hsl(${(b.spin * 57) % 360},90%,70%)`; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.3, 0, TAU); c.fill(); break;
    case 'punch': { const a = Math.atan2(b.vy, b.vx); c.save(); c.translate(b.x, b.y); c.rotate(a); c.fillStyle = b.color; c.beginPath(); c.roundRect(-b.r, -b.r * 0.8, b.r * 1.8, b.r * 1.6, b.r * 0.5); c.fill();
      c.strokeStyle = '#a0a0b0'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(-b.r - k * 6, -5); c.lineTo(-b.r - k * 6 - 3, 5); } c.stroke(); c.restore(); break; }
    case 'note': glowAt(c, b.x, b.y, b.r * 2.2, b.color, 0.7); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(b.x, b.y, b.r * 0.55, b.r * 0.42, -0.4, 0, TAU); c.fill(); c.fillRect(b.x + b.r * 0.4, b.y - b.r * 1.4, 1.8, b.r * 1.4); break;
    case 'saw': c.globalCompositeOperation = 'source-over'; drawGear(b.x, b.y, b.r * 0.75, realT * 14, false); c.globalCompositeOperation = 'lighter'; break;
    case 'foxfire': glowAt(c, b.x, b.y, b.r * 3, b.color, 1); c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.5, 0, TAU); c.fill(); break;
    case 'talisman': c.save(); c.translate(b.x, b.y); c.rotate(b.spin + realT * 6); c.fillStyle = '#fff4e0'; c.fillRect(-b.r * 0.6, -b.r, b.r * 1.2, b.r * 2); c.fillStyle = '#ff5f5f'; c.fillRect(-b.r * 0.3, -b.r * 0.6, b.r * 0.6, b.r * 1.2); c.restore(); break;
    case 'crescent': { const a = Math.atan2(b.vy, b.vx); glowAt(c, b.x, b.y, b.r * 1.6, b.color, 0.6); c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.r, a - 1.3, a + 1.3); c.arc(b.x - Math.cos(a) * b.r * 0.4, b.y - Math.sin(a) * b.r * 0.4, b.r * 0.85, a + 1.2, a - 1.2, true); c.fill(); break; }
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
  } else if (f.k === 'arc') {   // Star Bell beat: a wedge of light that sweeps out ahead of her and fades
    const h = f.spread / 2, rr = f.r * (0.55 + 0.45 * Math.min(1, p * 2.5));
    glowAt(c, f.x + Math.cos(f.a) * rr * 0.5, f.y + Math.sin(f.a) * rr * 0.5, rr * 0.7, f.color, 0.35 * (1 - p));
    c.globalAlpha = 0.4 * (1 - p); c.fillStyle = f.color; c.beginPath(); c.moveTo(f.x, f.y); c.arc(f.x, f.y, rr, f.a - h, f.a + h); c.closePath(); c.fill();
    c.globalAlpha = 0.9 * (1 - p); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, rr, f.a - h, f.a + h); c.stroke(); c.globalAlpha = 1;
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
  c.font = '12px Fredoka, sans-serif'; c.textAlign = 'right'; c.fillStyle = STAGE.color; c.fillText(STAGE.name + ' · Night ' + RUN.night, W - 12, 66); c.fillStyle = '#fff'; c.fillText(kills + ' defeated · ' + coins + ' coins', W - 12, 82);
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
  {   // charm slots (Build 14): six boxes like the weapon slots, empty ones dashed so free room is clear
    const ids = Object.keys(P.pas);
    for (let i = 0; i < MAX_CHARMS; i++) {
      const id = ids[i], d = id && PASSIVES[id];
      c.fillStyle = 'rgba(20,8,40,.6)'; c.beginPath(); c.roundRect(x, y, s, s, 8); c.fill();
      if (d) {
        c.strokeStyle = d.color; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = d.color; c.font = '16px Fredoka, sans-serif'; c.fillText(G(d.g), x + s / 2, y + s / 2 - 1);
        c.fillStyle = '#fff'; c.font = '600 10px Fredoka, sans-serif'; c.fillText(P.pas[id], x + s - 5, y + s - 5);
      } else { c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.stroke(); c.setLineDash([]); }
      x += s + 4;
    }
  }
  // transformation meter
  { const mw = 120, mx = 12, my = H - 30; c.fillStyle = 'rgba(20,8,40,.65)'; c.beginPath(); c.roundRect(mx, my, mw, 12, 6); c.fill();
    const fr = P.trans > 0 ? P.trans / 15 : P.meter / METER; c.fillStyle = P.trans > 0 ? `hsl(${(realT * 200) % 360},100%,70%)` : fr >= 1 ? '#ffe27a' : '#ff7ab8';
    c.beginPath(); c.roundRect(mx, my, mw * clamp(fr, 0, 1), 12, 6); c.fill(); c.fillStyle = '#fff'; c.font = '600 11px Fredoka, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'bottom';
    c.fillText(P.trans > 0 ? 'Transformed!' : fr >= 1 ? 'Transform ready' : 'Magic', mx, my - 2); c.textAlign = 'center'; c.textBaseline = 'middle'; }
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
  P.evos.push(d.evo); P.evoIds.push(w.id);
  evoState = { t: 0, name: d.evo, from: d.name + ' evolves into', color: d.color, done: false };
  state = 'evolve'; joy.on = false; Snd.play('evolve');
}
function updateEvolve(rdt) {
  const s = evoState; s.t += rdt;
  if (s.t < 1.5 && Math.random() < 0.9) { const a = Math.random() * TAU, r = rand(120, 260); part(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, -Math.cos(a) * r * 2, -Math.sin(a) * r * 2, 0.45, 6, pick([s.color, '#ffffff', '#ffe27a']), 'star'); }
  if (!s.done && s.t >= 1.5) {
    s.done = true; flash = 1; shake = 18;
    buildGrid();
    query(P.x, P.y, 560, e => { if (e.boss) hit(e, s.trans ? 1500 : 900, P.x, P.y, 0); else kill(e); });
    for (let i = 0; i < 160; i++) { const a = Math.random() * TAU, sp = rand(100, 900); part(P.x, P.y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.6, 1.3), rand(4, 9), pick([s.color, '#ffffff', '#ffe27a', '#ff9ac8', '#9fd4ff']), pick(['star', 's', 'star'])); }
    fx.push({ k: 'ring', x: P.x, y: P.y, r: 700, t: 0, max: 0.8, color: s.color });
    sweep(enemies);
  }
  if (s.t >= 2.7) { const tr = s.trans; evoState = null; state = 'play'; slowmo = 0.7; if (tr) { P.trans = 15; showBanner(P.ch.fin + '!', '15 seconds of transformed power'); } resumePlay(); }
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
  c.font = '600 18px Fredoka, sans-serif'; c.fillStyle = '#ffffff'; c.globalAlpha = pop; c.fillText(s.from, 0, -40);
  c.font = `700 ${Math.min(52, W / 10)}px Fredoka, sans-serif`; c.lineWidth = 8; c.strokeStyle = '#2a1440'; c.strokeText(s.name, 0, 0);
  const g = c.createLinearGradient(-200, 0, 200, 0); g.addColorStop(0, '#ff9ac8'); g.addColorStop(0.5, '#ffe27a'); g.addColorStop(1, '#9fd4ff');
  c.fillStyle = g; c.fillText(s.name, 0, 0); c.restore(); c.globalAlpha = 1;
}

const METER = 140;
function startTransform() {
  if (state !== 'play' || P.meter < METER || P.trans > 0) return;
  P.meter = 0; $('tbtn').classList.add('hidden');
  evoState = { t: 0, name: P.ch.fin, from: P.ch.name + ' transforms!', color: P.ch.hair, done: false, trans: true };
  state = 'evolve'; joy.on = false; Snd.play('evolve');
}
$('tbtn').addEventListener('click', startTransform);
addEventListener('keydown', e => { if (e.key.toLowerCase() === 't') startTransform(); });
function doFuse(id) {
  const f = FUSIONS.find(x => x.id === id), a = P.weapons.find(w => w.id === f.a), b = P.weapons.find(w => w.id === f.b);
  P.weapons = P.weapons.filter(w => w !== a && w !== b);
  const fid = 'fusion_' + f.id;
  P.weapons.push({ id: fid, lvl: MAX_WLVL, evo: true, fused: true, parts: [a, b], cd: 0, t0: Math.min(a.t0 ?? 0, b.t0 ?? 0) });
  P.dmgBy[fid] = (P.dmgBy[a.id] || 0) + (P.dmgBy[b.id] || 0);   // the breakdown carries the parts' damage over
  if (P.gmul) P.gmul[fid] = Math.max(P.gmul[a.id] || 1, P.gmul[b.id] || 1);
  lbMerge(P.weapons[P.weapons.length - 1], a, b);
  P.fusionIds.push(f.id); P.evos.push(f.name);
  evoState = { t: 0, name: f.name, from: 'Fusion! ' + WEAPONS[f.a].evo + ' + ' + WEAPONS[f.b].evo, color: f.color, done: false };
  state = 'evolve'; joy.on = false; Snd.play('evolve');
}

// ---------- Limit break (Build 19) ----------
// Each limit break gives one evolved weapon one random boost of 1%, counted per weapon and added up (no cap: the
// run timer is the limit). Damage goes through srcMul at hit time; area, recharge and duration are scaled only
// while that weapon updates and draws, so they never leak to the other weapons.
// The stats are the per-weapon ones a survivor game's weapons level (Might, Area, Cooldown, Duration, Speed, Knockback
// and crit). Amount and Pierce are left out: they come in whole steps, far bigger than 1%.
const LB_STATS = {
  dmg: { name: 'Damage', desc: '+1% damage' },
  area: { name: 'Area', desc: '+1% area' },
  cd: { name: 'Recharge', desc: 'Recharges 1% faster' },
  dur: { name: 'Duration', desc: 'Effects last 1% longer' },
  spd: { name: 'Speed', desc: 'Shots fly 1% faster' },
  knock: { name: 'Knockback', desc: '+1% knockback' },
  crit: { name: 'Critical', desc: '+1% chance of a double-damage hit' },
};
const lbFresh = () => Object.fromEntries([['n', 0], ...Object.keys(LB_STATS).map(k => [k, 0])]);
const critChance = src => P.crit + (P.lbHit && P.lbHit[src] ? P.lbHit[src].crit : 0);
const LB_STEP = 0.01, LB_WT = 0.6;   // LB_WT: each evolved weapon's weight in the card pool (a weapon level is 3, a new charm about 1)
const lbCard = w => { const ks = Object.keys(LB_STATS); return { t: 'lb', id: w.id, s: ks[(Math.random() * ks.length) | 0] }; };
function lbApply(w, s) {
  if (!w || !LB_STATS[s]) return;
  const b = w.lb || (w.lb = lbFresh()); b.n++; b[s]++; lbSync(w);
}
function lbSync(w) {   // the hit-time parts (damage, crit, knockback) live in lookups keyed by weapon id
  const b = w.lb; P.lbDmg[w.id] = 1 + LB_STEP * b.dmg;
  (P.lbHit || (P.lbHit = {}))[w.id] = { crit: LB_STEP * b.crit, knock: 1 + LB_STEP * b.knock };
}
function lbRun(w, fn) {
  const b = w.lb, a = P.area, c = P.cdMul, d = P.dur, v = P.projSpd;
  P.area = a * (1 + LB_STEP * b.area); P.cdMul = c / (1 + LB_STEP * b.cd); P.dur = d * (1 + LB_STEP * b.dur); P.projSpd = v * (1 + LB_STEP * b.spd);
  try { fn(); } finally { P.area = a; P.cdMul = c; P.dur = d; P.projSpd = v; }
}
function lbMerge(f, a, b) {   // a fusion keeps both parts' limit breaks
  if (!a.lb && !b.lb) return;
  f.lb = lbFresh();
  for (const q of [a, b]) if (q.lb) for (const k in f.lb) f.lb[k] += q.lb[k] || 0;
  lbSync(f);
}

// ---------- Level-up ----------
function makeChoices() {
  const fu = FUSIONS.find(f => P.weapons.some(w => w.id === f.a && w.evo) && P.weapons.some(w => w.id === f.b && w.evo));
  const out = fu ? [{ t: 'fuse', id: fu.id }] : P.weapons.filter(w => !w.evo && w.lvl >= MAX_WLVL && (P.pas[WEAPONS[w.id].pas] || 0) > 0).slice(0, 1).map(w => ({ t: 'evo', id: w.id }));
  const pool = [];
  for (const w of P.weapons) if (!w.evo && !w.fused && w.lvl < MAX_WLVL) pool.push({ t: 'w', id: w.id, wt: 3 });
  if (P.weapons.length < MAX_WEAPONS) for (const id of WEAPON_IDS) if (!P.weapons.some(w => w.id === id || (w.parts && w.parts.some(q => q.id === id))) && !P.banned.has('w:' + id)) pool.push({ t: 'w', id, wt: 1.3 });
  const nCharms = Object.keys(P.pas).length;
  for (const id in PASSIVES) if ((P.pas[id] || 0) < MAX_PLVL && (P.pas[id] || nCharms < MAX_CHARMS) && !P.banned.has('p:' + id)) pool.push({ t: 'p', id, wt: P.weapons.some(w => WEAPONS[w.id] && WEAPONS[w.id].pas === id && !w.evo) ? 2.4 : 1.1 });
  // Build 19: an evolved weapon (or fusion) keeps levelling as a limit break, one random 1% boost a level.
  for (const w of P.weapons) if (w.evo || w.fused) pool.push({ ...lbCard(w), wt: LB_WT });
  while (out.length < 3 && pool.length) {
    let r = Math.random() * pool.reduce((a, b) => a + b.wt, 0), i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].wt; if (r <= 0) break; }
    out.push(pool.splice(i, 1)[0]);
  }
  // Build 19: limit breaks fill any card left empty; the snack only comes when no weapon is evolved.
  for (const w of P.weapons) if (out.length < 3 && (w.evo || w.fused) && !out.some(c => c.t === 'lb' && c.id === w.id)) out.push(lbCard(w));
  if (out.length < 3) out.push({ t: 'treat' });
  return out;
}
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function cardHTML(c, i) {
  let g, name, tag, desc, extra, color, cls = 'card', evo = '';
  if (c.t === 'fuse') {
    const f = FUSIONS.find(x => x.id === c.id); cls += ' evo'; g = f.g; color = f.color; name = f.name; tag = 'Fusion!'; desc = f.desc; extra = WEAPONS[f.a].evo + ' + ' + WEAPONS[f.b].evo + ' (frees a slot)';
  } else if (c.t === 'evo') {
    const d = WEAPONS[c.id]; cls += ' evo'; g = d.g; color = d.color; name = d.evo; tag = 'Evolution!'; desc = d.evoDesc; extra = d.name + ' + ' + PASSIVES[d.pas].name;
  } else if (c.t === 'w') {
    const d = WEAPONS[c.id], w = P.weapons.find(x => x.id === c.id); g = d.g; color = d.color; name = d.name;
    tag = w ? 'Level ' + (w.lvl + 1) + (w.lvl + 1 === MAX_WLVL ? ' (max)' : '') : 'New weapon';
    desc = w ? d.up : d.desc; extra = ''; evo = 'Evolves with ' + chipHTML(PASSIVES[d.pas], !!P.pas[d.pas], PASSIVES[d.pas].name);
  } else if (c.t === 'p') {
    const d = PASSIVES[c.id], l = P.pas[c.id] || 0; g = d.g; color = d.color; name = d.name; tag = l ? 'Level ' + (l + 1) : 'New charm'; desc = d.desc; extra = '';
    const ws = WEAPON_IDS.filter(id => WEAPONS[id].pas === c.id).sort((a, b) => held(b) - held(a));
    evo = 'Evolves ' + ws.map(id => chipHTML(WEAPONS[id], held(id), WEAPONS[id].name)).join('');
  } else if (c.t === 'lb') {
    const d = WEAPONS[c.id] || {}, w = P.weapons.find(x => x.id === c.id), f = w && w.fused && FUSIONS.find(x => 'fusion_' + x.id === c.id), st = LB_STATS[c.s];
    g = f ? f.g : d.g; color = f ? f.color : d.color; name = f ? f.name : d.evo || d.name; tag = 'Limit Break +' + (((w && w.lb && w.lb.n) || 0) + 1);
    desc = st.desc + ' for this weapon.'; extra = 'Maxed and evolved: a small random boost each level';
  } else { g = '♨'; color = '#ffc9a8'; name = 'Sweet Treat'; tag = 'Snack break'; desc = 'Restore 40 health and gain 4% damage.'; extra = 'Everything else is maxed!'; }
  return `<button class="${cls}" data-i="${i}" style="--c:${color}"><span class="ic">${G(g)}</span><span class="tx"><i>${esc(tag)}</i><b>${esc(name)}</b><span>${esc(desc)}</span>${extra ? '<small>' + esc(extra) + '</small>' : ''}${evo ? '<small class="evl">' + evo + '</small>' : ''}</span></button>`;
}
// Evolution partners as icons (Build 13): a held partner is lit and ticked, so nobody has to memorise names.
const held = id => P.weapons.some(w => w.id === id && !w.evo) ? 1 : 0;
function chipHTML(d, on, label) { return `<span class="chip${on ? ' on' : ''}" style="--c:${d.color}" role="img" aria-label="${esc(label)}${on ? ' (held)' : ''}" title="${esc(label)}">${G(d.g)}</span>`; }
// Six weapon slots and six charm slots above the level-up cards, like the in-run display.
function loadoutHTML() {
  const w = Array.from({ length: MAX_WEAPONS }, (_, i) => { const x = P.weapons[i], d = x && (WEAPONS[x.id] || FUSIONS.find(f => f.id === x.id)); return d ? `<span class="ls${x.evo ? ' evo' : ''}" style="--c:${d.color}" title="${esc(d.name)}">${G(d.g)}<sub>${x.evo ? '★' : x.lvl}</sub></span>` : '<span class="ls empty"></span>'; });
  const ids = Object.keys(P.pas), p = Array.from({ length: MAX_CHARMS }, (_, i) => { const d = PASSIVES[ids[i]]; return d ? `<span class="ls" style="--c:${d.color}" title="${esc(d.name)}">${G(d.g)}<sub>${P.pas[ids[i]]}</sub></span>` : '<span class="ls empty"></span>'; });
  return `<div class="lrow"><em>Weapons</em>${w.join('')}</div><div class="lrow"><em>Charms</em>${p.join('')}</div>`;
}
function openLevel() {
  state = 'level'; joy.on = false; joy.id = null;
  choices = makeChoices();
  $('lvlTitle').textContent = choices[0].t === 'fuse' ? 'Fusion ready!' : choices[0].t === 'evo' ? 'Evolution ready!' : 'Level ' + (P.lvl - pending + 1) + '!';
  $('cards').innerHTML = choices.map(cardHTML).join(''); $('loadout').innerHTML = loadoutHTML();
  $('lvl').classList.remove('hidden'); $('pbtn').classList.add('hidden');
  banishMode = false; lvlTools();
  cardsReadyAt = performance.now() + 350;      // stop a stray tap from picking a card by accident
  Snd.play('level');
}
function lvlTools() {
  $('reroll').textContent = 'Reroll (' + P.rerolls + ')'; $('reroll').disabled = !P.rerolls;
  $('banish').textContent = banishMode ? 'Tap a card to banish it' : 'Banish (' + P.banishes + ')'; $('banish').disabled = !P.banishes;
  $('banish').setAttribute('aria-pressed', banishMode);
}
$('reroll').addEventListener('click', () => { if (state !== 'level' || !P.rerolls) return; P.rerolls--; choices = makeChoices(); $('cards').innerHTML = choices.map(cardHTML).join(''); lvlTools(); });
$('banish').addEventListener('click', () => { if (state !== 'level' || !P.banishes) return; banishMode = !banishMode; lvlTools(); });
function choose(i) {
  if (state !== 'level' || performance.now() < cardsReadyAt || !choices[i]) return;
  const c = choices[i];
  if (banishMode) {
    if (c.t === 'w' || c.t === 'p') { P.banned.add(c.t + ':' + c.id); P.banishes--; banishMode = false; choices = makeChoices(); $('cards').innerHTML = choices.map(cardHTML).join(''); lvlTools(); }
    return;
  }
  pending--;
  $('lvl').classList.add('hidden'); $('pbtn').classList.remove('hidden');
  if (c.t === 'evo') { doEvolve(P.weapons.find(w => w.id === c.id)); return; }
  if (c.t === 'fuse') { doFuse(c.id); return; }
  applyChoice(c);
  Snd.play('pick');
  resumePlay();
}
// After any card, chest or cinematic: show the next waiting level-up, then the next waiting chest, then play.
function resumePlay() {
  if (pending > 0) { openLevel(); return; }
  if (P.chestQ > 0) { P.chestQ--; openChest(); return; }
  state = 'play'; $('pbtn').classList.remove('hidden');
}
function applyChoice(c) {
  if (c.t === 'w') { const w = P.weapons.find(x => x.id === c.id); if (w) w.lvl++; else P.weapons.push({ id: c.id, lvl: 1, cd: 0.3, t0: T }); }
  else if (c.t === 'p') { P.pas[c.id] = (P.pas[c.id] || 0) + 1; recalc(); }
  else if (c.t === 'lb') lbApply(P.weapons.find(x => x.id === c.id), c.s);
  else if (c.t === 'evo') { const w = P.weapons.find(x => x.id === c.id); w.evo = true; if (w.id === 'bubbles') P.shield = 0.6; P.evos.push(WEAPONS[c.id].evo); P.evoIds.push(c.id); }
  else { heal(40); P.bonusDmg += 0.04; recalc(); }
}
// Treasure chest: 1, 3 or 5 upgrades at once (Lucky Sprout and earrings improve the odds).
function openChest() {
  RUN.chests = (RUN.chests || 0) + 1;
  const r = Math.random(), luck = fl('lucky') * 0.04 + (P.meta.luck || 0), n = r < 0.08 + luck ? 5 : r < 0.45 + luck * 2 ? 3 : 1, got = [];
  for (let i = 0; i < n; i++) {
    const opts = makeChoices().filter(c => c.t !== 'treat' && c.t !== 'fuse'); const c = opts[0] || { t: 'treat' };
    got.push(cardHTML(c, i)); applyChoice(c);   // card text first, so it shows the level each upgrade reached
  }
  coins += 3 * n;
  // Rewards are already applied above; the animation only shows them, so skipping or closing loses nothing.
  $('chestList').innerHTML = got.map((h, i) => h.replace('<button', '<div').replace('style="--c:', `style="--d:${i * 0.18}s;--c:`).replace('</button>', '</div>')).join('');
  state = 'chest'; joy.on = false; $('chest').classList.remove('hidden'); $('pbtn').classList.add('hidden');
  startChestFx(n);
}
function closeChest() { if (state !== 'chest') return; chestFx = null; $('chest').classList.add('hidden'); resumePlay(); }
$('chestOk').addEventListener('click', () => { if (chestFx && !chestFx.open) { chestFx.t = chestFx.reveal; return; } closeChest(); });
$('chestCv').addEventListener('click', () => { if (chestFx && !chestFx.open) chestFx.t = chestFx.reveal; });

// ---------- Treasure chest opening (like the Wish Pod reveal, but short: the run is waiting) ----------
let chestFx = null;
const CHEST_COL = { 1: '#7fb8ff', 3: '#c79bff', 5: '#ffd27a' };
function startChestFx(n) {
  const rm = typeof reducedMotion === 'function' && reducedMotion();
  chestFx = { n, t: 0, rm, reveal: rm ? 0.35 : 1.15 + 0.12 * n, open: false, col: CHEST_COL[n] || '#ffd27a', sp: [] };
  $('chest').classList.remove('open'); $('chestOk').textContent = 'Open!'; $('chestTitle').textContent = 'Treasure!';
  Snd.play('chest');
}
function chestTick(rdt) {
  const s = chestFx; if (!s) return;
  s.t += rdt;
  if (!s.open && s.t >= s.reveal) {
    s.open = true; $('chest').classList.add('open'); $('chestOk').textContent = 'Collect';
    $('chestTitle').textContent = s.n === 1 ? 'One upgrade!' : s.n + ' upgrades!'; Snd.play(s.n >= 5 ? 'evolve' : 'level');
    if (!s.rm) for (let i = 0; i < 24 + s.n * 10; i++) { const a = Math.random() * TAU, v = rand(80, 320); s.sp.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: rand(0.6, 1.2) }); }
  }
  const cv = $('chestCv'), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  const dpr = maxDPR(); if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const k = Math.min(w / 160, h / 110), cx = w / 2, cy = h * 0.62;
  const drop = s.rm ? 1 : Math.min(1, s.t / 0.3), bounce = 1 - (1 - drop) ** 3;
  const e = s.open ? 1 : clamp((s.t - 0.3) / Math.max(0.1, s.reveal - 0.3), 0, 1);
  if (s.open) {   // light rays and a soft bloom, no strobing
    const p = Math.min(1, (s.t - s.reveal) / 0.5);
    c.save(); c.translate(cx, cy - 10 * k); c.rotate(s.t * 0.5); c.globalAlpha = 0.28 * (1 - p * 0.4); c.fillStyle = s.col;
    const rays = s.n >= 5 ? 16 : s.n >= 3 ? 12 : 8;
    for (let i = 0; i < rays; i++) { c.rotate(TAU / rays); c.beginPath(); c.moveTo(0, 0); c.lineTo(-6 * k, -90 * k); c.lineTo(6 * k, -90 * k); c.fill(); }
    c.restore(); c.globalAlpha = 1;
    glowAt(c, cx, cy - 10 * k, (20 + 50 * p) * k, s.col, 0.8);
  } else glowAt(c, cx, cy - 6 * k, (12 + 26 * e) * k, e > 0.5 ? s.col : '#ffffff', 0.35 + 0.45 * e);
  const wob = s.open || s.rm || !shakeOn ? 0 : Math.sin(s.t * (20 + 20 * e)) * 0.12 * e;
  c.save(); c.translate(cx, cy - (1 - bounce) * 60 * k); c.rotate(wob); c.scale(k * 2.2, k * 2.2);
  const lid = s.open ? -Math.min(1, (s.t - s.reveal) / 0.2) * 1.1 : 0;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 12, 16, 5, 0, 0, TAU); c.fill();
  c.fillStyle = '#c0457f'; c.beginPath(); c.roundRect(-14, -6, 28, 18, 4); c.fill();
  c.fillStyle = '#ffe27a'; c.fillRect(-2.5, -6, 5, 18);
  if (s.open) glowAt(c, 0, -6, 18, s.col, 0.9);
  c.save(); c.translate(-15, -6); c.rotate(lid); c.fillStyle = '#ff7ab8'; c.beginPath(); c.roundRect(0, -8, 30, 10, 5); c.fill(); c.fillStyle = '#ffe27a'; c.fillRect(12.5, -8, 5, 10); c.restore();
  c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(0, -3, 3.5, 0, TAU); c.fill();
  c.restore();
  for (const p of s.sp) { p.life -= rdt; p.x += p.vx * rdt; p.y += p.vy * rdt; p.vy += 200 * rdt; if (p.life > 0) { c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = Math.random() < 0.5 ? s.col : '#ffffff'; starPath(c, cx + p.x * k / 1.4, cy - 10 * k + p.y * k / 1.4, 4, 1.8); c.fill(); } }
  c.globalAlpha = 1;
  if (!s.open) { c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '600 14px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText(s.t > 0.4 ? 'Tap to open' : '', cx, h - 8); }
}
$('cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) choose(+b.dataset.i); });

// ---------- Menus (home screens live in hub.js) ----------
$('pbtn').addEventListener('click', togglePause);
$('resume').addEventListener('click', togglePause);
$('shake').addEventListener('click', () => { shakeOn = !shakeOn; $('shake').textContent = 'Screen shake: ' + (shakeOn ? 'on' : 'off'); try { localStorage.setItem('sg-shake', shakeOn ? 'on' : 'off'); } catch (_) { } });
$('buf').addEventListener('click', () => { buffered = !buffered; $('buf').textContent = 'Buffered drawing: ' + (buffered ? 'on' : 'off'); try { localStorage.setItem('sg-buf', buffered ? 'on' : 'off'); } catch (_) { } });
const fxName = () => lightFx ? 'light' : coolFx ? 'cooler' : 'full';
function setFx(v) { lightFx = v === 'light'; coolFx = v === 'cooler'; $('fx').textContent = 'Effects: ' + v; try { localStorage.setItem('sg-fx', v); } catch (_) { } }
$('fx').addEventListener('click', () => setFx({ full: 'cooler', cooler: 'light', light: 'full' }[fxName()]));
function setFoeArt(on) { stampFoes = on; try { localStorage.setItem('sg-foeart', on ? 'stamp' : 'live'); } catch (_) { } syncToggles(); }
$('foeart').addEventListener('click', () => setFoeArt(!stampFoes));
function setDmgNums(on) { dmgNums = on; if (!on) dmgTexts = []; try { localStorage.setItem('sg-dnum', on ? 'on' : 'off'); } catch (_) { } syncToggles(); }
function setSaver(on) { phoneSaver = on; try { localStorage.setItem('sg-saver', on ? 'on' : 'off'); } catch (_) { } frameAcc = 0; resize(); syncToggles(); }
function setFast(on) { fast2x = on; try { localStorage.setItem('sg-speed', on ? '2' : '1'); } catch (_) { } syncToggles(); }
function setEnemyBars(on) { enemyBars = on; try { localStorage.setItem('sg-ebar', on ? 'on' : 'off'); } catch (_) { } syncToggles(); }
function syncToggles() {
  for (const id of ['dnum', 'dnum2']) { const b = $(id); if (b) { b.textContent = 'Damage numbers: ' + (dmgNums ? 'on' : 'off'); b.setAttribute('aria-pressed', dmgNums); } }
  for (const id of ['ebar', 'ebar2']) { const b = $(id); if (b) { b.textContent = 'Enemy health bars: ' + (enemyBars ? 'on' : 'off'); b.setAttribute('aria-pressed', enemyBars); } }
  for (const id of ['saver', 'saver2']) { const b = $(id); if (b) { b.textContent = 'Phone saver: ' + (phoneSaver ? 'on' : 'off'); b.setAttribute('aria-pressed', phoneSaver); } }
  for (const id of ['speed', 'speed2']) { const b = $(id); if (b) { b.textContent = 'Game speed: ' + (fast2x ? '2×' : '1×'); b.setAttribute('aria-pressed', fast2x); } }
  $('foeart').textContent = 'Foe art: ' + (stampFoes ? 'pre-drawn' : 'live'); $('foeart').setAttribute('aria-pressed', stampFoes);
  $('sbtn').textContent = fast2x ? '2×' : '1×'; $('sbtn').setAttribute('aria-pressed', fast2x);
}
for (const id of ['dnum', 'dnum2']) $(id).addEventListener('click', () => setDmgNums(!dmgNums));
for (const id of ['ebar', 'ebar2']) $(id).addEventListener('click', () => setEnemyBars(!enemyBars));
for (const id of ['speed', 'speed2', 'sbtn']) $(id).addEventListener('click', () => setFast(!fast2x));   // sbtn: beside pause during a run (Build 14)
for (const id of ['saver', 'saver2']) $(id).addEventListener('click', () => setSaver(!phoneSaver));
// Pause menu tabs: weapon damage breakdown, and the evolution book.
let pauseTab = 'dmg';
function showPauseTab(t) { pauseTab = t; document.querySelectorAll('#pause [data-ptab]').forEach(b => { b.classList.toggle('on', b.dataset.ptab === t); b.setAttribute('aria-pressed', b.dataset.ptab === t); }); $('pDmg').classList.toggle('hidden', t !== 'dmg'); $('book').classList.toggle('hidden', t !== 'book'); }
document.querySelectorAll('#pause [data-ptab]').forEach(b => b.addEventListener('click', () => showPauseTab(b.dataset.ptab)));
const fmtNum = v => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v));
const fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function weaponBreakdown() {
  const rows = P.weapons.map(w => { const d = WEAPONS[w.id], dmg = P.dmgBy[w.id] || 0, act = Math.max(1, T - (w.t0 ?? 0));
    return { w, d, dmg, act, dps: dmg / act, name: w.fused || w.evo ? d.evo : d.name }; });
  const total = rows.reduce((a, r) => a + r.dmg, 0) || 1, top = Math.max(1, ...rows.map(r => r.dmg));
  return `<div class="dmgrow head"><span></span><span>Weapon</span><span>Damage</span><span>DPS</span><span>Active</span></div>` + rows.map(r =>
    `<div class="dmgrow" style="--c:${r.d.color}"><span class="ic">${G(r.d.g)}</span><span class="nm"><b>${esc(r.name)}</b><i style="width:${(100 * r.dmg / top).toFixed(1)}%"></i><small>${r.w.fused ? 'Fusion' : r.w.evo ? 'Evolved' : 'Level ' + r.w.lvl} · ${Math.round(100 * r.dmg / total)}% of damage</small></span><span>${fmtNum(r.dmg)}</span><span>${fmtNum(r.dps)}</span><span>${fmtTime(r.act)}</span></div>`).join('') +
    `<p class="hint">DPS is damage per second since she picked the weapon up. Fusions include their two parts' damage. Gear set bonuses: ${P.gsetText || 'none'}.</p>`;
}
$('sound').addEventListener('click', () => { Snd.muted = !Snd.muted; $('sound').textContent = 'Sound: ' + (Snd.muted ? 'off' : 'on'); });
$('quit').addEventListener('click', () => { $('pause').classList.add('hidden'); endGame(false); });
$('again').addEventListener('click', () => startGame());
$('choose').addEventListener('click', toMenu);

function togglePause() {
  if (state === 'play') {
    state = 'pause'; joy.on = false; joy.id = null;
    $('book').innerHTML = WEAPON_IDS.map(id => {
      const d = WEAPONS[id], w = P.weapons.find(x => x.id === id) || P.weapons.flatMap(x => x.parts || []).find(x => x.id === id), cls = w ? (w.evo ? 'rec done' : 'rec own') : 'rec';
      const st = w ? (w.evo ? ' · evolved!' : ' · Lv ' + w.lvl + (P.pas[d.pas] ? ', charm held' : '')) : '';
      return `<div class="${cls}" style="--c:${d.color}"><span class="ic">${G(d.g)}</span><span><b>${d.evo}</b>${d.name} + ${PASSIVES[d.pas].name}${st}</span></div>`;
    }).join('');
    $('pDmg').innerHTML = weaponBreakdown(); showPauseTab(pauseTab);
    $('perf').textContent = BUILD + ' · ' + (/Firefox/i.test(navigator.userAgent) ? 'Firefox' : 'not Firefox') + ' · ' + frameStats();
    $('foeart').classList.toggle('hidden', !(crowdTest || (typeof devOn !== 'undefined' && devOn)));
    $('pause').classList.remove('hidden'); $('pbtn').classList.add('hidden');
  } else if (state === 'pause') {
    state = 'play'; $('pause').classList.add('hidden'); $('pbtn').classList.remove('hidden');
  }
}
function toMenu() {
  state = 'menu'; P = null; RUN = null;
  for (const id of ['lvl', 'pause', 'end', 'chest']) $(id).classList.add('hidden'); chestFx = null;
  $('pbtn').classList.add('hidden'); $('tbtn').classList.add('hidden'); showScreen('hub');
}
// Permanent bonuses for a girl: Wish Garden, her stars, talents, gear.
function metaBonus(ch) {
  const sb = starBonus(girlInfo(ch.id).stars), gb = typeof gearBonus === 'function' ? gearBonus(ch.id) : {};
  return { dmg: 0.04 * fl('star') + sb.dmg + 0.05 * tal(ch.id, 'power') + (gb.dmg || 0), hp: 10 * fl('rose') + sb.hp + 15 * tal(ch.id, 'vital') + (gb.hp || 0),
    cd: 0.03 * fl('moon') + (gb.cd || 0), speed: 0.03 * fl('wind') + (gb.speed || 0), pickup: 0.1 * fl('clover') + (gb.pickup || 0), area: gb.area || 0, xp: gb.xp || 0, dr: gb.dr || 0, luck: gb.luck || 0 };
}
function startGame() {
  Snd.init();
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); } catch (_) { }
  const ch = CHARS[charIdx], nm = nightMul(selNight), sm = stageMul(selStage);
  STAGE = STAGES[selStage];
  RUN = { stage: selStage, night: selNight, twists: twistsFor(selNight), nightHp: nm.hp, hpMul: nm.hp * sm.hp, dmgMul: nm.dmg * sm.dmg, spawnMul: nm.spawn, met: {}, ...pickBosses(selStage) };
  // Build 19: the Nightshade Curse scales foe numbers, health, movement speed and damage (bosses too) by the same 1 + 0.2 a level
  { const c = RUN.curse = curseLvl(), m = curseMul(c); RUN.spawnMul *= m; RUN.hpMul *= m; RUN.nightHp *= m; RUN.dmgMul *= m; RUN.spdMul = m; maxAlive = Math.round(MAXE * m); }
  if (typeof devForce !== 'undefined') for (const k of ['mid', 'boss']) if (devForce[k] && BOSS_POOLS[selStage][k].includes(devForce[k])) RUN[k] = devForce[k];   // developer options
  P = { lbDmg: {}, lbHit: {}, x: 0, y: 0, r: 14, ch, hp: 100, maxHp: 100, xp: 0, lvl: 1, need: needFor(1), fx: 1, fy: 0, dir: 1, moving: false,
    weapons: [{ id: ch.weapon, lvl: 1 + tal(ch.id, 'start'), cd: 0.3, t0: 0 }], dmgBy: {}, chestQ: 0, pas: {}, bCd: 1, bArea: 0, bSpd: 0, bDmg: 0, bHp: 0, bRegen: 0, bonusDmg: 1, shield: 1, hurtT: 0, evos: [], evoIds: [], fusionIds: [], bXp: 0,
    meta: metaBonus(ch), revives: fl('wind2'), rerolls: fl('reroll'), banishes: fl('banish'), banned: new Set(), moonlit: 0, meter: 0, trans: 0 };
  ch.apply(P); sigStart(); recalc(); P.hp = P.maxHp;
  if (typeof gearStart === 'function') gearStart();
  gsStart();
  dmgTexts = []; chestFx = null; curSrc = null;
  enemies = []; bullets = []; ebullets = []; zones = []; strikes = []; rings = []; beams = []; parts = []; gems = []; pickups = []; fx = []; hazards = []; beamsMoon = []; lasers = [];
  T = 0; kills = 0; shake = 0; flash = 0; eclipse = 0; slowmo = 0; camX = 0; camY = 0; pending = 0; spawnAcc = 0; coins = 0; bossKills = 0; eliteT = 0; moonT = 3; standT = 0;
  stirDone = false; owlDone = false; queenDone = false; swarmIdx = 0; winT = 0; banner = null; evoState = null;
  hideScreens(); for (const id of ['lvl', 'pause', 'end', 'chest']) $(id).classList.add('hidden');
  $('pbtn').classList.remove('hidden');
  state = 'play'; showBanner(STAGE.name + (selNight > 1 ? ' · Night ' + selNight : ''), ch.name + ', transform! Drag anywhere to move');
  if (crowdTest) crowdStart();
}
function endGame(win) {
  if (crowdTest) { crowdTest = 0; toMenu(); return; }   // a crowd test pays and records nothing
  state = 'end'; joy.on = false; chestFx = null;
  for (const id of ['lvl', 'chest', 'pause']) $(id).classList.add('hidden');   // a chest or level-up open in the same frame must not stay on top
  $('pbtn').classList.add('hidden'); $('tbtn').classList.add('hidden');
  const r = { win, curse: RUN.curse || 0, stage: RUN.stage, night: RUN.night, time: T, kills, coins, bosses: bossKills, evos: P.evos.length, evoIds: P.evoIds, fusionIds: P.fusionIds, hpFrac: P.hp / P.maxHp, girl: P.ch.id, met: Object.keys(RUN.met || {}), elites: RUN.elites || 0, chests: RUN.chests || 0 };
  const out = settleRun(r);
  $('endTitle').textContent = win ? STAGE.win : 'Stardust fades...';
  $('endSub').textContent = win ? P.ch.name + ' cleared ' + STAGE.name + ' on Night ' + RUN.night + '.' : P.ch.name + ' was overwhelmed in ' + STAGE.name + '. Your Stardust still counts!';
  const tm = Math.floor(T), stars = win ? '★'.repeat(out.stars) + '☆'.repeat(3 - out.stars) : '';
  $('endStats').innerHTML = `<div><b>+${out.dust}</b>Stardust</div><div><b>${Math.floor(tm / 60)}:${String(tm % 60).padStart(2, '0')}</b>survived</div><div><b>${kills}</b>defeated</div>` +
    (win ? `<div><b>${stars}</b>stars</div>` : '') +
    `<div class="wide">${out.lines.filter(l => l[1]).map(l => esc(l[0]) + ' +' + l[1]).join(' · ')}</div>` +
    `<div class="wide petal"><b>+${out.petals}</b> Wish Petals${out.petalLines.length ? ' · ' + out.petalLines.map(l => esc(l[0]) + ' +' + l[1]).join(' · ') : ''}<br><small>Spend them on the Wish Pods for new girls and gear.</small></div>` +
    out.unlocks.map(u => `<div class="wide hl">${esc(u)}</div>`).join('') +
    (out.passXp !== undefined ? `<div class="wide">Starlight Pass +${out.passXp} XP · tier ${passTier()}${claimable() ? ' · rewards to claim in Missions' : ''}</div>` : '') +
    `<div class="wide">${P.evos.length ? 'Evolutions: ' + esc(P.evos.join(', ')) : 'No evolutions this run.'}</div>`;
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
// Phone saver also paces drawing: 60 frames a second in play (a 90 or 120 Hz screen would otherwise draw up to twice
// as often), and 30 behind menus, where little moves. Skipped screen refreshes do no work at all. Time left over after
// a frame carries to the next one (at most one frame's worth, so there is no burst after a stall), which keeps the
// average right on 90 and 144 Hz screens too. Off: draw on every refresh, as before Build 13.
let frameAcc = 0;
function paceFrame(elapsed, gap) {
  frameAcc += Math.min(elapsed, gap * 2);
  if (frameAcc < gap - 2) return false;   // 2 ms of slack: refreshes never land exactly on time
  frameAcc = clamp(frameAcc - gap, 0, gap); return true;
}
// Nothing moves behind the pause screen, level-up cards and results, so the scene is drawn once and left alone until
// the screen size, a display setting or the state changes. Screen shake and flashes finish fading first.
let stillKey = '';
function sceneStill() {
  if ((state !== 'pause' && state !== 'level' && state !== 'end') || shake > 0 || flash > 0) { stillKey = ''; return false; }
  const key = [state, W, H, DPR, lightFx, buffered, enemyBars, dmgNums, stampFoes].join();
  if (key === stillKey) return true;
  stillKey = key; return false;
}
document.addEventListener('visibilitychange', () => { stillKey = ''; });   // the phone may drop the picture while the app is away
function frame(now) {
  if (phoneSaver) {
    const busy = state === 'play' || state === 'evolve' || state === 'chest', el = now - (frame.prev ?? now); frame.prev = now;
    if (!paceFrame(el, busy ? 1000 / 60 : 1000 / 30)) { requestAnimationFrame(frame); return; }
  }
  const raw = now - lastT, rdt = Math.min(0.05, raw / 1000); lastT = now; realT += rdt;
  ftimes[fti++ % ftimes.length] = raw;
  shake = Math.max(0, shake - 30 * rdt); flash = Math.max(0, flash - 1.5 * rdt);
  if (state === 'play') { let dt = Math.min(rdt, 0.033); if (slowmo > 0) { slowmo -= rdt; dt *= 0.45; } update(dt); if (fast2x && state === 'play') update(dt); }
  else if (state === 'evolve') { updateEvolve(rdt); updateParts(rdt); }
  else if (state === 'chest') chestTick(rdt);
  if (!sceneStill()) render();
  if (screen === 'menu' && (portraitT += rdt) > 0.05) { portraitT = 0; drawPortraits($('menu')); }
  if (screen === 'gearScreen' && typeof screenTickGear === 'function') screenTickGear();
  if (screen === 'summon' && typeof screenTickSummon === 'function') screenTickSummon();
  requestAnimationFrame(frame);
}
$('shake').textContent = 'Screen shake: ' + (shakeOn ? 'on' : 'off');
$('fx').textContent = 'Effects: ' + fxName();
$('buf').textContent = 'Buffered drawing: ' + (buffered ? 'on' : 'off');
$('build').textContent = BUILD; syncToggles();
requestAnimationFrame(frame);
// Test hook for automated checks; harmless in play.
window.__sg = { get state() { return state; }, get P() { return P; }, get T() { return T; }, choose, startGame, get enemies() { return enemies; }, get choices() { return choices; }, set cardsReadyAt(v) { cardsReadyAt = v; },
  get groundPaints() { return groundPaints; }, build: BUILD,
  step(n, dt = 1 / 30) { for (let i = 0; i < n; i++) { if (state === 'play') update(dt); else if (state === 'evolve') { updateEvolve(dt); updateParts(dt); } else if (state === 'level') { cardsReadyAt = 0; choose(0); } else if (state === 'chest') closeChest(); else break; } render(); },
  get dmgTexts() { return dmgTexts; }, closeChest, resumePlay, weaponBreakdown };
