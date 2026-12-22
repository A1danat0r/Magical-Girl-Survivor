// Build 18: weapon variety. Fifteen reworked weapons (same ids, girls, charms, set names and fusions; new behaviour),
// the status each status owner's weapon applies, and the three new girls' weapons (Marionette Threads, Honey Hive,
// Toy Blocks). Loaded right after weapons3.js and before the girls', signature and gear-set wrappers, which wrap
// these definitions, so signatures and sets keep working. Numbers marked *_K scale the design's figures to the
// field scenario (tools/run-field.js): each rework reaches about 200 damage a second at level 5, Gear Drones excepted.

// ---------- Shared helpers ----------
// The foe with the most others within rr px (sampled), within R of her: "the densest crowd".
function densest(R, rr = 90) {
  let best = null, bn = -1;
  const pool = []; for (const e of enemies) if (!e.dead && !e.fan && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < R * R) pool.push(e);
  for (let i = 0; i < Math.min(24, pool.length); i++) {
    const e = pool.length > 24 ? pool[(Math.random() * pool.length) | 0] : pool[i]; let n = 0;
    query(e.x, e.y, rr, () => n++);
    if (n > bn) { bn = n; best = e; }
  }
  return best;
}
const srcIs = (src, id) => src === id || (!!src && src.startsWith('fusion_') && FUSIONS.some(f => 'fusion_' + f.id === src && (f.a === id || f.b === id)));
// The other half of the fusion this weapon slot belongs to, if any (fusions call their parts' update).
function partnerOf(w, id) { for (const q of P.weapons) if (q.parts && q.parts.includes(w)) return q.parts.find(p => p.id === id) || null; return null; }
const segDist2 = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1), qx = x1 + dx * t - px, qy = y1 + dy * t - py; return qx * qx + qy * qy; };
function nearestN(x, y, R, n, ok = () => true) {
  const out = []; for (const e of enemies) if (!e.dead && !e.fan && ok(e)) { const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < R * R) out.push([d, e]); }
  out.sort((a, b) => a[0] - b[0]); return out.slice(0, n).map(o => o[1]);
}

// ---------- Statuses on the owners' existing shots ----------
// Shots apply their owner's status by kind and source, so star-upgrade and set shots of the same kind count too,
// and other weapons' shots of the same kind (Akari's fireflies are 'foxfire' shots) never do. Read by updateBullets.
const KIND_HIT = {
  foxfire: (b, e) => { if (!srcIs(b.src, 'foxfire')) return; const t = gsTier('foxfire'), evo = b.color === '#c79bff';
    addStatus(e, 'burn', { dmg: b.dmg, n: b.burnN || 1, violet: evo, k: ST.burn.k * (evo ? 2 : 1), blazeAt: evo ? 3 : 5, max: t >= 2 ? 8 : 5, dur: ST.burn.dur + (t >= 2 ? 2 : 0) }); },
  petal: (b, e) => { if (srcIs(b.src, 'sakura')) addStatus(e, 'bleed', { dmg: b.dmg * BLEED_K, n: b.bleedN || 1, per: b.vortex ? 60 : 100 }); },
  bolt: (b, e) => { if (srcIs(b.src, 'drones')) addStatus(e, 'shock', { chain: b.shockChain || 0 }); },
  wave: (b, e) => { if (srcIs(b.src, 'bell')) addStatus(e, 'chill', { n: b.chill || 1 }); },
};
const BLEED_K = 0.5;   // Bleed per 100 px moved, per stack, as a share of the petal's hit

// ---------- 1. Gumball Blaster: pinball ----------
// Every 0.9 s a spread of gumballs flies toward the densest crowd. Gumballs pass through foes (each once per stretch)
// and bounce off the screen edges for 3 s, up to 4 times; every bounce adds +10% damage and her score ticks up.
// Evolved (Multiball Frenzy): faster, longer-lived balls (+0.5 s per bounce); a ball that reaches 8 bounces splits into
// three fresh ones (once). Jawbreaker 2-piece: 2 more bounces. Fusion: gumballs bounce off Coco's taffy strands.
const GUM = { cd: 0.9, n: 2, spread: 0.3, sp: 430, r: 6, life: 3, bounces: 4, dmg: 3, dmgLvl: 1.2, bonus: 0.1, evoCd: 0.5, evoSp: 560, evoR: 7, evoDmg: 10, evoBounces: 12, evoLifePer: 0.5, splitAt: 8 };
const GUM_K = [1, 1, 1, 1, 1, 1], GUM_EVO_K = 1;
function gumBounce(w, b, nx, ny) {
  const dot = b.vx * nx + b.vy * ny; if (dot >= 0) return false;
  b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; b.wb++; b.dmg = b.base * (1 + GUM.bonus * b.wb); b.hit.clear();
  w.score = (w.score || 0) + 10 * b.wb; part(b.x, b.y, 0, 0, 0.3, 6, '#ffffff', 'star');
  if (w.evo && b.wb === GUM.splitAt && !b.gen && bullets.length < 560) for (let i = 0; i < 3; i++) {   // Multiball Frenzy
    const a = Math.atan2(b.vy, b.vx) + (i - 1) * 0.5, s = Math.hypot(b.vx, b.vy) / P.projSpd;
    const c = fireAt(a, s, { x: b.x, y: b.y, r: b.r, dmg: b.base, life: GUM.life, kind: 'gum', color: b.color, pierce: 999, knock: 30, spin: Math.random() * 7 });
    Object.assign(c, { base: b.base, wb: 0, maxB: b.maxB, gen: 1, gum: true, sub: true }); c.stHit = b.stHit; w.live.push(c);
  }
  if (b.wb >= b.maxB) b.dead = true; else if (w.evo) b.life += GUM.evoLifePer;
  return true;
}
defW('gumball', {
  name: 'Gumball Blaster', g: '●', color: '#ff9ad5', pas: 'lens',
  desc: 'Gumballs fly at the densest crowd and bounce off the screen edges like a pinball; every bounce adds 10% damage.', up: 'More damage and more gumballs.',
  evo: 'Multiball Frenzy', evoDesc: 'Faster gumballs that stay in play longer; a gumball that reaches 8 bounces splits into three fresh ones.',
  update(w, dt) {
    const L = w.lvl, E = w.evo, live = w.live = (w.live || []).filter(b => !b.dead), [vw, vh] = viewHalf();
    const cane = partnerOf(w, 'cane');
    for (const b of live) {
      if (b.x > P.x + vw - b.r) gumBounce(w, b, -1, 0); else if (b.x < P.x - vw + b.r) gumBounce(w, b, 1, 0);
      if (b.y > P.y + vh - b.r) gumBounce(w, b, 0, -1); else if (b.y < P.y - vh + b.r) gumBounce(w, b, 0, 1);
      if (cane && cane.strands) for (const s of cane.strands) if (!s.cut && segDist2(b.x, b.y, s.x1, s.y1, s.x2, s.y2) < (b.r + 6) ** 2) {   // taffy bumpers
        const dx = s.x2 - s.x1, dy = s.y2 - s.y1, l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l; if (b.vx * nx + b.vy * ny > 0) { nx = -nx; ny = -ny; } gumBounce(w, b, nx, ny); }
    }
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(E ? GUM.evoCd : GUM.cd * (1 - 0.04 * (L - 1)));
    if (bullets.length > 560) return;
    const t = densest(560) || nearest(P.x, P.y, 560), a0 = t ? Math.atan2(t.y - P.y, t.x - P.x) : facing();
    const n = GUM.n + Math.floor((L - 1) / 2) + (E ? 1 : 0) + P.extra, base = (E ? GUM.evoDmg * GUM_EVO_K : (GUM.dmg + GUM.dmgLvl * L) * GUM_K[L]);
    const maxB = (E ? GUM.evoBounces : GUM.bounces) + (gsTier('gumball') >= 1 ? 2 : 0);
    for (let i = 0; i < n; i++) {
      const b = fireAt(a0 + (i - (n - 1) / 2) * GUM.spread, E ? GUM.evoSp : GUM.sp, { r: E ? GUM.evoR : GUM.r, dmg: base, life: GUM.life, kind: 'gum', color: E ? '#9ff3e0' : '#ff9ad5', pierce: 999, knock: 30, spin: Math.random() * 7 });
      Object.assign(b, { base, wb: 0, maxB, gum: true });
      b.stHit = () => { w.score = (w.score || 0) + 1; const h = w.hitT || (w.hitT = []); h.push(T); if (h.length > 40) h.shift(); };   // hit times: Pippa's Combo Meter
      live.push(b);
    }
    Snd.play('shoot');
  },
  drawTop(w) {   // the pinball score, ticking up over her head
    if (!w.score) return; const s = String(w.score);
    ctx.font = '700 11px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1440'; ctx.strokeText(s, P.x, P.y - 52); ctx.fillStyle = w.evo ? '#9ff3e0' : '#ff9ad5'; ctx.fillText(s, P.x, P.y - 52);
  },
});

// ---------- 2. Paper Talisman: stick and detonate ----------
// Every 1.3 s she throws seals at foes that carry none (nearest first); a seal sticks to the foe it hits (up to 3 a foe).
// Every 3 s she claps and every stuck seal detonates at once: the carrier takes the seal's damage per seal, +50% per extra
// seal, and foes within 46 px take a share; detonations Seal (no shots or lasers for 2 s). Evolved (Chain of Characters):
// each detonation writes a new seal on the nearest unsealed foe, once. Binding Seal 2-piece: detonations leave a circle that
// Seals; 4-piece: 2 more seals a foe. w.clapAt holds the carriers' positions on a clap frame, for Shiori's Calligraphy.
const SEAL = { cd: 1.3, sp: 380, r: 8, life: 1.4, clap: 3, dmg: 14, dmgLvl: 5, evoDmg: 44, cap: 3, extra: 0.5, splash: 46, splashK: 0.35, chainR: 220 };
const SEAL_K = [1.0, 1.0, 1.0, 1.0, 1.0, 1.0], SEAL_EVO_K = 1.2;
function sealDetonate(w, e, k, D) {
  const mul = k * (1 + SEAL.extra * (k - 1)), seal = x => addStatus(x, 'sealed', {}), R = SEAL.splash * P.area;
  hit(e, D * mul * (1 - SEAL.splashK), e.x, e.y, 0); seal(e);
  explode(e.x, e.y, R, D * mul * SEAL.splashK, '#ff5f5f', 80, seal);
  if (gsTier('talisman') >= 1 && zones.length < 150) { const z = mkZone({ x: e.x, y: e.y, r: R, life: 1, tick: 0.3, dmg: 0, kind: 'cloud', color: '#ffb0b0', sub: true }); z.stHit = (z, x) => seal(x); zones.push(z); }
}
defW('talisman', {
  name: 'Paper Talisman', g: '▯', color: '#fff4e0', pas: 'mirror',
  desc: 'Seals stick to foes. Every 3 seconds she claps and every stuck seal detonates together; a foe carrying several takes far more.', up: 'More damage and more seals.',
  evo: 'Chain of Characters', evoDesc: 'Each detonation writes a fresh seal on the nearest unsealed foe.',
  update(w, dt) {
    const L = w.lvl, E = w.evo, cap = SEAL.cap + (gsTier('talisman') >= 2 ? 2 : 0), D = E ? SEAL.evoDmg * SEAL_EVO_K : (SEAL.dmg + SEAL.dmgLvl * L) * SEAL_K[L];
    const stuck = w.stuck = (w.stuck || []).filter(e => !e.dead && e.seals > 0);
    w.clapAt = null;
    w.clapT = (w.clapT ?? SEAL.clap) - dt;
    if (w.clapT <= 0) {
      w.clapT = cdv(SEAL.clap); w.clapAt = stuck.map(e => ({ x: e.x, y: e.y, k: e.seals }));
      const chain = [];
      for (const e of stuck) { const k = e.seals; e.seals = 0; const wasChain = e.sealChain; e.sealChain = false; sealDetonate(w, e, k, D); if (E && !wasChain) chain.push(e); }
      w.stuck = [];
      for (const e of chain) { const n = nearest(e.x, e.y, SEAL.chainR, new Set(enemies.filter(x => x.seals > 0 || x === e))); if (n) { n.seals = 1; n.sealChain = true; w.stuck.push(n); fx.push({ k: 'zap', x: e.x, y: e.y, x2: n.x, y2: n.y, t: 0, max: 0.3, color: '#ff5f5f' }); } }
      if (stuck.length) { fx.push({ k: 'pulse', x: P.x, y: P.y, r: 40, t: 0, max: 0.3, color: '#fff4e0' }); Snd.play('boom'); }
    }
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(SEAL.cd * (E ? 0.7 : 1 - 0.04 * (L - 1)));
    const n = 1 + Math.floor((L - 1) / 2) + (E ? 2 : 0) + P.extra, targets = nearestN(P.x, P.y, 440, n, e => !(e.seals > 0));
    targets.forEach((e, i) => {
      const b = fireAt(Math.atan2(e.y - P.y, e.x - P.x) + (i ? rand(-0.05, 0.05) : 0), SEAL.sp, { r: SEAL.r, dmg: D * 0.25, life: SEAL.life, kind: 'talisman', color: '#fff4e0', knock: 10, spin: Math.random() * TAU });
      b.stHit = (b, x) => { if (x.dead) return; x.seals = Math.min(cap, (x.seals || 0) + 1); if (!w.stuck.includes(x)) w.stuck.push(x); };
    });
    if (targets.length) Snd.play('shoot');
  },
  draw(w) {   // paper seals stuck on their foes
    if (!w.stuck) return; ctx.fillStyle = '#fff4e0';
    for (const e of w.stuck) { if (e.dead) continue; const x = e.rx ?? e.x, y = e.ry ?? e.y; for (let i = 0; i < e.seals; i++) { ctx.save(); ctx.translate(x - 5 + i * 5, y - 2); ctx.rotate(-0.3 + i * 0.3); ctx.fillStyle = '#fff4e0'; ctx.fillRect(-2.5, -4.5, 5, 9); ctx.fillStyle = '#ff5f5f'; ctx.fillRect(-1.2, -2.5, 2.4, 5); ctx.restore(); } }
  },
});

// ---------- 3. Spring Punch: foes as projectiles ----------
// Every 1.1 s a heavy punch hits the nearest foe within 120 px and launches it 160 px straight away from her; the launched
// foe damages everything it hits on the way. Heavy foes, elites and bosses are hit but not launched. Evolved (Knockout
// Strike): launched foes burst on landing, and a Fox Tail double-damage punch launches twice as far. Homing Glove 2-piece:
// a launched foe bounces on once more; 4-piece: a shockwave where it lands. w.punched lists this frame's punches (star upgrades).
const PUNCH = { range: 120, cd: 1.1, evoCd: 0.7, dmg: 30, dmgLvl: 10, evoDmg: 110, fly: 160, flySp: 640, ram: 0.6, burst: 60 };
const PUNCH_K = [1.69, 1.69, 1.69, 1.69, 1.69, 1.69], PUNCH_EVO_K = 1;
function springPunch(w, e, k = 1, noLaunch = false) {
  const E = w.evo, base = (E ? PUNCH.evoDmg * PUNCH_EVO_K : (PUNCH.dmg + PUNCH.dmgLvl * w.lvl) * PUNCH_K[w.lvl]) * k;
  const cc = critChance(w.id), crit = cc > 0 && Math.random() < cc; P.critOff = true;   // its own roll (the launch reads it), so hit() does not roll again
  try { hit(e, crit ? base * 2 : base, P.x, P.y, 0); } finally { P.critOff = false; }
  const a = Math.atan2(e.y - P.y, e.x - P.x);
  (w.punched || (w.punched = [])).push({ x: e.x, y: e.y, a });
  fx.push({ k: 'swing', x: P.x, y: P.y, a, r: Math.min(PUNCH.range, Math.hypot(e.x - P.x, e.y - P.y) + e.r) * P.area, t: 0, max: 0.18, color: '#ffb347' });
  if (noLaunch || e.dead || e.heavy || e.elite || e.boss) return;
  e.launch = { ux: Math.cos(a), uy: Math.sin(a), left: PUNCH.fly * P.knockMul * ((P.lbHit && P.lbHit[w.id] && P.lbHit[w.id].knock) || 1) * (crit && E ? 2 : 1), dmg: base * PUNCH.ram, hit: new Set([e]), bounce: gsTier('punch') >= 1 ? 1 : 0, w };
  e.kx = e.ky = 0; if (!e.st) e.st = {};
  if (!(w.flying || (w.flying = [])).includes(e)) w.flying.push(e);
}
function punchLand(w, e) {
  const L = e.launch; e.launch = null;
  if (w.evo) explode(e.x, e.y, PUNCH.burst * P.area, L.dmg * 1.5, '#ffd27a', 160);
  if (gsTier('punch') >= 2) rings.push({ x: e.x, y: e.y, r: 6, maxR: 90 * P.area, sp: 420, dmg: L.dmg * 0.6, hit: new Set([e]), color: '#ffcf4a', dead: false, sub: true, knock: 120 });
  if (L.bounce > 0) { e.launch = Object.assign({}, L, { left: PUNCH.fly * 0.5, bounce: L.bounce - 1, hit: new Set([e]) }); }
}
defW('punch', {
  name: 'Spring Punch', g: '✊', color: '#ffb347', pas: 'foxtail',
  desc: 'A heavy short-range punch that launches the foe it hits; the flying foe smashes into everything in its way.', up: 'More damage and faster punches.',
  evo: 'Knockout Strike', evoDesc: 'Launched foes burst when they land, and a double-damage punch sends them twice as far.',
  update(w, dt) {
    w.punched = [];
    const fl = w.flying = (w.flying || []).filter(e => !e.dead && e.launch);
    for (const e of fl) {
      const L = e.launch, st = Math.min(L.left, PUNCH.flySp * dt); L.left -= st;
      e.x += L.ux * st; e.y += L.uy * st; e.kx = e.ky = 0;
      query(e.x, e.y, e.r + 4, o => { if (L.hit.has(o)) return; L.hit.add(o); hit(o, L.dmg, e.x, e.y, 160); });
      if (L.left <= 0) punchLand(w, e);
    }
    w.cd -= dt; if (w.cd > 0) return;
    const t = nearest(P.x, P.y, PUNCH.range * P.area);
    if (!t) { w.cd = 0; return; }   // nothing in reach: ready the moment a foe steps in
    w.cd = cdv((w.evo ? PUNCH.evoCd : PUNCH.cd) * (1 - 0.04 * (w.lvl - 1)));
    const n = 1 + P.extra, targets = nearestN(P.x, P.y, PUNCH.range * P.area, n);
    for (const e of targets) springPunch(w, e);
    shake = Math.max(shake, 2); Snd.play('smash');
  },
  draw(w) { if (w.flying) for (const e of w.flying) if (e.launch && !e.dead) { ctx.strokeStyle = 'rgba(255,207,74,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.launch.ux * 30, e.y - e.launch.uy * 30); ctx.stroke(); } },
});

// ---------- 4. Moon Blade: the moon cycle ----------
// Every 1.0 s a crescent flies the way she is moving, growing through the phases new, crescent, half; the fourth slash is a
// full moon that cuts all around her. Evolved (Eclipse Cycle): the cycle is three slashes and the full moon leaves a dark
// ring that hurts for 2 s. Lunar Tide 2-piece: crescents leave a moonlit trail; 4-piece: the full moon pulls foes in first.
// moonFull(w, big) is also Kagura's 10-star Moonrise Cut.
const MOON = { cd: 1.0, evoCd: 0.75, sp: 440, life: 0.8, dmg: 22, dmgLvl: 7, evoDmg: 64, k: [0.7, 1, 1.3], r: [14, 20, 27], fullR: 120, fullK: 2.2, pullR: 1.7, pull: 260, ring: 2, ringTick: 0.3, ringK: 0.25 };
const MOON_K = [1.1, 1.1, 1.1, 1.1, 1.1, 1.1], MOON_EVO_K = 1.3;
const moonDmg = w => w.evo ? MOON.evoDmg * MOON_EVO_K : (MOON.dmg + MOON.dmgLvl * w.lvl) * MOON_K[w.lvl];
function moonFull(w, big = false) {
  const R = MOON.fullR * P.area * (w.evo ? 1.2 : 1) * (big ? 2 : 1), D = moonDmg(w) * MOON.fullK * (big ? 1.5 : 1);
  if (gsTier('moonblade') >= 2) query(P.x, P.y, R * MOON.pullR, (e, dx, dy) => { if (e.heavy || e.boss) return; const l = Math.hypot(dx, dy) || 1; e.kx -= dx / l * MOON.pull; e.ky -= dy / l * MOON.pull; });
  query(P.x, P.y, R, e => hit(e, D, P.x, P.y, 160));
  fx.push({ k: 'ring', x: P.x, y: P.y, r: R, t: 0, max: 0.4, color: w.evo || big ? '#c79bff' : '#fff2c8' });
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; part(P.x + Math.cos(a) * R * 0.8, P.y + Math.sin(a) * R * 0.8, Math.cos(a) * 80, Math.sin(a) * 80, 0.5, 6, '#fff2c8', 'star'); }
  if ((w.evo || big) && zones.length < 150) zones.push(mkZone({ x: P.x, y: P.y, r: R, life: MOON.ring, tick: MOON.ringTick, dmg: D * MOON.ringK, kind: 'well', color: '#5a3aa0', sub: big }));
  Snd.play('smash');
}
defW('moonblade', {
  name: 'Moon Blade', g: '☽', color: '#fff2c8', pas: 'blossom',
  desc: 'Crescents fly the way she moves and wax through the moon: new, crescent, half, then a full-moon slash all around her.', up: 'Bigger, stronger crescents.',
  evo: 'Eclipse Cycle', evoDesc: 'A three-slash cycle; the full moon leaves a dark ring that keeps cutting for 2 seconds.',
  update(w, dt) {
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv((w.evo ? MOON.evoCd : MOON.cd) * (1 - 0.03 * (w.lvl - 1)));
    const last = w.evo ? 2 : 3, ph = w.ph || 0; w.ph = ph >= last ? 0 : ph + 1;
    if (ph >= last) { moonFull(w); return; }
    const i = w.evo ? [0, 2][ph] : ph, a = facing(), n = 1 + P.extra;
    for (let k = 0; k < n; k++) fireAt(a + (k - (n - 1) / 2) * 0.3, MOON.sp, { r: MOON.r[i] * P.area, dmg: moonDmg(w) * MOON.k[i], life: MOON.life, pierce: 99, kind: 'crescent', color: w.evo ? '#c79bff' : '#fff2c8', knock: 60 });
    Snd.play('shoot');
  },
  drawTop(w) {   // the moon phase over her shoulder
    const x = P.x + 18 * P.dir, y = P.y - 46, ph = w.ph || 0, last = w.evo ? 2 : 3, k = ph / last;
    glowAt(ctx, x, y, 10, '#fff2c8', 0.4); ctx.fillStyle = '#fff2c8'; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1a3a'; ctx.beginPath(); ctx.arc(x + 10 * k, y, 5, 0, TAU); ctx.fill();
  },
});

// ---------- 5. Crystal Prism Laser: the focus beam ----------
// A beam locks onto one foe (a boss or elite in reach first, else the nearest) and ramps from 60% to 250% damage over 3 s;
// a new target starts again from 60%. Evolved (Spectrum Lock): three beams, each locking and ramping on its own target.
// Refraction 2-piece: a fully focused beam forks to two side targets; 4-piece: focus ramps 30% faster.
// Fusion (Glitter Cascade): a beam at full focus shatters into ricocheting shards. w.flare > 0 (Iris 7 stars) doubles it.
const FOCUS = { range: 520, ramp: 3, lo: 0.6, hi: 2.5, tick: 0.1, dps: 28, dpsLvl: 10, evoDps: 80, w: 8, forkK: 0.6, shardCd: 0.5 };
const FOCUS_K = [2, 2, 2, 2, 2, 2], FOCUS_EVO_K = 1;
function focusPick(w, taken) {
  const R = FOCUS.range;
  let best = null, bd = R * R;
  for (const e of enemies) if (!e.dead && !e.fan && !taken.has(e) && (e.boss || e.elite)) { const d = (e.x - P.x) ** 2 + (e.y - P.y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best || nearest(P.x, P.y, R, taken);
}
defW('prism', {
  name: 'Crystal Prism Laser', g: '◈', color: '#bfe3ff', pas: 'lens',
  desc: 'A focus beam locks onto one foe and grows from 60% to 250% damage over 3 seconds; bosses and elites first.', up: 'More damage.',
  evo: 'Spectrum Lock', evoDesc: 'Three focus beams, each locking and ramping on its own target.',
  update(w, dt) {
    const E = w.evo, n = (E ? 3 : 1) + P.extra, locks = w.locks || (w.locks = []), taken = new Set();
    while (locks.length < n) locks.push({ e: null, f: 0 }); locks.length = n;
    const ramp = FOCUS.ramp / (gsTier('prism') >= 2 ? 1.3 : 1), dps = (E ? FOCUS.evoDps * FOCUS_EVO_K : (FOCUS.dps + FOCUS.dpsLvl * w.lvl) * FOCUS_K[w.lvl]) * (w.flare > 0 ? 2 : 1);
    const glitter = partnerOf(w, 'shards');
    w.tt = (w.tt || 0) - dt; const fire = w.tt <= 0; if (fire) w.tt = FOCUS.tick;
    for (const L of locks) {
      if (L.e && (L.e.dead || L.e.fan || (L.e.x - P.x) ** 2 + (L.e.y - P.y) ** 2 > FOCUS.range ** 2 * 1.2)) {
        const full = L.f >= 1 && L.e.dead; L.e = null; if (!(full && w.carry)) L.f = 0;   // Iris 5 stars: focus carries on
      }
      if (!L.e) { L.e = focusPick(w, taken); }
      if (!L.e) continue;
      taken.add(L.e); L.f = Math.min(1, L.f + dt / ramp);
      if (!fire) continue;
      const e = L.e, a = Math.atan2(e.y - P.y, e.x - P.x), len = Math.hypot(e.x - P.x, e.y - P.y) + e.r, mul = FOCUS.lo + (FOCUS.hi - FOCUS.lo) * L.f, full = L.f >= 1;
      const col = w.flare > 0 ? '#ffe27a' : full ? '#ffffff' : E ? '#e6d0ff' : '#bfe3ff';
      beams.push({ x: P.x, y: P.y, a, len, w: FOCUS.w * P.area * (0.6 + 0.6 * L.f) * (w.flare > 0 ? 2 : 1), life: 0.12, max: 0.12, tick: 9, tt: 0, dmg: dps * FOCUS.tick * mul, color: col, kind: 'laser', focus: full });
      if (full && gsTier('prism') >= 1) for (const o of nearestN(e.x, e.y, 220, 2, x => x !== e)) beams.push({ x: e.x, y: e.y, a: Math.atan2(o.y - e.y, o.x - e.x), len: Math.hypot(o.x - e.x, o.y - e.y) + o.r, w: FOCUS.w * 0.7, life: 0.12, max: 0.12, tick: 9, tt: 0, dmg: dps * FOCUS.tick * mul * FOCUS.forkK, color: col, kind: 'laser', sub: true });
      if (full && glitter && (L.sh = (L.sh || 0) - FOCUS.tick) <= 0 && bullets.length < 560) { L.sh = FOCUS.shardCd;
        for (let i = 0; i < 2; i++) fireAt(Math.random() * TAU, 480, { x: e.x, y: e.y, r: 6, dmg: dps * 0.25, bounce: 3, life: 1, kind: 'shard', color: '#9ff3ff', hue: Math.random() * 360, knock: 20, sub: true }); }
    }
    if (w.flare > 0) w.flare -= dt;
  },
  drawTop(w) { if (w.locks) for (const L of w.locks) if (L.e && !L.e.dead) { const x = L.e.rx ?? L.e.x, y = L.e.ry ?? L.e.y, r = L.e.r + 6;
    ctx.strokeStyle = L.f >= 1 ? '#ffffff' : '#bfe3ff'; ctx.globalAlpha = 0.5 + 0.5 * L.f; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * L.f); ctx.stroke(); ctx.globalAlpha = 1; } },
});

// ---------- 6. Echo Chime: a network of chimes ----------
// Every 2.2 s she rings a wave; it also rings out from every chime she has perched. A new chime perches where she stands
// when no chime is within 110 px (up to 3, 8 s each; the oldest gives way). Evolved (Songline): bigger waves, up to 4 chimes,
// and the chimes ring one after another, each adding +20% to the next. Resonance 2-piece: +1 chime, chimes last 50% longer;
// 4-piece: waves reach 30% further. chimeRing(w, k) rings the whole network (Wren's 10 stars: k = 3).
const CHIME = { cd: 2.2, evoCd: 1.4, max: 3, evoMax: 4, life: 8, gap: 110, dmg: 9, dmgLvl: 3, R: 170, sp: 420, evoDmg: 26, evoR: 260, evoSp: 520, chainK: 0.2, seq: 0.15 };
const CHIME_K = [1, 1, 1, 1, 1, 1], CHIME_EVO_K = 1;
function chimeRing(w, k = 1, sub = false) {
  const E = w.evo, R = (E ? CHIME.evoR : CHIME.R) * P.area * (gsTier('echo') >= 2 ? 1.3 : 1) * (E ? 1 : 1 + 0.06 * w.lvl);
  const D = (E ? CHIME.evoDmg * CHIME_EVO_K : (CHIME.dmg + CHIME.dmgLvl * w.lvl) * CHIME_K[w.lvl]) * k, sp = E ? CHIME.evoSp : CHIME.sp;
  const ring = (x, y, d, delay, chime) => rings.push({ x, y, r: 10 - delay * sp, maxR: R, sp, dmg: d, hit: new Set(), color: chime ? '#bfe3ff' : E ? '#e6f6ff' : '#9fd4ff', dead: false, sub: sub || chime, chime });
  ring(P.x, P.y, D, 0, false);
  (w.chimes || []).forEach((c, i) => ring(c.x, c.y, E ? D * (1 + CHIME.chainK * (i + 1)) : D, E ? CHIME.seq * (i + 1) : 0, true));
}
defW('echo', {
  name: 'Echo Chime', g: '◎', color: '#9fd4ff', pas: 'spring',
  desc: 'She perches chimes where she stands; every wave she rings also rings out from each chime.', up: 'Wider, stronger waves.',
  evo: 'Songline', evoDesc: 'Bigger waves and one more chime; the chimes ring in sequence, each 20% stronger than the last.',
  update(w, dt) {
    const E = w.evo, t2 = gsTier('echo') >= 1, max = (E ? CHIME.evoMax : CHIME.max) + (t2 ? 1 : 0);
    w.chimes = (w.chimes || []).filter(c => (c.t -= dt) > 0);
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(E ? CHIME.evoCd : CHIME.cd * (1 - 0.04 * (w.lvl - 1)));
    if (!w.chimes.some(c => (c.x - P.x) ** 2 + (c.y - P.y) ** 2 < CHIME.gap ** 2)) {
      if (w.chimes.length >= max) w.chimes.shift();
      w.chimes.push({ x: P.x, y: P.y + 6, t: CHIME.life * P.dur * (t2 ? 1.5 : 1) * (P.g3sum || 1) });
    }
    chimeRing(w); Snd.play('bell');
  },
  draw(w) { if (w.chimes) for (const c of w.chimes) {   // a little wind chime on a stand
    const a = Math.min(1, c.t); ctx.globalAlpha = a; glowAt(ctx, c.x, c.y - 14, 12, '#9fd4ff', 0.4);
    ctx.strokeStyle = '#8a9ab8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y - 22); ctx.lineTo(c.x + 8, c.y - 22); ctx.stroke();
    for (let i = 0; i < 3; i++) { const sw = Math.sin(realT * 3 + i) * 1.2; ctx.fillStyle = i % 2 ? '#e6f6ff' : '#bfe3ff'; ctx.fillRect(c.x + 2 + i * 3 + sw, c.y - 20, 1.6, 6 + (i % 2) * 2); }
    ctx.globalAlpha = 1; } },
});

// ---------- 7. Steam Vent: the pressure gauge ----------
// A gauge fills over 3 s, then vents as a long jet toward the densest crowd; the jet Scalds (foes flee for 1 s). If she is
// hurt while the gauge is over half full, it vents all around her instead. Evolved (Whistling Boiler): the jet sweeps a 90
// degree arc while it vents. Pressure Valve 2-piece: steam lingers as a mist that Scalds; 4-piece: the gauge fills 30% faster.
const STEAM = { fill: 3, len: 300, w: 44, vent: 0.7, tick: 0.12, dmg: 9, dmgLvl: 3, evoDmg: 26, ringR: 140, ringK: 4, mist: 1.6, mistK: 0.15, sweep: Math.PI / 2 };
const STEAM_K = [1.0, 1.0, 1.0, 1.0, 1.0, 1.0], STEAM_EVO_K = 1.4;
defW('steam', {
  name: 'Steam Vent', g: '≋', color: '#e6e6f0', pas: 'lantern',
  desc: 'A pressure gauge fills, then vents a long scalding jet at the densest crowd; hurt her when it is half full and it vents all around her.', up: 'Longer, stronger jets.',
  evo: 'Whistling Boiler', evoDesc: 'The jet sweeps a quarter circle while it vents.',
  update(w, dt) {
    const E = w.evo, L = w.lvl, D = (E ? STEAM.evoDmg * STEAM_EVO_K : (STEAM.dmg + STEAM.dmgLvl * L) * STEAM_K[L]), scald = (o, e) => addStatus(e, 'scalded', {});
    w.g = Math.min(1, (w.g || 0) + dt / (cdv(STEAM.fill) * (gsTier('steam') >= 2 ? 0.7 : 1)));
    if (w.vent > 0) {   // mist along a live jet (Pressure Valve 2-piece)
      w.vent -= dt;
      if (gsTier('steam') >= 1 && (w.mt = (w.mt || 0) - dt) <= 0 && w.jet && !w.jet.dead && zones.length < 150) { w.mt = 0.2; const j = w.jet, d = rand(0.3, 1) * j.len;
        const z = mkZone({ x: j.x + Math.cos(j.a) * d, y: j.y + Math.sin(j.a) * d, r: 30 * P.area, life: STEAM.mist, tick: 0.4, dmg: D * STEAM.mistK, kind: 'steam', color: '#e6e6f0', sub: true }); z.stHit = scald; zones.push(z); }
      return;
    }
    if (w.g > 0.5 && P.hurtT > 0.1) {   // hurt while half full: vent all around her
      const k = w.g; w.g = 0; const R = STEAM.ringR * P.area;
      query(P.x, P.y, R, e => { hit(e, D * STEAM.ringK * k, P.x, P.y, 260); addStatus(e, 'scalded', {}); });
      rings.push({ x: P.x, y: P.y, r: 10, maxR: R, sp: 600, dmg: 0, hit: new Set(), color: '#ffffff', dead: false });
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; part(P.x, P.y, Math.cos(a) * 220, Math.sin(a) * 220, 0.6, 9, '#e6e6f0', 's'); }
      return;
    }
    if (w.g < 1) return;
    const t = densest(STEAM.len * P.area + 60) || nearest(P.x, P.y, STEAM.len * P.area + 60); if (!t) return;
    w.g = 0; w.vent = STEAM.vent;
    const a = Math.atan2(t.y - P.y, t.x - P.x), n = 1 + P.extra;
    for (let i = 0; i < n; i++) {
      const a0 = a + (i - (n - 1) / 2) * 0.5 - (E ? STEAM.sweep / 2 : 0);
      const j = { x: P.x, y: P.y, a: a0, len: STEAM.len * P.area * (1 + 0.06 * L), w: STEAM.w * P.area, life: STEAM.vent, max: STEAM.vent, tick: STEAM.tick, tt: 0, dmg: D, color: '#e6e6f0', kind: 'steam', follow: true, spin: E ? STEAM.sweep / STEAM.vent : 0 };
      j.stHit = scald; beams.push(j); if (!i) w.jet = j;
    }
    Snd.play('beam');
  },
  drawTop(w) {   // the gauge: an arc beside her that fills, then empties as it vents
    const x = P.x - 20 * P.dir, y = P.y - 40, g = w.vent > 0 ? w.vent / STEAM.vent : w.g || 0;
    ctx.strokeStyle = 'rgba(20,8,40,.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.stroke();
    ctx.strokeStyle = g > 0.5 ? '#ff9f5a' : '#e6e6f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 7, -Math.PI / 2, -Math.PI / 2 + TAU * g); ctx.stroke();
    if (w.jet && !w.jet.dead && Math.random() < 0.7) { const j = w.jet, d = Math.random() * j.len; part(j.x + Math.cos(j.a) * d, j.y + Math.sin(j.a) * d, rand(-30, 30), rand(-40, -10), 0.5, 8, '#e6e6f0', 's'); }
  },
});

// ---------- 8. Pocket Watch: rewind ----------
// Every second the watch ticks: its hand strikes the nearest few foes within 260 px and tags them. Every 4 s it rewinds:
// each tagged foe snaps back to where it was 2 s ago (bosses stay put) and takes an echo of half the damage it took in those
// 2 s. Evolved (Eternal Second): more foes a tick, and the rewind also sends enemy shots back the way they came, now hurting
// foes. Stopped Clock 2-piece: rewound foes are Stopped for 0.5 s; 4-piece: rewound or Stopped foes take 20% more damage.
// w.R is her clock field (Ada's Time Lock and Akari's glow bonus read it); w.rewound lists the last rewind (Ada's Second Hand).
const WATCH = { tick: 1, every: 4, back: 2, echo: 0.5, n: 3, R: 260, dmg: 10, dmgLvl: 4, evoDmg: 30, evoN: 6, field: 110, sample: 0.25, maxTag: 30, reflect: 360, reflectDmg: 24 };
const WATCH_K = [1.5, 1.5, 1.5, 1.5, 1.5, 1.5], WATCH_EVO_K = 1.1;
function watchRewind(w) {
  const E = w.evo, out = [], t2 = gsTier('watch');
  for (const e of w.tags) {
    if (e.dead || !e.wh || !e.wh.length) continue;
    const o = e.wh[0], took = Math.max(0, o.hp - e.hp);
    if (!e.boss) { burst(e.x, e.y, '#ffd27a', 4, 80, 'star'); e.x = o.x; e.y = o.y; e.rx = e.x; e.ry = e.y; e.kx = e.ky = 0; fx.push({ k: 'pulse', x: e.x, y: e.y, r: e.r + 12, t: 0, max: 0.35, color: '#ffd27a' }); }
    e.rewT = T + 2;
    if (t2 >= 1) addStatus(e, 'stopped', { dur: 0.5 });
    if (took > 0) hit(e, took * WATCH.echo / (P.dmgMul || 1), e.x, e.y, 0);
    out.push({ e, took }); e.wh = null; e.tagged = false;
  }
  w.tags = []; w.rewound = out;
  if (E) {   // Eternal Second: enemy shots fly back the way they came
    const R2 = WATCH.reflect ** 2;
    for (const b of ebullets) { if (b.dead || shotImmune(b) || (b.x - P.x) ** 2 + (b.y - P.y) ** 2 > R2 || bullets.length >= 600) continue;
      b.dead = true; RUN.cleared = (RUN.cleared || 0) + 1;
      const s = fireAt(Math.atan2(-b.vy, -b.vx), Math.max(220, Math.hypot(b.vx, b.vy)), { x: b.x, y: b.y, r: 7, dmg: WATCH.reflectDmg, pierce: 2, life: 2, kind: 'dot', color: '#ffd27a', knock: 40 }); s.sub = true; }
  }
  fx.push({ k: 'pulse', x: P.x, y: P.y, r: w.R * 1.5, t: 0, max: 0.5, color: '#fff2c8' }); Snd.play('bell');
}
defW('watch', {
  name: 'Pocket Watch', g: '◷', color: '#ffd27a', pas: 'lantern',
  desc: 'Its ticking hand strikes and tags nearby foes; every 4 seconds time rewinds, snapping them back 2 seconds and echoing half the damage they took.', up: 'More damage and more foes a tick.',
  evo: 'Eternal Second', evoDesc: 'Twice the foes a tick, and every rewind sends enemy shots back the way they came.',
  update(w, dt) {
    const E = w.evo, L = w.lvl; w.R = WATCH.field * P.area;
    w.tags = (w.tags || []).filter(e => !e.dead);
    w.st = (w.st || 0) - dt;
    if (w.st <= 0) { w.st = WATCH.sample; for (const e of w.tags) { const h = e.wh || (e.wh = []); h.push({ x: e.x, y: e.y, hp: e.hp }); if (h.length > WATCH.back / WATCH.sample + 1) h.shift(); } }
    w.rw = (w.rw ?? WATCH.every) - dt;
    if (w.rw <= 0) { w.rw = cdv(WATCH.every); watchRewind(w); }
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(WATCH.tick);
    const D = E ? WATCH.evoDmg * WATCH_EVO_K : (WATCH.dmg + WATCH.dmgLvl * L) * WATCH_K[L], n = (E ? WATCH.evoN : WATCH.n + Math.floor(L / 2)) + P.extra;
    for (const e of nearestN(P.x, P.y, WATCH.R * P.area, n)) {
      hit(e, D, P.x, P.y, 0); beams.push({ x: P.x, y: P.y, a: Math.atan2(e.y - P.y, e.x - P.x), len: Math.hypot(e.x - P.x, e.y - P.y), w: 3, life: 0.15, max: 0.15, tick: 99, tt: 99, dmg: 0, color: '#ffd27a', kind: 'laser', sub: true });
      if (!e.tagged && w.tags.length < WATCH.maxTag) { e.tagged = true; e.wh = [{ x: e.x, y: e.y, hp: e.hp }]; w.tags.push(e); }
    }
  },
  draw(w) {   // the clock face under her, its hand showing the rewind countdown
    const R = 22, a = -Math.PI / 2 + TAU * (1 - Math.max(0, w.rw || 0) / WATCH.every);
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(P.x, P.y + 4, R, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(P.x, P.y + 4); ctx.lineTo(P.x + Math.cos(a) * R * 0.85, P.y + 4 + Math.sin(a) * R * 0.85); ctx.stroke(); ctx.globalAlpha = 1;
    if (w.tags) for (const e of w.tags) if (!e.dead && e.wh && e.wh[0]) { ctx.globalAlpha = 0.3; ctx.strokeStyle = '#ffd27a'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.wh[0].x, e.wh[0].y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  },
});

// ---------- 9. Sprinkle Rain: the trail behind her ----------
// Sprinkles fall on the path she skated 1 s ago, one every 36 px she moves (less with levels; a trickle while she stands), so
// her trail guards her back. Each lands in a small burst and leaves a sprinkle patch for 1.2 s; both make foes Slippery.
// Evolved (Rainbow Slipstream): the trail becomes a ribbon that hurts constantly, and riding along it speeds her up 20%.
// Hundreds and Thousands 2-piece: the trail lasts 1 s longer. w.path: her positions, newest last (Sunny's Figure Eight).
const SPR = { delay: 1, step: 32, stepLvl: 3, idle: 0.7, r: 30, fall: 0.35, dmg: 10, dmgLvl: 4, patch: 1.2, ptick: 0.4, pK: 0.3, evoDmg: 9, ribR: 20, ribTick: 0.25, ribFrom: 2.2, ribTo: 0.25, boost: 0.2 };
const SPR_K = [2.875, 2.875, 2.875, 2.875, 2.76, 2.645], SPR_EVO_K = 1.8;
const sprPoint = (w, ago) => { const p = w.path, t = T - ago; for (let i = p.length - 1; i >= 0; i--) if (p[i].t <= t) return p[i]; return p[0]; };
function sprDrop(w, D) {
  const p = sprPoint(w, SPR.delay); if (!p || strikes.length > 80) return;
  const slip = (s, e) => addStatus(e, 'slippery', {}), x = p.x + rand(-10, 10), y = p.y + rand(-10, 10);
  strikes.push({ x, y, t: SPR.fall, max: SPR.fall, r: SPR.r * P.area, dmg: D, color: pick(['#9ff3e0', '#ff9ad5', '#fff2a8']), dead: false, stHit: slip,
    after: s => { if (zones.length >= 150) return; const z = mkZone({ x: s.x, y: s.y, r: s.r * 0.9, life: SPR.patch + (gsTier('sprinkle') >= 1 ? 1 : 0), tick: SPR.ptick, dmg: D * SPR.pK, kind: 'stardust', color: '#fff2a8', sub: true, src: s.src }); z.stHit = slip; zones.push(z); } });
}
defW('sprinkle', {
  name: 'Sprinkle Rain', g: '⁂', color: '#9ff3e0', pas: 'sugar',
  desc: 'Sprinkles rain down on the path she skated a second ago, guarding her back; the faster she skates the more fall, and foes slip on them.', up: 'More sprinkles and more damage.',
  evo: 'Rainbow Slipstream', evoDesc: 'Her trail becomes a rainbow ribbon that hurts constantly and speeds her up while she rides it.',
  update(w, dt) {
    const E = w.evo, L = w.lvl, p = w.path || (w.path = []);
    const last = p[p.length - 1], moved = last ? Math.hypot(P.x - last.x, P.y - last.y) : 0;
    if (!last || T - last.t >= 0.05) { p.push({ x: P.x, y: P.y, t: T }); while (p.length && T - p[0].t > 4) p.shift(); }
    if (E) {   // the ribbon: every foe touching her trail (from 2.2 s to 0.25 s ago) is hurt every 0.25 s
      const rib = p.filter(q => T - q.t <= SPR.ribFrom + (gsTier('sprinkle') >= 1 ? 1 : 0) && T - q.t >= SPR.ribTo);
      w.rib = rib;
      if (rib.length > 1 && (w.rt = (w.rt || 0) - dt) <= 0) { w.rt = SPR.ribTick; const D = SPR.evoDmg * SPR_EVO_K, R = SPR.ribR * P.area, hitS = new Set();
        for (let i = 0; i < rib.length; i += 2) query(rib[i].x, rib[i].y, R, e => { if (hitS.has(e)) return; hitS.add(e); hit(e, D, rib[i].x, rib[i].y, 0); addStatus(e, 'slippery', {}); }); }
      if (P.moving && rib.some(q => (q.x - P.x) ** 2 + (q.y - P.y) ** 2 < 24 * 24)) { P.x += P.fx * P.speed * SPR.boost * dt; P.y += P.fy * P.speed * SPR.boost * dt; w.riding = true; } else w.riding = false;
      return;
    }
    const D = (SPR.dmg + SPR.dmgLvl * L) * SPR_K[L], step = Math.max(14, SPR.step - SPR.stepLvl * L) / (1 + 0.5 * P.extra);
    w.dist = (w.dist || 0) + Math.min(moved, 40);
    w.idle = (w.idle || 0) - dt;
    if (w.dist >= step) { while (w.dist >= step) { w.dist -= step; sprDrop(w, D); } w.idle = SPR.idle; }
    else if (w.idle <= 0) { w.idle = cdv(SPR.idle); sprDrop(w, D); }
  },
  draw(w) {   // the rainbow ribbon
    if (!w.evo || !w.rib || w.rib.length < 2) return;
    const cols = ['#ff9ad5', '#fff2a8', '#9ff3e0', '#9fd4ff'];
    cols.forEach((c, k) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath();
      w.rib.forEach((q, i) => { const o = (k - 1.5) * 4; i ? ctx.lineTo(q.x + o, q.y + o) : ctx.moveTo(q.x + o, q.y + o); }); ctx.stroke(); });
    ctx.globalAlpha = 1;
  },
});

// ---------- 10. Geode Grenade: rolling geodes ----------
// Every 2.0 s a geode rolls toward the nearest foe, bowling through small foes (each one bowled makes the burst 12% bigger and
// 15% stronger) and cracking open on the first armoured, heavy, elite or big foe, or after 300 px. The burst Cracks armour
// (armour broken for 4 s). Evolved (Amethyst Avalanche): three geodes roll in a fan and grow as they go. The burst is a strike
// made inside the weapon's update, so the Amethyst set and Opal's Tremor still find it.
const GEO = { cd: 2.0, evoCd: 1.4, sp: 260, travel: 300, r: 11, roll: 6, rollLvl: 2, burst: 26, burstLvl: 10, R: 56, grow: 0.12, growDmg: 0.15, evoBurst: 70, evoR: 64, fan: 0.4, evoGrow: 0.0015, bigR: 20 };
const GEO_K = [1, 1.6, 1.6, 1.5, 1.25, 1], GEO_EVO_K = 1.0;
const geoStops = e => e.armor || e.heavy || e.elite || e.boss || e.r >= GEO.bigR;
function geoCrack(w, b) {
  b.dead = true; const k = b.bowled;
  strikes.push({ x: b.x, y: b.y, t: 0.01, max: 0.01, r: b.R * (1 + GEO.grow * k) * (b.evoR || 1), dmg: b.D * (1 + GEO.growDmg * k), color: '#c79bff', dead: false, stHit: (s, e) => addStatus(e, 'cracked', {}) });
  for (let i = 0; i < 6; i++) part(b.x, b.y, rand(-160, 160), rand(-160, 160), 0.5, 5, pick(['#c79bff', '#e6d0ff', '#9fd4ff']), 'star');
}
defW('geode', {
  name: 'Geode Grenade', g: '⬢', color: '#c79bff', pas: 'hourglass',
  desc: 'Geodes roll along the ground, bowling through small foes and cracking open on a big or armoured one; the burst grows with every foe bowled and breaks armour.', up: 'Bigger, stronger bursts; more geodes.',
  evo: 'Amethyst Avalanche', evoDesc: 'Three geodes roll in a fan and grow as they go.',
  update(w, dt) {
    const E = w.evo, L = w.lvl, live = w.live = (w.live || []).filter(b => !b.dead);
    for (const b of live) {
      b.trav += Math.hypot(b.vx, b.vy) * dt;
      if (E) { b.r *= 1 + GEO.evoGrow * Math.hypot(b.vx, b.vy) * dt; b.evoR = b.r / b.r0; }
      if (b.crack || b.trav >= GEO.travel * P.area * (E ? 1.3 : 1)) geoCrack(w, b);
    }
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(E ? GEO.evoCd : GEO.cd * (1 - 0.04 * (L - 1)));
    const n = (E ? 3 : 1 + Math.floor(L / 2)) + P.extra, a0 = aimAt(P.x, P.y, 420);
    const D = E ? GEO.evoBurst * GEO_EVO_K : (GEO.burst + GEO.burstLvl * L) * GEO_K[L], roll = (GEO.roll + GEO.rollLvl * L) * (E ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const a = E || n > 1 ? a0 + (i - (n - 1) / 2) * GEO.fan : a0;
      const b = fireAt(a, GEO.sp, { r: GEO.r, dmg: roll, life: 6, kind: 'geode', color: '#c79bff', pierce: 999, knock: 140, ghost: true });
      Object.assign(b, { trav: 0, bowled: 0, D, R: (E ? GEO.evoR : GEO.R) * P.area, r0: GEO.r });
      b.stHit = (b, e) => { if (geoStops(e)) b.crack = true; else b.bowled++; };
      live.push(b);
    }
    Snd.play('shoot');
  },
  draw(w) { if (w.live) for (const b of w.live) if (!b.dead) {   // a rolling hexagonal geode
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.trav / b.r); ctx.fillStyle = '#7a5ab0'; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.lineTo(Math.cos(a) * b.r, Math.sin(a) * b.r); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e6d0ff'; ctx.beginPath(); ctx.moveTo(0, -b.r * 0.5); ctx.lineTo(b.r * 0.4, 0); ctx.lineTo(0, b.r * 0.5); ctx.lineTo(-b.r * 0.4, 0); ctx.fill(); ctx.restore(); } },
});

// ---------- 11. Cotton Cloud: lulling clouds ----------
// Clouds no longer slow. A foe that stays inside a cloud for 1.5 s falls asleep (3 s; elites 0.5 s; bosses never). A sleeping
// foe stops, and the next hit from anything else deals double and wakes it; the cloud's own gentle hits never wake it.
// Evolved (Cotton Candy Storm): a big storm follows her and puts foes to sleep twice as fast. Candy Floss 2-piece: clouds 25%
// bigger and sleep comes 0.5 s sooner; 4-piece: the candy drizzle.
const COT = { cd: 2.6, dmg: 5, r: 60, life: 3, tick: 0.4, R: 170, evoTick: 0.35, evoDmg: 12, need: 1.5, sooner: 0.5 };
const COT_K = [1.1, 1.1, 1.1, 1.1, 1.1, 1.1], COT_EVO_K = 3.12;
const cotNeed = () => COT.need - (gsTier('cotton') >= 1 ? COT.sooner : 0);
const cotLull = (rate = 1) => (z, e) => stSleepBuild(e, z.tick * rate, cotNeed());
defW('cotton', {
  name: 'Cotton Cloud', g: '☁', color: '#ffd6ec', pas: 'hourglass',
  desc: 'Soft cotton-candy clouds hurt gently; a foe that stays inside for 1.5 seconds falls asleep, and the next hit deals double.', up: 'Bigger, stronger clouds; more of them.',
  evo: 'Cotton Candy Storm', evoDesc: 'A huge candy storm follows her and lulls foes to sleep twice as fast.',
  update(w, dt) {
    const E = w.evo, L = w.lvl, sc = 1 + 0.3 * (L - 1);
    if (E) {
      w.R = COT.R * P.area * (1 + gsAura('cotton')); w.cd = (w.cd || 0) - dt; if (w.cd > 0) return; w.cd = COT.evoTick;
      const lull = cotLull(2);
      query(P.x, P.y, w.R, e => { stSoft = true; hit(e, COT.evoDmg * COT_EVO_K, P.x, P.y, 0); stSoft = false; lull({ tick: COT.evoTick }, e); });
      return;
    }
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(COT.cd * (1 - 0.04 * (L - 1)));
    const n = 1 + Math.floor((L - 1) / 2) + P.extra, big = gsTier('cotton') >= 1 ? 1.25 : 1;
    for (let i = 0; i < n; i++) { const [x, y] = enemyOrSpot(380);
      const z = mkZone({ x, y, r: COT.r * P.area * big, life: COT.life, tick: COT.tick, dmg: COT.dmg * sc * COT_K[L], kind: 'cloud', color: '#ffd6ec', lull: true }); z.stHit = cotLull(1); zones.push(z); }
  },
  draw(w) { if (w.evo && w.R) { const c = ctx; glowAt(c, P.x, P.y, w.R * 1.1, '#ffd6ec', 0.3); c.fillStyle = '#ffd6ec'; c.globalAlpha = 0.18;
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + realT * 0.4; c.beginPath(); c.arc(P.x + Math.cos(a) * w.R * 0.7, P.y + Math.sin(a) * w.R * 0.7, w.R * 0.35, 0, TAU); c.fill(); } c.globalAlpha = 1; } },
});

// ---------- 12. Curse Grimoire: curses that spread on death ----------
// Curse circles hurt foes inside and Hex them (a ticking curse, 4 s, refreshed while they stand in it). When a hexed foe dies,
// the hex jumps to 2 foes within 90 px. Evolved (Requiem Chain): bigger circles, the curse jumps twice as far and gains a stack
// with each jump (up to 5). Fusion (Eternal Night Garden): a hexed foe in a bramble lane spreads the hex along the whole lane.
const GRIM = { cd: 2.4, cdLvl: 0.15, evoCd: 1.6, r: 62, rLvl: 0.06, evoR: 90, life: 2.6, tick: 0.45, dmg: 4, dmgLvl: 2, evoDmg: 14, hex: 4, hexLvl: 2.5, evoHex: 14, far: 180, laneT: 0.5 };
const GRIM_K = [1, 1, 1, 1, 1, 1], GRIM_EVO_K = 1;
defW('grimoire', {
  name: 'Curse Grimoire', g: '✠', color: '#b46bff', pas: 'tiara',
  desc: 'Her floating book drops curse circles that Hex foes; when a hexed foe falls, the curse jumps to two foes nearby.', up: 'More damage, wider circles, extra circles at 3 and 5.',
  evo: 'Requiem Chain', evoDesc: 'Bigger circles; the curse jumps twice as far and grows stronger with every jump.',
  update(w, dt) {
    const L = w.lvl, E = w.evo, garden = partnerOf(w, 'vines');
    if (garden && (w.lt = (w.lt || 0) - dt) <= 0) { w.lt = GRIM.laneT;   // curses run along the brambles
      for (const z of zones) if (!z.dead && z.kind === 'lane' && z.seg) { let hx = null; for (const e of enemies) if (!e.dead && e.st && e.st.hex && inLane(z, e)) { hx = e.st.hex; break; }
        if (hx) for (const e of enemies) if (!e.dead && !e.fan && !(e.st && e.st.hex) && inLane(z, e)) addStatus(e, 'hex', { dps: hx.dps, n: hx.n, jumpR: hx.jumpR, stack: hx.stack, gen: hx.gen }); } }
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(E ? GRIM.evoCd : GRIM.cd - GRIM.cdLvl * L);
    const n = 1 + Math.floor((L - 1) / 2) + P.extra + (E ? 1 : 0), hx = { dps: E ? GRIM.evoHex * GRIM_EVO_K : (GRIM.hex + GRIM.hexLvl * L) * GRIM_K[L], jumpR: E ? GRIM.far : ST.hex.jumpR, stack: E };
    for (let i = 0; i < n; i++) {
      const [x, y] = enemyOrSpot(420);
      const z = mkZone({ x, y, r: (E ? GRIM.evoR : GRIM.r) * P.area * (1 + GRIM.rLvl * L), life: GRIM.life, tick: GRIM.tick, dmg: E ? GRIM.evoDmg * GRIM_EVO_K : (GRIM.dmg + GRIM.dmgLvl * L) * GRIM_K[L], kind: 'curse', color: '#b46bff' });
      z.stHit = (z, e) => addStatus(e, 'hex', hx); zones.push(z);
    }
    Snd.play('curse');
  },
  drawTop(w) { drawBook(P.x - 26 * P.dir, P.y - 42 + Math.sin(realT * 3) * 4, w.evo); },
});

// ---------- 13. Candy Cane Boomerang: taffy fences ----------
// Every 1.4 s, while she has fewer than 3 posts, a cane flies toward a foe and plants in the ground as a post (6 s), hurting
// what it passes. Taffy strands stretch between posts (each post to the one planted before it, if within 240 px): every 0.3 s a
// strand hurts each foe crossing it and shoves it back. Evolved (Candy Lattice): up to 5 posts, a strand between every pair.
// Peppermint 2-piece: +1 post, strands 40% longer; 4-piece: posts burst in peppermint swirls when they expire.
// w.strands is read by the Sugar Rush fusion's gumballs (bumpers); w.planted lists this frame's new posts (Coco's Sweet Return).
const CANE = { cd: 1.4, max: 3, evoMax: 5, life: 6, sp: 420, near: 120, far: 230, link: 240, strandR: 10, reach: 0.85, tick: 0.3, dmg: 8, dmgLvl: 3, evoDmg: 24, fly: 0.6, shove: 150, gap: 60, swirl: 60 };
const CANE_K = [2.2, 2.2, 2.2, 2.2, 2, 1.7], CANE_EVO_K = 1.0;
const caneDmg = w => w.evo ? CANE.evoDmg * CANE_EVO_K : (CANE.dmg + CANE.dmgLvl * w.lvl) * CANE_K[w.lvl];
function caneStrands(w) {
  const ps = w.posts, out = [], link = CANE.link * P.area * (gsTier('cane') >= 1 ? 1.4 : 1), old = w.strands || [];
  const add = (a, b) => { if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 > link * link) return; const o = old.find(s => s.a === a && s.b === b);
    out.push(o || { a, b, x1: a.x, y1: a.y, x2: b.x, y2: b.y, hits: 0, cut: false }); };
  if (w.evo) { for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) add(ps[i], ps[j]); }
  else for (let i = 1; i < ps.length; i++) add(ps[i - 1], ps[i]);
  w.strands = out;
}
defW('cane', {
  name: 'Candy Cane Boomerang', g: 'ʃ', color: '#ff5f7a', pas: 'sugar',
  desc: 'Candy canes fly out and plant as posts; sticky taffy strands stretch between the posts, hurting foes that cross and shoving them back.', up: 'More damage.',
  evo: 'Candy Lattice', evoDesc: 'Up to 5 posts, with a taffy strand between every pair.',
  update(w, dt) {
    const E = w.evo, D = caneDmg(w), max = (E ? CANE.evoMax : CANE.max) + (gsTier('cane') >= 1 ? 1 : 0);
    w.planted = [];
    const posts = w.posts = w.posts || [];
    let changed = false;
    for (let i = posts.length - 1; i >= 0; i--) if ((posts[i].t -= dt) <= 0) { const p = posts[i]; posts.splice(i, 1); changed = true;
      if (gsTier('cane') >= 2) { explode(p.x, p.y, CANE.swirl * P.area, D * 2, '#ff9ab0', 100); for (let k = 0; k < 8; k++) part(p.x, p.y, rand(-150, 150), rand(-150, 150), 0.5, 5, pick(['#ff5f7a', '#ffffff']), 'star'); } }
    const fly = w.fly = (w.fly || []).filter(b => !b.dead);
    for (const b of fly) if ((b.left -= Math.hypot(b.vx, b.vy) * dt) <= 0) {
      b.dead = true; const p = { x: b.x, y: b.y, t: CANE.life * P.dur * (P.g3sum || 1) }; posts.push(p); w.planted.push(p); changed = true;
      while (posts.length > max) posts.shift();
      burst(b.x, b.y, '#ff5f7a', 6, 100, 'star');
    }
    if (changed || !w.strands) caneStrands(w);
    w.tt = (w.tt || 0) - dt;
    if (w.tt <= 0) { w.tt = CANE.tick; const R = CANE.strandR * P.area;
      for (const s of w.strands) { if (s.cut) continue;
        const x0 = Math.min(s.x1, s.x2) - R - 30, x1 = Math.max(s.x1, s.x2) + R + 30, y0 = Math.min(s.y1, s.y2) - R - 30, y1 = Math.max(s.y1, s.y2) + R + 30;
        const dx = s.x2 - s.x1, dy = s.y2 - s.y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, side = Math.sign((P.x - s.x1) * nx + (P.y - s.y1) * ny) || 1;
        for (const e of enemies) { if (e.dead || e.fan || e.x < x0 || e.x > x1 || e.y < y0 || e.y > y1) continue;
          if (segDist2(e.x, e.y, s.x1, s.y1, s.x2, s.y2) > (R + e.r) ** 2) continue;
          hit(e, D, e.x, e.y, 0); s.hits++; if (!e.heavy && !e.boss) { e.kx -= nx * side * CANE.shove; e.ky -= ny * side * CANE.shove; }
          if (s.onHurt) s.onHurt(s); } } }
    w.cd -= dt; if (w.cd > 0) return;
    if (posts.length + fly.length >= max) { w.cd = 0.2; return; }
    w.cd = cdv(CANE.cd * (1 - 0.04 * (w.lvl - 1)));
    const e = randEnemy(P.x, P.y, 380) || nearest(P.x, P.y, 420);
    let a = e ? Math.atan2(e.y - P.y, e.x - P.x) : facing() + rand(-1, 1), dist = clamp(e ? Math.hypot(e.x - P.x, e.y - P.y) * 0.7 : CANE.far, CANE.near, CANE.far) * P.area;
    for (let k = 0; k < 6; k++) { const x = P.x + Math.cos(a) * dist, y = P.y + Math.sin(a) * dist; if (!posts.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < CANE.gap ** 2)) break; a += 0.6; }
    const last = posts[posts.length - 1], link = CANE.link * P.area * (gsTier('cane') >= 1 ? 1.4 : 1) * CANE.reach;
    if (last) {   // keep the new post within reach of the newest one, so a strand can form between them
      let tx = P.x + Math.cos(a) * dist, ty = P.y + Math.sin(a) * dist; const d = Math.hypot(tx - last.x, ty - last.y);
      if (d > link) { tx = last.x + (tx - last.x) / d * link; ty = last.y + (ty - last.y) / d * link; a = Math.atan2(ty - P.y, tx - P.x); dist = Math.max(30, Math.hypot(tx - P.x, ty - P.y)); }
    }
    const n = 1 + P.extra;
    for (let i = 0; i < n && posts.length + fly.length < max; i++) {
      const b = fireAt(a + i * 0.7, CANE.sp, { r: 10, dmg: D, life: 3, kind: 'cane', color: '#ff5f7a', pierce: 999, knock: 60 }); b.left = dist; fly.push(b); }
    Snd.play('shoot');
  },
  draw(w) {
    if (w.strands) for (const s of w.strands) { if (s.cut) continue;   // taffy: a soft pink rope with a white swirl
      const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2 + 6 + Math.sin(realT * 3 + s.x1) * 2;
      ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,154,200,.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(s.x1, s.y1 - 14); ctx.quadraticCurveTo(mx, my - 14, s.x2, s.y2 - 14); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]); ctx.stroke(); ctx.setLineDash([]); }
    if (w.posts) for (const p of w.posts) { ctx.globalAlpha = Math.min(1, p.t); drawBullet({ kind: 'cane', x: p.x, y: p.y - 14, r: 12, color: '#ff5f7a', vx: 0, vy: 0 }); ctx.globalAlpha = 1; }
  },
});

// ---------- 14. Heart Wand: fans ----------
// The big piercing heart flies the way she faces. A foe hit by 3 hearts becomes a fan: for 4 s it fights for her (it chases
// other foes and hurts them on contact, and her weapons ignore it), then pops in a heart burst. Up to 5 fans; elites and bosses
// are never charmed. Evolved (Lovestruck Comet): the comet's bursting trail charms too, so 2 hits make a fan.
// Sweetheart 2-piece: fans last 2 s longer; 4-piece: bigger hearts that heal her.
const HEART = { fanDps: 14, fanDpsLvl: 5, evoFanDps: 50, pop: 16, popLvl: 6, evoPop: 60 };
function heartCharm(w, e, need) {
  if (e.dead || e.boss || e.elite || e.fan) return;
  e.hearts = (e.hearts || 0) + 1; if (e.hearts < need) return;
  const L = w.lvl, E = w.evo;
  if (addStatus(e, 'charm', { dur: (ST.charm.dur + (gsTier('heart') >= 1 ? 2 : 0)) * (P.g3sum || 1), dps: E ? HEART.evoFanDps : HEART.fanDps + HEART.fanDpsLvl * L, pop: E ? HEART.evoPop : HEART.pop + HEART.popLvl * L })) e.hearts = 0;
}
defW('heart', {
  name: 'Heart Wand', g: '♥', color: '#ff6fae', pas: 'tiara',
  desc: 'Big hearts pierce every foe in their path; a foe hit by 3 hearts becomes a fan who fights for her for 4 seconds.', up: 'More damage, bigger hearts; an extra heart at 3 and 5.',
  evo: 'Lovestruck Comet', evoDesc: 'A giant heart comet whose bursting trail charms foes too: 2 hits make a fan.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd > 0) return;
    w.cd = cdv(E ? 1.2 : 1.6 - 0.1 * L);
    const n = (E ? 2 : 1 + Math.floor((L - 1) / 2)) + P.extra, a0 = facing(), need = E ? 2 : ST.charm.hits, charm = e => heartCharm(w, e, need);
    for (let i = 0; i < n; i++) { const b = fireAt(a0 + (i - (n - 1) / 2) * 0.35, E ? 400 : 330, {
      r: (E ? 30 : 12 * (1 + 0.1 * L)) * P.area, dmg: E ? 48 : (12 + 4 * L) * 1.1, pierce: 999, life: E ? 1.8 : 1.5, kind: 'heart', color: '#ff6fae', knock: 150,
      trail: E ? 0.07 : 0, onTrail: b => explode(b.x + rand(-14, 14), b.y + rand(-14, 14), 34 * P.area, 14, '#ff9ac8', 30, charm) });
      b.stHit = (b, e) => charm(e); }
    Snd.play('heart');
  },
});

// ---------- 15. Gear Drones: turrets ----------
// Drones land and dig in as turrets where she stands (one every 1.2 s while she has fewer than her drone count and none is
// within 70 px; 10 s each) and fire bolts at foes within 330 px; bolts Shock (for 3 s, 30% of every hit the foe takes arcs to a
// foe within 80 px). Same drone count, fire rate and bolt damage as before. Evolved (Clockwork Constellation): turrets gain a
// barrel every 3 s they stay alive (up to 4) and fire piercing lasers, one per barrel. w.ds lists the turrets (Tinka's upgrades).
const TUR = { life: 10, place: 1.2, gap: 70, range: 330, evoRange: 460, barrel: 3, maxBarrel: 4, laser: 12 };
defW('drones', {
  name: 'Gear Drones', g: '⚙', color: '#7ff0e0', pas: 'mirror',
  desc: 'Gear drones dig in as turrets where she stands and fire Shocking bolts; she chooses where the fight happens.', up: 'More damage, faster fire, an extra turret at 2 and 4.',
  evo: 'Clockwork Constellation', evoDesc: 'Turrets grow a barrel every 3 seconds they stand, firing piercing lasers, joined by lines of light.',
  update(w, dt) {
    const L = w.lvl, E = w.evo, n = (E ? 5 : 1 + Math.floor(L / 2)) + P.extra + gsExtra('drones');
    const ds = w.ds = (w.ds || []).filter(d => (d.t -= dt) > 0);
    w.pl = (w.pl || 0) - dt;
    if (ds.length < n && w.pl <= 0 && !ds.some(d => (d.x - P.x) ** 2 + (d.y - P.y) ** 2 < TUR.gap ** 2)) {
      w.pl = TUR.place; ds.push({ x: P.x, y: P.y + 8, t: TUR.life * (P.g3sum || 1), born: T, cd: 0.3 }); burst(P.x, P.y + 8, '#7ff0e0', 6, 90, 'star');
    }
    if (ds.length > n) ds.splice(0, ds.length - n);
    for (const d of ds) {
      d.cd -= dt; if (d.cd > 0) continue;
      const e = nearest(d.x, d.y, E ? TUR.evoRange : TUR.range);
      if (!e) { d.cd = 0.2; continue; }
      d.cd = cdv(E ? 0.5 : 1.05 - 0.08 * L) * gsCd('drones');
      const ang = Math.atan2(e.y - d.y, e.x - d.x);
      if (E) { const nb = Math.min(TUR.maxBarrel, 1 + Math.floor((T - d.born) / TUR.barrel));
        for (let k = 0; k < nb; k++) beams.push({ x: d.x, y: d.y - 6, a: ang + (k - (nb - 1) / 2) * 0.12, len: 560, w: 6, life: 0.16, max: 0.16, tick: 9, tt: 0, dmg: TUR.laser, color: '#7ff0e0', kind: 'laser',
          stHit: (bm, x) => addStatus(x, 'shock', {}) }); }
      else fireAt(ang, 480, { x: d.x, y: d.y - 6, r: 4, dmg: 6 + 2.5 * L, life: 1.1, kind: 'bolt', color: '#7ff0e0', knock: 30 });
    }
  },
  drawTop(w) {
    if (!w.ds) return;
    if (w.evo && w.ds.length > 1) { ctx.strokeStyle = 'rgba(160,255,240,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); w.ds.forEach((d, i) => { const o = w.ds[(i + 1) % w.ds.length]; ctx.moveTo(d.x, d.y - 6); ctx.lineTo(o.x, o.y - 6); }); ctx.stroke(); }
    for (const d of w.ds) {   // a little tripod with the gear on top, barrels sticking out
      ctx.globalAlpha = Math.min(1, d.t); ctx.strokeStyle = '#5a6a7a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.x - 7, d.y + 6); ctx.lineTo(d.x, d.y - 4); ctx.lineTo(d.x + 7, d.y + 6); ctx.stroke();
      const nb = w.evo ? Math.min(TUR.maxBarrel, 1 + Math.floor((T - d.born) / TUR.barrel)) : 1;
      ctx.strokeStyle = '#7ff0e0'; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k < nb; k++) { const a = -Math.PI / 2 + (k - (nb - 1) / 2) * 0.5; ctx.moveTo(d.x, d.y - 6); ctx.lineTo(d.x + Math.cos(a) * 13, d.y - 6 + Math.sin(a) * 13); } ctx.stroke();
      drawGear(d.x, d.y - 6, w.evo ? 8 : 7, realT * 4, w.evo); ctx.globalAlpha = 1; }
  },
});

// ---------- Sakura Storm evolved: the blossom vortex ----------
// Base form unchanged (petals spiral out and Bleed). Thousand-Petal Blizzard no longer fills the screen: a vortex of petals
// circles her and moves with her, spiralling out from 40 px to 170 px; its petals Bleed faster (every 60 px a foe moves).
const VORTEX = { cd: 0.08, n: 3, life: 1.3, r0: 40, r1: 170, spin: 3.2, dmg: 10, r: 8 };
{ const d = WEAPONS.sakura, up = d.update;
  d.evoDesc = 'A vortex of blossoms circles her wherever she goes; its petals make foes bleed faster.';
  d.desc = 'Petals swirl outward in a spiral, slicing through foes and making them Bleed as they move.';
  d.update = function (w, dt) {
    if (!w.evo) return up.call(this, w, dt);
    const live = w.live = (w.live || []).filter(b => !b.dead);
    for (const b of live) { const k = 1 - b.life / b.life0; b.va += VORTEX.spin * dt; const R = (VORTEX.r0 + (VORTEX.r1 - VORTEX.r0) * k) * P.area;
      const nx = P.x + Math.cos(b.va) * R, ny = P.y + Math.sin(b.va) * R; b.vx = (nx - b.x) / dt; b.vy = (ny - b.y) / dt; }   // steered onto its circle; updateBullets then moves it there
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(VORTEX.cd); w.spin = (w.spin || 0) + 0.7;
    const n = VORTEX.n + Math.ceil(P.extra / 2);
    for (let i = 0; i < n; i++) { const a = w.spin + i * TAU / n;
      const b = fireAt(a, 1, { x: P.x + Math.cos(a) * VORTEX.r0, y: P.y + Math.sin(a) * VORTEX.r0, r: VORTEX.r * P.area, dmg: VORTEX.dmg, pierce: 4, life: VORTEX.life, kind: 'petal', color: '#ffc0dd', knock: 10, spin: Math.random() * TAU });
      b.va = a; b.vortex = true; b.life0 = b.life; live.push(b); }
  };
}

// ========== The three new girls' weapons ==========
// ---------- Marionette Threads (Clementine): linked foes ----------
// Every 2.2 s threads tie nearby foes together (one thread, +1 at levels 2 and 4; 2 foes a thread, 3 from level 3, 4 at level 5)
// for 4 s. Threads tug their foes together and hurt them every 0.5 s, and damage dealt to one linked foe is shared with the
// others: 60% to a single partner, 40% each when there are more. Evolved (Grand Puppet Show): a puppet-master hand ties up to 6
// foes in one web every 3 s; shared damage is held back, and the last one standing takes it all at once.
// Tangled Strings 2-piece: threads last 2 s longer; 4-piece: a linked foe's death snaps the thread in a burst.
const THREAD = { cd: 2.2, evoCd: 2, life: 4, start: 320, link: 150, tick: 0.5, dmg: 8, dmgLvl: 3, evoDmg: 22, share: 0.6, share3: 0.4, tug: 90, web: 6, snap: 50 };
const THREAD_K = [0.65, 0.65, 0.65, 0.65, 0.65, 0.65], THREAD_EVO_K = 2.5;
const threadDmg = w => w.evo ? THREAD.evoDmg * THREAD_EVO_K : (THREAD.dmg + THREAD.dmgLvl * w.lvl) * THREAD_K[w.lvl];
function threadTie(w, x, y, size, web) {
  const seed = nearestN(x, y, THREAD.start, 1, e => !e.thr)[0]; if (!seed) return null;
  const foes = [seed]; let at = seed;
  while (foes.length < size) { const n = nearestN(at.x, at.y, THREAD.link * P.area * (web ? 1.4 : 1), 1, e => !e.thr && !foes.includes(e))[0]; if (!n) break; foes.push(n); at = n; }
  if (foes.length < 2) return null;
  const th = { foes, t: (THREAD.life + (gsTier('threads') >= 1 ? 2 : 0)) * P.dur * (P.g3dot || 1), web, pool: 0, tt: THREAD.tick, w };
  for (const e of foes) e.thr = th;
  w.th.push(th); return th;
}
function threadEnd(w, th, why) {
  for (const e of th.foes) if (e.thr === th) e.thr = null;
  th.done = true; (w.ended || (w.ended = [])).push({ th, why, x: th.foes[0] ? th.foes[0].x : P.x, y: th.foes[0] ? th.foes[0].y : P.y });
}
defW('threads', {
  name: 'Marionette Threads', g: '✣', color: '#ff8a5a', pas: 'hourglass',
  desc: 'Threads tie nearby foes together, tug them close and share the damage: hurt one and its partner feels 60% of it.', up: 'More threads; a third foe per thread at 3 and 5.',
  evo: 'Grand Puppet Show', evoDesc: 'A puppet-master hand ties up to 6 foes in one web; the last one standing takes all the shared damage at once.',
  update(w, dt) {
    const E = w.evo, L = w.lvl, D = threadDmg(w); w.ended = [];
    const th = w.th = (w.th || []).filter(t => !t.done);
    for (const t of th) {
      const dead = t.foes.filter(e => e.dead);
      if (dead.length && gsTier('threads') >= 2) for (const e of dead) explode(e.x, e.y, THREAD.snap * P.area, D * 2, '#ff8a5a', 100);
      t.foes = t.foes.filter(e => !e.dead);
      if (t.web && t.foes.length === 1 && t.pool > 0) { const e = t.foes[0], p = t.pool; t.pool = 0; hit(e, p, e.x, e.y, 0); fx.push({ k: 'boom', x: e.x, y: e.y, r: 40, t: 0, max: 0.4, color: '#ff8a5a' }); }
      if ((t.t -= dt) <= 0 || t.foes.length < 2) { threadEnd(w, t, t.t <= 0 ? 'time' : 'cut'); continue; }
      let cx = 0, cy = 0; for (const e of t.foes) { cx += e.x; cy += e.y; } cx /= t.foes.length; cy /= t.foes.length;
      for (const e of t.foes) if (!e.heavy && !e.boss) { const dx = cx - e.x, dy = cy - e.y, l = Math.hypot(dx, dy); if (l > 20) { e.x += dx / l * THREAD.tug * dt; e.y += dy / l * THREAD.tug * dt; } }
      if ((t.tt -= dt) <= 0) { t.tt = THREAD.tick; for (const e of t.foes) hit(e, D * THREAD.tick, e.x, e.y, 0); }
    }
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(E ? THREAD.evoCd : THREAD.cd * (1 - 0.04 * (L - 1)));
    if (E) { threadTie(w, P.x, P.y, THREAD.web + P.extra, true); return; }
    const n = 1 + Math.floor(L / 2) + P.extra, size = 2 + (L >= 3) + (L >= 5);
    for (let i = 0; i < n; i++) if (!threadTie(w, P.x, P.y, size, false)) break;
  },
  draw(w) {
    if (!w.th) return; ctx.lineCap = 'round';
    for (const t of w.th) { if (t.done) continue; const f = t.foes; ctx.strokeStyle = t.web ? 'rgba(255,170,120,.8)' : 'rgba(255,138,90,.75)'; ctx.lineWidth = 1.4; ctx.beginPath();
      const pairs = t.web ? f.flatMap((a, i) => f.slice(i + 1).map(b => [a, b])) : f.slice(1).map((b, i) => [f[i], b]);
      for (const [a, b] of pairs) { const ax = a.rx ?? a.x, ay = (a.ry ?? a.y) - a.r * 0.6, bx = b.rx ?? b.x, by = (b.ry ?? b.y) - b.r * 0.6; ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 10, bx, by); }
      ctx.stroke();
      if (t.web) { let cx = 0, cy = 0; for (const e of f) { cx += e.x; cy += e.y; } cx /= f.length; cy /= f.length;   // the puppet-master hand
        ctx.fillStyle = '#ffd8c0'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(cx, cy - 70, 12, 9, 0, 0, TAU); ctx.fill(); for (let k = 0; k < 4; k++) { ctx.fillRect(cx - 9 + k * 5, cy - 68, 3, 12); } ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255,216,192,.5)'; ctx.lineWidth = 1; ctx.beginPath(); for (const e of f) { ctx.moveTo(cx, cy - 60); ctx.lineTo(e.rx ?? e.x, (e.ry ?? e.y) - e.r); } ctx.stroke(); } }
  },
});

// ---------- Honey Hive (Saffron): wandering bees and honey ----------
// She sets down a hive where she stands (9 s; a second hive from level 3). Its bees (3, +1 at levels 3 and 5) patrol within
// 220 px and sting; every sting adds a honey stack, and 5 stacks Glaze a foe: it takes double damage for 2 s. With the Lucky
// Clover the hives follow her loosely, staying within her pickup range. Evolved (Royal Swarm): a queen bee follows her and
// stings too, and a glazed foe that dies releases a bee. Royal Jelly 2-piece: Glazed lasts 1 s longer; 4-piece: glazing heals her 1.
const HIVE = { life: 9, gap: 120, place: 1, range: 220, bees: 3, sp: 230, sting: 6, stingLvl: 2.5, evoSting: 18, cd: 0.7, queenCd: 0.5, queenK: 2.5, freeLife: 5, follow: 70 };
const HIVE_K = [1.674, 1.674, 1.674, 1.674, 1.674, 1.674], HIVE_EVO_K = 1;
const stingDmg = w => w.evo ? HIVE.evoSting * HIVE_EVO_K : (HIVE.sting + HIVE.stingLvl * w.lvl) * HIVE_K[w.lvl];
function beeSting(w, e, k = 1) {
  hit(e, stingDmg(w) * k, e.x, e.y, 20);
  const g0 = e.st && e.st.glazed && e.st.glazed.on > 0;
  addStatus(e, 'glazed', { dur: ST.glazed.dur + (gsTier('honey') >= 1 ? 1 : 0) });
  if (!g0 && e.st && e.st.glazed && e.st.glazed.on > 0) (w.glz || (w.glz = [])).push(e);
  if (w.onSting) w.onSting(e);
}
function beeStep(w, b, home, dt) {
  b.cd -= dt;
  if (b.cd <= 0 && (!b.tg || b.tg.dead || b.tg.fan || (b.tg.x - home.x) ** 2 + (b.tg.y - home.y) ** 2 > HIVE.range ** 2)) b.tg = randEnemy(home.x, home.y, HIVE.range) || nearest(home.x, home.y, HIVE.range);
  let tx, ty; if (b.cd <= 0 && b.tg) { tx = b.tg.x; ty = b.tg.y; } else { b.a = (b.a || Math.random() * TAU) + dt * 3; tx = home.x + Math.cos(b.a) * 40; ty = home.y + Math.sin(b.a) * 28 - 10; }
  const dx = tx - b.x, dy = ty - b.y, l = Math.hypot(dx, dy) || 1, st = Math.min(l, HIVE.sp * dt); b.x += dx / l * st; b.y += dy / l * st;
  if (b.cd <= 0 && b.tg && l < b.tg.r + 6) { beeSting(w, b.tg, b.k || 1); b.cd = cdv(b.queen ? HIVE.queenCd : HIVE.cd); b.tg = null; }
}
defW('honey', {
  name: 'Honey Hive', g: '⬡', color: '#ffcf4a', pas: 'clover',
  desc: 'She sets down a hive; its bees patrol and sting, and 5 stings Glaze a foe so it takes double damage for 2 seconds.', up: 'More bees; a second hive at 3.',
  evo: 'Royal Swarm', evoDesc: 'A queen bee follows her and stings too, and glazed foes release a bee when they fall.',
  update(w, dt) {
    const E = w.evo, L = w.lvl, max = (L >= 3 || E ? 2 : 1) + (P.extra > 1 ? 1 : 0), nb = HIVE.bees + (L >= 3) + (L >= 5) + (E ? 1 : 0) + (w.sgBees || 0);
    P.onGlaze = gsTier('honey') >= 2 ? () => heal(1) : null;
    const hv = w.hv = (w.hv || []).filter(h => (h.t -= dt) > 0);
    w.pl = (w.pl || 0) - dt;
    if (hv.length < max && w.pl <= 0 && !hv.some(h => (h.x - P.x) ** 2 + (h.y - P.y) ** 2 < HIVE.gap ** 2)) { w.pl = HIVE.place; hv.push({ x: P.x, y: P.y + 4, t: HIVE.life * P.dur * (P.g3sum || 1), bees: [] }); }
    for (const h of hv) {
      if (P.pas.clover && (h.x - P.x) ** 2 + (h.y - P.y) ** 2 > P.pickup ** 2) { const dx = P.x - h.x, dy = P.y - h.y, l = Math.hypot(dx, dy) || 1; h.x += dx / l * HIVE.follow * dt; h.y += dy / l * HIVE.follow * dt; }
      while (h.bees.length < nb) h.bees.push({ x: h.x, y: h.y, cd: Math.random() * 0.5 }); h.bees.length = nb;
      for (const b of h.bees) beeStep(w, b, h, dt);
    }
    if (E) { const q = w.queen || (w.queen = { x: P.x, y: P.y, cd: 0, queen: true, k: HIVE.queenK }); beeStep(w, q, { x: P.x, y: P.y - 20 }, dt);
      w.glz = (w.glz || []).filter(e => { if (!e.dead) return !!(e.st && e.st.glazed && e.st.glazed.on > 0); (w.free || (w.free = [])).push({ x: e.x, y: e.y, cd: 0, t: HIVE.freeLife * (P.g3sum || 1) }); return false; }); }
    else w.queen = null;
    if (w.free) { w.free = w.free.filter(b => (b.t -= dt) > 0); for (const b of w.free) beeStep(w, b, { x: b.x, y: b.y }, dt); }
  },
  drawTop(w) {
    const bee = (b, s = 1) => { ctx.fillStyle = 'rgba(230,246,255,.7)'; ctx.beginPath(); ctx.ellipse(b.x - 2 * s, b.y - 3 * s, 2.6 * s, 1.6 * s, -0.5 + Math.sin(realT * 40) * 0.4, 0, TAU); ctx.ellipse(b.x + 2 * s, b.y - 3 * s, 2.6 * s, 1.6 * s, 0.5 - Math.sin(realT * 40) * 0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 3.4 * s, 2.4 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1a10'; ctx.fillRect(b.x - 0.6 * s, b.y - 2.3 * s, 1.3 * s, 4.6 * s); };
    if (w.hv) for (const h of w.hv) { ctx.globalAlpha = Math.min(1, h.t); ctx.fillStyle = '#d89a2a'; ctx.beginPath(); ctx.ellipse(h.x, h.y - 10, 11, 13, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(h.x, h.y - 16 + k * 6, 10 - Math.abs(k - 1) * 2, 2.4, 0, 0, Math.PI); ctx.stroke(); }
      ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.arc(h.x, h.y - 6, 2.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; for (const b of h.bees) bee(b); }
    if (w.queen) { bee(w.queen, 1.6); ctx.fillStyle = '#ffe27a'; starPath(ctx, w.queen.x, w.queen.y - 7, 3, 1.3); ctx.fill(); }
    if (w.free) for (const b of w.free) bee(b);
  },
});

// ---------- Toy Blocks (Dottie): walls ----------
// Every 3 s a wall of toy blocks rises 60 px behind her, side-on to her path (80 px long, +10 px a level; a second wall at level 3,
// a third at 5). Foes must walk round it (bosses push through) and wear it down by pressing on it. After 4 s it topples away from
// her, crushing the foes in its fall; the Gear Spring makes walls topple harder. Evolved (Block Castle): every 4 s the walls snap
// into a ring around her with a gate where she is heading, and topple inward. Tall Tower 2-piece: walls one block taller (a longer
// fall) that also stop enemy shots; 4-piece: toppled blocks scatter and roll. blockWall() is also Dottie's Toy Box.
const BLK = { cd: 3, evoCd: 4, back: 60, len: 80, lenLvl: 10, thick: 16, life: 4, hp: 60, hpLvl: 15, fall: 0.35, depth: 70, dmg: 22, dmgLvl: 9, evoDmg: 64, ring: 125, ringN: 7, cols: ['#ff7a9c', '#ffd27a', '#7fd8ff', '#9be08a', '#c79bff'] };
const BLK_K = [5, 5, 5, 5, 5, 5], BLK_EVO_K = 4;
const blockDmg = w => w.evo ? BLK.evoDmg * BLK_EVO_K : (BLK.dmg + BLK.dmgLvl * w.lvl) * BLK_K[w.lvl];
// A wall: centre (x, y), along angle a, toppling toward normal (nx, ny).
function blockWall(w, x, y, a, len, nx, ny, o = {}) {
  const tall = gsTier('blocks') >= 1;
  const b = { x, y, a, len, nx, ny, t: (o.life ?? BLK.life), hp: (BLK.hp + BLK.hpLvl * w.lvl) * (P.g3wall || 1) * (w.evo ? 1.5 : 1), fall: -1, tall, dmg: blockDmg(w) * (o.k || 1), sub: !!o.sub, seed: Math.random() * 9 };
  (w.walls || (w.walls = [])).push(b); return b;
}
function blockLocal(b, px, py) { const ux = Math.cos(b.a), uy = Math.sin(b.a), dx = px - b.x, dy = py - b.y; return [dx * ux + dy * uy, dx * b.nx + dy * b.ny]; }
function blockTopple(w, b) {
  if (b.fall >= 0) return; b.fall = 0;
  if (w.onTopple) w.onTopple(b);
}
function blockCrush(w, b) {
  const depth = BLK.depth * P.area * (b.tall ? 1.4 : 1), hw = b.len / 2;
  for (const e of enemies) { if (e.dead || e.fan) continue; const [u, v] = blockLocal(b, e.x, e.y);
    if (Math.abs(u) <= hw + e.r && v >= -BLK.thick && v <= depth + e.r) hit(e, b.dmg * P.knockMul, b.x, b.y, 0), (!e.heavy && !e.boss) && (e.kx += b.nx * 120 * P.knockMul, e.ky += b.ny * 120 * P.knockMul); }
  if (gsTier('blocks') >= 2 && bullets.length < 560) for (let i = 0; i < 4; i++) { const u = (i - 1.5) * b.len / 4;
    const s = fireAt(Math.atan2(b.ny, b.nx) + rand(-0.4, 0.4), 260, { x: b.x + Math.cos(b.a) * u, y: b.y + Math.sin(b.a) * u, r: 7, dmg: b.dmg * 0.4, pierce: 3, life: 0.8, kind: 'block', color: pick(BLK.cols), knock: 60 }); s.sub = true; }
  shake = Math.max(shake, 3); Snd.play('smash');
}
defW('blocks', {
  name: 'Toy Blocks', g: '▣', color: '#7fb8ff', pas: 'spring',
  desc: 'Toy-block walls rise behind her, side-on to her path; foes must walk round them, and after 4 seconds a wall topples, crushing what is behind it.', up: 'Longer walls; a second wall at 3 and 5.',
  evo: 'Block Castle', evoDesc: 'The walls snap into a ring around her with a gate where she is heading, and topple inward.',
  update(w, dt) {
    const E = w.evo, L = w.lvl, walls = w.walls = (w.walls || []).filter(b => b.fall < 1.2);
    for (const b of walls) {
      if (b.fall >= 0) { const was = b.fall; b.fall += dt / BLK.fall; if (was < 1 && b.fall >= 1) blockCrush(w, b); continue; }
      b.t -= dt; if (b.t <= 0 || b.hp <= 0) { blockTopple(w, b); continue; }
      const hw = b.len / 2, ht = BLK.thick / 2;
      for (const e of enemies) { if (e.dead || e.fan || Math.abs(e.x - b.x) > hw + 40 || Math.abs(e.y - b.y) > hw + 40) continue;
        const [u, v] = blockLocal(b, e.x, e.y); if (Math.abs(u) > hw + e.r * 0.6 || Math.abs(v) > ht + e.r * 0.6) continue;
        b.hp -= e.dmg * dt * (e.boss ? 4 : 1); if (e.boss) continue;
        const push = (ht + e.r * 0.6 - Math.abs(v)) * (v >= 0 ? 1 : -1); e.x += b.nx * push; e.y += b.ny * push; }
      if (b.tall) for (const s of ebullets) { if (s.dead) continue; const [u, v] = blockLocal(b, s.x, s.y); if (Math.abs(u) <= hw && Math.abs(v) <= ht + s.r) { s.dead = true; RUN.cleared = (RUN.cleared || 0) + 1; } }
    }
    w.cd -= dt; if (w.cd > 0) return;
    w.cd = cdv(E ? BLK.evoCd : BLK.cd * (1 - 0.04 * (L - 1)));
    const f = facing(), len = (BLK.len + BLK.lenLvl * L + (w.sgLen || 0)) * P.area;
    if (E) {   // Block Castle: a ring with a gate ahead of her; the walls fall inward
      const R = BLK.ring * P.area, n = BLK.ringN + P.extra;
      for (let i = 1; i <= n; i++) { const a = f + i * TAU / (n + 1), x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R;
        blockWall(w, x, y, a + Math.PI / 2, 2 * R * Math.sin(Math.PI / (n + 1)) * 1.05, -Math.cos(a), -Math.sin(a), { life: 5 }); }
    } else {
      const n = 1 + (L >= 3) + (L >= 5) + P.extra;
      for (let i = 0; i < n; i++) { const d = BLK.back * P.area * (1 + i * 0.9), x = P.x - Math.cos(f) * d, y = P.y - Math.sin(f) * d;
        blockWall(w, x, y, f + Math.PI / 2, len, -Math.cos(f), -Math.sin(f)); }
    }
    Snd.play('shoot');
  },
  draw(w) {
    if (!w.walls) return;
    for (const b of w.walls) {
      const n = Math.max(2, Math.round(b.len / 16)), bs = b.len / n, rows = b.tall ? 3 : 2, k = b.fall < 0 ? 0 : Math.min(1, b.fall), rise = b.fall < 0 ? Math.min(1, (BLK.life - b.t) * 6 + 0.2) : 1;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.globalAlpha = b.fall >= 1 ? Math.max(0, 1.2 - b.fall) * 5 : 1;
      const side = Math.sign(Math.sin(Math.atan2(b.ny, b.nx) - b.a)) || 1;
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
        const u = -b.len / 2 + i * bs, up = (r * bs * 0.8) * rise, fx2 = side * (up * k), fy2 = -up * (1 - k);   // standing blocks stack up; toppling ones lie down toward the normal
        ctx.fillStyle = BLK.cols[(i + r * 2 + (b.seed | 0)) % BLK.cols.length]; ctx.fillRect(u + 1, -bs / 2 + fy2 + fx2, bs - 2, bs - 2);
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(u + 3, -bs / 2 + fy2 + fx2 + 2, bs * 0.3, bs * 0.3);
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
  },
});

WEAPON_IDS.length = 0; for (const id in WEAPONS) if (!id.startsWith('fusion_')) WEAPON_IDS.push(id);
