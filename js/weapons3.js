// Build 17: weapon identity pass. Redefines Cog Saw, Star Bell, Wishing Comets, Crystal Spikes and Thorn Vines
// with defW (same ids, so saves, sets, fusions and WEAPON_IDS are untouched). Loaded right after weapons2.js and
// before the girls', signature and gear-set wrappers, which wrap these definitions. One section per weapon.

// ---------- Cog Saw: the hunter ----------
// Every 1.6 s each free saw launches at the next-nearest foe within 420 px, cuts straight through it and on, slows after
// about 260 px, then snaps back to her. Hits on the way back count. Evolved (Grinder Galaxy): three golden saws that
// chain to the next-nearest unhit foe (within 260 px) up to 2 times before returning. The saws are ordinary bullets
// (kind 'saw') listed in w.live, so shot clearing finds them with the same limits as the old orbit.
// A saw leg (outward, including chain turns, or the return) cuts at most SAW.legHits foes, then flies on without dealing
// hits until the next leg. With that cap the per-hit damage that keeps today's measured strength in the field scenario
// (a crowd of 40 foes) is the table below. SAW_SET multiplies it per Buzzsaw tier so the set keeps the old ricochet saw's share.
const SAW_DMG = [0, 2.3, 3.3, 4, 6, 12], SAW_DMG_EVO = 13,   // Build 18: level 5 lifted toward the other weapons
  SAW_SET = [1, 2.1, 1.7];
const SAW = { range: 420, sp: 520, back: 760, turn: 260, chainR: 260, legHits: 4, slowT: 0.12, cd: 1.6 };
// A full leg: every foe near the saw is marked as already hit, so the engine skips it (no damage, knockback, sound or chain).
function sawIgnore(b, dt) { query(b.x + b.vx * dt * 1.5, b.y + b.vy * dt * 1.5, b.r + 50, e => b.hit.add(e)); }
function sawPhase(w, b, i, dt) {
  const sp = SAW.sp * P.projSpd * (w.sgSpd || 1), bk = SAW.back * P.projSpd * (w.sgSpd || 1) * (w.sgBack || 1);
  if (b.pend > 0 && (b.pend -= dt) <= 0 && b.chain > 0 && b.st === 'out') {   // just cut through a foe: turn to the next one
    const n = nearest(b.x, b.y, SAW.chainR, b.hit);
    if (n) { b.chain--; b.dir = Math.atan2(n.y - b.y, n.x - b.x); b.trav = 0; part(b.x, b.y, 0, 0, 0.3, 6, '#ffffff', 'star'); }
  }
  if (b.legN >= b.cap) sawIgnore(b, dt);
  if (b.st === 'out') {
    b.vx = Math.cos(b.dir) * sp; b.vy = Math.sin(b.dir) * sp; b.trav += sp * dt;
    if (b.trav >= SAW.turn) { b.st = 'slow'; b.slowT = SAW.slowT; }
  } else if (b.st === 'slow') {
    b.vx = Math.cos(b.dir) * sp * 0.3; b.vy = Math.sin(b.dir) * sp * 0.3;
    if ((b.slowT -= dt) <= 0) { b.st = 'back'; b.hit.clear(); b.legN = 0; b.cap = SAW.legHits; }
  } else {
    const dx = P.x - b.x, dy = P.y - b.y, l = Math.hypot(dx, dy) || 1;
    if (l < 22) { b.dead = true; return; }
    b.vx = dx / l * bk; b.vy = dy / l * bk;
  }
  b.life = Math.max(b.life, 0.5);   // phases end the saw; the life timer only guards a stray copy
}
function sawLaunch(w, i, e) {
  const sz = (w.evo ? 17 : 12 + w.lvl) * P.area, dmg = (w.evo ? SAW_DMG_EVO : SAW_DMG[w.lvl] ?? SAW_DMG[5]) * SAW_SET[gsTier('saw')];
  const chain = (w.evo ? 2 : 0) + (gsTier('saw') >= 1 ? 1 : 0) + (w.sgChain || 0);
  const b = fireAt(Math.atan2(e.y - P.y, e.x - P.x), SAW.sp, { r: sz, dmg, life: 4, kind: 'saw', color: w.evo ? '#ffd27a' : '#d9a35b', pierce: 999, knock: 60, ghost: true, g2dup: true,   // ghost: ignores crystal terrain (it re-aims every frame); g2dup: Pippa's second shot would be an uncontrolled copy
   
    hunt: true, chain, st: 'out', trav: 0, pend: 0, dir: Math.atan2(e.y - P.y, e.x - P.x) });
  b.legN = 0; b.cap = SAW.legHits + (gsTier('saw') >= 1 ? 1 : 0) + ((w.sgChain || 0) > 0 ? 1 : 0);   // outward leg: +1 per chain bonus
  b.onHit = (s, foe) => {
    if (++s.legN >= s.cap) { s.pend = 0; sawIgnore(s, 0); return; }   // leg full: no more contact, no chain turn, until the return leg
    if (s.chain > 0 && s.st === 'out' && !(s.pend > 0)) s.pend = 0.08; };
  return b;
}
defW('saw', {
  name: 'Cog Saw', g: '✹', color: '#d9a35b', pas: 'spring',
  desc: 'A cog saw hunts the nearest foe, cuts through it and snaps back to you.', up: 'More damage; an extra saw at 3 and 5.',
  evo: 'Grinder Galaxy', evoDesc: 'Three golden saws chain from foe to foe before snapping back, and grind up enemy shots they touch (not mines or big orbs).',
  update(w, dt) {
    const live = w.live || (w.live = []), pts = w.pts = [];
    for (let i = 0; i < live.length; i++) { const b = live[i]; if (b && b.dead) live[i] = null; }
    const slots = (w.evo ? 3 : 1 + (w.lvl >= 3) + (w.lvl >= 5)) + gsExtra('saw') + P.extra;
    for (let i = 0; i < slots; i++) {
      const b = live[i]; if (!b || b.dead) continue;
      sawPhase(w, b, i, dt); if (b.dead) { live[i] = null; continue; }
      pts.push([b.x, b.y]);
      const pc = orbPop('saw', w.evo); if (pc) orbClear(w, i, b.x, b.y, b.r * orbReach('saw'), pc);
    }
    w.cd = (w.cd ?? 0) - dt; if (w.cd > 0 || bullets.length >= 600) return;
    let free = false; for (let i = 0; i < slots; i++) if (!live[i] || live[i].dead) { free = true; break; }
    if (!free) { w.cd = 0; return; }
    const near = []; for (const e of enemies) if (!e.dead && !e.fan && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < SAW.range ** 2) near.push(e);
    if (!near.length) { w.cd = 0; return; }   // nothing in range: wait, ready the moment a foe steps in
    near.sort((a, b) => (a.x - P.x) ** 2 + (a.y - P.y) ** 2 - (b.x - P.x) ** 2 - (b.y - P.y) ** 2);
    let k = 0, fired = false;
    for (let i = 0; i < slots; i++) {
      if (live[i] && !live[i].dead) continue;
      const b = sawLaunch(w, i, near[k++ % near.length]); live[i] = b; fired = true;
    }
    if (fired) { w.cd = cdv(SAW.cd / (1 + ((w.sgSpd || 1) - 1) * 0.9)); Snd.play('shoot'); }   // Torque: back sooner, ready sooner
  },
});

// ---------- Star Bell: the rhythm ----------
// A three-beat rhythm, one beat every 0.55 s, then a 1.0 s rest. Beats 1 and 2: a knockback arc (120 degrees, 90 px at level 0,
// +10% per level) in the direction she is moving. Beat 3: a piercing wave rolls out the same way. Evolved (Grand Carillon): four
// beats, arcs of 180 degrees, and beat 4 sends three waves (front and both sides) that each heal her a little. When she stands
// still the arcs keep her last direction. Every beat pushes an fx { k: 'arc', n: beat number, wave: true on the wave beat, a, ... }
// that the Carillon set and Noelle's star upgrades hook into. BELL_K (per level) scales the brief's damage numbers to keep today's
// measured strength in the field scenario.
const BELL_K = [0, 3.3, 3.5, 3.8, 3.4, 3.0], BELL_EVO = 1, BELL_NOTE = [4.0, 0.8], NOELLE_BELL = 0.85, NOELLE_PEAL = 6.2;   // BELL_NOTE: Carillon note damage per tier
function arcHit(x, y, R, a, spread, dmg, knock) {
  query(x, y, R, (e, dx, dy) => {
    const d = Math.atan2(dy, dx) - a;
    if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= spread / 2) hit(e, dmg, x, y, knock);
  });
}
defW('bell', {
  name: 'Star Bell', g: '♪', color: '#fff0a0', pas: 'clover',
  desc: 'A three-beat rhythm: two knockback arcs ahead of you, then a wave that pierces every foe it passes and Chills it.', up: 'Wider arcs, a stronger wave and more damage.',
  evo: 'Grand Carillon', evoDesc: 'Four beats, half-circle arcs, and a final beat that sends three waves (ahead and to both sides) which heal you and add 2 Chill.',
  update(w, dt) {
    const L = w.lvl, E = w.evo, last = E ? 4 : 3;
    w.cd = (w.cd ?? 0) - dt;
    if (w.cd > 0) return;
    if (P.fx || P.fy) w.lastA = Math.atan2(P.fy, P.fx);
    const a = w.lastA ?? 0, n = (w.beat || 0) + 1, wave = n === last, reach = gsTier('bell') >= 2 ? 1.25 : 1;
    w.beat = wave ? 0 : n; w.cd = cdv(wave ? 1.0 : 0.55);
    const R = 90 * (1 + 0.1 * (E ? 5 : L)) * P.area * reach, spread = E ? Math.PI : Math.PI * 2 / 3;
    w.R = R;
    if (wave) {
      const ang = E ? [a, a + Math.PI / 2, a - Math.PI / 2] : [a];
      for (const t of ang) {
        if (bullets.length < 600) fireAt(t, 420, { kind: 'wave', r: 20 * P.area, pierce: 999, life: 320 / 420, dmg: (E ? 22 + 4 * 5 : 10 + 4 * L) * (E ? BELL_EVO : BELL_K[L]), knock: 60, color: E ? '#ffe9a0' : '#fff6c0', a: t, chill: E ? 2 : 1 });   // Build 18: the wave Chills (KIND_HIT, weapons4.js)
        if (E) heal(0.6);
      }
      fx.push({ k: 'arc', n, wave: true, x: P.x, y: P.y, a, r: R * 0.5, spread: Math.PI * 2 / 3, t: 0, max: 0.3, color: E ? '#ffe9a0' : '#fff6c0' });
      for (let i = 0; i < 3; i++) part(P.x + rand(-30, 30), P.y + rand(-30, 30), rand(-20, 20), -50, 1, 7, pick(['#ffe27a', '#ff9ac8', '#9fd4ff']), 'note');
    } else {
      arcHit(P.x, P.y, R, a, spread, (E ? 12 : 4 + 1.5 * L) * (E ? BELL_EVO : BELL_K[L]), 260);
      fx.push({ k: 'arc', n, wave: false, x: P.x, y: P.y, a, r: R, spread, t: 0, max: 0.35, color: E ? '#ffe9a0' : '#fff6c0' });
    }
    Snd.play('bell');
  },
});

// ---------- Wishing Comets: the heavy single hit ----------
// Every 2.3 s (less 0.15 s per level) each comet marks one foe, the toughest in view (highest current health, ties to the nearest;
// several comets in one volley mark different foes), and lands on it after a 0.6 s fall: one heavy hit on that foe only, no blast.
// The crater becomes a gravity well that gently pulls normal foes in (never heavy foes or bosses) and hurts lightly. Evolved
// (Wishing Star): comets every 1.2 s, bigger wells, and two overlapping wells merge into one stronger well. COMET_* scale the
// brief's numbers to keep today's measured strength in the field scenario (a crowd of 40 foes).
const COMET_HIT = [1, 3, 1.7, 1.25, 1, 1], COMET_WELL = [1.4, 2.8, 2.0, 1.55, 1.0, 0.8], COMET_HIT_EVO = 1.1, COMET_WELL_EVO = 0.9, COMET_FUSED_CD = 1, COMET_FUSED_HIT = 1;   // per level scales for the hit and the well; EVO for Wishing Star; FUSED_* for Starfall Requiem's comet half only
const COMET = { fall: 0.6, cd: 2.3, cdLvl: 0.15, evoCd: 1.2, hit: 40, hitLvl: 14, evoHit: 90, well: 70, evoWell: 110, life: 1.5, evoLife: 2.5, pull: 40, evoPull: 70, tick: 0.3, snap: 30 };
function toughestInView(n, taken) {
  const [vw, vh] = viewHalf(), out = [];
  for (const e of enemies) {
    if (e.dead || e.fan || (taken && taken.has(e)) || Math.abs(e.x - P.x) > vw || Math.abs(e.y - P.y) > vh) continue;
    const d = (e.x - P.x) ** 2 + (e.y - P.y) ** 2;
    if (out.length < n || e.hp > out[out.length - 1].e.hp || (e.hp === out[out.length - 1].e.hp && d < out[out.length - 1].d)) {
      out.push({ e, d }); out.sort((a, b) => b.e.hp - a.e.hp || a.d - b.d); if (out.length > n) out.pop();
    }
  }
  return out.map(o => o.e);
}
// A crater: a gravity well. In the Wishing Star form a well that overlaps another (centres closer than the larger radius)
// joins it: one well, radius x1.2, pull x1.3 (one step: more merges refresh it but do not grow it further), life refreshed. Wells are capped by the shared zone limit.
function cometWell(s, w) {
  const E = w.evo, L = w.lvl, tier = gsTier('comets');   // Wishing Well 4-piece: pull x1.5, lasts x1.5
  const r = (E ? COMET.evoWell : COMET.well) * P.area, life = (E ? COMET.evoLife : COMET.life) * (tier >= 2 ? 1.5 : 1), pull = (E ? COMET.evoPull : COMET.pull) * (tier >= 2 ? 1.5 : 1);
  if (E) for (const z of zones) if (!z.dead && z.kind === 'well' && z.comet && (z.x - s.x) ** 2 + (z.y - s.y) ** 2 < Math.max(z.r, r) ** 2) {
    z.r = Math.min(Math.max(z.r, r) * 1.2, r * 1.2); z.pull = Math.min(z.pull * 1.3, pull * 1.3); z.life = z.max = Math.max(z.life, life * P.dur); z.merged = (z.merged || 0) + 1; return z;
  }
  if (zones.length >= 150) return null;
  const z = mkZone({ x: s.x, y: s.y, r, life, tick: COMET.tick, dmg: (2 + L) * (E ? COMET_WELL_EVO : COMET_WELL[L]), pull, kind: 'well', color: E ? '#ffb96a' : '#ffd27a', sub: true });
  z.comet = true; zones.push(z); return z;
}
defW('comets', {
  name: 'Wishing Comets', g: '✦', color: '#ffd27a', pas: 'moon',
  desc: 'Wishing stars mark the toughest foe and crash onto it, leaving a gravity well.', up: 'Heavier hits; more comets.',
  evo: 'Wishing Star', evoDesc: 'Bigger comets every 1.2 s on the toughest foes; their wells are wider, pull harder and last longer, and overlapping wells merge into one stronger well.',
  update(w, dt) {
    const L = w.lvl, E = w.evo, fused = !!curSrc && curSrc.startsWith('fusion_');
    w.cd -= dt;
    if (w.cd > 0) return;
    if (strikes.length >= 60) { w.cd = 0.2; return; }
    const n = 1 + (L >= 2) + (L >= 4) + P.extra, targets = toughestInView(n);
    if (!targets.length) { w.cd = 0; return; }   // nothing in view: ready the moment a foe steps in
    w.cd = cdv(E ? COMET.evoCd : COMET.cd - COMET.cdLvl * L) * (fused ? COMET_FUSED_CD : 1);
    const dmg = (E ? COMET.evoHit : COMET.hit + COMET.hitLvl * L) * (E ? COMET_HIT_EVO : COMET_HIT[L]) * (fused ? COMET_FUSED_HIT : 1);
    for (const e of targets) strikes.push({ x: e.x, y: e.y, t: COMET.fall, max: COMET.fall, r: 20, dmg, color: E ? '#ff9f5a' : '#ffd27a', dead: false, single: true, target: e,
      after: s => cometWell(s, w) });
  },
});

// ---------- Crystal Spikes: pillars that shatter ----------
// Every 2.0 s pillars rise under foes (1 + level/2 of them, rounded down, plus extras), hit once as they rise, stand for 1.0 s and
// shatter into 5 piercing shards that fly 180 px. Evolved (Diamond Garden): clusters of three pillars 60 px apart every 1.2 s; a shard
// that comes within 22 px of another live pillar of the garden ends it early, so clusters set each other off (once per pillar).
// SPIKE_* scale the brief's numbers to keep today's measured strength in the field scenario. Caps: zones 150, bullets 600.
const SPIKE = { cd: 2.0, evoCd: 1.2, life: 1.0, r: 22, rise: 10, riseLvl: 3, shard: 6, shardLvl: 2, n: 5, sp: 380, reach: 180, splitAt: 90, cluster: 60, chainR: 22 };
const SPIKE_K = [1, 1.35, 1.8, 2.1, 1.9, 1.85], SPIKE_EVO_K = 1.15, SPIKE_SET_SHARD = [1, 1.12, 1.65], QUINN_SPROUT = 1, QUINN_ROW = 0.6, QUINN_BLOOM = 0.35;   // per-level scale for both hits; Garden scale; Geode Heart 4-piece shard scale; Quinn tiers
function spikeShatter(z, n = SPIKE.n) {
  const a0 = Math.random() * TAU;
  for (let i = 0; i < n; i++) {
    if (bullets.length >= 600) return;
    const a = a0 + i * TAU / n, b = fireAt(a, SPIKE.sp, { x: z.x, y: z.y, r: 5, dmg: z.sdmg, pierce: 99, life: SPIKE.reach / SPIKE.sp, kind: 'shard', color: '#9ff3ff', hue: 180 + i * 30, knock: 20 });
    if (z.chain) b.chain = true;
    if (z.split) { b.trail = 99; b.tt = SPIKE.splitAt / (SPIKE.sp * P.projSpd); b.onTrail = s => {   // Geode Heart 4-piece: one split into 2 at half damage
      if (s.sub2) return; const ang = Math.atan2(s.vy, s.vx);
      for (const d of [-0.35, 0.35]) { if (bullets.length >= 600) return; const c = fireAt(ang + d, SPIKE.sp, { x: s.x, y: s.y, r: 5, dmg: s.dmg * 0.5, pierce: s.pierce, life: s.life / P.projSpd, kind: 'shard', color: s.color, hue: s.hue, knock: 20 }); c.sub = true; c.sub2 = true; c.hit = new Set(s.hit); } }; }
  }
}
// One crystal pillar. o: sub (not counted by set and star hooks), chain (Diamond Garden), tick/dmg/snag overrides (Quinn's flower).
function spikePillar(x, y, w, o = {}) {
  if (zones.length >= 150) return null;
  const L = w.evo ? 5 : w.lvl, tier = gsTier('spikes');
  const k = w.evo ? SPIKE_EVO_K : SPIKE_K[L], rise = (SPIKE.rise + SPIKE.riseLvl * L) * k, sdmg = (SPIKE.shard + SPIKE.shardLvl * L) * k * SPIKE_SET_SHARD[tier];
  const z = mkZone({ x, y, r: SPIKE.r * P.area, life: SPIKE.life, tick: o.tick || 99, dmg: o.dmg ?? rise, kind: 'pillar', color: w.evo ? '#e6f6ff' : '#bfe3ff', sub: !!o.sub, snag: !!o.snag });
  z.sdmg = sdmg * (o.shardMul || 1); z.chain = !!o.chain; z.split = tier >= 2;
  z.onEnd = z => { spikeShatter(z); burst(z.x, z.y, '#e6f6ff', 6, 160, 'star'); };
  zones.push(z); return z;
}
defW('spikes', {
  name: 'Crystal Spikes', g: '▲', color: '#9fd4ff', pas: 'foxtail',
  desc: 'Crystal pillars rise under foes, then shatter into piercing shards.', up: 'More damage and more pillars.',
  evo: 'Diamond Garden', evoDesc: 'Pillars rise in clusters of three, and their shards shatter neighbouring pillars early for chain reactions.',
  update(w, dt) {
    if (w.evo) for (const b of bullets) {   // chain reaction: a garden shard ends any other live garden pillar it comes within reach of
      if (b.dead || b.kind !== 'shard' || !b.chain) continue;
      for (const z of zones) if (z.chain && z.kind === 'pillar' && !z.dead && z.life > 0 && (z.x - b.x) ** 2 + (z.y - b.y) ** 2 < SPIKE.chainR ** 2) z.life = 0;
    }
    w.cd = (w.cd ?? 0) - dt; if (w.cd > 0) return;
    if (zones.length >= 150) { w.cd = 0.2; return; }
    const L = w.lvl, n = (w.evo ? 1 : 1 + Math.floor(L / 2)) + P.extra, tier = gsTier('spikes');
    w.cd = cdv(w.evo ? SPIKE.evoCd : SPIKE.cd);
    for (let i = 0; i < n; i++) {
      let x, y;
      if (tier >= 1) {   // Geode Heart 2-piece: 40 px ahead of the foe, along its way to her
        const e = randEnemy(P.x, P.y, 380) || nearest(P.x, P.y, 380);
        if (e) { const dx = P.x - e.x, dy = P.y - e.y, l = Math.hypot(dx, dy) || 1; x = e.x + dx / l * 40; y = e.y + dy / l * 40; }
      }
      if (x === undefined) [x, y] = enemyOrSpot(380);
      if (w.evo) { const a0 = Math.random() * TAU; for (let k = 0; k < 3; k++) { const a = a0 + k * TAU / 3, d = SPIKE.cluster / Math.sqrt(3); spikePillar(x + Math.cos(a) * d, y + Math.sin(a) * d, w, { chain: true }); } }
      else spikePillar(x, y, w);
    }
    Snd.play('shoot');
  },
});

// ---------- Thorn Vines: bramble lanes ----------
// Every 2.4 s (0.12 s faster per level) a bramble lane grows from 20 px in front of her toward the nearest foe: a strip 220 px long
// (+10% per level, tuned from the brief's 6%) that lasts 3 s, hurts every foe along it each 0.35 s and snags them (see snag() in game.js: short holds, never for good).
// Level 3 and up grow a second lane toward another foe. Evolved (World-Tree Bloom): three lanes in a 70 degree fan, 1.4x long, 1.3x wide;
// where a new lane crosses a live lane a healing bloom flowers, and heals her while at least one foe stands in it.
// VINE_* scale the brief's numbers to keep today's measured strength in the field scenario. Caps: zones 150.
const VINE = { cd: 2.4, cdLvl: 0.12, len: 220, lenLvl: 0.10, r: 18, life: 3, tick: 0.35, dmg: 4, dmgLvl: 2, start: 20, fan: 0.61, evoLen: 1.4, evoR: 1.3,
  bloomR: 40, bloomHeal: 0.35, bloomTick: 0.35, minCross: 40, maxBlooms: 6 };
const VINE_K = [1, 1.35, 1.3, 1.25, 1.15, 1.1], VINE_EVO_K = 1.3;   // per-level damage scale; evolved scale
function vineCross(a, b) {   // where two lane strips' centre lines cross, or null (shared start points do not count)
  const d1x = Math.cos(a.seg.a), d1y = Math.sin(a.seg.a), d2x = Math.cos(b.seg.a), d2y = Math.sin(b.seg.a), den = d1x * d2y - d1y * d2x;
  if (Math.abs(den) < 0.05) return null;
  const rx = b.x - a.x, ry = b.y - a.y, t1 = (rx * d2y - ry * d2x) / den, t2 = (rx * d1y - ry * d1x) / den;
  if (t1 < VINE.minCross || t2 < VINE.minCross || t1 > a.seg.len || t2 > b.seg.len) return null;
  return [a.x + d1x * t1, a.y + d1y * t1];
}
function vineBloom(a, b) {
  let n = 0; for (const z of zones) if (z.bloom && !z.dead) { n++; }
  if (n >= VINE.maxBlooms || zones.length >= 150) return null;
  const p = vineCross(a, b); if (!p) return null;
  for (const z of zones) if (z.bloom && !z.dead && (z.x - p[0]) ** 2 + (z.y - p[1]) ** 2 < 40 * 40) return null;
  const z = mkZone({ x: p[0], y: p[1], r: VINE.bloomR * P.area, life: Math.min(a.life, b.life) / P.dur, tick: 99, dmg: 0, kind: 'vine', color: '#ffb3d9', sub: true });
  z.tt = 1e9; z.bloom = true; z.ht = 0; zones.push(z); return z;
}
// Blooms heal her only while at least one foe stands inside.
function vineBloomHeal(dt) {
  let healed = false;   // overlapping blooms heal once per tick, not twice
  for (const z of zones) if (z.bloom && !z.dead) {
    z.ht -= dt; if (z.ht > 0) continue;
    let any = false; for (const e of enemies) if (!e.dead && !e.fan && (e.x - z.x) ** 2 + (e.y - z.y) ** 2 <= (z.r + e.r) ** 2) { any = true; break; }
    if (any) { z.ht = VINE.bloomTick; if (!healed) heal(VINE.bloomHeal); healed = true; part(z.x, z.y, 0, -40, 0.5, 4, '#ffb3d9', 'star'); } else z.ht = 0;
  }
}
// One bramble lane. o: sub (not counted by set and star hooks), dmg, tick, life overrides.
function vineLane(x, y, a, len, r, dmg, o = {}) {
  if (zones.length >= 150) return null;
  const z = mkZone({ x, y, r, life: o.life || VINE.life, tick: o.tick || VINE.tick, dmg, kind: 'lane', color: '#7be08a', seg: { a, len }, snag: true, sub: !!o.sub });
  zones.push(z); return z;
}
defW('vines', {
  name: 'Thorn Vines', g: '❦', color: '#7be08a', pas: 'rose',
  desc: 'Bramble lanes grow toward foes, hurting and briefly snagging everything along them.', up: 'More damage, longer lanes, a second lane at level 3.',
  evo: 'World-Tree Bloom', evoDesc: 'Three wider, longer lanes fan out; where lanes cross a healing bloom flowers and mends you while foes stand in it.',
  update(w, dt) {
    const L = w.lvl, E = w.evo, Lk = E ? 5 : L;
    vineBloomHeal(dt);
    w.cd = (w.cd ?? 0) - dt; if (w.cd > 0) return;
    const n = E ? 3 + P.extra : 1 + Math.floor(L / 3) + P.extra;
    if (zones.length + n > 150) { w.cd = 0.2; return; }
    w.cd = cdv(VINE.cd - VINE.cdLvl * Lk);
    const a0 = aimAt(P.x, P.y, 380), len = VINE.len * P.area * (1 + VINE.lenLvl * Lk) * (E ? VINE.evoLen : 1), r = VINE.r * P.area * (E ? VINE.evoR : 1);
    const dmg = (VINE.dmg + VINE.dmgLvl * Lk) * (E ? VINE_EVO_K : VINE_K[L]), made = [];
    for (let i = 0; i < n; i++) {
      let a;
      if (E) a = n > 1 ? a0 - VINE.fan + 2 * VINE.fan * i / (n - 1) : a0;
      else if (i === 0) a = a0;
      else { const e = randEnemy(P.x, P.y, 380); a = e ? Math.atan2(e.y - P.y, e.x - P.x) : a0 + (i % 2 ? 1 : -1) * 0.5 * Math.ceil(i / 2); }
      const z = vineLane(P.x + Math.cos(a) * VINE.start, P.y + Math.sin(a) * VINE.start, a, len, r, dmg); if (z) made.push(z);
    }
    if (E) for (const z of made) for (const o of zones) if (o.kind === 'lane' && !o.dead && o !== z && o.life > 0 && !made.includes(o)) vineBloom(z, o);
    Snd.play('shoot');
  },
});
