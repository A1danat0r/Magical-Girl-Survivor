// Weapon gear sets (Build 12). Every gear piece from the Gear Pod belongs to one weapon's set. Wearing
// 2 pieces of a set changes how that weapon attacks; wearing all 4 adds a stronger change and +15% damage
// for that weapon. Like the signature upgrades, sets work for whichever girl carries the weapon, in its
// base and evolved forms and inside fusions, because they wrap the weapon's update and change what it fires.
// mod(t, w, nw): t = 1 (2 pieces) or 2 (4 pieces); nw = what this update just created.
// extra[t-1]: extra projectiles or drones; aura[t-1]: bigger aura (generic weapons only).

const onHitAdd = (b, fn) => { const p = b.onHit; b.onHit = p ? (x, e) => { p(x, e); fn(x, e); } : fn; };
const WELL_SPARK = 0.28, WELL_SPARK_R = 30;   // Wishing Well sparks: share of the comet's hit, and radius
const afterAdd = (s, fn) => { const p = s.after; s.after = p ? x => { p(x); fn(x); } : fn; };
const fresh = a => a.filter(o => !o.sub);
const gsEvery = (w, k, dt, sec) => { w[k] = (w[k] ?? sec * 0.5) - dt; if (w[k] <= 0) { w[k] = cdv(sec); return true; } return false; };
const wdmg = (w, base, perL, evo) => w.evo ? evo : base + perL * w.lvl;
function subShot(a, sp, o) { const b = fireAt(a, sp, o); b.sub = true; return b; }

const GSET = {
  arrows: { name: 'Shooting Star', two: 'Arrows home in gently and pierce 2 more foes.', four: 'An arrow that defeats a foe fires a fresh arrow at the next one.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'arrow') {
      b.homing = 2.5; b.pierce += 2;
      if (t >= 2) onHitAdd(b, (b, e) => { if (!e.dead || (b.gen || 0) >= 2 || bullets.length > 600) return; const n = nearest(e.x, e.y, 400, b.hit); if (!n) return;
        const s = subShot(Math.atan2(n.y - e.y, n.x - e.x), 560, { x: e.x, y: e.y, r: b.r, dmg: b.dmg, life: 0.9, kind: 'arrow', color: '#fff3b0', pierce: 1, knock: 40 }); s.gen = (b.gen || 0) + 1; s.hit.add(e); });
    } } },
  vines: { name: 'Rosebriar', two: 'Every bramble lane flings 4 thorns outward along its length as it grows.', four: 'Bramble lanes are 30% wider and last 50% longer.',
    mod(t, w, nw) { for (const z of fresh(nw.zones)) if (z.kind === 'lane' && !z.sub) {
      if (t >= 2) { z.r *= 1.3; z.life *= 1.5; z.max *= 1.5; }
      for (let i = 0; i < 4; i++) { const d = z.seg.len * (i + 1) / 5, a = z.seg.a + (i % 2 ? 1 : -1) * Math.PI / 2;
        subShot(a, 300, { x: z.x + Math.cos(z.seg.a) * d, y: z.y + Math.sin(z.seg.a) * d, r: 5, dmg: z.dmg * 1.4, pierce: 1, life: 0.6, kind: 'petal', color: '#7be08a', knock: 20, spin: 0 }); }
    } } },
  grimoire: { name: 'Hexbound', two: 'Curse circles pull foes toward their centre.', four: 'Foes defeated inside a curse circle release a homing curse page.',
    mod(t, w, nw) { for (const z of fresh(nw.zones)) if (z.kind === 'curse') {
      z.pull = 150;
      if (t >= 2) z.onKill = (z, e) => { if (bullets.length < 560) subShot(Math.random() * TAU, 260, { x: e.x, y: e.y, r: 7, dmg: z.dmg * 1.5, life: 1.6, homing: 4, kind: 'talisman', color: '#d9a6ff', knock: 30, spin: 0 }); };
    } } },
  // Gear Drones struggle early, so this set is mostly about the base form: more drones, faster fire,
  // piercing bolts. The evolved constellation keeps its lasers and gains a drone and wider beams.
  drones: { name: "Tinker's Toolkit", two: 'One more turret at every level, turrets fire 20% faster and their bolts pierce a foe.', four: 'A second extra turret, bolts ricochet to another foe, and evolved lasers are 30% wider.',
    extra: [1, 2], cdMul: 0.8,
    mod(t, w, nw) {
      for (const b of fresh(nw.bullets)) if (b.kind === 'bolt') { b.pierce += 1; if (t >= 2) b.bounce = 1; }
      if (t >= 2) for (const bm of fresh(nw.beams)) bm.w *= 1.3;
    } },
  hammer: { name: 'Earthshaker', two: 'Each swing first pulls the foes in front of her together.', four: 'Swings leave a glittering crater that keeps hurting foes.',
    // the 2-piece pull happens before the swing lands, so the hammer itself calls earthPull() (weapons.js)
    mod(t, w, nw) { for (const f of nw.fx) if (f.k === 'swing') {
      if (t >= 2 && zones.length < 150) zones.push(mkZone({ x: P.x + Math.cos(f.a) * f.r * 0.6, y: P.y + Math.sin(f.a) * f.r * 0.6, r: f.r * 0.45, life: 1.6, tick: 0.35, dmg: wdmg(w, 4, 1.5, 12), kind: 'stardust', color: '#ffe27a', sub: true }));
    } } },
  ribbons: { name: 'Streamer', two: 'Every 2 seconds each ribbon flings a silk dart outward. Ribbons pop enemy shots heading your way (each every half second).', four: 'Silk darts home in and slice through 4 foes. Ribbons pop shots faster and from further away.',
    tick(t, w, dt) { if (!w.pts || !gsEvery(w, 'gsT', dt, 2)) return;
      for (const p of w.pts.slice(0, 8)) subShot(p.a + Math.PI / 2, 360, { x: p.x, y: p.y, r: 6, dmg: wdmg(w, 5, 2, 16), pierce: t >= 2 ? 4 : 2, homing: t >= 2 ? 4 : 0, life: 0.9, kind: 'petal', color: '#ff8fc8', knock: 20, spin: 0 }); } },
  shards: { name: 'Prism Heart', two: 'Shards bounce 3 more times and speed up with every bounce.', four: 'Each shard splits off a mini shard on its first two bounces.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'shard') {
      b.bounce += 3;
      onHitAdd(b, (b, e) => { b.vx *= 1.1; b.vy *= 1.1;
        if (t >= 2 && (b.gsS = (b.gsS || 0) + 1) <= 2 && bullets.length < 600) { const s = subShot(Math.random() * TAU, 460, { x: b.x, y: b.y, r: 4, dmg: b.dmg * 0.5, bounce: 1, life: 0.6, kind: 'shard', color: '#9ff3ff', hue: Math.random() * 360, knock: 20 }); s.hit.add(e); } });
    } } },
  heart: { name: 'Sweetheart', two: 'Fans fight for her 2 seconds longer.', four: 'Hearts are 30% bigger and every 15 foes they pass through heal 1 health.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'heart') {   // the 2-piece is read by heartCharm (weapons4.js)
      if (t >= 2) { b.r *= 1.3; onHitAdd(b, () => { P.gsHeal = (P.gsHeal || 0) + 1; if (P.gsHeal % 15 === 0) heal(1); }); }
    } } },
  bubbles: { name: 'Soda Pop', two: 'Bubbles drift toward foes and soak up an enemy shot they touch.', four: 'Each bubble soaks up 2 shots, and popped bubbles leave a fizzy puddle that hurts and Soaks foes.',
    // Build 15: bubbles soak up enemy shots (not mines or big orbs): 1 each with 2 pieces, 2 with 4; the last one pops it.
    tick(t, w, dt) { for (const b of bullets) { if (b.dead || b.kind !== 'bubble') continue;
      for (const e of ebullets) { if (e.dead || shotImmune(e) || (e.x - b.x) ** 2 + (e.y - b.y) ** 2 >= (e.r + b.r) ** 2) continue;
        e.dead = true; RUN.cleared = (RUN.cleared || 0) + 1; b.soak = (b.soak || 0) + 1;
        if (b.soak >= (t >= 2 ? 2 : 1)) { b.dead = true; if (b.pop) b.pop(b); break; } } } },
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'bubble') {
      b.homing = 1.2;
      if (t >= 2) { const p0 = b.pop; b.pop = x => { if (p0) p0(x); if (zones.length < 150) { const z = mkZone({ x: x.x, y: x.y, r: 42 * P.area, life: 1.5, tick: 0.4, dmg: wdmg(w, 4, 1.5, 14), kind: 'cloud', color: '#9fd8ff', sub: true }); z.stHit = (z, e) => addStatus(e, 'soaked', {}); zones.push(z); } }; }
    } } },
  sakura: { name: 'Hanami', two: 'Petals pierce 3 more foes and spiral out wider.', four: 'Every 4th burst adds a full ring of 12 petals.',
    mod(t, w, nw) { const ps = fresh(nw.bullets).filter(b => b.kind === 'petal'); for (const b of ps) { b.pierce += 3; b.curl *= 0.6; }
      if (t >= 2 && ps.length && ++w.gsN % 4 === 0) { const p = ps[0]; for (let i = 0; i < 12; i++) subShot(i * TAU / 12, Math.hypot(p.vx, p.vy) / P.projSpd, { r: p.r, dmg: p.dmg, pierce: p.pierce, life: p.life, kind: 'petal', color: '#ffd6ec', curl: p.curl, knock: 20, spin: Math.random() * TAU }); } } },
  comets: { name: 'Wishing Well', two: 'Each comet scatters three little sparks where it lands.', four: 'Gravity wells pull 50% harder and last 50% longer.',
    mod(t, w, nw) { for (const s of fresh(nw.strikes)) afterAdd(s, s => {
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + Math.random(), d = 46, tt = 0.25 + i * 0.05; strikes.push({ x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, t: tt, max: tt, r: WELL_SPARK_R * P.area, dmg: s.dmg * WELL_SPARK, color: '#fff2a8', dead: false, sub: true, src: s.src }); }
    }); } },
  bell: { name: 'Carillon', two: 'On the wave beat the bell also sends out 6 music notes.', four: 'The arcs reach 25% further and the notes home in.',
    mod(t, w, nw) { if (!nw.fx.some(f => f.k === 'arc' && f.wave)) return;
      const dmg = wdmg(w, 5, 2, 15) * BELL_NOTE[t - 1];
      for (let i = 0; i < 6; i++) subShot(i * TAU / 6 + realT, 260, { r: 7, dmg, pierce: 1, life: 1, homing: t >= 2 ? 4 : 0, kind: 'note', color: pick(['#ffe27a', '#ff9ac8', '#9fd4ff']), knock: 30 }); } },
  prism: { name: 'Refraction', two: 'A fully focused beam forks to two side targets.', four: 'Focus ramps up 30% faster.' },   // read by the focus beam (weapons4.js)
  geode: { name: 'Amethyst', two: 'Each geode bursts into 5 crystal shards.', four: 'Geode bursts are 30% bigger and their shards ricochet twice more.',
    mod(t, w, nw) { for (const s of fresh(nw.strikes)) { if (t >= 2) s.r *= 1.3;
      afterAdd(s, s => { for (let i = 0; i < 5; i++) subShot(i * TAU / 5 + Math.random(), 380, { x: s.x, y: s.y, r: 5, dmg: s.dmg * 0.35, bounce: t >= 2 ? 3 : 1, life: 0.7, kind: 'shard', color: '#c79bff', hue: 270 + i * 12, knock: 20, src: s.src }); }); } } },
  echo: { name: 'Resonance', two: 'One more chime, and chimes last 50% longer.', four: 'Waves reach 30% further.' },   // read by the chimes (weapons4.js)
  spikes: { name: 'Geode Heart', two: 'Pillars rise 40 px ahead of a foe, right in its path.', four: 'Every shard splits once into two, and shards hit harder.' },   // read by the weapon itself (weapons3.js)
  cane: { name: 'Peppermint', two: 'One more post, and taffy strands stretch 40% further.', four: 'Posts burst in peppermint swirls when they expire.' },   // read by the cane (weapons4.js)
  gumball: { name: 'Jawbreaker', two: 'Gumballs bounce 2 more times.', four: 'One gumball in four is a giant jawbreaker with triple damage.',
    mod(t, w, nw) { if (t >= 2) for (const b of fresh(nw.bullets)) if (b.kind === 'gum' && b.gum && Math.random() < 0.25) { b.r *= 2.4; b.base *= 3; b.dmg *= 3; b.knock = 160; } } },   // the 2-piece is read by the gumball (weapons4.js)
  cotton: { name: 'Candy Floss', two: 'Cotton clouds are 25% bigger (the evolved cloud 15%) and foes fall asleep 0.5 seconds sooner.', four: 'Every 1.5 seconds a candy drizzle falls on a foe near you.',
    aura: [0.15, 0.15],   // clouds and sleep are read by the cotton (weapons4.js)
    tick(t, w, dt) { if (t < 2 || !gsEvery(w, 'gsT', dt, 1.5)) return; const e = randEnemy(P.x, P.y, 320) || nearest(P.x, P.y, 320); if (!e) return;
      strikes.push({ x: e.x, y: e.y, t: 0.45, max: 0.45, r: 46 * P.area, dmg: wdmg(w, 10, 3, 30), color: '#ffd6ec', dead: false, sub: true }); } },
  sprinkle: { name: 'Hundreds and Thousands', two: 'Her sprinkle trail lasts 1 second longer.', four: 'One sprinkle in four is a big rainbow sprinkle with double the blast.',
    mod(t, w, nw) { if (t >= 2) for (const s of fresh(nw.strikes)) if (Math.random() < 0.25) { s.r *= 2; s.dmg *= 1.5; s.color = pick(['#ff9ad5', '#9ff3e0', '#fff2a8', '#c9a6ff', '#9fd4ff']); } } },
  watch: { name: 'Stopped Clock', two: 'Rewound foes are Stopped for half a second.', four: 'Rewound or Stopped foes take 20% more damage from everything.' },   // read by the watch (weapons4.js) and hit (status.js)
  saw: { name: 'Buzzsaw', two: 'Each saw chains on to one more foe before snapping back. Saws pop enemy shots heading your way (each every half second).', four: 'One more saw. Saws pop shots faster and from further away.',
    extra: [0, 1] },   // the chain is read by the saw itself (weapons3.js); popping by orbPop (weapons.js)
  steam: { name: 'Pressure Valve', two: 'Steam lingers as a mist that Scalds.', four: 'The gauge fills 30% faster.' },   // read by the steam vent (weapons4.js)
  punch: { name: 'Homing Glove', two: 'Launched foes bounce on once more.', four: 'Launched foes land in a shockwave.' },   // read by the punch (weapons4.js)
  foxfire: { name: 'Kitsune', two: 'A flame that defeats a foe grows and hunts again, up to 3 times.', four: 'Burn stacks to 8 and lasts 2 seconds longer.',
    mod(t, w, nw) { for (const b of nw.bullets) if (b.kind === 'foxfire') onHitAdd(b, (b, e) => { if (!e.dead || (b.grow || 0) >= KITSUNE_GROW || bullets.length > 600) return;
      const n = nearest(e.x, e.y, 360, b.hit); if (!n) return;
      const s = subShot(Math.atan2(n.y - e.y, n.x - e.x), 300, { x: e.x, y: e.y, r: b.r * 1.2, dmg: b.dmg * 1.2, life: 1.6, homing: 6, kind: 'foxfire', color: b.color, knock: 20 }); s.grow = (b.grow || 0) + 1; s.hit.add(e); }); } },   // the 4-piece is read by KIND_HIT (weapons4.js)
  talisman: { name: 'Binding Seal', two: 'Detonations leave a circle that Seals foes.', four: 'A foe can carry 2 more seals.' },   // read by the talisman (weapons4.js)
  lanternlight: { name: 'Festival', two: 'A foe defeated in the glow leaves a paper lantern that bursts on the next foe.', four: 'Lanterns come in threes and the glow reaches 15% further.',
    aura: [0, 0.15],
    tick(t, w, dt) { const q = w.lq; w.lq = []; if (!q) return;   // defeats queued by festKill (gsStart); fired from here so they count as the lantern's damage
      for (const p of q.slice(0, 4)) for (let i = 0; i < (t >= 2 ? 3 : 1); i++) { const s = subShot(Math.random() * TAU, 220, { x: p.x, y: p.y, r: 8, dmg: wdmg(w, 8, 3, 22) * FEST_K, life: 2.2, homing: 4, ex: 50 * P.area, exd: wdmg(w, 8, 3, 22) * FEST_K, kind: 'lantern', color: '#ffd27a', knock: 40 }); } } },
  moonblade: { name: 'Lunar Tide', two: 'Crescents leave a trail of moonlight that hurts foes.', four: 'The full-moon slash pulls foes inward first.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'crescent') {   // the 4-piece pull is read by moonFull (weapons4.js)
      { b.trail = 0.1; b.onTrail = b => { if (zones.length < 160) zones.push(mkZone({ x: b.x, y: b.y, r: 24 * P.area, life: 0.8, tick: 0.25, dmg: b.dmg * 0.15, kind: 'stardust', color: '#fff2c8', sub: true })); }; }
    } } },
  // Build 18: the three new girls' sets, all read by their weapons (weapons4.js).
  threads: { name: 'Tangled Strings', two: 'Threads last 2 seconds longer.', four: 'A linked foe that falls snaps its thread in a burst.' },
  honey: { name: 'Royal Jelly', two: 'Glazed lasts 1 second longer.', four: 'Glazing a foe heals her 1 health.' },
  blocks: { name: 'Tall Tower', two: 'Walls stand one block taller, topple further and stop enemy shots.', four: 'Toppled blocks scatter and roll into foes.' },
};
const KITSUNE_GROW = 3, FEST_K = 1;   // Kitsune 2-piece regrowths; Festival lantern damage scale

// Set tier for a weapon in this run: 0, 1 (2 pieces) or 2 (4 pieces).
function gsTier(id) { return P && P.gset ? P.gset[id] || 0 : 0; }
function gsExtra(id) { const t = gsTier(id), S = GSET[id]; return t && S && S.extra ? S.extra[t - 1] : 0; }
function gsAura(id) { const t = gsTier(id), S = GSET[id]; return t && S && S.aura ? S.aura[t - 1] : 0; }
function gsCd(id) { const t = gsTier(id), S = GSET[id]; return t && S && S.cdMul ? S.cdMul : 1; }

function gsWrap() {
  for (const id in GSET) {
    const S = GSET[id], d = WEAPONS[id]; if (!d || d.gsWrapped) continue;
    d.gsWrapped = true; const up = d.update;
    d.update = function (w, dt) {
      const t = gsTier(w.id); if (!t) return up.call(this, w, dt);
      w.gsN = w.gsN || 0;
      const n = { b: bullets.length, z: zones.length, s: strikes.length, r: rings.length, m: beams.length, f: fx.length };
      up.call(this, w, dt);
      if (S.mod) S.mod(t, w, { bullets: bullets.slice(n.b), zones: zones.slice(n.z), strikes: strikes.slice(n.s), rings: rings.slice(n.r), beams: beams.slice(n.m), fx: fx.slice(n.f) });
      if (S.tick) S.tick(t, w, dt);
    };
  }
}
// Count the worn pieces of each set (Build 16: the girl playing this run's own gear) and switch the sets on for this run.
// Eight slots still use the 2-piece and 4-piece thresholds, so she can run two 4-piece sets, a 4 and two 2s, or four 2s.
function gsStart() {
  P.gset = {}; P.gmul = {}; P.vulnStop = 0; P.gsHeal = 0; P.onKill = [];
  const cnt = gsCounts(P.ch.id), txt = [];
  for (const id in cnt) { const t = cnt[id] >= 4 ? 2 : cnt[id] >= 2 ? 1 : 0; if (!t) continue;
    P.gset[id] = t; if (t >= 2) P.gmul[id] = 1.15; txt.push(GSET[id].name + ' (' + cnt[id] + ')'); }
  if (P.gset.watch >= 2) P.vulnStop = 1.2;
  if (P.gset.lanternlight) P.onKill.push(festKill);
  P.gsetText = txt.join(', ');
}
// Festival 2-piece: a defeat inside her lantern glow queues a lantern at that spot.
function festKill(e) { const w = P.weapons.find(q => q.id === 'lanternlight') || P.weapons.flatMap(q => q.parts || []).find(q => q.id === 'lanternlight');
  if (!w || !w.R || (e.x - P.x) ** 2 + (e.y - P.y) ** 2 > w.R * w.R) return; (w.lq || (w.lq = [])).push({ x: e.x, y: e.y }); }
function gsCounts(gid) {
  const cnt = {}; if (typeof equipped !== 'function') return cnt;
  for (const s of GEAR_SLOTS) { const it = equipped(s.id, gid || gearGirl()); if (it && it.set && GSET[it.set]) cnt[it.set] = (cnt[it.set] || 0) + 1; }
  return cnt;
}
gsWrap();
