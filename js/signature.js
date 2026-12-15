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
const LUMI_TRAIL = 0.04, LUMI_TRAIL_N = 3, LUMI_RAIN = 0.35;   // Lumi 5 stars: stardust pools along the fall, each a share of the comet's hit
const IVY_SPROUT_LEN = 110, IVY_SPROUT_DMG = 24, IVY_REGROW = 1, IVY_SPROUT_MAX = 8;   // Ivy's Overgrowth lane (at most 8 live sprouts), Creeping Briar regrowth scale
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
    ['Creeping Briar', 'When a bramble lane fades it regrows toward the nearest foe at three quarters of its length.'],
    ['Thorn Lash', 'Every 2.5 seconds thorn whips lash out in four directions and snag what they touch.'],
    ['Overgrowth', 'Foes defeated while snagged sprout a short bramble lane.']],
    start(t) { if (t >= 3) P.sigKill = e => { if (e.root > 0 && !e.boss && zones.length < 140 && zones.reduce((c, z) => c + (z.sprout && !z.dead ? 1 : 0), 0) < IVY_SPROUT_MAX) { const n = nearest(e.x, e.y, 260, new Set([e])), z = vineLane(e.x, e.y, n ? Math.atan2(n.y - e.y, n.x - e.x) : e.x * 0.05, IVY_SPROUT_LEN * P.area, 18 * P.area, IVY_SPROUT_DMG, { sub: true, life: 1.6 }); if (z) z.sprout = true; } }; },
    mod(t, w, nw) {
      for (const z of nw.zones) if (z.kind === 'lane' && !z.sub) z.onEnd = z => {
        const tx = z.x + Math.cos(z.seg.a) * z.seg.len, ty = z.y + Math.sin(z.seg.a) * z.seg.len, e = nearest(tx, ty, 320); if (!e || zones.length > 160) return;
        vineLane(tx, ty, Math.atan2(e.y - ty, e.x - tx), z.seg.len * 0.75, z.r, z.dmg * IVY_REGROW, { sub: true, life: 1.4 });
      };
    },
    tick(t, w, dt) {
      if (t < 2 || !sigEvery(w, 'lashT', dt, 2.5)) return;
      const f = facing();
      for (let i = 0; i < 4; i++) beams.push({ x: P.x, y: P.y, a: f + i * Math.PI / 2, len: 270 * P.area, w: 14, life: 0.3, max: 0.3, tick: 9, tt: 0, dmg: sdmg(w, 14, 3, 30), color: '#7be08a', kind: 'laser', snag: true });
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
    ['Wish Trail', 'Comets leave a trail of stardust along their fall.'],
    ['Shooting Star Rain', 'Each comet lands three small comets on foes close to the crater.'],
    ['Supernova Heart', 'Every 10 seconds a heart-shaped supernova crashes down and heals her.']],
    mod(t, w, nw) {
      for (const s of nw.strikes) if (!s.sub) { const prev = s.after;
        s.after = x => { if (prev) prev(x);
          for (let i = 0; i < LUMI_TRAIL_N && zones.length < 150; i++) zones.push(mkZone({ x: x.x + (160 * i / LUMI_TRAIL_N) * 0.45, y: x.y - 320 * i / LUMI_TRAIL_N * 0.45, r: 26 * P.area, life: 1.8, tick: 0.4, dmg: x.dmg * LUMI_TRAIL, kind: 'stardust', color: '#ffe27a', sub: true }));
          if (t >= 2) { const near = []; query(x.x, x.y, 120, e => { if (e !== x.target) near.push(e); }); near.sort((a, b) => (a.x - x.x) ** 2 + (a.y - x.y) ** 2 - (b.x - x.x) ** 2 - (b.y - x.y) ** 2);
            for (let i = 0; i < 3 && i < near.length; i++) { const tt = 0.35 + i * 0.06;
              strikes.push({ x: near[i].x, y: near[i].y, t: tt, max: tt, r: 12, dmg: x.dmg * 0.35 * LUMI_RAIN, color: '#ffd27a', dead: false, sub: true, single: true, target: near[i], src: x.src }); } } };
      }
    },
    tick(t, w, dt) {
      if (t < 3 || !sigEvery(w, 'snT', dt, 10)) return;
      const e = randEnemy(P.x, P.y, 420) || nearest(P.x, P.y, 600), x = e ? e.x : P.x, y = e ? e.y : P.y - 120;
      strikes.push({ x, y, t: 1.0, max: 1.0, r: 200 * P.area, dmg: sdmg(w, 120, 20, 260), color: '#ff9ad5', dead: false, sub: true, heart: true });
      heal(10);
    } },
};

// Build 15: signature upgrades for the eighteen new girls. Same rules as above. pre(t, w, dt) may change
// something just for her weapon's own update and returns a function that puts it back.
const sigTimed = (w, k, dt, every, dur) => { if (sigEvery(w, k + 'T', dt, every)) w[k] = dur; if (w[k] > 0) { w[k] -= dt; return true; } return false; };
const spinBy = (w, k) => { const a = w.ang || 0; return () => { if (w.ang !== undefined) w.ang = a + (w.ang - a) * k; }; };
Object.assign(SIG, {
  lulu: { tiers: [
    ['Double Twirl', 'One more ribbon in every ring.'],
    ['Grand Spiral', 'Every 4 seconds two long streamers sweep a full circle around her.'],
    ['Rainbow Encore', 'Every 10 seconds, for 3 seconds, her ribbons spin twice as fast and reach 40% further.']],
    pre(t, w, dt) {
      P.extra++; const enc = t >= 3 && sigTimed(w, 'enc', dt, 10, 3), a = P.area, spin = enc ? spinBy(w, 2) : null; if (enc) P.area *= 1.4;
      return () => { P.extra--; P.area = a; if (spin) spin(); };
    },
    tick(t, w, dt) {
      if (t < 2 || !sigEvery(w, 'spT', dt, 4)) return;
      for (const o of [0, Math.PI]) beams.push({ x: P.x, y: P.y, a: facing() + o, len: 150 * P.area, w: 12, life: 1.2, max: 1.2, tick: 0.2, tt: 0, dmg: sdmg(w, 6, 2, 14), color: '#ff9ac8', spin: 5.2, follow: true, kind: 'laser' });
    } },
  mimi: { tiers: [
    ['Heart Burst', 'Hearts pop in a burst of love when they fade.'],
    ['Lovestruck', 'Foes a heart passes through are charmed and slowed for 1.5 seconds.'],
    ['Heartbeat Finale', 'Every 8 seconds her heart beats: two heart waves roll out and she heals 4 health.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'heart' && !b.sub) {
        b.pop = b => explode(b.x, b.y, 50 * P.area, b.dmg * 0.6, '#ff9ac8', 60);
        if (t >= 2) b.onHit = (b, e) => { e.slow = Math.max(e.slow, 1.5); };
      }
    },
    tick(t, w, dt) {
      if (t < 3 || !sigEvery(w, 'hbT', dt, 8)) return;
      for (let i = 0; i < 2; i++) rings.push({ x: P.x, y: P.y, r: 10 - i * 60, maxR: 260 * P.area, sp: 520, dmg: sdmg(w, 20, 5, 45), hit: new Set(), color: '#ff6fae', dead: false, sub: true });
      fx.push({ k: 'pulse', x: P.x, y: P.y, r: 90, t: 0, max: 0.5, color: '#ff9ac8' }); heal(4);
      for (let i = 0; i < 8; i++) part(P.x, P.y - 10, rand(-90, 90), rand(-160, -60), 0.8, 6, '#ff9ac8', 'star');
    } },
  marina: { tiers: [
    ['Twin Bubbles', 'Each bubble splits into two little bubbles when it pops.'],
    ['Undertow', 'Every 3 seconds a gentle tide rolls out from her and slows what it touches.'],
    ['Pearl Tide Lullaby', 'Every 9 seconds a giant pearl splashes down on the crowd and lulls the foes there to sleep.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'bubble' && !b.sub) { const p0 = b.pop;
        b.pop = x => { if (p0) p0(x); if (bullets.length > 560) return;
          for (let i = 0; i < 2; i++) sub(fireAt(Math.random() * TAU, 90, { x: x.x, y: x.y, r: 9, dmg: 0, life: 2, kind: 'bubble', color: '#bfe6ff', knock: 0, popOnHit: true, wob: Math.random() * TAU,
            pop: y => explode(y.x, y.y, 30 * P.area, sdmg(w, 6, 2, 14), '#bfe6ff', 60) })); };
      }
    },
    tick(t, w, dt) {
      if (t >= 2 && sigEvery(w, 'utT', dt, 3)) rings.push({ x: P.x, y: P.y, r: 10, maxR: 200 * P.area, sp: 300, dmg: sdmg(w, 8, 2, 18), hit: new Set(), color: '#9fd8ff', dead: false, slow: true, sub: true });
      if (t >= 3 && sigEvery(w, 'plT', dt, 9)) {
        const e = randEnemy(P.x, P.y, 400) || nearest(P.x, P.y, 600), x = e ? e.x : P.x, y = e ? e.y : P.y - 100;
        strikes.push({ x, y, t: 0.8, max: 0.8, r: 150 * P.area, dmg: sdmg(w, 40, 8, 90), color: '#e8f6ff', dead: false, sub: true, after: s => query(s.x, s.y, s.r, e => { e.root = 1.5; }) });
      }
    } },
  hana: { tiers: [
    ['Iaido', 'Every 3 seconds she draws her blade and a blossom crescent cuts straight ahead.'],
    ['Falling Blossoms', 'Each petal scatters two little petals on its first hit.'],
    ['Spring Gale Waltz', 'Every 8 seconds a whirlwind of 32 petals spirals out from her.']],
    mod(t, w, nw) {
      if (t >= 2) for (const b of nw.bullets) if (b.kind === 'petal' && !b.sub) b.onHit = (b, e) => {
        if (b.split || bullets.length > 560) return; b.split = true;
        for (const s of [-0.6, 0.6]) sub(fireAt(Math.atan2(b.vy, b.vx) + s, 220, { x: b.x, y: b.y, r: 5 * P.area, dmg: b.dmg * 0.5, pierce: 1, life: 0.7, kind: 'petal', color: '#ffe0ea', knock: 10, spin: Math.random() * TAU }), e);
      };
    },
    tick(t, w, dt) {
      if (sigEvery(w, 'iaT', dt, 3)) sub(fireAt(facing(), 460, { r: 22 * P.area, dmg: sdmg(w, 20, 5, 45), life: 0.6, pierce: 99, kind: 'crescent', color: '#ffc0dd', knock: 120 }));
      if (t >= 3 && sigEvery(w, 'sgT', dt, 8)) for (let i = 0; i < 32; i++)
        sub(fireAt(i * TAU / 16, i < 16 ? 220 : 160, { r: 8 * P.area, dmg: sdmg(w, 10, 3, 20), pierce: 6, life: 2.2, kind: 'petal', color: i % 2 ? '#ffc0dd' : '#ffffff', curl: i < 16 ? 1.2 : -1.2, knock: 30, spin: Math.random() * TAU }));
    } },
  noelle: { tiers: [
    ['Echoing Peal', 'The wave rings twice: a second wave follows a moment later.'],
    ['Hymn of Warmth', 'Every wave heals her a little.'],
    ['Midnight Carol', 'Every 10 seconds a great bell tolls in a wide circle around her: foes inside take a heavy hit and are slowed.']],
    mod(t, w, nw) {
      for (const f of nw.fx) if (f.k === 'arc' && f.wave) {
        (w.pe = w.pe || []).push({ at: T + 0.2, a: f.a });
        if (t >= 2) heal(0.4);
      }
    },
    tick(t, w, dt) {
      if (w.pe && w.pe.length) w.pe = w.pe.filter(o => { if (T < o.at) return true;
        if (bullets.length < 600) sub(fireAt(o.a, 420, { kind: 'wave', r: 20 * P.area, pierce: 999, life: 320 / 420, dmg: sdmg(w, 6, 2, 14) * NOELLE_PEAL, knock: 40, color: '#fff0a0', a: o.a })); return false; });
      if (t < 3 || !sigEvery(w, 'mcT', dt, 10)) return;
      const R = 300 * P.area;
      query(P.x, P.y, R, e => { e.slow = 2.5; hit(e, sdmg(w, 30, 6, 70) * NOELLE_BELL, P.x, P.y, 0); });
      fx.push({ k: 'pulse', x: P.x, y: P.y, r: R, t: 0, max: 0.9, color: '#ffe9a0' });
      for (let i = 0; i < 10; i++) part(P.x + rand(-60, 60), P.y + rand(-40, 20), rand(-20, 20), -60, 1, 7, pick(['#ffe27a', '#ffffff', '#ff9ac8']), 'note');
    } },
  iris: { tiers: [
    ['Prism Echo', 'Each beam fires again a moment later at a slightly different angle.'],
    ['Focus Lens', 'Every 4th volley is a wide golden beam with double damage.'],
    ['Spectrum Shine', 'Every 9 seconds seven rainbow beams sweep a full circle around her.']],
    mod(t, w, nw) {
      const fresh = nw.beams.filter(b => !b.sub); if (!fresh.length) return;
      if (t >= 2 && ++w.sv % 4 === 0) { const b = fresh[0]; b.w *= 2.2; b.dmg *= 2; b.color = '#ffe27a'; }
      w.echo = w.echo || []; for (const b of fresh) w.echo.push({ a: b.a + rand(-0.25, 0.25), len: b.len, w: b.w * 0.8, dmg: b.dmg * 0.5, color: b.color, at: T + 0.25 });
    },
    tick(t, w, dt) {
      if (w.echo && w.echo.length) w.echo = w.echo.filter(o => { if (T < o.at) return true;
        beams.push({ x: P.x, y: P.y, a: o.a, len: o.len, w: o.w, life: 0.3, max: 0.3, tick: 9, tt: 0, dmg: o.dmg, color: o.color, kind: 'laser', sub: true }); return false; });
      if (t >= 3 && sigEvery(w, 'ssT', dt, 9)) for (let i = 0; i < 7; i++)
        beams.push({ x: P.x, y: P.y, a: i * TAU / 7, len: 260 * P.area, w: 12, life: 2.6, max: 2.6, tick: 0.2, tt: 0, dmg: sdmg(w, 8, 2, 18), color: `hsl(${i * 51},95%,75%)`, spin: 2.4, follow: true, kind: 'laser', sub: true });
    } },
  opal: { tiers: [
    ['Tremor', 'Each geode burst sends a quake ring rolling outward.'],
    ['Prospector', 'Every 4 seconds she hurls a huge geode at the toughest foe nearby.'],
    ['Motherlode', 'Every 10 seconds a ring of eight crystal bursts erupts around her, leaving crystal spikes.']],
    mod(t, w, nw) {
      for (const s of nw.strikes) if (!s.sub) { const p0 = s.after;
        s.after = x => { if (p0) p0(x); rings.push({ x: x.x, y: x.y, r: 6, maxR: x.r * 1.9, sp: 420, dmg: x.dmg * 0.4, hit: new Set(), color: '#c79bff', dead: false, sub: true }); };
      }
    },
    tick(t, w, dt) {
      if (t >= 2 && sigEvery(w, 'prT', dt, 4)) {
        let best = null; query(P.x, P.y, 480, e => { if (!best || e.hp > best.hp) best = e; });
        if (best) strikes.push({ x: best.x, y: best.y, t: 0.7, max: 0.7, r: 90 * P.area, dmg: sdmg(w, 40, 10, 90), color: '#e6d0ff', dead: false, sub: true });
      }
      if (t >= 3 && sigEvery(w, 'mlT', dt, 10)) for (let i = 0; i < 8; i++) { const a = i * TAU / 8, R = 130 * P.area, tt = 0.4 + i * 0.05;
        strikes.push({ x: P.x + Math.cos(a) * R, y: P.y + Math.sin(a) * R, t: tt, max: tt, r: 60 * P.area, dmg: sdmg(w, 30, 6, 60), color: '#c79bff', dead: false, sub: true,
          after: s => { if (zones.length < 150) zones.push(mkZone({ x: s.x, y: s.y, r: 40 * P.area, life: 2, tick: 0.4, dmg: sdmg(w, 6, 2, 14), kind: 'spike', color: '#c79bff', sub: true })); } }); }
    } },
  wren: { tiers: [
    ['Feather Flurry', 'Each wave scatters six feather darts outward.'],
    ['Echo Nest', 'Every 3 seconds her song echoes back from three foes nearby, rolling out small waves from them.'],
    ['Resonant Hush', 'Every 9 seconds a vast silent wave rolls out and holds every foe it reaches still for a moment.']],
    mod(t, w, nw) {
      if (!nw.rings.some(r => !r.sub) || bullets.length > 560) return;
      for (let i = 0; i < 6; i++) sub(fireAt(i * TAU / 6 + realT, 340, { r: 6, dmg: sdmg(w, 6, 2, 14), pierce: 2, life: 0.8, kind: 'petal', color: '#ffffff', knock: 30, spin: Math.random() * TAU }));
    },
    tick(t, w, dt) {
      if (t >= 2 && sigEvery(w, 'enT', dt, 3)) for (let i = 0; i < 3; i++) { const e = randEnemy(P.x, P.y, 380); if (!e) break;
        rings.push({ x: e.x, y: e.y, r: 6, maxR: 110 * P.area, sp: 300, dmg: sdmg(w, 10, 3, 22), hit: new Set(), color: '#bfe3ff', dead: false, sub: true }); }
      if (t >= 3 && sigEvery(w, 'rhT', dt, 9)) {
        const R = 420 * P.area; rings.push({ x: P.x, y: P.y, r: 10, maxR: R, sp: 700, dmg: sdmg(w, 25, 5, 55), hit: new Set(), color: '#e6f6ff', dead: false, sub: true });
        query(P.x, P.y, R, e => { e.root = 1.2; });
      }
    } },
  quinn: { tiers: [
    ['Gem Sprouts', 'Each crystal pillar shoots three shards as it rises.'],
    ['Hedge Row', 'Every 3 seconds a row of four crystal pillars rises in front of her.'],
    ['Diamond Bloom', 'Every 9 seconds a diamond flower blooms around her: six pillars that hold foes in place, then shatter together.']],
    mod(t, w, nw) {
      for (const z of nw.zones) if (z.kind === 'pillar' && !z.sub && bullets.length < 560)
        for (let i = 0; i < 3; i++) sub(fireAt(i * TAU / 3 + Math.random(), 360, { x: z.x, y: z.y, r: 5, dmg: sdmg(w, 5, 2, 12) * QUINN_SPROUT, bounce: 1, life: 0.6, kind: 'shard', color: '#9ff3ff', hue: 180 + i * 30, knock: 20 }));
    },
    tick(t, w, dt) {
      if (t >= 2 && sigEvery(w, 'hrT', dt, 3)) { const f = facing();
        for (let i = 0; i < 4; i++) spikePillar(P.x + Math.cos(f) * (60 + i * 55), P.y + Math.sin(f) * (60 + i * 55), w, { sub: true, dmg: sdmg(w, 7, 2, 16) * QUINN_ROW, shardMul: QUINN_ROW }); }
      if (t >= 3 && sigEvery(w, 'dbT', dt, 9)) {
        const a0 = realT; for (let i = 0; i < 6; i++) { const a = a0 + i * TAU / 6;
          spikePillar(P.x + Math.cos(a) * 85 * P.area, P.y + Math.sin(a) * 85 * P.area, w, { sub: true, snag: true, tick: 0.3, dmg: sdmg(w, 10, 3, 22) * QUINN_BLOOM }); }
      }
    } },
  pippa: { tiers: [
    ['Sticky Gum', 'Gumballs leave foes sticky and slowed for a second.'],
    ['Prize Capsule', 'Every 10th gumball is a big prize capsule that bursts into six gumballs.'],
    ['Jackpot Barrage', 'Every 9 seconds she hits the jackpot: for 2 seconds gumballs spray out in every direction.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'gum' && !b.sub) {
        if (t >= 2 && ++w.cg % 10 === 0) { b.r *= 2; b.dmg *= 2; b.cap = true; }
        b.onHit = (b, e) => { e.slow = Math.max(e.slow, 1);
          if (!b.cap || b.popd || bullets.length > 560) return; b.popd = true;
          for (let i = 0; i < 6; i++) sub(fireAt(i * TAU / 6, 380, { x: b.x, y: b.y, r: 6, dmg: b.dmg * 0.4, life: 0.7, kind: 'gum', color: '#ff9ad5', knock: 20, spin: Math.random() * 7 }), e); };
      }
    },
    tick(t, w, dt) {
      if (t < 3 || !sigTimed(w, 'jp', dt, 9, 2) || !sigEvery(w, 'jtT', dt, 0.08)) return;
      for (let i = 0; i < 3; i++) sub(fireAt(Math.random() * TAU, 440, { r: 7, dmg: sdmg(w, 6, 2, 12), life: 1, kind: 'gum', color: '#ff9ad5', knock: 30, spin: Math.random() * 7 }));
    } },
  nimbus: { tiers: [
    ['Sleepy Puffs', 'Every 2.5 seconds she yawns out three little clouds onto nearby foes.'],
    ['Dreamy Drizzle', 'Every 1.5 seconds foes inside her clouds doze off for a moment.'],
    ['Sweet Dreams Squall', 'Every 10 seconds a huge dream cloud bursts around her: nearby foes take a hit and fall asleep for 2 seconds.']],
    tick(t, w, dt) {
      if (sigEvery(w, 'spT', dt, 2.5)) for (let i = 0; i < 3; i++) { const [x, y] = enemyOrSpot(300);
        zones.push(mkZone({ x, y, r: 40 * P.area, life: 2, tick: 0.4, dmg: sdmg(w, 4, 1.5, 10), slow: true, kind: 'cloud', color: '#ffd6ec', sub: true })); }
      if (t >= 2 && sigEvery(w, 'ddT', dt, 1.5)) {
        let n = 0; for (const z of zones) if (z.kind === 'cloud' && z.src === 'cotton' && !z.dead && n++ < 30) query(z.x, z.y, z.r, e => { e.root = Math.max(e.root, 0.6); });
        if (w.evo && w.R) query(P.x, P.y, w.R, e => { e.root = Math.max(e.root, 0.6); });
      }
      if (t >= 3 && sigEvery(w, 'sdT', dt, 10)) {
        const R = 260 * P.area; query(P.x, P.y, R, e => { hit(e, sdmg(w, 30, 6, 60), P.x, P.y, 0); e.root = 2; });
        fx.push({ k: 'pulse', x: P.x, y: P.y, r: R, t: 0, max: 0.8, color: '#ffd6ec' });
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12; part(P.x, P.y, Math.cos(a) * 240, Math.sin(a) * 240, 0.8, 9, '#ffffff', 's'); }
      }
    } },
  sunny: { tiers: [
    ['Scoop Toss', 'Every 2.5 seconds she tosses an ice-cream scoop that splats on a foe and leaves a slowing puddle.'],
    ['Skate Trail', 'While she skates she leaves a sparkly trail that hurts foes.'],
    ['Sundae Supreme', 'Every 10 seconds a giant sundae drops on the crowd, then eight sprinkle bursts splash around it.']],
    tick(t, w, dt) {
      if (sigEvery(w, 'scT', dt, 2.5)) { const [x, y] = enemyOrSpot(360);
        strikes.push({ x, y, t: 0.5, max: 0.5, r: 60 * P.area, dmg: sdmg(w, 16, 4, 34), color: '#ffd6ec', dead: false, sub: true,
          after: s => { if (zones.length < 150) zones.push(mkZone({ x: s.x, y: s.y, r: 46 * P.area, life: 2, tick: 0.4, dmg: sdmg(w, 3, 1, 8), slow: true, kind: 'cloud', color: '#fff6e0', sub: true })); } }); }
      if (t >= 2 && P.moving && zones.length < 150 && sigEvery(w, 'skT', dt, 0.3))
        zones.push(mkZone({ x: P.x, y: P.y + 8, r: 26 * P.area, life: 1.5, tick: 0.4, dmg: sdmg(w, 4, 1.5, 10), kind: 'stardust', color: '#ffe27a', sub: true }));
      if (t >= 3 && sigEvery(w, 'suT', dt, 10)) {
        const e = randEnemy(P.x, P.y, 400) || nearest(P.x, P.y, 600), x = e ? e.x : P.x, y = e ? e.y : P.y - 100;
        strikes.push({ x, y, t: 0.9, max: 0.9, r: 130 * P.area, dmg: sdmg(w, 50, 10, 110), color: '#fff2a8', dead: false, sub: true,
          after: s => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8, tt = 0.2 + i * 0.04; strikes.push({ x: s.x + Math.cos(a) * s.r, y: s.y + Math.sin(a) * s.r, t: tt, max: tt, r: 40 * P.area, dmg: s.dmg * 0.3, color: pick(['#9ff3e0', '#ff9ad5', '#ffe27a']), dead: false, sub: true }); } } });
      }
    } },
  rivet: { tiers: [
    ['Sparks Fly', 'Every second each saw throws a spark at a nearby foe.'],
    ['Torque', 'Her saws fly and return 35% faster.'],
    ['Full Throttle', 'Every 9 seconds, for 3 seconds, her saws chain to 2 extra foes and return twice as fast.']],
    pre(t, w, dt) {
      const ft = t >= 3 && sigTimed(w, 'ft', dt, 9, 3);   // read by the saw (weapons3.js)
      w.sgSpd = t >= 2 ? 1.35 : 1; w.sgChain = ft ? 2 : 0; w.sgBack = ft ? 2 : 1;
      return () => {};
    },
    tick(t, w, dt) {
      if (!w.pts || !sigEvery(w, 'spT', dt, 1)) return;
      for (const [x, y] of w.pts.slice(0, 6)) { const e = nearest(x, y, 320); if (!e) continue;
        sub(fireAt(Math.atan2(e.y - y, e.x - x), 480, { x, y, r: 4, dmg: sdmg(w, 6, 2, 14), life: 0.8, kind: 'spark', color: '#ffb347', knock: 20 })); }
    } },
  kiki: { tiers: [
    ['Whistling Kettle', 'Every burst of steam whistles out three hot tea drops that seek foes.'],
    ['Steeping Puddle', 'Every 3 seconds she pours hot tea at her feet, leaving a puddle that hurts and slows.'],
    ['Tea Time Tempest', 'Every 10 seconds her teapot boils over: three scalding rings roll out and she sips tea to heal 5 health.']],
    mod(t, w, nw) {
      if (!(nw.zones.some(z => !z.sub) || nw.rings.some(r => !r.sub)) || bullets.length > 560) return;
      for (let i = 0; i < 3; i++) sub(fireAt(Math.random() * TAU, 260, { r: 5, dmg: sdmg(w, 6, 2, 14), life: 1.6, homing: 5, kind: 'spark', color: '#e0b080', knock: 20 }));
    },
    tick(t, w, dt) {
      if (t >= 2 && sigEvery(w, 'puT', dt, 3)) zones.push(mkZone({ x: P.x, y: P.y + 6, r: 50 * P.area, life: 2.5, tick: 0.4, dmg: sdmg(w, 5, 2, 12), slow: true, kind: 'cloud', color: '#d8a878', sub: true }));
      if (t >= 3 && sigEvery(w, 'ttT', dt, 10)) {
        for (let i = 0; i < 3; i++) rings.push({ x: P.x, y: P.y, r: 10 - i * 60, maxR: 300 * P.area, sp: 480, dmg: sdmg(w, 24, 5, 50), hit: new Set(), color: '#ffffff', dead: false, sub: true });
        heal(5); for (let i = 0; i < 8; i++) part(P.x + rand(-10, 10), P.y - 20, rand(-40, 40), rand(-120, -60), 0.9, 8, '#e6e6f0', 's');
      }
    } },
  bo: { tiers: [
    ['One-Two', 'Every punch is followed by a quick second jab.'],
    ['Spring Back', 'Punches spring back to her like boomerangs, hitting again on the way.'],
    ['Pop Goes the Champion', 'Every 5th punch she pops up on her spring and slams everything around her.']],
    mod(t, w, nw) {
      const ps = nw.bullets.filter(b => b.kind === 'punch' && !b.sub); if (!ps.length) return;
      for (const b of ps) {
        if (t >= 2) { b.boomer = true; b.life *= 1.6; b.life0 = b.life; }
        sub(fireAt(Math.atan2(b.vy, b.vx) + 0.18, 520, { r: b.r * 0.75, dmg: b.dmg * 0.6, life: 0.45, pierce: b.pierce, knock: b.knock * 0.6, kind: 'punch', color: '#ffcf4a' }));
      }
      if (t >= 3 && ++w.sv % 5 === 0) {
        const R = 170 * P.area; query(P.x, P.y, R, e => hit(e, sdmg(w, 50, 10, 100), P.x, P.y, 420));
        rings.push({ x: P.x, y: P.y, r: 10, maxR: R * 1.3, sp: 700, dmg: 0, hit: new Set(), color: '#ffe27a', dead: false, sub: true });
        fx.push({ k: 'pulse', x: P.x, y: P.y, r: R, t: 0, max: 0.5, color: '#ffe27a' }); shake = Math.max(shake, 5);
      }
    } },
  shiori: { tiers: [
    ['Sealing Ink', 'Foes a seal hits are bound and slowed for 1.5 seconds.'],
    ['Brush Stroke', 'Every 3 seconds she paints a long ink stroke ahead that hurts everything along it.'],
    ['Ten Thousand Strokes', 'Every 9 seconds sixteen seals swirl out around her and hunt down foes.']],
    mod(t, w, nw) { for (const b of nw.bullets) if (b.kind === 'talisman' && !b.sub) b.onHit = (b, e) => { e.slow = Math.max(e.slow, 1.5); }; },
    tick(t, w, dt) {
      if (t >= 2 && sigEvery(w, 'bsT', dt, 3)) beams.push({ x: P.x, y: P.y, a: aimAt(P.x, P.y, 500), len: 300 * P.area, w: 16, life: 0.45, max: 0.45, tick: 9, tt: 0, dmg: sdmg(w, 18, 5, 40), color: '#2a2a3a', kind: 'laser', sub: true });
      if (t >= 3 && sigEvery(w, 'tsT', dt, 9)) for (let i = 0; i < 16; i++)
        sub(fireAt(i * TAU / 16, 260, { r: 8, dmg: sdmg(w, 8, 3, 18), life: 2.2, homing: 4, kind: 'talisman', color: '#fff4e0', ex: 40, exd: sdmg(w, 8, 2, 18), knock: 30, spin: Math.random() * TAU }));
    } },
  akari: { tiers: [
    ['Firefly Swarm', 'Every 1.5 seconds three fireflies drift out and home in on foes.'],
    ['Festival Drums', 'Every 3 seconds her glow beats like a drum, pushing foes back and hurting them.'],
    ['Lantern Parade', 'Every 10 seconds six lanterns circle her for 5 seconds, burning foes they pass and healing her.']],
    tick(t, w, dt) {
      if (sigEvery(w, 'ffT', dt, 1.5)) for (let i = 0; i < 3; i++) sub(fireAt(Math.random() * TAU, 200, { r: 5, dmg: sdmg(w, 6, 2, 14), life: 2.2, homing: 5, kind: 'foxfire', color: '#fff2a0', knock: 20 }));
      if (t >= 2 && sigEvery(w, 'fdT', dt, 3)) { const R = (w.R || 75) * 1.3;
        query(P.x, P.y, R, e => hit(e, sdmg(w, 12, 3, 26), P.x, P.y, 300)); fx.push({ k: 'pulse', x: P.x, y: P.y, r: R, t: 0, max: 0.4, color: '#ffd27a' }); }
      w.lpp = null;
      if (t >= 3 && sigTimed(w, 'lp', dt, 10, 5)) {
        if (w.lp > 4.95) heal(6);
        w.lpa = (w.lpa || 0) + dt * 2.2; w.lpp = [];
        for (let i = 0; i < 6; i++) { const a = w.lpa + i * TAU / 6, x = P.x + Math.cos(a) * 110 * P.area, y = P.y + Math.sin(a) * 110 * P.area; w.lpp.push([x, y]);
          query(x, y, 18 * P.area, e => { if ((e.ht.lp || 0) > T) return; e.ht.lp = T + 0.35; hit(e, sdmg(w, 12, 3, 26), P.x, P.y, 60); }); }
      }
    },
    drawTop(t, w) { if (w.lpp) for (const [x, y] of w.lpp) { glowAt(ctx, x, y, 22, '#ffd27a', 0.7); ctx.fillStyle = '#ff7a4a'; ctx.beginPath(); ctx.ellipse(x, y, 7, 9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x - 4, y - 10, 8, 2.5); ctx.fillRect(x - 4, y + 7.5, 8, 2.5); ctx.fillStyle = '#ffe27a'; ctx.fillRect(x - 1.2, y - 3, 2.4, 6); } } },
  kagura: { tiers: [
    ['Twin Moons', 'Each slash also sends a smaller crescent behind her.'],
    ['Fan Dance', 'Every 3 seconds she sweeps her silver fan: five small crescents fan out ahead.'],
    ['Moonrise Cut', 'Every 9 seconds a giant moonlit blade sweeps a full circle around her.']],
    mod(t, w, nw) {
      for (const b of nw.bullets) if (b.kind === 'crescent' && !b.sub)
        sub(fireAt(Math.atan2(b.vy, b.vx) + Math.PI, 400, { x: b.x, y: b.y, r: b.r * 0.7, dmg: b.dmg * 0.6, life: 0.7, pierce: 99, kind: 'crescent', color: '#e6d0ff', knock: 60 }));
    },
    tick(t, w, dt) {
      if (t >= 2 && sigEvery(w, 'fdT', dt, 3)) { const f = facing();
        for (let i = 0; i < 5; i++) sub(fireAt(f + (i - 2) * 0.3, 420, { r: 14 * P.area, dmg: sdmg(w, 10, 3, 24), life: 0.7, pierce: 99, kind: 'crescent', color: '#fff2c8', knock: 60 })); }
      if (t >= 3 && sigEvery(w, 'mrT', dt, 9))
        beams.push({ x: P.x, y: P.y, a: facing(), len: 220 * P.area, w: 26, life: 1.1, max: 1.1, tick: 0.12, tt: 0, dmg: sdmg(w, 16, 4, 36), color: '#fff2c8', spin: 6, follow: true, kind: 'laser', sub: true });
    } },
});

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
      const undo = S.pre ? S.pre(t, w, dt) : null;
      try { up.call(this, w, dt); } finally { if (undo) undo(); }
      if (S.mod) S.mod(t, w, { bullets: bullets.slice(n.b), zones: zones.slice(n.z), strikes: strikes.slice(n.s), rings: rings.slice(n.r), beams: beams.slice(n.m), fx: fx.slice(n.f) });
      if (S.tick) S.tick(t, w, dt);
    };
    if (S.drawTop) d.drawTop = function (w) { if (top) top.call(this, w); const t = sigTier(w); if (t && P.ch.id === d.sigOwner) S.drawTop(t, w); };
  }
}
function sigStart() {
  if (typeof g2Install === 'function') g2Install();   // Build 15 girls' bonus hooks (girls2.js), installed once
  const st = girlInfo(P.ch.id).stars; P.stars = st; P.sigT = sigTierFor(st); P.sigKill = null;
  const S = SIG[P.ch.id]; if (S && S.start && P.sigT) S.start(P.sigT);
}
sigWrap();
