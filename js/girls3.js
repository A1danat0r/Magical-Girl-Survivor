// Build 18: three new girls for archetypes the game lacked: linking foes (Clementine), stacking marks with wandering
// summons (Saffron) and walls (Dottie). Their weapons are in weapons4.js and their gear sets in gearsets.js.
// Loaded after signature.js: it adds their star upgrades to SIG and wraps their weapons with sigWrap(), which skips
// weapons already wrapped. Each girl bonus is one field read by the weapons and status.js:
//   g3dot:  damage over time and threads last this much longer (Clementine)
//   g3sum:  summons (hives and bees, chimes, turrets, cane posts) last this much longer (Saffron)
//   g3wall: walls and placed objects have this much more health (Dottie)
CHARS.push(
  { id: 'clementine', name: 'Clementine', role: 'Puppet-show girl', weapon: 'threads', bonus: 'Damage over time lasts 10% longer', fin: 'Curtain Call',
    hair: '#ff9a4a', hair2: '#e0742a', dress: '#8a2a4a', trim: '#ffd27a', eye: '#3a6ae0', shoe: '#3a1a2a', style: 'curls3', acc: 'puppet',
    apply: p => { p.g3dot = 1.1; } },
  { id: 'saffron', name: 'Saffron', role: 'Beekeeper', weapon: 'honey', bonus: 'Summons last 10% longer', fin: 'Hive Mind',
    hair: '#d8902a', hair2: '#b06a1a', dress: '#fff2cc', trim: '#ffcf4a', eye: '#7a4a1a', shoe: '#5a3a1a', style: 'braids3', acc: 'beehat',
    apply: p => { p.g3sum = 1.1; } },
  { id: 'dottie', name: 'Dottie', role: 'Toy-block builder', weapon: 'blocks', bonus: 'Walls and objects have 20% more health', fin: 'Toy Box',
    hair: '#6a4430', hair2: '#4a2c1c', dress: '#5a9ae8', trim: '#ff7a9c', eye: '#3a8a5a', shoe: '#ffd27a', style: 'puffs3', acc: 'blockpin',
    apply: p => { p.g3wall = 1.2; } });

// ---------- Star upgrades ----------
const CLEM_SWAP = 3, CLEM_CALL = 10, SAFF_POLLEN = { every: 3, life: 6, heal: 1, max: 6 }, SAFF_MIND = 10, DOT_TOY = 10;
Object.assign(SIG, {
  clementine: { tiers: [
    ['Encore Bow', 'When a thread runs out of time it takes a bow and ties its foes again, once.'],
    ['Puppet Swap', 'Every 3 seconds two linked foes trade places, taking a hit as they are yanked.'],
    ['Curtain Call', 'Every 10 seconds every linked foe is yanked to one point and takes a heavy hit.']],
    tick(t, w, dt) {
      if (w.ended) for (const o of w.ended) { const th = o.th, alive = th.foes.filter(e => !e.dead && !e.thr);
        if (o.why !== 'time' || th.encore || alive.length < 2) continue;
        const n = { foes: alive, t: THREAD.life * P.dur * (P.g3dot || 1), web: th.web, pool: 0, tt: THREAD.tick, w, encore: true }; for (const e of alive) e.thr = n; w.th.push(n);
        fx.push({ k: 'pulse', x: alive[0].x, y: alive[0].y, r: 30, t: 0, max: 0.4, color: '#ff8a5a' }); }
      if (t >= 2 && w.th && sigEvery(w, 'pzT', dt, CLEM_SWAP)) { const th = w.th.find(x => !x.done && x.foes.filter(e => !e.dead && !e.boss).length >= 2);
        if (th) { const [a, b] = th.foes.filter(e => !e.dead && !e.boss); const ax = a.x, ay = a.y; a.x = b.x; a.y = b.y; b.x = ax; b.y = ay;
          for (const e of [a, b]) { hit(e, sdmg(w, 14, 4, 32), e.x, e.y, 0); burst(e.x, e.y, '#ff8a5a', 5, 120, 'star'); } } }
      if (t >= 3 && w.th && sigEvery(w, 'ccT', dt, CLEM_CALL)) { const all = w.th.filter(x => !x.done).flatMap(x => x.foes).filter(e => !e.dead); if (!all.length) return;
        let cx = 0, cy = 0; for (const e of all) { cx += e.x; cy += e.y; } cx /= all.length; cy /= all.length;
        for (const e of all) { if (!e.boss) { e.x = cx + rand(-14, 14); e.y = cy + rand(-14, 14); } hit(e, sdmg(w, 40, 10, 90), cx, cy, 0); }
        fx.push({ k: 'boom', x: cx, y: cy, r: 70, t: 0, max: 0.5, color: '#ff8a5a' }); shake = Math.max(shake, 4); }
    } },
  saffron: { tiers: [
    ['Busy Bees', 'One more bee in every hive.'],
    ['Pollen Path', 'Every 3 seconds a bee leaves a pollen puff; walking through one heals her 1 health.'],
    ['Hive Mind', 'Every 10 seconds every glazed foe bursts in honey, hurting the foes around it.']],
    pre(t, w, dt) { w.sgBees = 1; return () => {}; },
    tick(t, w, dt) {
      if (t >= 2) { const pol = w.pollen = (w.pollen || []).filter(p => (p.t -= dt) > 0 && !p.taken);
        if (sigEvery(w, 'poT', dt, SAFF_POLLEN.every) && pol.length < SAFF_POLLEN.max) { const bees = (w.hv || []).flatMap(h => h.bees); const b = bees.length ? pick(bees) : null; if (b) pol.push({ x: b.x, y: b.y + 8, t: SAFF_POLLEN.life }); }
        for (const p of pol) if ((p.x - P.x) ** 2 + (p.y - P.y) ** 2 < (P.r + 12) ** 2) { p.taken = true; heal(SAFF_POLLEN.heal); burst(p.x, p.y, '#fff2a8', 5, 80, 's'); } }
      if (t >= 3 && sigEvery(w, 'hmT', dt, SAFF_MIND)) for (const e of enemies) if (!e.dead && e.st && e.st.glazed && e.st.glazed.on > 0)
        explode(e.x, e.y, 70 * P.area, sdmg(w, 24, 6, 60), '#ffcf4a', 80);
    },
    drawTop(t, w) { if (t >= 2 && w.pollen) for (const p of w.pollen) { glowAt(ctx, p.x, p.y, 10, '#fff2a8', 0.5); ctx.fillStyle = '#ffe27a'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + realT; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3, 1.6, 0, TAU); ctx.fill(); } } } },
  dottie: { tiers: [
    ['Stacker', 'Every third wall is built double: twice the health, standing 2 seconds longer and falling 50% harder.'],
    ['Domino Run', 'A wall that topples knocks over the next standing wall near it.'],
    ['Toy Box', 'Every 10 seconds a ring of walls drops around her and falls outward.']],
    pre(t, w, dt) { w.onTopple = t >= 2 ? b => { const n = (w.walls || []).filter(o => o !== b && o.fall < 0).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
      if (n && Math.hypot(n.x - b.x, n.y - b.y) < 160) n.t = Math.min(n.t, 0.15); } : null; return () => {}; },
    tick(t, w, dt) {
      if (w.walls) for (const b of w.walls) if (!b.seen) { b.seen = true; if (!b.sub && ++w.stk % 3 === 0) { b.hp *= 2; b.t += 2; b.dmg *= 1.5; b.double = true; } }
      if (t >= 3 && sigEvery(w, 'tbT', dt, DOT_TOY)) { const R = 110 * P.area, n = 8;
        for (let i = 0; i < n; i++) { const a = i * TAU / n; blockWall(w, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, a + Math.PI / 2, 2 * R * Math.sin(Math.PI / n) * 1.05, Math.cos(a), Math.sin(a), { life: 0.6, k: 1.5, sub: true }); } }
    } },
});
{ const tk = SIG.dottie.tick; SIG.dottie.tick = function (t, w, dt) { w.stk = w.stk || 0; tk(t, w, dt); }; }

// ---------- Looks ----------
{ const back = drawHairBack2, acc = drawAcc2;
  drawHairBack2 = function (c, ch, t, moving) {
    const sw = Math.sin(t * 6) * (moving ? 0.25 : 0.07);
    c.fillStyle = ch.hair2;
    switch (ch.style) {
      case 'curls3':   // big bouncy clementine curls
        for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(sd * (11 + (i % 2) * 1.5), -22 + i * 5 + Math.sin(t * 4 + i) * 0.6, 4.4, 0, TAU); c.fill(); }
        return;
      case 'braids3':   // two low braids that swing as she walks
        for (const sd of [-1, 1]) { c.save(); c.translate(sd * 9, -12); c.rotate(sd * (0.12 + sw * 0.5)); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(0, i * 4.6, 3, 2.8, 0, 0, TAU); c.fill(); }
          c.fillStyle = '#ffcf4a'; c.fillRect(-2, 17, 4, 2.2); c.fillStyle = ch.hair2; c.restore(); }
        return;
      case 'puffs3':   // two high puffs
        for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * 10, -27 + Math.sin(t * 3 + sd) * 0.5, 6, 0, TAU); c.fill(); }
        return;
    }
    back(c, ch, t, moving);
  };
  drawAcc2 = function (c, ch, t, moving) {
    switch (ch.acc) {
      case 'puppet': {   // a marionette control bar floating above her head, strings down to a bow
        const y = -40 + Math.sin(t * 2) * 1;
        c.strokeStyle = '#8a5a3a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-9, y); c.lineTo(9, y); c.moveTo(0, y - 4); c.lineTo(0, y + 4); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-9, y); c.lineTo(-6, -26); c.moveTo(9, y); c.lineTo(6, -26); c.stroke();
        c.fillStyle = ch.trim; c.beginPath(); c.moveTo(0, -26); c.lineTo(-6, -30); c.lineTo(-6, -22); c.closePath(); c.moveTo(0, -26); c.lineTo(6, -30); c.lineTo(6, -22); c.closePath(); c.fill();
        c.fillStyle = '#ff9a4a'; c.beginPath(); c.arc(0, -26, 1.6, 0, TAU); c.fill(); return; }
      case 'beehat': {   // a beekeeper's hat with a veil, and a little bee buzzing round it
        c.fillStyle = '#fff6e0'; c.beginPath(); c.ellipse(0, -25, 14, 3.4, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -26, 8, Math.PI, 0); c.fill();
        c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-13, -25, 26, 9);
        c.fillStyle = '#ffcf4a'; c.fillRect(-8, -28, 16, 2.2);
        const a = t * 3, bx = Math.cos(a) * 15, by = -30 + Math.sin(a) * 4;
        c.fillStyle = 'rgba(230,246,255,.8)'; c.beginPath(); c.ellipse(bx - 1, by - 2.4, 2, 1.2, -0.4, 0, TAU); c.ellipse(bx + 1, by - 2.4, 2, 1.2, 0.4, 0, TAU); c.fill();
        c.fillStyle = '#ffcf4a'; c.beginPath(); c.ellipse(bx, by, 2.6, 1.8, 0, 0, TAU); c.fill(); c.fillStyle = '#2a1a10'; c.fillRect(bx - 0.5, by - 1.7, 1, 3.4); return; }
      case 'blockpin': {   // a toy block hair clip and a pencil behind her ear
        for (const [x, y, col] of [[-8, -30, '#ff7a9c'], [-3, -32, '#ffd27a']]) { c.fillStyle = col; c.fillRect(x, y, 5, 5); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 1, y + 1, 1.6, 1.6); }
        c.strokeStyle = '#ffcf4a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(6, -24); c.lineTo(13, -14); c.stroke(); c.fillStyle = '#3a2a22'; c.beginPath(); c.moveTo(13, -14); c.lineTo(14.5, -11); c.lineTo(11.5, -12.6); c.fill(); return; }
    }
    acc(c, ch, t, moving);
  };
}

// ---------- Reveal poses ----------
Object.assign(POSE_THEME, {
  clementine: ['#2a1020', '#8a2a4a', '#ffb070'], saffron: ['#2a2010', '#d8902a', '#fff2a8'], dottie: ['#14203a', '#5a9ae8', '#ff7a9c'],
});
{ const pose = drawPose;
  drawPose = function (c, ch, t, x, y, s) {
    if (!['clementine', 'saffron', 'dottie'].includes(ch.id)) return pose(c, ch, t, x, y, s);
    c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
    const girl = () => drawGirl(c, 0, 0, 1, ch, t, 1, false);
    if (ch.id === 'clementine') {   // a little stage: curtains parting behind her, a puppet dancing on her strings
      const k = Math.min(1, t / 1.2);
      c.fillStyle = '#8a2a4a'; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 40, -50); c.lineTo(sd * (40 - 22 * (1 - k)), -50); c.quadraticCurveTo(sd * (30 - 16 * (1 - k)), -10, sd * 40, 18); c.fill(); }
      c.fillStyle = '#ffd27a'; c.fillRect(-40, -52, 80, 4);
      girl();
      const px = 22, py = -6 + Math.sin(t * 3) * 3;
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(8, -2); c.lineTo(px - 3, py - 8); c.moveTo(10, -4); c.lineTo(px + 3, py - 8); c.stroke();
      c.fillStyle = '#ffd8c0'; c.beginPath(); c.arc(px, py - 9, 3, 0, TAU); c.fill(); c.fillStyle = '#ff9a4a'; c.fillRect(px - 3, py - 6, 6, 8);
      c.strokeStyle = '#ffd8c0'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px - 2, py + 2); c.lineTo(px - 4 - Math.sin(t * 6) * 2, py + 8); c.moveTo(px + 2, py + 2); c.lineTo(px + 4 + Math.sin(t * 6) * 2, py + 8); c.stroke();
    } else if (ch.id === 'saffron') {   // holding up a dripping honeycomb, bees circling
      glowAt(c, 0, -18, 34, '#ffcf4a', 0.35);
      girl();
      c.fillStyle = '#ffb32a'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const hx = 12 + i * 5 + (j % 2) * 2.5, hy = -28 + j * 4.4; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; c.lineTo(hx + Math.cos(a) * 2.8, hy + Math.sin(a) * 2.8); } c.fill(); }
      c.fillStyle = '#ffcf4a'; c.beginPath(); c.ellipse(18, -20 + (t * 8 % 10), 1.2, 2, 0, 0, TAU); c.fill();
      for (let i = 0; i < 6; i++) { const a = t * 1.3 + i * TAU / 6, bx = Math.cos(a) * 30, by = -14 + Math.sin(a) * 18;
        c.fillStyle = 'rgba(230,246,255,.8)'; c.beginPath(); c.ellipse(bx, by - 2.2, 2, 1.2, 0, 0, TAU); c.fill(); c.fillStyle = '#ffcf4a'; c.beginPath(); c.ellipse(bx, by, 2.6, 1.8, 0, 0, TAU); c.fill(); }
    } else {   // standing on a tower of toy blocks she has just built
      const cols = ['#ff7a9c', '#ffd27a', '#7fd8ff', '#9be08a', '#c79bff'];
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) { c.fillStyle = cols[(i + r * 2) % 5]; c.fillRect(-20 + r * 5 + i * 10, 16 - r * 10, 9, 9); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-18 + r * 5 + i * 10, 18 - r * 10, 3, 3); }
      c.translate(0, -6); girl();
      const k = (t * 0.8) % 1; c.fillStyle = cols[2]; c.save(); c.translate(-26, -40 + k * 30); c.rotate(k * 3); c.fillRect(-4, -4, 8, 8); c.restore();
    }
    c.restore();
  };
}

sigWrap();
