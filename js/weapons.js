// The twelve weapons. Each has a base form (levels 1-5) and an evolution unlocked by
// reaching level 5 while holding its charm (pas). update() runs every frame; draw()/drawTop()
// paint anything that is not an ordinary projectile.
const WEAPONS = {};
function defW(id, o) { o.id = id; WEAPONS[id] = o; }
// Build 14: the evolved orbital weapons (Rainbow Cyclone, Grinder Galaxy, and Spring Tempest through its ribbons) destroy
// enemy shots they touch. Each orb clears at most one shot every half second; big splitting orbs and mines are immune.
// Build 15: the Streamer (ribbons) and Buzzsaw (saw) gear sets let the BASE weapon pop shots too, before evolution:
// 2 pieces = each orb pops one shot every 0.5 s within 1.5x its size; 4 pieces = every 0.3 s within 2x. An evolved
// weapon wearing the full set pops every 0.25 s. Only shots heading your way are popped, so none is wasted on shots
// flying off. Measured (tests/build15-popping.js, level 3 ribbons in a lantern swarm): about 30% fewer flames reach
// you with 2 pieces, about 50% fewer with 4. orbPop() gives the cooldown for a weapon (0 = no popping).
const ORB_CLEAR_CD = 0.5;
const ORB_POP = { set2: 0.5, set4: 0.3, evo4: 0.25, reach2: 1.5, reach4: 2.0 };
function orbPop(id, evo) { const t = typeof gsTier === 'function' ? gsTier(id) : 0;
  return evo ? (t >= 2 ? ORB_POP.evo4 : ORB_CLEAR_CD) : t >= 2 ? ORB_POP.set4 : t >= 1 ? ORB_POP.set2 : 0; }
const orbReach = id => { const t = typeof gsTier === 'function' ? gsTier(id) : 0; return t >= 2 ? ORB_POP.reach4 : t >= 1 ? ORB_POP.reach2 : 1; };
const shotImmune = b => !!b.drag || b.split !== undefined;   // mines slow to a stop (drag); big orbs split later (split)
function orbClear(w, i, x, y, r, cdSec = ORB_CLEAR_CD) {
  const cd = w.clr || (w.clr = []); if ((cd[i] || 0) > T) return false;
  for (const b of ebullets) {
    if (b.dead || shotImmune(b) || (b.x - x) ** 2 + (b.y - y) ** 2 >= (r + b.r) ** 2) continue;
    if (b.vx * (P.x - b.x) + b.vy * (P.y - b.y) < 0) continue;   // Build 15: only shots coming your way use up the orb's pop
    b.dead = true; cd[i] = T + cdSec; RUN.cleared = (RUN.cleared || 0) + 1;
    for (let k = 0; k < 4; k++) { const a = Math.random() * TAU; part(b.x, b.y, Math.cos(a) * 90, Math.sin(a) * 90, 0.35, 3, b.color, 'star'); }
    return true;
  }
  return false;
}
const cdv = b => b * P.cdMul * (P.trans > 0 ? 0.5 : 1);   // transformed: double attack speed
const facing = () => Math.atan2(P.fy, P.fx);
function aimAt(x, y, R) { const e = nearest(x, y, R); return e ? Math.atan2(e.y - y, e.x - x) : facing(); }
function enemyOrSpot(R) {
  const e = randEnemy(P.x, P.y, R) || nearest(P.x, P.y, R);
  return e ? [e.x, e.y] : [P.x + rand(-R, R) * 0.45, P.y + rand(-R, R) * 0.45];
}
function viewHalf() { return [W / Z / 2, H / Z / 2]; }

defW('arrows', {
  name: 'Starlight Arrows', g: '★', color: '#ffe27a', pas: 'moon',
  desc: 'Fires starlight arrows at the nearest foe.', up: 'More damage; an extra arrow at levels 3 and 5; pierces at 4.',
  evo: 'Cosmic Supernova', evoDesc: 'A sweeping beam of pure starlight, and arrows that burst into novas.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd <= 0) {
      w.cd = cdv(E ? 0.55 : 0.9 - 0.05 * L);
      const n = (E ? 3 : 1 + Math.floor((L - 1) / 2)) + P.extra, a0 = aimAt(P.x, P.y, 650);
      for (let i = 0; i < n; i++) fireAt(a0 + (i - (n - 1) / 2) * 0.13, E ? 640 : 560, {
        r: E ? 8 : 6, dmg: E ? 26 : 9 + 4 * L, pierce: E ? 2 : (L >= 4 ? 2 : 1), life: 1.2, kind: 'arrow',
        color: E ? '#bfe3ff' : '#fff3b0', ex: E ? 44 * P.area : 0, exd: 16, knock: 60 });
      Snd.play('shoot');
    }
    if (E) {
      w.bcd = (w.bcd ?? 0.5) - dt;
      if (w.bcd <= 0) {
        w.bcd = cdv(2.6);
        beams.push({ x: P.x, y: P.y, a: aimAt(P.x, P.y, 900), len: 1100, w: 40 * P.area, life: 0.9, max: 0.9, tick: 0.1, tt: 0,
          dmg: 20, color: '#9fd4ff', spin: pick([-1, 1]) * 1.4, follow: true, kind: 'nova' });
        shake = Math.max(shake, 3); Snd.play('beam');
      }
    }
  }
});

// superseded by js/weapons3.js (Build 17)
defW('vines', {
  name: 'Thorn Vines', g: '❦', color: '#7be08a', pas: 'rose',
  desc: 'Thorny vines burst up under foes and hold them in place.', up: 'More damage, bigger patches, more vines.',
  evo: 'World-Tree Bloom', evoDesc: 'A blooming briar circle guards you and heals you every time it strikes.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd <= 0) {
      w.cd = cdv(E ? 1.4 : 2.1 - 0.15 * L);
      const n = 1 + Math.floor(L / 2) + P.extra + (E ? 2 : 0);
      for (let i = 0; i < n; i++) {
        const [x, y] = enemyOrSpot(380);
        zones.push(mkZone({ x, y, r: (E ? 64 : 44) * P.area * (1 + 0.08 * L), life: 1.8, tick: 0.35, dmg: E ? 16 : 5 + 2.5 * L, root: true, kind: 'vine', color: '#7be08a' }));
      }
    }
    if (E) {
      w.spin = (w.spin || 0) + dt * 0.6;
      w.at = (w.at || 0) - dt;
      if (w.at <= 0) {
        w.at = 0.3; let n = 0;
        query(P.x, P.y, 160 * P.area, e => { n++; hit(e, 14, P.x, P.y, 40); e.root = 0.4; });
        if (n) heal(Math.min(n, 4) * 0.35);
      }
    }
  },
  draw(w) { if (w.evo) drawBriar(P.x, P.y, 160 * P.area, w.spin || 0); }
});

defW('grimoire', {
  name: 'Curse Grimoire', g: '✠', color: '#b46bff', pas: 'tiara',
  desc: 'Her floating book drops curse circles that hurt and slow foes.', up: 'More damage, wider circles, extra circles at 3 and 5.',
  evo: 'Midnight Requiem', evoDesc: 'Summons an eclipse that curses every foe on the screen at once.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd <= 0) {
      w.cd = cdv(E ? 1.6 : 2.4 - 0.15 * L);
      const n = 1 + Math.floor((L - 1) / 2) + P.extra + (E ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const [x, y] = enemyOrSpot(420);
        zones.push(mkZone({ x, y, r: (E ? 90 : 62) * P.area * (1 + 0.06 * L), life: 2.6, tick: 0.45, dmg: E ? 22 : 7 + 3 * L, kind: 'curse', color: '#b46bff' }));
      }
      Snd.play('curse');
    }
    if (E) {
      w.ecd = (w.ecd ?? 2) - dt;
      if (w.ecd <= 0 && !(w.ecl > 0)) { w.ecl = 2.4; w.ecd = cdv(7); flash = Math.max(flash, 0.25); Snd.play('eclipse'); }
      if (w.ecl > 0) {
        w.ecl -= dt; eclipse = Math.max(eclipse, Math.min(1, w.ecl * 2));
        w.et = (w.et || 0) - dt;
        if (w.et <= 0) {
          w.et = 0.25; const [vw, vh] = viewHalf();
          for (const e of enemies) if (!e.dead && Math.abs(e.x - P.x) < vw + 40 && Math.abs(e.y - P.y) < vh + 40) {
            hit(e, 18, P.x, P.y, 0);
            if (Math.random() < 0.12) part(e.x, e.y - 10, 0, -40, 0.7, 5, '#d9a6ff', 'rune');
          }
        }
      }
    }
  },
  drawTop(w) { drawBook(P.x - 26 * P.dir, P.y - 42 + Math.sin(realT * 3) * 4, w.evo); }
});

defW('drones', {
  name: 'Gear Drones', g: '⚙', color: '#7ff0e0', pas: 'mirror',
  desc: 'Hovering gear drones circle her and fire bolts.', up: 'More damage, faster fire, an extra drone at 2 and 4.',
  evo: 'Clockwork Constellation', evoDesc: 'A constellation of drones joined by light, firing piercing lasers.',
  update(w, dt) {
    const L = w.lvl, E = w.evo, n = (E ? 5 : 1 + Math.floor(L / 2)) + P.extra + gsExtra('drones'), R = E ? 100 : 62;   // Tinker's Toolkit adds drones
    w.ang = (w.ang || 0) + dt * (E ? 1.2 : 2);
    w.ds = w.ds || [];
    while (w.ds.length < n) w.ds.push({ cd: Math.random(), x: P.x, y: P.y });
    w.ds.length = n;
    w.ds.forEach((d, i) => {
      const a = w.ang + i * TAU / n;
      d.x = P.x + Math.cos(a) * R; d.y = P.y + Math.sin(a) * R * 0.8 - 10;
      d.cd -= dt;
      if (d.cd > 0) return;
      const e = nearest(d.x, d.y, E ? 560 : 460);
      if (!e) { d.cd = 0.2; return; }
      d.cd = cdv(E ? 0.5 : 1.05 - 0.08 * L) * gsCd('drones');
      const ang = Math.atan2(e.y - d.y, e.x - d.x);
      if (E) beams.push({ x: d.x, y: d.y, a: ang, len: 560, w: 7, life: 0.16, max: 0.16, tick: 9, tt: 0, dmg: 20, color: '#7ff0e0', kind: 'laser' });
      else fireAt(ang, 480, { x: d.x, y: d.y, r: 4, dmg: 6 + 2.5 * L, life: 1.1, kind: 'bolt', color: '#7ff0e0', knock: 30 });
    });
  },
  drawTop(w) {
    if (!w.ds) return;
    if (w.evo) {
      ctx.strokeStyle = 'rgba(160,255,240,.55)'; ctx.lineWidth = 1.5; ctx.beginPath();
      w.ds.forEach((d, i) => { const o = w.ds[(i + 2) % w.ds.length]; ctx.moveTo(d.x, d.y); ctx.lineTo(o.x, o.y); });
      ctx.stroke();
    }
    for (const d of w.ds) drawGear(d.x, d.y, w.evo ? 9 : 7, realT * 4, w.evo);
  }
});

// Build 18: Momo's hammer Stuns on every third swing. Earthshaker 2-piece: before each swing the foes in front of her
// (up to 1.6 times the swing's reach) are pulled together toward the point the hammer lands.
const HAMMER_STUN = 3, EARTH_PULL = 1.6;
function earthPull(a, R) {
  const cx = P.x + Math.cos(a) * R * 0.6, cy = P.y + Math.sin(a) * R * 0.6;
  query(P.x, P.y, R * EARTH_PULL, (e, dx, dy) => { if (e.boss || e.heavy) return; let da = Math.atan2(dy, dx) - a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > 1.25) return;
    e.x += (cx - e.x) * 0.5; e.y += (cy - e.y) * 0.5; });
}
defW('hammer', {
  name: 'Magic Hammer', g: '✪', color: '#ffb347', pas: 'blossom',
  desc: 'A huge hammer swing in front of her that knocks foes flying; every third swing Stuns.', up: 'More damage, bigger swings, swings faster.',
  evo: 'Star Hammer', evoDesc: 'A star-shaped hammer whose every slam sends a shockwave across the field.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd > 0) return;
    w.cd = cdv(E ? 1.1 : 1.45 - 0.08 * L);
    const R = (E ? 120 : 84) * P.area * (1 + 0.08 * L), dmg = E ? 44 : 16 + 6 * L, base = facing(), n = 1 + P.extra;
    const stun = (w.hs = (w.hs || 0) + 1) % HAMMER_STUN === 0;   // Build 18: every third swing Stuns
    for (let i = 0; i < n; i++) {
      const a = base + i * TAU / n;
      if (gsTier('hammer') >= 1) earthPull(a, R);
      query(P.x, P.y, R, (e, dx, dy) => {
        let da = Math.atan2(dy, dx) - a; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < 1.25) { hit(e, dmg, P.x, P.y, E ? 380 : 280); if (stun) addStatus(e, 'stun', {}); }
      });
      fx.push({ k: 'swing', x: P.x, y: P.y, a, r: R, t: 0, max: 0.22, color: E ? '#ffe27a' : '#ffb347', star: E });
    }
    if (E) {
      rings.push({ x: P.x + Math.cos(base) * R * 0.6, y: P.y + Math.sin(base) * R * 0.6, r: 10, maxR: 300 * P.area, sp: 750, dmg: 30, hit: new Set(), color: '#ffe27a', dead: false });
      for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; part(P.x + Math.cos(base) * R * 0.7, P.y + Math.sin(base) * R * 0.7, Math.cos(a) * 260, Math.sin(a) * 260, 0.6, 7, '#ffe27a', 'star'); }
      shake = Math.max(shake, 4);
    }
    Snd.play('smash');
  }
});

defW('ribbons', {
  name: 'Orbital Ribbons', g: '∞', color: '#ff8fc8', pas: 'clover',
  desc: 'Silky ribbons spin around you, striking anything they touch.', up: 'More damage, faster spin, an extra ribbon at 3 and 5.',
  evo: 'Rainbow Cyclone', evoDesc: 'Two counter-spinning rings of rainbow ribbons whirl around you and knock enemy shots out of the air (not mines or big orbs).',
  update(w, dt) {
    const L = w.lvl, E = w.evo, n = (E ? 6 : 2 + Math.floor((L - 1) / 2)) + P.extra;
    w.ang = (w.ang || 0) + dt * (E ? 3.4 : 2.4 + 0.2 * L);
    w.pts = [];
    const radii = E ? [86, 150] : [82];
    radii.forEach((R0, ri) => {
      const R = R0 * P.area;
      for (let i = 0; i < n; i++) {
        const a = (ri ? -w.ang * 0.8 : w.ang) + i * TAU / n, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R;
        w.pts.push({ x, y, a, R, i, ri });
        const pc = orbPop('ribbons', E); if (pc) orbClear(w, ri * n + i, x, y, 14 * P.area * 1.3 * orbReach('ribbons'), pc);
        query(x, y, 14 * P.area * (E ? 1.3 : 1), e => {
          if ((e.ht.rb || 0) > T) return;
          e.ht.rb = T + 0.4; hit(e, E ? 18 : 6 + 2.5 * L, P.x, P.y, 90);
        });
      }
    });
  },
  drawTop(w) { if (w.pts) for (const p of w.pts) drawRibbon(p.x, p.y, P.x, P.y, p.R, p.a, w.evo, p.i, p.ri); }
});

defW('shards', {
  name: 'Prismatic Shards', g: '◆', color: '#9ff3ff', pas: 'mirror',
  desc: 'Rainbow crystals that bounce from foe to foe.', up: 'More damage and more bounces; an extra shard at 3 and 5.',
  evo: 'Kaleidoscope Storm', evoDesc: 'A ring of prism shards ricochets wildly across the whole field.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd > 0) return;
    w.cd = cdv(E ? 1.0 : 1.5 - 0.1 * L);
    if (E) {
      const n = 8 + P.extra * 2;
      for (let i = 0; i < n; i++) fireAt(i * TAU / n + realT, 520, { r: 7, dmg: 20, bounce: 8, life: 1.4, kind: 'shard', color: '#9ff3ff', hue: i * 360 / n, knock: 40 });
    } else {
      const n = 1 + Math.floor((L - 1) / 2) + P.extra, a0 = aimAt(P.x, P.y, 600);
      for (let i = 0; i < n; i++) fireAt(a0 + (i - (n - 1) / 2) * 0.25, 500, { r: 6, dmg: 7 + 3 * L, bounce: 2 + L, life: 1.2, kind: 'shard', color: '#9ff3ff', hue: Math.random() * 360, knock: 30 });
    }
    Snd.play('shard');
  }
});

defW('heart', {
  name: 'Heart Wand', g: '♥', color: '#ff6fae', pas: 'tiara',
  desc: 'Fires a big heart that pierces through every foe in its path.', up: 'More damage, bigger hearts; an extra heart at 3 and 5.',
  evo: 'Lovestruck Comet', evoDesc: 'A giant heart comet that leaves a trail of bursting hearts.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd > 0) return;
    w.cd = cdv(E ? 1.2 : 1.6 - 0.1 * L);
    const n = (E ? 2 : 1 + Math.floor((L - 1) / 2)) + P.extra, a0 = facing();
    for (let i = 0; i < n; i++) fireAt(a0 + (i - (n - 1) / 2) * 0.35, E ? 400 : 330, {
      r: (E ? 30 : 12 * (1 + 0.1 * L)) * P.area, dmg: E ? 42 : 12 + 4 * L, pierce: 999, life: E ? 1.8 : 1.5, kind: 'heart', color: '#ff6fae', knock: 150,
      trail: E ? 0.07 : 0, onTrail: b => explode(b.x + rand(-14, 14), b.y + rand(-14, 14), 34 * P.area, 14, '#ff9ac8', 30) });
    Snd.play('heart');
  }
});

defW('bubbles', {
  name: 'Bubble Barrier', g: '○', color: '#9fd8ff', pas: 'rose',
  desc: 'Bubbles drift out around you and pop on foes in a splash that Soaks them.', up: 'Bigger splashes, more damage, more bubbles.',
  evo: 'Pearl Tide Dome', evoDesc: 'A shimmering pearl dome shoves foes away, Soaks them and softens every hit you take.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd <= 0) {
      w.cd = cdv(1.9 - 0.12 * L);
      const n = 2 + Math.floor(L / 2) + P.extra + (E ? 2 : 0), pr = (E ? 80 : 46) * P.area * (1 + 0.06 * L), pd = E ? 30 : 10 + 4 * L;
      for (let i = 0; i < n; i++) fireAt(Math.random() * TAU, rand(70, 120), {
        r: E ? 18 : 13, dmg: 0, life: 4, kind: 'bubble', color: '#bfe6ff', knock: 0, popOnHit: true, wob: Math.random() * TAU,
        pop: b => { explode(b.x, b.y, pr, pd, '#bfe6ff', 120, e => addStatus(e, 'soaked', {})); } });   // Build 18: splashes Soak
    }
    if (E) {
      w.at = (w.at || 0) - dt;
      if (w.at <= 0) { w.at = 0.25; query(P.x, P.y, 125 * P.area, e => { hit(e, 12, P.x, P.y, e.boss ? 0 : 340); addStatus(e, 'soaked', {}); }); }
    }
  },
  draw(w) { if (w.evo) drawDome(P.x, P.y, 125 * P.area); }
});

defW('sakura', {
  name: 'Sakura Storm', g: '✿', color: '#ffc0dd', pas: 'blossom',
  desc: 'Petals swirl outward in a spiral, slicing through foes.', up: 'More damage and more petals each burst.',
  evo: 'Thousand-Petal Blizzard', evoDesc: 'An endless blizzard of blossoms that fills the screen.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd > 0) return;
    w.spin = (w.spin || 0) + (E ? 0.55 : 1.1);
    w.cd = cdv(E ? 0.07 : 0.6);
    const n = E ? 3 + Math.ceil(P.extra / 2) : 2 + Math.floor(L / 2) + P.extra;
    for (let i = 0; i < n; i++) fireAt(w.spin + i * TAU / n, E ? 240 : 200, {
      r: (E ? 8 : 6) * P.area, dmg: E ? 9 : 4 + 2 * L, pierce: E ? 4 : 2, life: E ? 2.2 : 1.6, kind: 'petal', color: '#ffc0dd', curl: E ? 1.3 : 1.6, knock: 20, spin: Math.random() * TAU });
  }
});

// superseded by js/weapons3.js (Build 17)
defW('comets', {
  name: 'Wishing Comets', g: '✦', color: '#ffd27a', pas: 'moon',
  desc: 'Wishing stars fall from the sky and burst on foes.', up: 'Bigger, stronger bursts; more comets.',
  evo: 'Meteor Shower', evoDesc: 'A ceaseless rain of meteors pounds the whole field.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.cd -= dt;
    if (w.cd > 0) return;
    w.cd = cdv(E ? 0.17 : 2.3 - 0.15 * L);
    const n = E ? 1 : 1 + Math.floor(L / 2) + P.extra, [vw, vh] = viewHalf();
    for (let i = 0; i < n; i++) {
      const e = randEnemy(P.x, P.y, Math.max(vw, vh));
      const x = e ? e.x + rand(-20, 20) : P.x + rand(-vw, vw) * 0.8, y = e ? e.y + rand(-20, 20) : P.y + rand(-vh, vh) * 0.8, t = E ? 0.45 : 0.7;
      strikes.push({ x, y, t, max: t, r: (E ? 84 : 58) * P.area * (1 + 0.06 * L), dmg: E ? 46 : 22 + 7 * L, color: E ? '#ff9f5a' : '#ffd27a', dead: false });
    }
  }
});

// superseded by js/weapons3.js (Build 17)
defW('bell', {
  name: 'Star Bell', g: '♪', color: '#fff0a0', pas: 'clover',
  desc: 'A chiming aura that hurts every foe close to you.', up: 'Wider aura and more damage.',
  evo: 'Miracle Chorus', evoDesc: 'A vast choir of light that pulses twice as fast and heals you.',
  update(w, dt) {
    const L = w.lvl, E = w.evo;
    w.R = (E ? 175 : 58 * (1 + 0.1 * L)) * P.area;
    w.cd -= dt;
    if (w.cd > 0) return;
    w.cd = cdv(E ? 0.5 : 1.0);
    query(P.x, P.y, w.R, e => hit(e, E ? 16 : 5 + 2.5 * L, P.x, P.y, E ? 120 : 70));
    fx.push({ k: 'pulse', x: P.x, y: P.y, r: w.R, t: 0, max: 0.4, color: E ? '#ffe9a0' : '#fff6c0' });
    if (E) {
      heal(0.9);
      for (let i = 0; i < 3; i++) part(P.x + rand(-w.R, w.R) * 0.7, P.y + rand(-w.R, w.R) * 0.7, rand(-20, 20), -50, 1, 7, pick(['#ffe27a', '#ff9ac8', '#9fd4ff']), 'note');
    }
    Snd.play('bell');
  },
  draw(w) {
    if (!w.R) return;
    glowAt(ctx, P.x, P.y, w.R * 1.1, w.evo ? '#ffe27a' : '#fff0a0', w.evo ? 0.28 : 0.18);
    ctx.strokeStyle = w.evo ? 'rgba(255,230,140,.55)' : 'rgba(255,245,190,.35)'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]); ctx.lineDashOffset = -realT * 20; ctx.beginPath(); ctx.arc(P.x, P.y, w.R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
});

const WEAPON_IDS = Object.keys(WEAPONS);
