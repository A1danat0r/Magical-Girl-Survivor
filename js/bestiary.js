// Bestiary (Build 13): every foe and boss of each stage, with its stats at any Night the player has reached.
// Foes appear once met in a run (bosses too); developer options can reveal everything.
const BEH_TEXT = {
  undefined: 'Walks straight at her', split: 'Splits in two when defeated', ranged: 'Keeps its distance and shoots', armor: 'Takes half damage',
  hop: 'Hops toward her in bursts', poison: 'Leaves poison puddles', shield: 'Shielded: takes 40% less damage, cannot be knocked back',
  swarm: 'Arrives in packs of five', turret: 'Stands still and fires', dive: 'Swoops in fast', blink: 'Vanishes without warning, then reappears near her; a dashed circle marks where it will land',
  burst: 'Bursts into 8 flames when defeated', tank: 'Very tough, cannot be knocked back', spore: 'Puffs slow rings of spores',
  lob: 'Keeps its distance and fires sprinkle fans', gunner: 'Circles her and fires bursts of bolts',
  // Build 15 stages
  drift: 'Drifts toward her in a wavy line', weave: 'Darts in fast, weaving from side to side',
  clam: 'Stops at a distance and opens to fire a fan of 3 slow pearls', shellup: 'Very tough; hides in its shell for 1.6 s every 5 s, taking 85% less damage',
  seeds: 'Drifts toward her; scatters 2 slow seeds when defeated', kite: 'Hovers at a distance and fires pairs of shots',
  regrow: 'Very tough, cannot be knocked back; regrows 5% health a second after 2 s without being hit',
  pop: 'Drifts toward her; pops into 4 slow shots when defeated', jack: 'Stops at a distance and pops out a ring of 6 shots',
  charge: 'Cannot be knocked back; stops and rears up (a gold ring warns you), then charges', slide: 'Slides at her in long, fast belly glides',
  frost: 'Keeps its distance and fires fans of 3 icicles', throw: 'Very tough, cannot be knocked back; throws snowballs that burst into 6 shots',
  inkburst: 'Bursts into 6 ink drops when defeated', quill: 'Circles her at a distance and fires bursts of 3 quills',
  pages: 'Very tough, cannot be knocked back; fires slow rings of 8 pages',
};
for (const id in LASER_KIND) BEH_TEXT['laser_' + LASER_KIND[id].kind] = laserBehText(LASER_KIND[id]);   // the ten stage laser foes (lasers.js)
const PAT_TEXT = { ring: 'rings', double: 'double rings', spiral: 'spirals', aimed: 'aimed fans', flower: 'flower bursts', wall: 'walls with a gap',
  rain: 'falling shots', orbit: 'curving shots', mines: 'mines', burst: 'splitting orbs', dash: 'charges', teleport: 'teleports',
  laser: 'aimed lasers (a see-through copy of each beam shows for 1.1 s first)', cross: 'cross lasers (see-through copies show for 1.1 s first)' };
let bNight = 1, bStage = 0, bestiaryAll = false;
const fmtHp = n => n >= 10000 ? Math.round(n / 1000) + 'k' : Math.round(n).toLocaleString();
function patSummary(d) {
  const shots = [], adds = [];
  for (const p of d.pat || []) { const q = patInfo(p); if (q.k === 'summon') adds.push(ETYPES[q.foe].name + ' ×' + q.n); else if (!shots.includes(PAT_TEXT[q.k])) shots.push(PAT_TEXT[q.k]); }
  return 'Attacks: ' + shots.join(', ') + (adds.length ? '. Calls ' + adds.join(', ') : '') + '.';
}
function beastRow(id, night, stage) {
  const d = ETYPES[id], nm = nightMul(night), sm = stageMul(stage), seen = bestiaryAll || SAVE.seen[id];
  if (!seen) return `<div class="beast unseen"><canvas width="64" height="64" data-b="${id}"></canvas><span class="tx"><b>???</b><small>Not met yet</small></span></div>`;
  const dmg = Math.round(d.dmg * nm.dmg * sm.dmg);
  const stats = d.boss
    ? `<span class="st"><i>Health</i>${fmtHp(d.hp * nm.hp * (d.count || 1))}${d.count ? ' (×' + d.count + ')' : ''}</span><span class="st"><i>Touch</i>${dmg}</span><span class="st"><i>Shots</i>${Math.round(bossShotBase(stage) * nm.dmg * sm.dmg)}</span><span class="st"><i>Speed</i>${d.spd}</span>`
    : `<span class="st"><i>Health</i>${fmtHp(d.hp * nm.hp * sm.hp)} → ${fmtHp(d.hp * nm.hp * sm.hp * (1 + 600 / 90))}</span><span class="st"><i>Touch</i>${dmg}</span><span class="st"><i>Speed</i>${d.spd}${d.spd ? '+' : ''}</span>`;
  const about = d.boss ? patSummary(d) : BEH_TEXT[d.beh] + (d.flyer ? '. Flies over scenery' : '') + '.';
  return `<div class="beast${d.boss ? ' boss' : ''}" style="--c:${d.pc}"><canvas width="64" height="64" data-b="${id}"></canvas><span class="tx"><b>${esc(d.name)}${d.boss ? ` <em>${d.final ? 'Main boss' : 'Miniboss'}</em>` : ''}</b>` +
    `<span class="stats2">${stats}</span><small>${esc(about)}</small></span></div>`;
}
function renderBestiary() {
  bNight = clamp(bNight, 1, SAVE.maxNight);
  $('bNight').textContent = 'Night ' + bNight; $('bPrev').disabled = bNight <= 1; $('bNext').disabled = bNight >= SAVE.maxNight;
  $('bStages').innerHTML = STAGES.map((st, i) => `<button class="toggle" data-bs="${i}" aria-pressed="${i === bStage}" style="--c:${st.color}">${i + 1}. ${esc(st.name)}</button>`).join('');
  const st = STAGES[bStage], foes = [...new Set(st.enemies.map(e => e[0]).concat(st.swarm))], pool = BOSS_POOLS[bStage];
  $('bHint').textContent = `Stats at Night ${bNight} (you have reached Night ${SAVE.maxNight}). Foe health grows during a run: shown at the start → at 10:00. Glowing elites have 12× health. Each run meets one random miniboss and one random main boss.`;
  $('bList').innerHTML = `<h3>Foes</h3>` + foes.map(id => beastRow(id, bNight, bStage)).join('') +
    `<h3>Minibosses <small>one of five each run, at 5:00</small></h3>` + pool.mid.map(id => beastRow(id, bNight, bStage)).join('') +
    `<h3>Main bosses <small>one of five each run, at 10:00</small></h3>` + pool.boss.map(id => beastRow(id, bNight, bStage)).join('');
  drawBeasts();
}
function drawBeasts() {
  const old = ctx, oldP = P; if (!P) P = { x: -1e6, y: 0 };
  try {
    document.querySelectorAll('#bList canvas').forEach(cnv => {
      const id = cnv.dataset.b, d = ETYPES[id], c = cnv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 64, 64);
      const s = Math.min(1, 22 / d.r); c.translate(32, 34); c.scale(s, s); ctx = c;
      const e = { type: id, x: 0, y: 0, r: d.r, pc: d.pc, ph: 0, face: 1, flash: -1, kx: 0, ky: 0, boss: !!d.boss, beh: d.beh, hide: false, puff: 0, cd: 1, bt: 1 };
      if (!(bestiaryAll || SAVE.seen[id])) c.filter = 'brightness(0) opacity(.45)';
      drawEnemy(e, realT); c.filter = 'none';
    });
  } finally { ctx = old; P = oldP; }
}
$('bPrev').addEventListener('click', () => { bNight--; renderBestiary(); });
$('bNext').addEventListener('click', () => { bNight++; renderBestiary(); });
$('bStages').addEventListener('click', e => { const b = e.target.closest('[data-bs]'); if (b) { bStage = +b.dataset.bs; renderBestiary(); } });
