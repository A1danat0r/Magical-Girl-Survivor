// Weapon gear sets (Build 12). Every gear piece from the Gear Pod belongs to one weapon's set. Wearing
// 2 pieces of a set changes how that weapon attacks; wearing all 4 adds a stronger change and +15% damage
// for that weapon. Like the signature upgrades, sets work for whichever girl carries the weapon, in its
// base and evolved forms and inside fusions, because they wrap the weapon's update and change what it fires.
// mod(t, w, nw): t = 1 (2 pieces) or 2 (4 pieces); nw = what this update just created.
// extra[t-1]: extra projectiles or drones; aura[t-1]: bigger aura (generic weapons only).

const onHitAdd = (b, fn) => { const p = b.onHit; b.onHit = p ? (x, e) => { p(x, e); fn(x, e); } : fn; };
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
  vines: { name: 'Rosebriar', two: 'Every vine patch flings 4 thorns outward as it sprouts.', four: 'Vine patches are 30% bigger and last 50% longer.',
    mod(t, w, nw) { for (const z of fresh(nw.zones)) if (z.kind === 'vine') {
      if (t >= 2) { z.r *= 1.3; z.life *= 1.5; z.max *= 1.5; }
      for (let i = 0; i < 4; i++) subShot(i * TAU / 4 + Math.random(), 300, { x: z.x, y: z.y, r: 5, dmg: z.dmg * 1.4, pierce: 1, life: 0.6, kind: 'petal', color: '#7be08a', knock: 20, spin: 0 });
    } } },
  grimoire: { name: 'Hexbound', two: 'Curse circles pull foes toward their centre.', four: 'Foes defeated inside a curse circle release a homing curse page.',
    mod(t, w, nw) { for (const z of fresh(nw.zones)) if (z.kind === 'curse') {
      z.pull = 150;
      if (t >= 2) z.onKill = (z, e) => { if (bullets.length < 560) subShot(Math.random() * TAU, 260, { x: e.x, y: e.y, r: 7, dmg: z.dmg * 1.5, life: 1.6, homing: 4, kind: 'talisman', color: '#d9a6ff', knock: 30, spin: 0 }); };
    } } },
  // Gear Drones struggle early, so this set is mostly about the base form: more drones, faster fire,
  // piercing bolts. The evolved constellation keeps its lasers and gains a drone and wider beams.
  drones: { name: "Tinker's Toolkit", two: 'One more drone at every level, drones fire 20% faster and their bolts pierce a foe.', four: 'A second extra drone, bolts ricochet to another foe, and evolved lasers are 30% wider.',
    extra: [1, 2], cdMul: 0.8,
    mod(t, w, nw) {
      for (const b of fresh(nw.bullets)) if (b.kind === 'bolt') { b.pierce += 1; if (t >= 2) b.bounce = 1; }
      if (t >= 2) for (const bm of fresh(nw.beams)) bm.w *= 1.3;
    } },
  hammer: { name: 'Earthshaker', two: 'Every swing sends a shockwave rolling outward.', four: 'Swings leave a glittering crater that keeps hurting foes.',
    mod(t, w, nw) { for (const f of nw.fx) if (f.k === 'swing') {
      rings.push({ x: P.x, y: P.y, r: 10, maxR: 170 * P.area, sp: 520, dmg: wdmg(w, 8, 3, 26), hit: new Set(), color: '#ffcf4a', dead: false, sub: true });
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
  heart: { name: 'Sweetheart', two: 'Hearts fly out and loop back to you like boomerangs.', four: 'Hearts are 30% bigger and every 15 foes they pass through heal 1 health.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'heart') {
      b.boomer = true; b.life *= 1.3; b.life0 = b.life;
      if (t >= 2) { b.r *= 1.3; onHitAdd(b, () => { P.gsHeal = (P.gsHeal || 0) + 1; if (P.gsHeal % 15 === 0) heal(1); }); }
    } } },
  bubbles: { name: 'Soda Pop', two: 'Bubbles drift toward foes and soak up an enemy shot they touch.', four: 'Each bubble soaks up 2 shots, and popped bubbles leave a fizzy puddle that slows and hurts foes.',
    // Build 15: bubbles soak up enemy shots (not mines or big orbs): 1 each with 2 pieces, 2 with 4; the last one pops it.
    tick(t, w, dt) { for (const b of bullets) { if (b.dead || b.kind !== 'bubble') continue;
      for (const e of ebullets) { if (e.dead || shotImmune(e) || (e.x - b.x) ** 2 + (e.y - b.y) ** 2 >= (e.r + b.r) ** 2) continue;
        e.dead = true; RUN.cleared = (RUN.cleared || 0) + 1; b.soak = (b.soak || 0) + 1;
        if (b.soak >= (t >= 2 ? 2 : 1)) { b.dead = true; if (b.pop) b.pop(b); break; } } } },
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'bubble') {
      b.homing = 1.2;
      if (t >= 2) { const p0 = b.pop; b.pop = x => { if (p0) p0(x); if (zones.length < 150) zones.push(mkZone({ x: x.x, y: x.y, r: 42 * P.area, life: 1.5, tick: 0.4, dmg: wdmg(w, 4, 1.5, 14), slow: true, kind: 'cloud', color: '#9fd8ff', sub: true })); }; }
    } } },
  sakura: { name: 'Hanami', two: 'Petals pierce 3 more foes and spiral out wider.', four: 'Every 4th burst adds a full ring of 12 petals.',
    mod(t, w, nw) { const ps = fresh(nw.bullets).filter(b => b.kind === 'petal'); for (const b of ps) { b.pierce += 3; b.curl *= 0.6; }
      if (t >= 2 && ps.length && ++w.gsN % 4 === 0) { const p = ps[0]; for (let i = 0; i < 12; i++) subShot(i * TAU / 12, Math.hypot(p.vx, p.vy) / P.projSpd, { r: p.r, dmg: p.dmg, pierce: p.pierce, life: p.life, kind: 'petal', color: '#ffd6ec', curl: p.curl, knock: 20, spin: Math.random() * TAU }); } } },
  comets: { name: 'Wishing Well', two: 'Each comet scatters three little sparks where it lands.', four: 'Comet craters leave a patch of stardust that keeps hurting foes.',
    mod(t, w, nw) { for (const s of fresh(nw.strikes)) afterAdd(s, s => {
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + Math.random(), d = s.r * 1.1, tt = 0.25 + i * 0.05; strikes.push({ x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, t: tt, max: tt, r: s.r * 0.4, dmg: s.dmg * 0.35, color: '#fff2a8', dead: false, sub: true, src: s.src }); }
      if (t >= 2 && zones.length < 150) zones.push(mkZone({ x: s.x, y: s.y, r: s.r * 0.8, life: 2, tick: 0.4, dmg: s.dmg * 0.15, kind: 'stardust', color: '#ffe27a', sub: true, src: s.src }));
    }); } },
  bell: { name: 'Carillon', two: 'Every chime also sends out 6 music notes.', four: 'The chime reaches 25% further and the notes home in.',
    mod(t, w, nw) { if (!nw.fx.some(f => f.k === 'pulse')) return;
      const dmg = wdmg(w, 5, 2, 15);
      if (t >= 2) query(P.x, P.y, w.R * 1.25, (e, dx, dy) => { if (Math.hypot(dx, dy) > w.R + e.r) hit(e, wdmg(w, 5, 2.5, 16), P.x, P.y, 70); });
      for (let i = 0; i < 6; i++) subShot(i * TAU / 6 + realT, 260, { r: 7, dmg, pierce: 1, life: 1, homing: t >= 2 ? 4 : 0, kind: 'note', color: pick(['#ffe27a', '#ff9ac8', '#9fd4ff']), knock: 30 }); } },
  prism: { name: 'Refraction', two: 'Each beam forks into two side beams.', four: 'Beams freeze foes in place for a moment.',
    mod(t, w, nw) { for (const bm of fresh(nw.beams)) {
      if (t >= 2) bm.root = true;
      for (const o of [-0.35, 0.35]) beams.push(Object.assign({}, bm, { a: bm.a + o, len: bm.len * 0.6, w: bm.w * 0.7, dmg: bm.dmg * 0.6, sub: true }));
    } } },
  geode: { name: 'Amethyst', two: 'Each geode bursts into 5 crystal shards.', four: 'Geode bursts are 30% bigger and their shards ricochet twice more.',
    mod(t, w, nw) { for (const s of fresh(nw.strikes)) { if (t >= 2) s.r *= 1.3;
      afterAdd(s, s => { for (let i = 0; i < 5; i++) subShot(i * TAU / 5 + Math.random(), 380, { x: s.x, y: s.y, r: 5, dmg: s.dmg * 0.35, bounce: t >= 2 ? 3 : 1, life: 0.7, kind: 'shard', color: '#c79bff', hue: 270 + i * 12, knock: 20, src: s.src }); }); } } },
  echo: { name: 'Resonance', two: 'Every wave rings twice: an echo follows close behind.', four: 'Waves slow every foe they touch.',
    mod(t, w, nw) { for (const r of fresh(nw.rings)) { if (t >= 2) r.slow = true; rings.push(Object.assign({}, r, { r: r.r - 90, hit: new Set(), sub: true })); } } },
  spikes: { name: 'Geode Heart', two: 'Spike patches creep toward the nearest foe.', four: 'Spike patches shatter in a crystal burst when they end.',
    mod(t, w, nw) { for (const z of fresh(nw.zones)) if (z.kind === 'spike') { z.seek = 70;
      if (t >= 2) { const p0 = z.onEnd; z.onEnd = z => { if (p0) p0(z); explode(z.x, z.y, z.r * 1.3, z.dmg * 2.5, '#9fd4ff', 60); }; } } } },
  cane: { name: 'Peppermint', two: 'Canes leave a trail of peppermint swirls that hurt foes.', four: 'Canes are 40% bigger and fly 25% further.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'cane') {
      if (t >= 2) { b.r *= 1.4; b.life *= 1.25; b.life0 = b.life; }
      b.trail = 0.12; b.onTrail = b => { if (zones.length < 160) zones.push(mkZone({ x: b.x, y: b.y, r: 20 * P.area, life: 0.9, tick: 0.3, dmg: b.dmg * 0.25, kind: 'cloud', color: '#ff9ab0', sub: true })); };
    } } },
  gumball: { name: 'Jawbreaker', two: 'Gumballs ricochet to another foe twice.', four: 'One gumball in four is a giant jawbreaker that smashes through 6 foes.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'gum') {
      b.bounce = 2;
      if (t >= 2 && Math.random() < 0.25) { b.r *= 2.4; b.dmg *= 3; b.pierce = 6; b.bounce = 0; b.knock = 160; }
    } } },
  cotton: { name: 'Candy Floss', two: 'Cotton clouds drift after foes and are 25% bigger (the evolved cloud grows 15%).', four: 'Every 1.5 seconds a candy drizzle falls on a foe near you.',
    aura: [0.15, 0.15],
    mod(t, w, nw) { for (const z of fresh(nw.zones)) if (z.kind === 'cloud') { z.seek = 45; z.r *= 1.25; } },
    tick(t, w, dt) { if (t < 2 || !gsEvery(w, 'gsT', dt, 1.5)) return; const e = randEnemy(P.x, P.y, 320) || nearest(P.x, P.y, 320); if (!e) return;
      strikes.push({ x: e.x, y: e.y, t: 0.45, max: 0.45, r: 46 * P.area, dmg: wdmg(w, 10, 3, 30), color: '#ffd6ec', dead: false, sub: true }); } },
  sprinkle: { name: 'Hundreds and Thousands', two: 'Sprinkles leave foes sticky and slow.', four: 'One sprinkle in four is a big rainbow sprinkle with double the blast.',
    mod(t, w, nw) { for (const s of fresh(nw.strikes)) {
      if (t >= 2 && Math.random() < 0.25) { s.r *= 2; s.dmg *= 1.5; s.color = pick(['#ff9ad5', '#9ff3e0', '#fff2a8', '#c9a6ff', '#9fd4ff']); }
      afterAdd(s, s => query(s.x, s.y, s.r, e => { e.slow = 1.2; })); } } },
  watch: { name: 'Stopped Clock', two: 'Every 3 seconds the watch stops time: foes in its field freeze for a second.', four: 'Slowed or frozen foes take 20% more damage from everything, and the field is 15% wider.',
    aura: [0, 0.15],
    tick(t, w, dt) { if (!w.R || !gsEvery(w, 'gsT', dt, 3)) return;
      query(P.x, P.y, w.R, e => { if (!e.boss) e.root = 1; }); fx.push({ k: 'pulse', x: P.x, y: P.y, r: w.R, t: 0, max: 0.4, color: '#fff2c8' }); } },
  saw: { name: 'Buzzsaw', two: 'Every 2.5 seconds a saw flies off and ricochets between foes. Saws pop enemy shots heading your way (each every half second).', four: 'One more saw circles you. Saws pop shots faster and from further away.',
    extra: [0, 1],
    tick(t, w, dt) { if (!w.pts || !w.pts.length || !gsEvery(w, 'gsT', dt, 2.5)) return; const [x, y] = w.pts[0];
      subShot(aimAt(x, y, 500), 420, { x, y, r: 12, dmg: wdmg(w, 10, 4, 28), bounce: 3, pierce: 2, life: 1.2, kind: 'saw', color: '#d9a35b', knock: 60 }); } },
  steam: { name: 'Pressure Valve', two: 'Steam lingers as a slowing mist.', four: 'One more steam burst every time.',
    extra: [0, 1],
    mod(t, w, nw) { for (const z of fresh(nw.zones)) { z.slow = true; z.life *= 1.6; z.max *= 1.6; } for (const r of fresh(nw.rings)) r.slow = true; } },
  punch: { name: 'Homing Glove', two: 'Punches aim at the nearest foe instead of straight ahead.', four: 'Punches burst in a shockwave when they land.',
    mod(t, w, nw) { const ps = fresh(nw.bullets).filter(b => b.kind === 'punch'); if (!ps.length) return;
      const turn = aimAt(P.x, P.y, 600) - facing();
      for (const b of ps) { const c = Math.cos(turn), s = Math.sin(turn), vx = b.vx * c - b.vy * s; b.vy = b.vx * s + b.vy * c; b.vx = vx; if (t >= 2) { b.ex = 45 * P.area; b.exd = b.dmg * 0.5; } } } },
  foxfire: { name: 'Kitsune', two: 'Each flame splits into two little flames on its first hit.', four: 'One more flame every volley.',
    extra: [0, 1],
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'foxfire') onHitAdd(b, (b, e) => { if (b.gsF || bullets.length > 600) return; b.gsF = true;
      for (let i = 0; i < 2; i++) { const s = subShot(Math.random() * TAU, 240, { x: b.x, y: b.y, r: b.r * 0.6, dmg: b.dmg * 0.5, life: 1.4, homing: 5, kind: 'foxfire', color: b.color, knock: 20 }); s.hit.add(e); } }); } },
  talisman: { name: 'Binding Seal', two: 'Seals leave a binding circle that holds foes in place.', four: 'Seals pass through 2 foes, bursting on each.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'talisman') {
      if (t >= 2) b.pierce += 2;
      onHitAdd(b, b => { if (zones.length < 150) zones.push(mkZone({ x: b.x, y: b.y, r: 36 * P.area, life: 1, tick: 0.3, dmg: b.dmg * 0.2, root: true, kind: 'curse', color: '#ff5f5f', sub: true })); });
    } } },
  lanternlight: { name: 'Festival', two: 'Every 2 seconds a paper lantern floats out and bursts on a foe.', four: 'Lanterns come in threes and the glow reaches 15% further.',
    aura: [0, 0.15],
    tick(t, w, dt) { if (!gsEvery(w, 'gsT', dt, 2)) return;
      for (let i = 0; i < (t >= 2 ? 3 : 1); i++) subShot(Math.random() * TAU, 220, { r: 8, dmg: wdmg(w, 8, 3, 22), life: 2.2, homing: 4, ex: 50 * P.area, exd: wdmg(w, 8, 3, 22), kind: 'foxfire', color: '#ffd27a', knock: 40 }); } },
  moonblade: { name: 'Lunar Tide', two: 'Crescents swing back to you like boomerangs.', four: 'Crescents leave a trail of moonlight that hurts foes.',
    mod(t, w, nw) { for (const b of fresh(nw.bullets)) if (b.kind === 'crescent') {
      b.boomer = true; b.life *= 1.4; b.life0 = b.life;
      if (t >= 2) { b.trail = 0.1; b.onTrail = b => { if (zones.length < 160) zones.push(mkZone({ x: b.x, y: b.y, r: 24 * P.area, life: 0.8, tick: 0.25, dmg: b.dmg * 0.15, kind: 'stardust', color: '#fff2c8', sub: true })); }; }
    } } },
};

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
  P.gset = {}; P.gmul = {}; P.vulnSlow = 0; P.gsHeal = 0;
  const cnt = gsCounts(P.ch.id), txt = [];
  for (const id in cnt) { const t = cnt[id] >= 4 ? 2 : cnt[id] >= 2 ? 1 : 0; if (!t) continue;
    P.gset[id] = t; if (t >= 2) P.gmul[id] = 1.15; txt.push(GSET[id].name + ' (' + cnt[id] + ')'); }
  if (P.gset.watch >= 2) P.vulnSlow = 1.2;
  P.gsetText = txt.join(', ');
}
function gsCounts(gid) {
  const cnt = {}; if (typeof equipped !== 'function') return cnt;
  for (const s of GEAR_SLOTS) { const it = equipped(s.id, gid || gearGirl()); if (it && it.set && GSET[it.set]) cnt[it.set] = (cnt[it.set] || 0) + 1; }
  return cnt;
}
gsWrap();
