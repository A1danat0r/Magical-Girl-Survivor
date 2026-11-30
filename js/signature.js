// Character stars and signature weapons.
// Every star above the first adds +3% damage and +5 health for that girl. At 5, 7 and 10 stars her own
// starting weapon gains a signature upgrade that changes how it attacks. These apply only while she wields
// her own weapon (other girls who pick it up get the plain version), and keep working after it evolves or
// is fused, because they wrap the weapon's update and modify what it fires.
const SIG_AT = [5, 7, 10];
const sigTierFor = stars => stars >= 10 ? 3 : stars >= 7 ? 2 : stars >= 5 ? 1 : 0;
const starBonus = stars => ({ dmg: 0.03 * Math.max(0, stars - 1), hp: 5 * Math.max(0, stars - 1) });
function sigTier(w) { return P && P.sigT && P.ch.weapon === w.id ? P.sigT : 0; }
function sigEvery(w, k, dt, sec) { w[k] = (w[k] ?? sec * 0.5) - dt; if (w[k] <= 0) { w[k] = cdv(sec); return true; } return false; }
const sdmg = (w, base, perL, evo) => w.evo ? evo : base + perL * w.lvl;
function sub(b, e) { if (b) { b.sub = true; if (e) b.hit.add(e); } return b; }

const SIG = {
  stella: { tiers: [
    ['Twin Star', 'Arrows split into two star darts on their first hit.'],
    ['Great Arrow', 'Every 4th volley adds a huge starlight arrow that pierces everything.'],
    ['Starfall Bow', 'Every 3 seconds she looses an arrow skyward that falls back as six shooting stars.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'arrow' && !b.sub) b.onHit = (b, e) => {
        if (b.split) return; b.split = true; const a = Math.atan2(b.vy, b.vx);
        for (const s of [-0.4, 0.4]) sub(fireAt(a + s, 520, { x: b.x, y: b.y, r: 5, dmg: b.dmg * 0.5, life: 0.6, kind: 'arrow', color: '#fff3b0', knock: 20 }), e);
      };
      if (t >= 2 && nw.bullets.length && ++w.sv % 4 === 0)
        sub(fireAt(aimAt(P.x, P.y, 700), 620, { r: 14, dmg: sdmg(w, 30, 8, 70), pierce: 99, life: 1.4, kind: 'arrow', color: '#bfe3ff', knock: 160 }));
    },
    tick(t, w, dt) {
      if (t < 3 || !sigEvery(w, 'sfT', dt, 3)) return;
      for (let i = 0; i < 6; i++) part(P.x, P.y - 20, rand(-30, 30), -520, 0.4, 6, '#bfe3ff', 'star');
      const [vw, vh] = viewHalf();
      for (let i = 0; i < 6; i++) { const e = randEnemy(P.x, P.y, Math.max(vw, vh)), x = e ? e.x : P.x + rand(-vw, vw) * 0.6, y = e ? e.y : P.y + rand(-vh, vh) * 0.6, tt = 0.55 + i * 0.09;
        strikes.push({ x, y, t: tt, max: tt, r: 46 * P.area, dmg: sdmg(w, 20, 6, 44), color: '#bfe3ff', dead: false, sub: true }); }
    } },
  ivy: { tiers: [
    ['Creeping Briar', 'When a vine patch fades it creeps on to the nearest foe and grows again.'],
    ['Thorn Lash', 'Every 2.5 seconds thorn whips lash out in four directions and root what they touch.'],
    ['Overgrowth', 'Foes defeated while rooted burst into new vine patches.']],
    start(t) { if (t >= 3) P.sigKill = e => { if (e.root > 0 && !e.boss && zones.length < 140 && Math.random() < 0.5)
      zones.push(mkZone({ x: e.x, y: e.y, r: 40 * P.area, life: 1.6, tick: 0.35, dmg: 10, root: true, kind: 'vine', color: '#7be08a', sub: true })); }; },
    mod(t, w, nw) {
      for (const z of nw.zones) if (z.kind === 'vine' && !z.sub) z.onEnd = z => {
        const e = nearest(z.x, z.y, 280); if (!e || zones.length > 160) return;
        zones.push(mkZone({ x: e.x, y: e.y, r: z.r * 0.75, life: 1.4, tick: z.tick, dmg: z.dmg, root: true, kind: 'vine', color: z.color, sub: true }));
      };
    },
    tick(t, w, dt) {
      if (t < 2 || !sigEvery(w, 'lashT', dt, 2.5)) return;
      const f = facing();
      for (let i = 0; i < 4; i++) beams.push({ x: P.x, y: P.y, a: f + i * Math.PI / 2, len: 270 * P.area, w: 14, life: 0.3, max: 0.3, tick: 9, tt: 0, dmg: sdmg(w, 14, 3, 30), color: '#7be08a', kind: 'laser', root: true });
    } },
  noctia: { tiers: [
    ['Hungry Curse', 'Curse circles drift after the nearest foe instead of staying put.'],
    ['Page Storm', 'Every 2 seconds her grimoire flings six homing pages.'],
    ['Final Chapter', 'Each curse circle detonates in a violet blast when it ends.']],
    mod(t, w, nw) {
      for (const z of nw.zones) if (z.kind === 'curse' && !z.sub) {
        z.seek = 55;
        if (t >= 3) z.onEnd = z => explode(z.x, z.y, z.r * 1.1, z.dmg * 2.5, '#b46bff', 80);
      }
    },
    tick(t, w, dt) {
      if (t < 2 || !sigEvery(w, 'pgT', dt, 2)) return;
      for (let i = 0; i < 6; i++) sub(fireAt(i * TAU / 6 + realT, 260, { x: P.x - 26 * P.dir, y: P.y - 42, r: 7, dmg: sdmg(w, 8, 3, 22), pierce: 1, life: 2.2, kind: 'talisman', color: '#d9a6ff', homing: 5, knock: 30, spin: Math.random() * TAU }));
    } },
  tinka: { tiers: [
    ['Ricochet Bolts', 'Drone shots bounce on to a second foe (evolved lasers add bouncing bolts).'],
    ['Focus Fire', 'Every 6 seconds all drones lock onto the toughest foe nearby and fire one converging golden laser volley.'],
    ['Gear Fortress', 'Every 4 seconds each drone drops a spinning gear mine.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'bolt' && !b.sub) b.bounce = Math.max(b.bounce, 1);
      for (const bm of nw.beams) if (bm.kind === 'laser' && w.evo) sub(fireAt(bm.a, 500, { x: bm.x, y: bm.y, r: 4, dmg: 12, bounce: 2, life: 1.1, kind: 'bolt', color: '#7ff0e0', knock: 20 }));
    },
    tick(t, w, dt) {
      if (!w.ds) return;
      if (t >= 2 && sigEvery(w, 'ffT', dt, 6)) {
        let best = null; query(P.x, P.y, 520, e => { if (!best || e.hp > best.hp) best = e; });
        if (best) for (const d of w.ds) { const dx = best.x - d.x, dy = best.y - d.y;
          beams.push({ x: d.x, y: d.y, a: Math.atan2(dy, dx), len: Math.hypot(dx, dy) + 20, w: 9, life: 0.35, max: 0.35, tick: 9, tt: 0, dmg: sdmg(w, 30, 6, 60), color: '#ffe27a', kind: 'laser' }); }
      }
      if (t >= 3 && sigEvery(w, 'gmT', dt, 4)) for (const d of w.ds)
        zones.push(mkZone({ x: d.x, y: d.y + 10, r: 34 * P.area, life: 3, tick: 0.3, dmg: sdmg(w, 8, 2, 18), kind: 'gear', color: '#7ff0e0', sub: true }));
    } },
  momo: { tiers: [
    ['Aftershock', 'Every swing cracks the ground with a shockwave ring.'],
    ['Hammer Toss', 'Every 3 seconds she hurls a spinning hammer that flies out and comes back.'],
    ['Superstar Slam', 'Every 5th swing is a full-circle slam that stuns everything around her.']],
    mod(t, w, nw) {
      const sw = nw.fx.filter(f => f.k === 'swing'); if (!sw.length) return;
      for (const f of sw) rings.push({ x: P.x + Math.cos(f.a) * f.r * 0.6, y: P.y + Math.sin(f.a) * f.r * 0.6, r: 6, maxR: 140 * P.area, sp: 520, dmg: sdmg(w, 10, 3, 24), hit: new Set(), color: '#ffb347', dead: false });
      if (t >= 3 && ++w.sw % 5 === 0) {
        const R = 210 * P.area;
        query(P.x, P.y, R, e => { hit(e, sdmg(w, 60, 10, 110), P.x, P.y, 380); e.root = 0.8; });
        rings.push({ x: P.x, y: P.y, r: 10, maxR: R * 1.4, sp: 700, dmg: 0, hit: new Set(), color: '#ffe27a', dead: false });
        fx.push({ k: 'pulse', x: P.x, y: P.y, r: R, t: 0, max: 0.5, color: '#ffe27a' }); shake = Math.max(shake, 6);
        for (let i = 0; i < 16; i++) { const a = i * TAU / 16; part(P.x, P.y, Math.cos(a) * 320, Math.sin(a) * 320, 0.6, 7, '#ffe27a', 'star'); }
      }
    },
    tick(t, w, dt) {
      if (t < 2 || !sigEvery(w, 'htT', dt, 3)) return;
      sub(fireAt(facing(), 360, { r: 14 * P.area, dmg: sdmg(w, 20, 5, 44), life: 1.4, kind: 'hammer', boomer: true, pierce: 999, knock: 200, color: '#ffb347' }));
    } },
  gemma: { tiers: [
    ['Prism Split', 'Each shard throws off a second shard on its first hit.'],
    ['Crystal Garden', 'Every third shard hit leaves a patch of crystal spikes.'],
    ['Diamond Halo', 'Six diamonds circle her and fire bouncing shards every 1.5 seconds.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'shard' && !b.sub) b.onHit = (b, e) => {
        if (!b.split) { b.split = true; sub(fireAt(Math.random() * TAU, 480, { x: b.x, y: b.y, r: 5, dmg: b.dmg * 0.6, bounce: 1, life: 0.9, kind: 'shard', color: '#9ff3ff', hue: Math.random() * 360, knock: 20 }), e); }
        if (t >= 2 && ++w.cg % 3 === 0 && zones.length < 150) zones.push(mkZone({ x: e.x, y: e.y, r: 30 * P.area, life: 2, tick: 0.4, dmg: sdmg(w, 6, 2, 14), kind: 'spike', color: '#9ff3ff', sub: true }));
      };
    },
    tick(t, w, dt) {
      if (t < 3) return;
      w.halo = (w.halo || 0) + dt * 1.6;
      if (sigEvery(w, 'dhT', dt, 1.5)) for (let i = 0; i < 6; i++) { const a = w.halo + i * TAU / 6;
        sub(fireAt(a, 500, { x: P.x + Math.cos(a) * 70, y: P.y + Math.sin(a) * 70, r: 6, dmg: sdmg(w, 10, 3, 22), bounce: 3, life: 1.2, kind: 'shard', color: '#9ff3ff', hue: i * 60, knock: 30 })); }
    },
    drawTop(t, w) { if (t < 3) return; for (let i = 0; i < 6; i++) { const a = (w.halo || 0) + i * TAU / 6, x = P.x + Math.cos(a) * 70, y = P.y + Math.sin(a) * 70;
      glowAt(ctx, x, y, 14, '#9ff3ff', 0.7); ctx.fillStyle = `hsl(${i * 60},90%,85%)`; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 5, y); ctx.fill(); } } },
  coco: { tiers: [
    ['Sugar Trail', 'Canes leave sticky candy trails that slow and hurt foes.'],
    ['Sweet Return', 'Canes burst into a shower of sprinkles at the far end of every throw.'],
    ['Candy Carousel', 'Two giant candy canes circle her for good.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'cane' && !b.sub) {
        b.trail = 0.12; b.onTrail = b => { if (zones.length < 160) zones.push(mkZone({ x: b.x, y: b.y, r: 22 * P.area, life: 1.4, tick: 0.4, dmg: 3 + w.lvl, slow: true, kind: 'cloud', color: '#ffd6ec', sub: true })); };
        if (t >= 2) (w.canes = w.canes || []).push(b);
      }
    },
    tick(t, w, dt) {
      if (w.canes) { for (const c of w.canes) if (c.back && !c.popd) { c.popd = true; explode(c.x, c.y, 60 * P.area, sdmg(w, 14, 4, 30), '#ff9ad5', 80);
        for (let i = 0; i < 10; i++) part(c.x, c.y, rand(-200, 200), rand(-200, 200), 0.5, 4, pick(['#ff9ad5', '#9ff3e0', '#ffe27a', '#ffffff']), 's'); }
        w.canes = w.canes.filter(c => !c.dead && !c.popd); }
      if (t < 3) return;
      w.cc = (w.cc || 0) + dt * 2.6; w.ccp = [];
      for (let i = 0; i < 2; i++) { const a = w.cc + i * Math.PI, x = P.x + Math.cos(a) * 95 * P.area, y = P.y + Math.sin(a) * 95 * P.area; w.ccp.push([x, y]);
        query(x, y, 20 * P.area, e => { if ((e.ht.cc || 0) > T) return; e.ht.cc = T + 0.35; hit(e, sdmg(w, 12, 3, 26), P.x, P.y, 120); }); }
    },
    drawTop(t, w) { if (t >= 3 && w.ccp) for (const [x, y] of w.ccp) drawBullet({ kind: 'cane', x, y, r: 16, color: '#ff5f7a', vx: 0, vy: 0 }); } },
  ada: { tiers: [
    ['Clock Hand', 'Every 2.6 seconds a glowing clock hand sweeps a full circle around her.'],
    ['Time Lock', 'Enemy shots that enter her clock field freeze and vanish.'],
    ['Stopped Moment', 'Every 9 seconds time stops: every foe on screen is frozen for a moment and takes a heavy hit.']],
    tick(t, w, dt) {
      const R = w.R || 90;
      if (sigEvery(w, 'chT', dt, 2.6)) beams.push({ x: P.x, y: P.y, a: facing(), len: R * 1.15, w: 12, life: 1.2, max: 1.2, tick: 0.15, tt: 0, dmg: sdmg(w, 6, 2, 14), color: '#ffd27a', spin: 5.2, follow: true, kind: 'laser' });
      if (t >= 2) for (const b of ebullets) if (!b.dead && (b.x - P.x) ** 2 + (b.y - P.y) ** 2 < R * R) { b.dead = true; part(b.x, b.y, 0, -20, 0.5, 5, '#fff2c8', 'star'); }
      if (t >= 3 && sigEvery(w, 'smT', dt, 9)) {
        const [vw, vh] = viewHalf();
        for (const e of enemies) if (!e.dead && Math.abs(e.x - P.x) < vw + 40 && Math.abs(e.y - P.y) < vh + 40) { e.root = 1.6; hit(e, sdmg(w, 30, 6, 70), P.x, P.y, 0); }
        fx.push({ k: 'pulse', x: P.x, y: P.y, r: Math.max(vw, vh) * 1.3, t: 0, max: 0.9, color: '#fff2c8' });
      }
    } },
  yuzu: { tiers: [
    ['Kitsune Burst', 'Fox flames explode in a small blast when they hit.'],
    ['Fox Leap', 'Every flame that hits leaps on as a new flame to another foe.'],
    ['Nine Tails', 'Every 4 seconds nine fox flames gather around her and launch together.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'foxfire' && !b.sub) {
        b.ex = 36 * P.area; b.exd = b.dmg * 0.5;
        if (t >= 2) b.onHit = (b, e) => { if (b.leapt) return; b.leapt = true; sub(fireAt(Math.random() * TAU, 280, { x: b.x, y: b.y, r: 6, dmg: b.dmg * 0.6, life: 1.5, kind: 'foxfire', color: '#ffd27a', homing: 6, knock: 20 }), e); };
      }
    },
    tick(t, w, dt) {
      if (t < 3) return;
      w.nine = (w.nine ?? 2) - dt;
      if (w.nine <= 0) { w.nine = cdv(4); for (let i = 0; i < 9; i++) { const a = i * TAU / 9;
        sub(fireAt(a, 300, { x: P.x + Math.cos(a) * 40, y: P.y - 10 + Math.sin(a) * 40, r: 8, dmg: sdmg(w, 14, 4, 30), life: 2.4, kind: 'foxfire', color: '#c79bff', homing: 6, pierce: 1, knock: 30 })); } }
    },
    drawTop(t, w) { if (t < 3) return; const k = 1 - Math.max(0, w.nine || 0) / 4; for (let i = 0; i < 9; i++) { if (i / 9 > k) break; const a = i * TAU / 9 + realT * 2;
      glowAt(ctx, P.x + Math.cos(a) * 40, P.y - 10 + Math.sin(a) * 40, 9, '#c79bff', 0.8); } } },
  lumi: { tiers: [
    ['Wish Trail', 'Comets leave a pool of stardust that keeps hurting foes.'],
    ['Shooting Star Rain', 'Each comet splits into three smaller comets when it lands.'],
    ['Supernova Heart', 'Every 10 seconds a heart-shaped supernova crashes down and heals her.']],
    mod(t, w, nw) {
      for (const s of nw.strikes) if (!s.sub) { const prev = s.after;
        s.after = x => { if (prev) prev(x);
          if (zones.length < 150) zones.push(mkZone({ x: x.x, y: x.y, r: x.r * 0.8, life: 2.2, tick: 0.4, dmg: x.dmg * 0.15, kind: 'stardust', color: '#ffe27a', sub: true }));
          if (t >= 2) for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + Math.random(), d = x.r * 1.1, tt = 0.35 + i * 0.06;
            strikes.push({ x: x.x + Math.cos(a) * d, y: x.y + Math.sin(a) * d, t: tt, max: tt, r: x.r * 0.5, dmg: x.dmg * 0.4, color: '#ffd27a', dead: false, sub: true }); } };
      }
    },
    tick(t, w, dt) {
      if (t < 3 || !sigEvery(w, 'snT', dt, 10)) return;
      const e = randEnemy(P.x, P.y, 420) || nearest(P.x, P.y, 600), x = e ? e.x : P.x, y = e ? e.y : P.y - 120;
      strikes.push({ x, y, t: 1.0, max: 1.0, r: 200 * P.area, dmg: sdmg(w, 120, 20, 260), color: '#ff9ad5', dead: false, sub: true, heart: true });
      heal(10);
    } },
};

// Wrap each signature weapon so the upgrade sees exactly what that update fired.
function sigWrap() {
  for (const ch of CHARS) {
    const S = SIG[ch.id], d = WEAPONS[ch.weapon]; if (!S || !d || d.sigWrapped) continue;
    d.sigWrapped = true; d.sigOwner = ch.id;
    const up = d.update, top = d.drawTop;
    d.update = function (w, dt) {
      const t = sigTier(w); if (!t || P.ch.id !== d.sigOwner) return up.call(this, w, dt);
      w.sv = w.sv || 0; w.sw = w.sw || 0; w.cg = w.cg || 0;
      const n = { b: bullets.length, z: zones.length, s: strikes.length, r: rings.length, m: beams.length, f: fx.length };
      up.call(this, w, dt);
      if (S.mod) S.mod(t, w, { bullets: bullets.slice(n.b), zones: zones.slice(n.z), strikes: strikes.slice(n.s), rings: rings.slice(n.r), beams: beams.slice(n.m), fx: fx.slice(n.f) });
      if (S.tick) S.tick(t, w, dt);
    };
    if (S.drawTop) d.drawTop = function (w) { if (top) top.call(this, w); const t = sigTier(w); if (t && P.ch.id === d.sigOwner) S.drawTop(t, w); };
  }
}
function sigStart() {
  const st = girlInfo(P.ch.id).stars; P.stars = st; P.sigT = sigTierFor(st); P.sigKill = null;
  const S = SIG[P.ch.id]; if (S && S.start && P.sigT) S.start(P.sigT);
}
sigWrap();
