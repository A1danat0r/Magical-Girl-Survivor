// Lasers (Build 16). A late-run laser foe for each stage, and laser attacks for some bosses.
// Every beam first shows a see-through copy of itself (about 50% opacity) for a full second, drawn above every weapon effect (game.js draws
// lasers after particles), then fires for a moment. A beam hurts once, so a well-timed step is always safe.
// Shot clearing and popping (orbitals, Soda Pop, library pages) only remove shots, never beams.
let lasers = [];
const LASER = { warn: 1.0, fire: 0.3, w: 9, len: 900, foeAt: 360 };   // foeAt: the last four minutes of a ten-minute run

// One beam from (x, y) at angle a. owner: a foe whose death cancels the beam while it is still winding up.
function addLaser(x, y, a, dmg, color, o) {
  const L = Object.assign({ x, y, a, dmg: dmg * RUN.dmgMul, color, t: 0, warn: LASER.warn, fire: LASER.fire, w: LASER.w, len: LASER.len, hit: false, dead: false }, o || {});
  lasers.push(L); return L;
}
// The beam's angle now: a sweeping beam (o.sweep, radians over its firing time) turns as it fires.
function laserAngle(L) { return L.sweep ? L.a + L.sweep * Math.min(1, Math.max(0, (L.t - L.warn) / L.fire)) : L.a; }
function updateLasers(dt) {
  for (const L of lasers) {
    L.t += dt;
    if (L.owner && L.owner.dead && L.t < L.warn) { L.dead = true; continue; }   // defeating the caster in time stops its beam
    if (L.t >= L.warn + L.fire) { L.dead = true; continue; }
    if (L.t >= L.warn && !L.hit) {
      const an = laserAngle(L), dx = P.x - L.x, dy = P.y - L.y, ca = Math.cos(an), sa = Math.sin(an), along = dx * ca + dy * sa, side = Math.abs(-dx * sa + dy * ca);
      if (along > -P.r && along < L.len && side < L.w + P.r * 0.6) { L.hit = true; P.hp -= L.dmg * hurtMul(); P.hurtT = 0.25; Snd.play('hurt'); }
    }
  }
  sweep(lasers);
}
// Wind-up (reworked 6 December at the owner's request): a see-through copy of the beam itself, the same width,
// colour and white core, at about half opacity (40% rising to 60% as the shot nears, so the timing reads).
// Firing: the same beam at full strength. A sweeping beam's wind-up shows where it starts, a fainter copy where
// it ends, and an arc between them. Drawn in normal blending above weapon effects so their glow can't wash it out.
function laserBeamPath(c, L, an) { c.beginPath(); c.moveTo(L.x, L.y); c.lineTo(L.x + Math.cos(an) * L.len, L.y + Math.sin(an) * L.len); c.stroke(); }
function drawLaserBeam(c, L, an, a) {
  c.lineCap = 'round'; c.globalAlpha = a;
  c.strokeStyle = L.color; c.lineWidth = L.w * 2; laserBeamPath(c, L, an);
  c.strokeStyle = '#ffffff'; c.lineWidth = L.w * 0.8; laserBeamPath(c, L, an);
  c.globalAlpha = 1;
}
const LASER_GHOST = [0.4, 0.6];   // wind-up opacity: at the start and just before it fires (about 50%)
function drawLasers() {
  const c = ctx;
  for (const L of lasers) {
    if (L.t < L.warn) {
      const g = LASER_GHOST[0] + (LASER_GHOST[1] - LASER_GHOST[0]) * (L.t / L.warn);
      drawLaserBeam(c, L, L.a, g);
      if (L.sweep) { drawLaserBeam(c, L, L.a + L.sweep, g * 0.5);
        c.globalAlpha = g; c.strokeStyle = L.color; c.lineWidth = 3; c.beginPath(); c.arc(L.x, L.y, L.len * 0.35, L.a, L.a + L.sweep, L.sweep < 0); c.stroke(); c.globalAlpha = 1; }
    } else { const f = (L.t - L.warn) / L.fire; drawLaserBeam(c, L, laserAngle(L), f < 0.6 ? 1 : 1 - (f - 0.6) * 2); }
  }
}

// ---- The late-run laser foes: one per stage, each fitting its stage (Build 16). Since 6 December each also
// moves and fires in its own way (LASER_KIND). Shared rules: only from 6:00, always a 1 s see-through warning of
// the exact beams first, and defeating the foe during the warning cancels all of its beams. ----
const LASER_FOES = {
  grove:    ['bloomeye',   'Moonbloom',         '#b6f5a0'],
  caverns:  ['prismshard', 'Prism Shard',       '#9fd4ff'],
  candy:    ['lollyspin',  'Lolly Spinner',     '#ff7ab8'],
  tower:    ['lensdrone',  'Lens Drone',        '#e0b050'],
  lagoon:   ['angler',     'Lantern Angler',    '#7fe0d0'],
  sky:      ['dragonfly',  'Glint Dragonfly',   '#a8e6ff'],
  carnival: ['spotlight',  'Spotlight Bulb',    '#ffd27a'],
  snow:     ['frostflake', 'Frost Flake',       '#bfe8ff'],
  library:  ['readlens',   'Reading Glass',     '#ffb38a'],
  shrine:   ['moonmirror', 'Moon Mirror',       '#c79bff'],
};
const LASER_FOE_IDS = Object.values(LASER_FOES).map(f => f[0]);
// How each one moves (near/far: the distance it keeps; spd; root: stops for good once close) and fires.
// dmg is per beam; foes that fire several beams hit a little softer per beam.
const LASER_KIND = {
  bloomeye:   { kind: 'rooted',   spd: 50, near: 260, far: 360, root: 380, dmg: 12, text: 'Plants itself once it is near and stops moving, then fires one long laser at her again and again' },
  prismshard: { kind: 'split',    spd: 62, near: 240, far: 320, dmg: 9, spread: 0.42, text: 'Splits its laser into three: one straight at her and one on each side, so step sideways between them' },
  lollyspin:  { kind: 'stripes',  spd: 66, near: 240, far: 320, dmg: 10, gap: 46, text: 'Fires two candy-stripe lasers that pass just either side of her: stay still between them or step well clear' },
  lensdrone:  { kind: 'cross',    spd: 58, near: 200, far: 280, dmg: 10, len: 520, text: 'Fires four shorter lasers in a plus around itself, turned a little more each time' },
  angler:     { kind: 'thick',    spd: 48, near: 220, far: 300, dmg: 16, w: 18, len: 640, text: 'Fires a slow, extra-wide beam from its lure that hits harder' },
  dragonfly:  { kind: 'dart',     spd: 96, near: 260, far: 360, dmg: 11, w: 6, len: 1150, text: 'Darts sideways to a new angle, then fires a thin laser that reaches very far' },
  spotlight:  { kind: 'sweep',    spd: 58, near: 240, far: 320, dmg: 12, sweep: 1.0, fire: 0.9, text: 'Sweeps its spotlight beam across her: the warning shows where it starts, where it ends and the arc between' },
  frostflake: { kind: 'star',     spd: 70, near: 150, far: 220, dmg: 9, n: 6, len: 300, text: 'Drifts close and fires six short lasers outward in a star' },
  readlens:   { kind: 'repeat',   spd: 60, near: 240, far: 320, dmg: 10, gap: 0.6, text: 'Fires the same laser twice along one line, 0.6 s apart: wait for the second before crossing' },
  moonmirror: { kind: 'crossing', spd: 60, near: 260, far: 340, dmg: 10, bend: 1.2, text: 'Fires a laser at her that reflects off the moonlight just past her and bends sharply to one side' },
};
for (const sid in LASER_FOES) { const [id, name, pc] = LASER_FOES[sid], K = LASER_KIND[id];
  ETYPES[id] = { name, hp: 26, spd: K.spd, dmg: 8, r: 14, xp: 3, pc, beh: 'laser_' + K.kind, flyer: true, max: 5, laserFoe: true };
  const s = STAGES.find(st => st.id === sid); if (s && !s.enemies.some(e => e[0] === id)) s.enemies.push([id, LASER.foeAt, 1.4]); }
// Bestiary text for each laser foe (bestiary.js loads later and adds these to BEH_TEXT).
function laserBehText(K) { return 'Only in the last four minutes. ' + K.text + '. Every laser shows a see-through copy for 1 s first; defeat it during that warning to cancel the attack'; }
// Fire this foe's attack at her (ux, uy = unit vector to her). Every beam is owned by the foe.
function laserAttack(e, ux, uy) {
  const K = LASER_KIND[e.type], a0 = Math.atan2(uy, ux), d = Math.hypot(P.x - e.x, P.y - e.y), o = x => Object.assign({ owner: e }, x || {}), dmg = K.dmg, col = e.pc, out = [];
  const add = (x, y, a, extra) => { const L = addLaser(x, y, a, dmg, col, o(extra)); out.push(L); return L; };
  switch (K.kind) {
    case 'split': add(e.x, e.y, a0 - K.spread); add(e.x, e.y, a0); add(e.x, e.y, a0 + K.spread); break;
    case 'stripes': { const da = Math.atan2(K.gap, Math.max(60, d)); add(e.x, e.y, a0 - da); add(e.x, e.y, a0 + da); break; }   // both from the lollipop, passing gap px either side of her
    case 'cross': e.spin = (e.spin || 0) + Math.PI / 8; for (let k = 0; k < 4; k++) add(e.x, e.y, e.spin + k * Math.PI / 2, { len: K.len }); break;
    case 'thick': add(e.x, e.y, a0, { w: K.w, len: K.len }); break;
    case 'dart': add(e.x, e.y, a0, { w: K.w, len: K.len }); break;
    case 'sweep': { const dir = e.ph > Math.PI ? 1 : -1; add(e.x, e.y, a0 - dir * K.sweep / 2, { sweep: dir * K.sweep, fire: K.fire }); break; }
    case 'star': for (let k = 0; k < K.n; k++) add(e.x, e.y, a0 + k * TAU / K.n, { len: K.len }); break;
    case 'repeat': add(e.x, e.y, a0); add(e.x, e.y, a0, { warn: LASER.warn + K.gap }); break;
    case 'crossing': { const l1 = d + 70, A = add(e.x, e.y, a0, { len: l1 }), side = e.ph > Math.PI ? 1 : -1;   // one bent beam: from the mirror to just past her, then off to one side
      add(A.x + Math.cos(a0) * l1, A.y + Math.sin(a0) * l1, a0 + side * (Math.PI - K.bend), { len: 520, from: A }); break; }
    default: add(e.x, e.y, a0);
  }
  e.lz = out[out.length - 1];   // it keeps still until its last beam ends
  return out;
}
// One movement-and-fire routine for all ten, steered by LASER_KIND.
function laserFoeStep(e, dt, d, ux, uy, sp) {
  const K = LASER_KIND[e.type];
  if (e.lz && !e.lz.dead) return [ux, uy, 0];
  if (K.root && d < K.root) e.rooted = true;
  if (e.dartT > 0) { e.dartT -= dt; if (e.dartT <= 0) laserAttack(e, ux, uy); return [-uy * e.dartS, ux * e.dartS, sp * 3.2]; }   // dragonfly: the dart, then the shot
  if (e.bt <= 0 && d < 520) { e.bt = rand(4.6, 5.6);
    if (K.kind === 'dart') { e.dartT = 0.35; e.dartS = Math.random() < 0.5 ? 1 : -1; return [-uy * e.dartS, ux * e.dartS, sp * 3.2]; }
    laserAttack(e, ux, uy); return [ux, uy, 0]; }
  if (e.rooted) return [ux, uy, 0];
  const want = d > K.far ? 1 : d < K.near ? -1 : 0, w = Math.sin(T * 1.6 + e.ph) * 0.6;
  return nrm2(ux * want - uy * w, uy * want + ux * w, sp);
}
for (const id in LASER_KIND) BEH2['laser_' + LASER_KIND[id].kind] = laserFoeStep;
// The shared eye: white with a pupil that follows the aim and turns red while the beam winds up.
function laserEye(c, x, y, rr, la, charging) {
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill();
  c.fillStyle = charging ? '#ff3f6a' : '#2a1440'; c.beginPath(); c.arc(x + Math.cos(la) * rr * 0.38, y + Math.sin(la) * rr * 0.38, rr * 0.46, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x - rr * 0.3, y - rr * 0.35, rr * 0.16, 0, TAU); c.fill();
}
const LASER_DRAW = {
  bloomeye(c, r, col, t, b) {   // a night flower; the eye sits in its heart
    c.strokeStyle = '#5fae6a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, r * 0.5 + b); c.quadraticCurveTo(-4, r * 0.9 + b, 0, r * 1.3 + b); c.stroke();
    for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - Math.PI / 2 + Math.sin(t * 1.5) * 0.08; c.fillStyle = k % 2 ? '#ffc4e6' : '#ffe0f2';
      c.beginPath(); c.ellipse(Math.cos(a) * r * 0.62, b + Math.sin(a) * r * 0.62, r * 0.5, r * 0.32, a, 0, TAU); c.fill(); }
    c.fillStyle = col; c.beginPath(); c.arc(0, b, r * 0.58, 0, TAU); c.fill(); return [0, b, r * 0.42]; },
  prismshard(c, r, col, t, b) {   // the crystal sprite (the original design), now the Crystal Caverns' foe
    c.fillStyle = col; c.beginPath(); c.moveTo(0, -r * 1.2 + b); c.lineTo(r * 0.95, b); c.lineTo(0, r * 1.1 + b); c.lineTo(-r * 0.95, b); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(0, -r * 1.2 + b); c.lineTo(-r * 0.95, b); c.lineTo(0, b - r * 0.1); c.closePath(); c.fill();
    return [0, b, r * 0.48]; },
  lollyspin(c, r, col, t, b) {   // a swirl lollipop that spins as it hovers
    c.fillStyle = '#fff6fa'; c.fillRect(-1.5, b + r * 0.6, 3, r * 0.9);
    c.fillStyle = '#ffe0f0'; c.beginPath(); c.arc(0, b, r * 0.95, 0, TAU); c.fill();
    c.strokeStyle = col; c.lineWidth = 3.2; c.beginPath(); for (let k = 0; k <= 40; k++) { const a = k * 0.42 + t * 3, q = r * 0.92 * k / 40; k ? c.lineTo(Math.cos(a) * q, b + Math.sin(a) * q) : c.moveTo(0, b); } c.stroke();
    return [0, b, r * 0.42]; },
  lensdrone(c, r, col, t, b) {   // a brass cog with a lens in the middle
    c.save(); c.translate(0, b); c.rotate(t * 1.2); c.fillStyle = '#c08a3a';
    for (let k = 0; k < 8; k++) { c.save(); c.rotate(k * TAU / 8); c.fillRect(-r * 0.18, -r * 1.12, r * 0.36, r * 0.4); c.restore(); }
    c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * 0.88, 0, TAU); c.fill(); c.restore();
    c.fillStyle = '#7a5520'; c.beginPath(); c.arc(0, b, r * 0.6, 0, TAU); c.fill(); return [0, b, r * 0.48]; },
  angler(c, r, col, t, b, face) {   // a round little anglerfish; its eye does the aiming, its lure glows
    const f = face || 1; c.fillStyle = col;
    c.beginPath(); c.moveTo(-f * r * 0.8, b); c.lineTo(-f * r * 1.35, b - r * 0.5); c.lineTo(-f * r * 1.35, b + r * 0.5); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, b, r, r * 0.85, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3a8a80'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(f * r * 0.2, b - r * 0.8); c.quadraticCurveTo(f * r * 0.9, b - r * 1.7, f * r * 1.1, b - r * 1.0); c.stroke();
    glowAt(c, f * r * 1.1, b - r * 1.0, r * 0.7, '#fff6c0', 0.8); c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(f * r * 1.1, b - r * 1.0, 3, 0, TAU); c.fill();
    c.fillStyle = '#3a8a80'; c.beginPath(); c.arc(f * r * 0.45, b + r * 0.45, r * 0.22, 0, Math.PI); c.fill();
    return [f * r * 0.15, b - r * 0.1, r * 0.4]; },
  dragonfly(c, r, col, t, b) {   // a glinting dragonfly with four fast wings
    const f = Math.sin(t * 28) * 0.2; c.fillStyle = 'rgba(255,255,255,.65)';
    for (const s of [-1, 1]) for (const k of [0, 1]) { c.beginPath(); c.ellipse(s * r * 0.75, b - r * 0.25 + k * r * 0.45, r * 0.75, r * 0.2, s * (k ? 0.25 : -0.25) + f * s, 0, TAU); c.fill(); }
    c.fillStyle = col; c.beginPath(); c.ellipse(0, b + r * 0.6, r * 0.18, r * 0.7, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(0, b - r * 0.05, r * 0.55, 0, TAU); c.fill(); return [0, b - r * 0.05, r * 0.4]; },
  spotlight(c, r, col, t, b) {   // a carnival bulb with a striped hood
    c.fillStyle = '#ff7ab8'; c.beginPath(); c.moveTo(-r * 0.95, b - r * 0.1); c.lineTo(-r * 0.6, b - r * 1.05); c.lineTo(r * 0.6, b - r * 1.05); c.lineTo(r * 0.95, b - r * 0.1); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; for (const x of [-0.3, 0.3]) { c.beginPath(); c.moveTo(x * r - r * 0.12, b - r * 1.05); c.lineTo(x * r + r * 0.12, b - r * 1.05); c.lineTo(x * r * 1.4 + r * 0.14, b - r * 0.1); c.lineTo(x * r * 1.4 - r * 0.14, b - r * 0.1); c.closePath(); c.fill(); }
    c.fillStyle = col; c.beginPath(); c.arc(0, b + r * 0.15, r * 0.82, 0, TAU); c.fill();
    c.fillStyle = '#7a5aa8'; c.fillRect(-r * 0.3, b + r * 0.9, r * 0.6, r * 0.3); return [0, b + r * 0.15, r * 0.45]; },
  frostflake(c, r, col, t, b) {   // a slowly turning six-armed snowflake
    c.save(); c.translate(0, b); c.rotate(t * 0.6); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 3; c.beginPath();
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6, ca = Math.cos(a), sa = Math.sin(a); c.moveTo(0, 0); c.lineTo(ca * r * 1.15, sa * r * 1.15);
      for (const s of [-1, 1]) { const m = r * 0.7, a2 = a + s * 0.6; c.moveTo(ca * m, sa * m); c.lineTo(ca * m + Math.cos(a2) * r * 0.32, sa * m + Math.sin(a2) * r * 0.32); } }
    c.stroke(); c.restore(); c.fillStyle = col; c.beginPath(); c.arc(0, b, r * 0.55, 0, TAU); c.fill(); return [0, b, r * 0.42]; },
  readlens(c, r, col, t, b) {   // a floating magnifying glass focusing the light
    c.save(); c.translate(0, b); c.rotate(0.6); c.fillStyle = '#8a5a3a'; c.fillRect(-r * 0.14, r * 0.8, r * 0.28, r * 0.75); c.restore();
    c.fillStyle = col; c.beginPath(); c.arc(0, b, r * 0.95, 0, TAU); c.fill();
    c.fillStyle = 'rgba(220,240,255,.85)'; c.beginPath(); c.arc(0, b, r * 0.72, 0, TAU); c.fill(); return [0, b, r * 0.45]; },
  moonmirror(c, r, col, t, b) {   // a shrine mirror with a tassel and a crescent on its rim
    c.strokeStyle = '#ff6a8a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, b + r * 0.9); c.lineTo(Math.sin(t * 2) * 2, b + r * 1.5); c.stroke();
    c.fillStyle = '#ff6a8a'; c.beginPath(); c.arc(Math.sin(t * 2) * 2, b + r * 1.55, 2.5, 0, TAU); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(0, b, r * 0.98, 0, TAU); c.fill();
    c.fillStyle = '#e8e0ff'; c.beginPath(); c.arc(0, b, r * 0.74, 0, TAU); c.fill();
    c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(0, b - r * 0.86, r * 0.2, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(r * 0.08, b - r * 0.9, r * 0.17, 0, TAU); c.fill();
    return [0, b, r * 0.45]; },
};
{ const old = drawMonster2;
  drawMonster2 = function (c, e, t, r, face) {
    const fn = LASER_DRAW[e.type]; if (!fn) return old(c, e, t, r, face);
    const col = e.pc, charging = e.lz && !e.lz.dead && e.lz.t < e.lz.warn, b = Math.sin(t * 3 + e.ph) * 2;
    glowAt(c, 0, b, r * 2.2, col, charging ? 0.9 : 0.45);
    const [ex, ey, er] = fn(c, r, col, t + e.ph, b, face);
    laserEye(c, ex, ey, er, e.lz && !e.lz.dead ? e.lz.a : Math.atan2(P.y - e.y, P.x - e.x), charging);
    if (charging) for (let i = 0; i < 3; i++) { const a = t * 4 + e.ph + i * TAU / 3; c.fillStyle = '#ffffff'; c.globalAlpha = 0.85; starPath(c, Math.cos(a) * r * 1.3, b + Math.sin(a) * r * 0.6, 3, 1.2); c.fill(); }
    c.globalAlpha = 1; return true;
  };
}

// ---- Boss lasers. laser:n = a fan of n beams aimed at her; cross = four beams in a plus, turning each time ----
PAT_COST.laser = n => n * 5; PAT_COST.cross = () => 20;
// Some bosses designed before lasers swap one attack for a laser attack of about the same threat, so their
// attack tempo (BOSS_TEMPO, from the threat score) and the Build 13 calibration stay about the same.
const LASER_REWORK = {
  lumenmoth: ['ring:10', 'laser:2'], prismjelly: ['burst', 'laser:3'], sugarplum: ['burst', 'laser:3'], gearwyrm: ['spiral', 'cross'],
  moonwhale: ['rain', 'laser:3'], thunderbird: ['aimed:7', 'laser:2'], ferrisgolem: ['double', 'cross'], borealis: ['spiral', 'cross'],
  iciclewraith: ['rain', 'laser:3'], sphinx: ['rain', 'laser:3'], tsukuyomi: ['rain', 'laser:3'], moonmoth: ['double', 'cross'],
};
for (const id in LASER_REWORK) { const [from, to] = LASER_REWORK[id], p = ETYPES[id].pat, i = p.indexOf(from); if (i >= 0) p[i] = to; }
{ const old = bossPattern;
  bossPattern = function (e, p, ux, uy) {
    const q = patInfo(p);
    if (q.k !== 'laser' && q.k !== 'cross') return old(e, p, ux, uy);
    e.cd = (PAT_CD[q.k] || 2.4) / (BOSS_TEMPO[e.type] || 1);
    const dmg = bossShotBase(RUN.stage) * 1.5, a0 = Math.atan2(uy, ux), o = { w: 12, warn: 1.1 };   // a beam hits harder than one shot, but only once
    if (q.k === 'laser') { const n = q.n || 3; for (let i = 0; i < n; i++) addLaser(e.x, e.y, a0 + (i - (n - 1) / 2) * 0.34, dmg, e.pc, o); }
    else for (let k = 0; k < 4; k++) addLaser(e.x, e.y, e.ph + k * TAU / 4, dmg, e.pc, Object.assign({ len: 1100 }, o));
    e.ph += 0.45 + Math.PI / 8;
  };
}
