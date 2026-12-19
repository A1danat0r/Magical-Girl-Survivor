// Build 18: status effects. Fifteen statuses (and Saffron's Glazed, a sixteenth), each owned by one weapon: only that
// weapon's own attacks, gear set and star upgrades may apply it (they all run while curSrc is that weapon, or a fusion
// holding it). Charms and other weapons never do: addStatus() refuses and counts the refusal in P.stRefused.
// Every status shows a small badge over the foe in its owner's colour, with a stack count where it stacks.
// Control statuses (Chill freeze, Sleep, Charm, Stun, Stopped, Scalded, Sealed, Slippery) leave the foe immune to that
// status for 3 s when they end, so nothing is locked down for good. Snag keeps its own Build 17 rules (snag() in game.js).
// Loaded after game.js: it wraps hit, kill and updateEnemies, which game.js declares.
const STATUS = {
  burn:     { owner: 'foxfire',  name: 'Burn' },
  hex:      { owner: 'grimoire', name: 'Hex' },
  bleed:    { owner: 'sakura',   name: 'Bleed' },
  shock:    { owner: 'drones',   name: 'Shock' },
  cracked:  { owner: 'geode',    name: 'Cracked' },
  soaked:   { owner: 'bubbles',  name: 'Soaked' },
  chill:    { owner: 'bell',     name: 'Chill', control: true },
  sleep:    { owner: 'cotton',   name: 'Sleep', control: true },
  charm:    { owner: 'heart',    name: 'Charm', control: true },
  stun:     { owner: 'hammer',   name: 'Stun', control: true },
  snag:     { owner: 'vines',    name: 'Snag', control: true },
  stopped:  { owner: 'watch',    name: 'Stopped', control: true },
  scalded:  { owner: 'steam',    name: 'Scalded', control: true },
  sealed:   { owner: 'talisman', name: 'Sealed', control: true },
  slippery: { owner: 'sprinkle', name: 'Slippery', control: true },
  glazed:   { owner: 'honey',    name: 'Glazed' },
};
// The numbers, in one place. dur in seconds.
const ST = {
  immune: 3,
  burn: { k: 0.15, dur: 3, max: 5, blazeAt: 5, blazeR: 60, blazeN: 2, blazeCd: 1.5, tick: 0.25 },
  hex: { dur: 4, max: 5, jumpR: 90, jumps: 2, gen: 6, tick: 0.25 },
  bleed: { per: 100, max: 3, dur: 4 },
  shock: { dur: 3, share: 0.3, r: 80 },
  cracked: { dur: 4 },
  soaked: { dur: 4 },
  chill: { per: 0.08, max: 5, dur: 3, freeze: 1, shatter: 1.5, bossCap: 0.2 },
  sleep: { dur: 3, elite: 0.5, need: 1.5, near: 150, nearMul: 1.2, decay: 1 },
  charm: { dur: 4, max: 5, hits: 3 },
  stun: { dur: 0.6, boss: 0.2 },
  stopped: { dur: 0.5, boss: 0.3 },
  scalded: { dur: 1, elite: 0.3 },
  sealed: { dur: 2, bossDelay: 0.5 },
  slippery: { dur: 1, bump: 140 },
  glazed: { need: 5, dur: 2, honeyDur: 4 },
};
const ST_ORDER = Object.keys(STATUS);
// Does the attack being processed now (curSrc) belong to the status owner's kit? A fusion counts for both its parts.
function stSrcOK(owner) {
  const s = curSrc; if (!s) return true;
  if (s === owner) return true;
  if (s.startsWith('fusion_')) { const f = FUSIONS.find(x => 'fusion_' + x.id === s); return !!f && (f.a === owner || f.b === owner); }
  return false;
}
const stHas = (e, id) => !!(e.st && e.st[id]);
const stTough = e => e.boss ? 'boss' : e.elite ? 'elite' : 'normal';
// Apply a status. o: per status (see below). Returns true if it took.
function addStatus(e, id, o = {}) {
  const S = STATUS[id]; if (!S || !e || e.dead || e.fan && id !== 'charm') return false;
  if (!stSrcOK(S.owner)) { P.stRefused = (P.stRefused || 0) + 1; return false; }
  if (e.stImm && e.stImm[id] > 0) return false;
  const st = e.st || (e.st = {}), tough = stTough(e), dotMul = P.g3dot || 1;
  switch (id) {
    case 'burn': {
      if (st.soaked) return false;   // Marina's water puts fire out
      const max = o.max || ST.burn.max, dur = (o.dur || ST.burn.dur) * dotMul, b = st.burn || (st.burn = { s: [], acc: 0, tt: ST.burn.tick, bz: 0 });
      for (let i = 0; i < (o.n || 1); i++) {
        const stack = { d: (o.dmg || 0) * (o.k || ST.burn.k), t: dur };
        if (b.s.length < max) b.s.push(stack); else { let lo = 0; for (let k = 1; k < b.s.length; k++) if (b.s[k].t < b.s[lo].t) lo = k; b.s[lo] = stack; }
      }
      b.violet = !!o.violet;
      if (b.s.length >= (o.blazeAt || ST.burn.blazeAt) && b.bz <= 0) {   // Blaze: the fire leaps to foes close by
        b.bz = ST.burn.blazeCd; const d = b.s[0].d / ST.burn.k;
        query(e.x, e.y, ST.burn.blazeR, n => { if (n !== e) addStatus(n, 'burn', { dmg: d, n: ST.burn.blazeN, k: o.k, max, dur: o.dur }); });
        fx.push({ k: 'boom', x: e.x, y: e.y, r: ST.burn.blazeR, t: 0, max: 0.3, color: o.violet ? '#c79bff' : '#ff9f5a' });
      }
      return true; }
    case 'hex': {
      const h = st.hex || (st.hex = { n: 0, dps: 0, t: 0, acc: 0, tt: ST.hex.tick, gen: o.gen || 0 });
      h.n = Math.min(ST.hex.max, Math.max(h.n, o.n || 1)); h.dps = Math.max(h.dps, o.dps || 0); h.t = Math.max(h.t, (o.dur || ST.hex.dur) * dotMul);
      h.jumpR = o.jumpR || ST.hex.jumpR; h.stack = !!o.stack; h.gen = Math.min(h.gen, o.gen || 0);
      return true; }
    case 'bleed': {
      const b = st.bleed || (st.bleed = { n: 0, d: 0, t: 0, dist: 0, x: e.x, y: e.y });
      b.n = Math.min(ST.bleed.max, b.n + (o.n || 1)); b.d = Math.max(b.d, o.dmg || 0); b.t = (o.dur || ST.bleed.dur) * dotMul; b.per = o.per || ST.bleed.per;
      return true; }
    case 'shock': { const s = st.shock || (st.shock = {}); s.t = (o.dur || ST.shock.dur) * dotMul; s.chain = Math.max(s.chain || 0, o.chain || 0); return true; }
    case 'cracked': { st.cracked = { t: o.dur || ST.cracked.dur }; return true; }
    case 'soaked': { st.soaked = { t: o.dur || ST.soaked.dur }; if (st.burn) { delete st.burn; part(e.x, e.y - e.r, 0, -40, 0.5, 6, '#e6f6ff', 's'); } return true; }
    case 'chill': {
      const c = st.chill || (st.chill = { n: 0, t: 0, frz: 0 });
      if (c.frz > 0) return false;
      c.n = Math.min(ST.chill.max, c.n + (o.n || 1) * (st.soaked ? 2 : 1)); c.t = ST.chill.dur;
      if (c.n >= ST.chill.max && tough !== 'boss') { c.frz = ST.chill.freeze; c.shatter = true; burst(e.x, e.y, '#e6f6ff', 6, 120, 'star'); }
      return true; }
    case 'sleep': {
      if (tough === 'boss' || st.sleep) return false;
      let dur = tough === 'elite' ? ST.sleep.elite : (o.dur || ST.sleep.dur);
      if (P.g2sleep && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < ST.sleep.near ** 2) dur *= P.g2sleep;   // Nimbus: sleep lasts longer near her
      st.sleep = { t: dur }; e.sleepB = 0; return true; }
    case 'charm': {
      if (tough !== 'normal' || st.charm || (P.fanN || 0) >= ST.charm.max) return false;
      st.charm = { t: o.dur || ST.charm.dur, dps: o.dps || 20, pop: o.pop || 20, acc: 0, tt: 0.25 }; e.fan = true; P.fanN = (P.fanN || 0) + 1;
      for (const k of ['burn', 'hex', 'bleed', 'shock', 'chill', 'sleep', 'stun', 'stopped', 'scalded', 'sealed', 'slippery']) delete st[k];
      burst(e.x, e.y, '#ff9ac8', 8, 120, 'star'); return true; }
    case 'stun': { if (st.stun) return false; st.stun = { t: tough === 'boss' ? ST.stun.boss : (o.dur || ST.stun.dur) }; return true; }
    case 'stopped': { if (st.stopped) return false; st.stopped = { t: tough === 'boss' ? ST.stopped.boss : (o.dur || ST.stopped.dur) }; return true; }
    case 'scalded': { if (tough === 'boss' || st.scalded) return false; st.scalded = { t: tough === 'elite' ? ST.scalded.elite : (o.dur || ST.scalded.dur) }; return true; }
    case 'sealed': {
      if (st.sealed) return false;
      if (tough === 'boss') { e.cd += ST.sealed.bossDelay; st.sealed = { t: ST.sealed.bossDelay }; return true; }   // a boss's next attack waits a moment
      st.sealed = { t: o.dur || ST.sealed.dur }; return true; }
    case 'slippery': {
      if (tough === 'boss' || st.slippery) return false;
      const dx = e.x - (e.px ?? e.x), dy = e.y - (e.py ?? e.y), l = Math.hypot(dx, dy);
      const a = l > 0.01 ? Math.atan2(dy, dx) : Math.atan2(P.y - e.y, P.x - e.x);   // skids on the way it was going
      st.slippery = { t: o.dur || ST.slippery.dur, ux: Math.cos(a), uy: Math.sin(a), hit: new Set() }; return true; }
    case 'glazed': {
      const g = st.glazed || (st.glazed = { n: 0, t: 0, on: 0 });
      if (g.on > 0) return false;
      g.n += o.n || 1; g.t = ST.glazed.honeyDur * (P.g3sum || 1);
      if (g.n >= ST.glazed.need) { g.n = 0; g.on = (o.dur || ST.glazed.dur); if (P.onGlaze) P.onGlaze(e); burst(e.x, e.y, '#ffcf4a', 6, 100, 's'); }
      return true; }
  }
  return false;
}
// End a status. A control status leaves the foe immune to it for a while.
function stEnd(e, id, why) {
  if (!e.st || !e.st[id]) return;
  if (id === 'charm') { e.fan = false; P.fanN = Math.max(0, (P.fanN || 1) - 1); }
  delete e.st[id];
  if (STATUS[id].control && id !== 'snag') (e.stImm || (e.stImm = {}))[id] = ST.immune;
  if (id === 'sleep' && P.onWake) P.onWake(e, why);   // why: 'hit' when a blow woke it
}
// Sleep builds while a foe stands in a lulling cloud: need seconds in a row puts it to sleep.
function stSleepBuild(e, amt, need = ST.sleep.need) {
  if (e.boss || (e.st && e.st.sleep) || (e.stImm && e.stImm.sleep > 0)) return false;
  e.sleepB = (e.sleepB || 0) + amt; e.sleepT = T;
  if (e.sleepB >= need) return addStatus(e, 'sleep', {});
  return false;
}
// Movement: a held foe stops, a Scalded one flees, a Slippery one skids, a chilled one slows, a fan hunts other foes.
const stHeld = e => { const s = e.st; return !!(s.sleep || s.stun || s.stopped || (s.chill && s.chill.frz > 0)); };
function stNoFire(e) { const s = e.st; return stHeld(e) || !!s.sealed || !!s.charm; }
function stBossHeld(e) { return !!e.st.stopped; }
function stMove(e, mx, my, sp, dt) {
  const s = e.st;
  if (e.launch) return [mx, my, 0];   // Bo's punch has launched it: it flies (weapons4.js), it does not walk
  if (s.charm) return stFanMove(e, dt);
  if (stHeld(e)) return [mx, my, 0];
  if (s.scalded) { const dx = e.x - P.x, dy = e.y - P.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l, e.spd * 1.1]; }
  if (s.slippery) {
    const k = s.slippery;
    query(e.x, e.y, e.r, (o, dx, dy) => { if (o === e || k.hit.has(o) || o.boss) return; k.hit.add(o); const l = Math.hypot(dx, dy) || 1; o.kx += dx / l * ST.slippery.bump; o.ky += dy / l * ST.slippery.bump; });
    return [k.ux, k.uy, Math.max(e.spd, 70) * 1.2];
  }
  if (s.chill) sp *= 1 - Math.min(e.boss ? ST.chill.bossCap : 1, ST.chill.per * s.chill.n);
  return [mx, my, sp];
}
// Charmed fans fight for her: they chase the nearest other foe and hurt it on contact.
function stFanMove(e, dt) {
  const c = e.st.charm, t = nearest(e.x, e.y, 320);
  if (!t) { const dx = P.x - e.x, dy = P.y - e.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l, l > 70 ? e.spd : 0]; }
  const dx = t.x - e.x, dy = t.y - e.y, l = Math.hypot(dx, dy) || 1;
  c.acc += c.dps * dt; c.tt -= dt;
  if (c.tt <= 0) { c.tt = 0.25; if (l < e.r + t.r + 4 && c.acc > 0) { const prev = curSrc; curSrc = 'heart'; stSoft = true; hit(t, c.acc, e.x, e.y, 60); stSoft = false; curSrc = prev; } c.acc = 0; }
  return [dx / l, dy / l, Math.max(e.spd, 60) * 1.4];
}
// Per-frame upkeep: timers, damage over time, immunity, sleep build-up fading.
function stTick(dt) {
  for (const e of enemies) {
    e.px = e.x; e.py = e.y;
    if (e.stImm) for (const k in e.stImm) if ((e.stImm[k] -= dt) <= 0) delete e.stImm[k];
    if (e.sleepB > 0 && T - (e.sleepT || 0) > 0.5) e.sleepB = Math.max(0, e.sleepB - ST.sleep.decay * dt);
    const s = e.st; if (!s || e.dead) continue;
    for (const k in s) {
      const v = s[k];
      switch (k) {
        case 'burn': {
          v.bz -= dt; let dps = 0; v.s = v.s.filter(x => (x.t -= dt) > 0); for (const x of v.s) dps += x.d;
          if (!v.s.length) { delete s.burn; break; }
          v.acc += dps * dt; if ((v.tt -= dt) <= 0) { v.tt = ST.burn.tick; stDot(e, 'foxfire', v.acc); v.acc = 0; }
          break; }
        case 'hex': if ((v.t -= dt) <= 0) { delete s.hex; break; }
          v.acc += v.dps * v.n * dt; if ((v.tt -= dt) <= 0) { v.tt = ST.hex.tick; stDot(e, 'grimoire', v.acc); v.acc = 0; } break;
        case 'chill': if (v.frz > 0) { if ((v.frz -= dt) <= 0) { v.n = 0; stEnd(e, 'chill'); } } else if ((v.t -= dt) <= 0) delete s.chill; break;
        case 'glazed': if (v.on > 0) { if ((v.on -= dt) <= 0) { v.on = 0; v.n = 0; } } else if ((v.t -= dt) <= 0) delete s.glazed; break;
        case 'charm': if ((v.t -= dt) <= 0) stFanPop(e); break;
        default: if ((v.t -= dt) <= 0) stEnd(e, k);
      }
    }
  }
}
// After movement: Bleed hurts for the distance moved (its timer runs in stTick).
function stAfterMove() {
  for (const e of enemies) { const b = e.st && e.st.bleed; if (!b || e.dead) continue;
    b.dist += Math.hypot(e.x - b.x, e.y - b.y); b.x = e.x; b.y = e.y;
    if (b.dist >= b.per) { const k = Math.floor(b.dist / b.per); b.dist -= k * b.per; stDot(e, 'sakura', b.d * b.n * k); } }
}
function stDot(e, owner, d) {
  if (d <= 0 || e.dead) return;
  const prev = curSrc; curSrc = owner; stSoft = true;
  try { hit(e, d, e.x, e.y, 0); } finally { stSoft = false; curSrc = prev; }
}
function stFanPop(e) {
  const c = e.st.charm; stEnd(e, 'charm');
  const prev = curSrc; curSrc = 'heart';
  explode(e.x, e.y, 50 * P.area, c.pop, '#ff9ac8', 60);
  for (let i = 0; i < 6; i++) part(e.x, e.y - 6, rand(-90, 90), rand(-140, -40), 0.7, 6, '#ff9ac8', 'star');
  if (!e.dead) kill(e);
  curSrc = prev;
}

// ---------- Hooks into game.js ----------
let stArc = false, stShare = false;   // a Shock arc, or damage shared along a thread, is being dealt: it does not arc or share again
{
  const _hit = hit, _kill = kill, _ue = updateEnemies;
  window.hit = function (e, d, ox, oy, f) {
    if (e.dead || e.fan) return;
    const s = e.st;
    if (s) {
      if (s.cracked && e.armor && e.armor < 1) d /= e.armor;   // Opal: armour broken
      if (s.glazed && s.glazed.on > 0) d *= 2;                // Saffron: glazed foes take double
      if (P.vulnStop && (s.stopped || (e.rewT || 0) > T)) d *= P.vulnStop;   // Stopped Clock 4-piece
      if (d > 0 && !stSoft) {
        if (s.sleep) { d *= 2; stEnd(e, 'sleep', 'hit'); }           // the next real hit deals double and wakes it
        if (s.chill && s.chill.frz > 0 && s.chill.shatter) { d *= ST.chill.shatter; s.chill.shatter = false; s.chill.frz = 0.01; burst(e.x, e.y, '#e6f6ff', 10, 200, 'star'); }
      }
    }
    if (P.fanChant && P.fanN) d *= 1 + P.fanChant * P.fanN;   // Mimi 7 stars: each fan cheers her on
    _hit(e, d, ox, oy, f);
    if (e.thr && !stShare && d > 0 && !e.thr.done) {   // Clementine: linked foes share the damage
      const th = e.thr, others = th.foes.filter(o => o !== e && !o.dead);
      if (others.length) { const k = others.length === 1 ? THREAD.share : THREAD.share3, prev = curSrc; stShare = true; curSrc = 'threads';
        try { if (th.web) th.pool += d * k; else for (const o of others) hit(o, d * k, e.x, e.y, 0); } finally { stShare = false; curSrc = prev; } }
    }
    if (s && s.shock && !stArc && d > 0 && !e.fan) {   // Tinka: part of every hit arcs on to a foe close by
      const n = (s.soaked ? 2 : 1), chain = s.shock.chain || 0, done = new Set([e]); let from = e;
      stArc = true; const prev = curSrc; curSrc = 'drones';
      try {
        for (let i = 0; i < n; i++) { let at = from, dd = d * ST.shock.share;
          for (let c = 0; c <= chain; c++) { const t = nearest(at.x, at.y, ST.shock.r, done); if (!t) break; done.add(t);
            fx.push({ k: 'zap', x: at.x, y: at.y, x2: t.x, y2: t.y, t: 0, max: 0.15, color: '#7ff0e0' }); hit(t, dd, at.x, at.y, 0); at = t; dd *= 0.7; } }
      } finally { stArc = false; curSrc = prev; }
    }
  };
  window.kill = function (e) {
    const s = e.st, hex = s && s.hex;
    _kill(e);
    if (P.onKill) for (const f of P.onKill) f(e);   // set and star hooks that react to a defeat (gsStart / sigStart reset them)
    if (hex && hex.gen < ST.hex.gen) {   // Noctia: the curse jumps on when its foe falls
      const prev = curSrc; curSrc = 'grimoire'; let k = 0;
      const near = []; query(e.x, e.y, hex.jumpR, n => { if (n !== e && !(n.st && n.st.hex)) near.push(n); });
      near.sort((a, b) => (a.x - e.x) ** 2 + (a.y - e.y) ** 2 - (b.x - e.x) ** 2 - (b.y - e.y) ** 2);
      for (const n of near) { if (k++ >= ST.hex.jumps) break; addStatus(n, 'hex', { dps: hex.dps, n: hex.n + (hex.stack ? 1 : 0), jumpR: hex.jumpR, stack: hex.stack, gen: hex.gen + 1 });
        fx.push({ k: 'zap', x: e.x, y: e.y, x2: n.x, y2: n.y, t: 0, max: 0.3, color: '#b46bff' }); }
      curSrc = prev;
    }
    if (s && s.charm) { e.fan = false; P.fanN = Math.max(0, (P.fanN || 1) - 1); delete s.charm; }
  };
  window.updateEnemies = function (dt) { stTick(dt); _ue(dt); stAfterMove(); };
}

// ---------- Drawing: a row of badges over each foe ----------
const ST_BADGE = {};   // cached badge images, one per status and stack count
function stBadge(id, n) {
  const key = id + n + '|' + DPR; if (ST_BADGE[key]) return ST_BADGE[key];
  const W0 = 16, cv2 = document.createElement('canvas'); cv2.width = cv2.height = Math.ceil(W0 * DPR * 1.4);
  const c = cv2.getContext('2d'), s = cv2.width / W0, col = (WEAPONS[STATUS[id].owner] || { color: '#ffffff' }).color, g = (WEAPONS[STATUS[id].owner] || { g: '•' }).g;
  c.scale(s, s); c.fillStyle = 'rgba(20,8,40,.85)'; c.beginPath(); c.arc(8, 8, 7.4, 0, TAU); c.fill();
  c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.arc(8, 8, 6.6, 0, TAU); c.stroke();
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 8px Fredoka, sans-serif'; c.fillText(g, 8, 8.4);
  if (n > 1) { c.fillStyle = '#ffffff'; c.font = '700 6px Fredoka, sans-serif'; c.strokeStyle = '#2a1440'; c.lineWidth = 2; c.strokeText(n, 13, 12.5); c.fillText(n, 13, 12.5); }
  return ST_BADGE[key] = cv2;
}
function stStacks(e, id) {
  const v = e.st[id];
  if (id === 'burn') return v.s.length; if (id === 'hex' || id === 'bleed' || id === 'chill') return v.n; if (id === 'glazed') return v.on > 0 ? 0 : v.n;
  return 0;
}
function drawStatuses() {
  if (!P) return;
  const hw = W / Z / 2 + 40, hh = H / Z / 2 + 40;
  for (const e of enemies) {
    if (e.dead || e.hide) continue;
    const snagged = e.root > 0 && e.snagSum > 0;
    if (!e.st && !snagged) continue;
    const x = e.rx ?? e.x, y = e.ry ?? e.y;
    if (Math.abs(x - P.x) > hw || Math.abs(y - P.y) > hh) continue;
    if (e.fan) { glowAt(ctx, x, y, e.r * 1.8, '#ff9ac8', 0.6); ctx.fillStyle = '#ff6fae'; heartPath(ctx, x, y - e.r - 6, 4); ctx.fill(); continue; }
    const ids = []; if (e.st) for (const k of ST_ORDER) if (e.st[k] && !(k === 'glazed' && !e.st[k].on && !e.st[k].n)) ids.push(k);
    if (snagged) ids.push('snag');
    if (!ids.length) continue;
    const sz = 9, x0 = x - (ids.length - 1) * sz / 2, yy = y - e.r - 10;
    ids.forEach((k, i) => { const img = stBadge(k, k === 'snag' ? 0 : stStacks(e, k)); ctx.drawImage(img, x0 + i * sz - 5.6, yy - 5.6, 11.2, 11.2); });
    if (e.st && e.st.chill && e.st.chill.frz > 0) { ctx.globalAlpha = 0.45; ctx.fillStyle = '#e6f6ff'; ctx.beginPath(); ctx.arc(x, y, e.r * 1.05, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (e.st && e.st.glazed && e.st.glazed.on > 0) glowAt(ctx, x, y, e.r * 1.6, '#ffcf4a', 0.5);
  }
  for (const f of fx) if (f.k === 'zap') { ctx.strokeStyle = f.color; ctx.globalAlpha = 1 - f.t / f.max; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x, f.y);
    const mx = (f.x + f.x2) / 2 + rand(-6, 6), my = (f.y + f.y2) / 2 + rand(-6, 6); ctx.lineTo(mx, my); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.globalAlpha = 1; }
}
// Badges sit above every weapon effect but under laser warnings: drawn just before drawLasers (lasers.js).
{ const _dl = drawLasers; window.drawLasers = function () { drawStatuses(); _dl(); }; }
