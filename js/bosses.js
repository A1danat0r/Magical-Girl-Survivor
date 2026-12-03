// Boss pools (Build 13): five minibosses and five main bosses per stage, one of each picked at random per run.
// The first of each pool is the original Build 10 boss. Patterns are cycled in order (bossAI in game.js runs
// them through bossPattern below). Threat is kept comparable within a stage and pool: a boss with busier
// bullet patterns brings fewer minions, and the reverse. bossThreat() scores it; tests/build13.js checks it.
//
// Pattern words: ring:n, double, spiral, aimed:n, flower, wall, rain, orbit, mines, burst, dash, teleport,
// summon:<foe>:<count>. Look words (drawn by drawBossLook): body shape, accessory, second colour, eyes.
const BOSS_POOLS = [
  { mid: ['owl', 'mossbear', 'thornfawn', 'lumenmoth', 'acornknight'], boss: ['queen', 'oakheart', 'mushmother', 'willowmere', 'moonstag'] },
  { mid: ['mole', 'quartzbat', 'geodeturtle', 'prismjelly', 'stalagsprite'], boss: ['empress', 'hydra', 'colossus', 'echosiren', 'wyrmling'] },
  { mid: ['ogre', 'jellyjuggler', 'cottoncloud', 'licorice', 'gingerbrute'], boss: ['baron', 'layercake', 'candycount', 'bonbon', 'sugarplum'] },
  { mid: ['clockboss', 'tincaptain', 'ballerina', 'pendulum', 'springfrog'], boss: ['machinist', 'cuckooking', 'steamtitan', 'hourglass', 'gearwyrm'] },
  { mid: ['foxes', 'kitsune', 'komainu', 'kasa', 'moonmoth'], boss: ['witch', 'tengu', 'koiempress', 'lanternoni', 'tsukuyomi'] },
];
const bossDef = (name, hp, spd, dmg, r, pc, pat, look, extra) => Object.assign({ name, hp, spd, dmg, r, xp: 0, pc, boss: true, pat, look }, extra || {});
const FINAL_BOSS = { final: true };
Object.assign(ETYPES, {
  // ---- Starlit Grove ----
  mossbear: bossDef('Mossback Bear', 5600, 54, 26, 48, '#7fbf7a', ['dash', 'ring:10', 'summon:stump:3'], { body: 'round', acc: 'ears', c2: '#4a7a46' }),
  thornfawn: bossDef('Thornfawn', 4600, 70, 24, 42, '#e0a878', ['aimed:5', 'rain', 'dash'], { body: 'tall', acc: 'antlers', c2: '#fff2d8' }),
  lumenmoth: bossDef('Lumen Moth Matron', 4800, 60, 22, 44, '#e8ff9a', ['flower', 'ring:10'], { body: 'round', acc: 'wings', c2: '#ffd6f0', eyes: 'sleepy' }, { flyer: true }),
  acornknight: bossDef('Acorn Knight', 5400, 56, 26, 44, '#c99a6b', ['wall', 'dash', 'summon:slime:6'], { body: 'round', acc: 'cap', c2: '#7a5a3a' }),
  oakheart: bossDef('Elder Oakheart', 23000, 46, 34, 58, '#8a6a4a', ['spiral', 'summon:stump:4', 'wall'], { body: 'tall', acc: 'leaves', c2: '#5fb36b' }, FINAL_BOSS),
  mushmother: bossDef('Mother Mushroom', 21000, 50, 32, 54, '#ff8fc8', ['mines', 'summon:slime:8', 'ring:16', 'summon:spore:3'], { body: 'round', acc: 'mushcap', c2: '#fff2f8' }, FINAL_BOSS),
  willowmere: bossDef('Willowmere', 22000, 56, 34, 54, '#9fe0c8', ['orbit', 'rain', 'summon:bat:10', 'aimed:5'], { body: 'tall', acc: 'veil', c2: '#5fb39b', eyes: 'sleepy' }, FINAL_BOSS),
  moonstag: bossDef('Silver Moonstag', 22000, 62, 36, 54, '#dfe6ff', ['dash', 'aimed:7', 'double', 'summon:slime:8'], { body: 'tall', acc: 'antlers', c2: '#bfe3ff', eyes: 'star' }, FINAL_BOSS),
  // ---- Crystal Caverns ----
  quartzbat: bossDef('Quartz Bat King', 5600, 72, 16, 44, '#c9b8ff', ['aimed:5', 'dash', 'ring:12', 'summon:wisp:6'], { body: 'round', acc: 'batwings', c2: '#e6d0ff' }, { flyer: true }),
  geodeturtle: bossDef('Geode Tortoise', 7000, 40, 26, 50, '#9a86d8', ['mines', 'ring:14', 'summon:crab:6'], { body: 'wide', acc: 'shell', c2: '#bfe3ff' }),
  prismjelly: bossDef('Prism Jelly', 5800, 56, 24, 46, '#9fd4ff', ['burst', 'double'], { body: 'round', acc: 'shine', c2: '#ffffff', eyes: 'star' }),
  stalagsprite: bossDef('Stalag Sprite', 5600, 58, 24, 44, '#8fd8ff', ['rain', 'wall', 'summon:crab:8'], { body: 'tall', acc: 'crystals', c2: '#e6f6ff' }),
  hydra: bossDef('Amethyst Hydra', 25000, 52, 30, 56, '#b48cff', ['aimed:5', 'spiral', 'summon:wisp:10', 'ring:16'], { body: 'wide', acc: 'heads', c2: '#e6d0ff' }, FINAL_BOSS),
  colossus: bossDef('Diamond Colossus', 26000, 42, 34, 60, '#bfe3ff', ['wall', 'summon:golem:5', 'ring:16'], { body: 'wide', acc: 'crystals', c2: '#ffffff' }, FINAL_BOSS),
  echosiren: bossDef('Echo Siren', 23000, 58, 30, 52, '#9ff3e0', ['orbit', 'double', 'summon:crab:8'], { body: 'tall', acc: 'fins', c2: '#c9f2ff', eyes: 'sleepy' }, FINAL_BOSS),
  wyrmling: bossDef('Crystal Wyrmling', 24000, 60, 32, 54, '#8fb8ff', ['flower', 'burst', 'dash', 'summon:golem:3'], { body: 'round', acc: 'horns', c2: '#e6f6ff' }, FINAL_BOSS),
  // ---- Candy Cloud Kingdom ----
  jellyjuggler: bossDef('Jellybean Juggler', 6400, 58, 26, 46, '#ffb347', ['burst', 'aimed:5', 'summon:hopper:6'], { body: 'round', acc: 'jester', c2: '#ff7aa8' }),
  cottoncloud: bossDef('Cotton Candy Cloud', 6600, 54, 24, 50, '#ffc0e6', ['rain', 'ring:12', 'summon:sour:8'], { body: 'cloud', acc: 'none', c2: '#bfe3ff', eyes: 'sleepy' }, { flyer: true }),
  licorice: bossDef('Licorice Lasher', 7000, 62, 20, 46, '#5a3a5a', ['wall', 'dash', 'summon:hopper:8'], { body: 'tall', acc: 'whips', c2: '#ff5a7a' }),
  gingerbrute: bossDef('Gingerbread Brute', 7400, 50, 28, 50, '#c8864a', ['dash', 'summon:hopper:6', 'ring:10'], { body: 'round', acc: 'icing', c2: '#ffffff' }),
  layercake: bossDef('Queen Layercake', 26000, 48, 32, 58, '#ffd6ec', ['spiral', 'summon:cupcake:5', 'double'], { body: 'wide', acc: 'crown', c2: '#ff9ad5' }, FINAL_BOSS),
  candycount: bossDef('Count Candycane', 25000, 56, 34, 52, '#ff5a7a', ['wall', 'aimed:7', 'summon:knight:5'], { body: 'tall', acc: 'tophat', c2: '#ffffff' }, FINAL_BOSS),
  bonbon: bossDef('Madame Bonbon', 25000, 52, 32, 54, '#a86a4a', ['orbit', 'mines', 'summon:sour:8', 'aimed:5'], { body: 'round', acc: 'bow', c2: '#ffb3d9' }, FINAL_BOSS),
  sugarplum: bossDef('Sugarplum Dragon', 26000, 58, 34, 56, '#c79bff', ['flower', 'burst', 'dash', 'summon:knight:3'], { body: 'round', acc: 'horns', c2: '#ffd6f0', eyes: 'star' }, FINAL_BOSS),
  // ---- Clockwork Tower ----
  tincaptain: bossDef('Tin Soldier Captain', 7600, 56, 28, 46, '#d94a4a', ['aimed:5', 'wall', 'summon:mouse:5'], { body: 'tall', acc: 'shako', c2: '#ffd27a' }),
  ballerina: bossDef('Music Box Ballerina', 7000, 64, 26, 44, '#ffb3d9', ['flower', 'dash'], { body: 'tall', acc: 'tutu', c2: '#ffffff', eyes: 'sleepy' }),
  pendulum: bossDef('Pendulum Knight', 8200, 54, 30, 48, '#e0b050', ['dash', 'ring:12'], { body: 'round', acc: 'pendulum', c2: '#8a6a3a' }),
  springfrog: bossDef('Spring Frog', 7600, 60, 28, 46, '#7ff0a0', ['rain', 'burst', 'summon:mouse:5'], { body: 'wide', acc: 'key', c2: '#d9a35b' }),
  cuckooking: bossDef('Cuckoo King', 27000, 54, 34, 54, '#7ff0e0', ['summon:cuckoo:5', 'aimed:7', 'spiral'], { body: 'round', acc: 'crown', c2: '#e0b050' }, FINAL_BOSS),
  steamtitan: bossDef('Steam Titan', 29000, 44, 36, 60, '#a8a8b8', ['wall', 'mines', 'summon:mouse:16'], { body: 'wide', acc: 'pipes', c2: '#ffffff' }, FINAL_BOSS),
  hourglass: bossDef('Hourglass Sorceress', 27000, 54, 32, 52, '#ffd27a', ['orbit', 'double', 'rain'], { body: 'tall', acc: 'hourglass', c2: '#c9a0ff', eyes: 'star' }, FINAL_BOSS),
  gearwyrm: bossDef('Gear Wyrm', 28000, 58, 34, 54, '#d9a35b', ['dash', 'spiral', 'summon:sentry:4'], { body: 'round', acc: 'gears', c2: '#7ff0e0' }, FINAL_BOSS),
  // ---- Moonlit Shrine ----
  kitsune: bossDef('Masked Kitsune', 4800, 78, 26, 42, '#fff2e0', ['teleport', 'aimed:5', 'summon:fox:6', 'ring:12'], { body: 'round', acc: 'mask', c2: '#ff5a5a' }),
  komainu: bossDef('Komainu Guardian', 5000, 66, 28, 46, '#c8c8d8', ['dash', 'ring:16', 'summon:fox:5'], { body: 'round', acc: 'mane', c2: '#5fb3a0' }),
  kasa: bossDef('Kasa Spirit', 4800, 64, 24, 44, '#ff9a5a', ['rain', 'orbit', 'summon:lantern:5'], { body: 'round', acc: 'umbrella', c2: '#ffe27a', eyes: 'one' }, { flyer: true }),
  moonmoth: bossDef('Moonmoth Priestess', 4800, 66, 24, 44, '#e6d0ff', ['flower', 'double'], { body: 'tall', acc: 'wings', c2: '#fff2c8', eyes: 'sleepy' }, { flyer: true }),
  tengu: bossDef('Night Tengu', 31000, 62, 36, 52, '#d94a6a', ['wall', 'aimed:7', 'summon:fox:8'], { body: 'tall', acc: 'tengu', c2: '#2a1440' }, FINAL_BOSS),
  koiempress: bossDef('Moon Koi Empress', 32000, 56, 34, 56, '#ffb37a', ['orbit', 'spiral', 'mines', 'summon:lantern:4'], { body: 'wide', acc: 'fins', c2: '#ffffff', eyes: 'star' }, FINAL_BOSS),
  lanternoni: bossDef('Lantern Oni', 33000, 50, 38, 58, '#ff7a5a', ['burst', 'summon:lantern:8', 'dash'], { body: 'round', acc: 'horns', c2: '#ffd27a' }, FINAL_BOSS),
  tsukuyomi: bossDef('Lady Tsukuyomi', 32000, 54, 36, 54, '#c9d8ff', ['double', 'rain', 'teleport', 'summon:guardian:2'], { body: 'tall', acc: 'halo', c2: '#fff2c8', eyes: 'sleepy' }, FINAL_BOSS),
});

// ---- Threat score: a placeholder yardstick for "comparable threat", tuned to the original ten bosses ----
// Bullets count by how hard they are to dodge; minions by their toughness. Score = threat per second of the
// pattern cycle. Health is kept within about ±25% of the stage's original boss.
const PAT_COST = { ring: n => n, double: () => 26, spiral: () => 22, aimed: n => n * 1.5, flower: () => 18, wall: () => 15,
  rain: () => 14, orbit: () => 15, mines: () => 11, burst: () => 15, dash: () => 10, teleport: () => 13 };
const PAT_CD = { dash: 1.6, summon: 3 };
function patInfo(p) { const [k, a, b] = p.split(':'); return k === 'summon' ? { k, foe: a, n: +(b || 8) } : { k, n: +(a || (k === 'ring' ? 14 : k === 'aimed' ? 5 : 0)) }; }
function bossThreat(id) {
  const d = ETYPES[id]; let cost = 0, time = 0;
  for (const p of d.pat) {
    const q = patInfo(p);
    if (q.k === 'summon') { const f = ETYPES[q.foe]; cost += q.n * Math.sqrt(f.hp / 12) * 4 * (f.beh === 'swarm' ? 0.5 : 1); }
    else cost += PAT_COST[q.k](q.n);
    time += PAT_CD[q.k] || 2.4;
  }
  return cost / time * (d.count || 1);
}
ETYPES.foxes.count = 2;   // Twin Moon Foxes come as a pair
// Attack tempo: each boss's pattern cooldowns are scaled so its threat per second matches the original boss of
// its stage and pool (within 0.55x to 1.75x). Busy patterns attack less often; simple ones more often.
const BOSS_TEMPO = {};
for (const pool of BOSS_POOLS) for (const k of ['mid', 'boss']) { const t0 = bossThreat(pool[k][0]); for (const id of pool[k]) BOSS_TEMPO[id] = Math.min(1.75, Math.max(0.55, t0 / bossThreat(id))); }
const bossThreatTuned = id => bossThreat(id) * (BOSS_TEMPO[id] || 1);
// Measured correction (Build 13): the score above ignores touch and charge damage, so each new boss's tempo was then
// calibrated in simulated 50-second fights (a player circling at 170 px, Night 1) until the damage she took per
// second matched the stage's original boss within about 15%. Placeholder: retune after real play.
const BOSS_TUNE = { mossbear: 2.22, thornfawn: 0.52, lumenmoth: 1.46, acornknight: 1.43, oakheart: 0.66, mushmother: 1.51, willowmere: 0.96, moonstag: 0.51, quartzbat: 0.28, geodeturtle: 0.99, prismjelly: 0.44, stalagsprite: 0.51, hydra: 0.94, colossus: 0.92, echosiren: 1.75, wyrmling: 1.37, jellyjuggler: 0.38, cottoncloud: 0.59, licorice: 0.46, gingerbrute: 1.16, layercake: 0.82, candycount: 0.65, bonbon: 1.29, sugarplum: 1.3, tincaptain: 0.57, ballerina: 1.4, pendulum: 1.5, springfrog: 2.42, cuckooking: 0.8, steamtitan: 1.32, hourglass: 1.42, gearwyrm: 1.46, kitsune: 1.32, komainu: 1.57, kasa: 1.45, moonmoth: 2.05, tengu: 0.78, koiempress: 1.09, lanternoni: 0.78, tsukuyomi: 1.13 };
for (const id in BOSS_TUNE) BOSS_TEMPO[id] *= BOSS_TUNE[id];

// Run each pattern. e = boss, (ux, uy) = unit vector toward her.
function bossPattern(e, p, ux, uy) {
  const q = patInfo(p), col = e.pc, base = bossShotBase(RUN.stage), a0 = Math.atan2(uy, ux);
  e.cd = (PAT_CD[q.k] || 2.4) / (BOSS_TEMPO[e.type] || 1);
  switch (q.k) {
    case 'ring': for (let i = 0; i < q.n; i++) eshot(e.x, e.y, e.ph + i * TAU / q.n, 160, base, col); break;
    case 'double':   // two rings, the second slower and offset, so there are gaps to slip through
      for (let i = 0; i < 13; i++) { eshot(e.x, e.y, e.ph + i * TAU / 13, 170, base, col); eshot(e.x, e.y, e.ph + (i + 0.5) * TAU / 13, 112, base, col); } break;
    case 'spiral': for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 6; i++) eshot(e.x, e.y, e.ph + arm * TAU / 3 + i * 0.12, 130 + i * 18, base + 2, col); break;
    case 'aimed': for (let i = 0; i < q.n; i++) eshot(e.x, e.y, a0 + (i - (q.n - 1) / 2) * 0.18, 210, base, col); break;
    case 'flower': for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) eshot(e.x, e.y, e.ph + k * TAU / 5 + (j - 1) * 0.09, 115 + j * 30, base, col); break;
    case 'wall': {   // a line of shots marching at her, with a gap to dodge through
      const gap = (Math.random() * 7 | 0) + 2, px = -uy, py = ux;
      for (let i = 0; i < 11; i++) if (i !== gap && i !== gap + 1) { const o = (i - 5) * 26; const b = eshot(e.x + px * o, e.y + py * o, a0, 140, base, col); b.life = 6; } break;
    }
    case 'rain':     // shots fall in from a circle around her, slowly, so she can see them coming
      for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, R = 290; eshot(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, a + Math.PI + rand(-0.25, 0.25), 105, base, col); } break;
    case 'orbit': for (let i = 0; i < 8; i++) { const b = eshot(e.x, e.y, e.ph + i * TAU / 8, 135, base, col); b.turn = 1.1; } break;
    case 'mines': for (let i = 0; i < 7; i++) { const b = eshot(e.x, e.y, e.ph + i * TAU / 7 + rand(-0.2, 0.2), rand(150, 230), base, col); b.drag = 2.6; b.life = 4.2; b.r = 9; } break;
    case 'burst': { const b = eshot(e.x, e.y, a0, 125, base + 4, col); b.r = 15; b.split = 1.1; b.splitN = 10; break; }
    case 'dash': e.kx = ux * 560; e.ky = uy * 560; break;
    case 'teleport': {   // vanish in a puff, reappear beside her at a safe distance, then a small ring
      burst(e.x, e.y, col, 20, 200); const a = Math.random() * TAU; e.x = P.x + Math.cos(a) * 240; e.y = P.y + Math.sin(a) * 240; burst(e.x, e.y, col, 20, 200);
      for (let i = 0; i < 8; i++) eshot(e.x, e.y, e.ph + i * TAU / 8, 140, base, col); break;
    }
    case 'summon': { const n = q.n, R = 380 * (STAGE.far || 1); for (let i = 0; i < n; i++) { const a = e.ph + i * TAU / n; spawn(q.foe, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R); } break; }
  }
  e.ph += 0.45;
}
// Pick this run's bosses. Tests can force them through RUN.forceMid / RUN.forceBoss.
function pickBosses(stage) { const p = BOSS_POOLS[stage]; return { mid: pick(p.mid), boss: pick(p.boss) }; }

// ---- Looks: a shared cute body with a per-boss accessory, drawn under the shared eyes (drawBossGeneric) ----
function drawBossLook(c, e, t, r, face) {
  const L = ETYPES[e.type].look || {}, c2 = L.c2 || '#ffffff', col = e.pc;
  const fill = (s) => { c.fillStyle = s; c.fill(); };
  const tri = (x1, y1, x2, y2, x3, y3) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); };
  switch (L.acc) {
    case 'ears': c.beginPath(); c.arc(-r * 0.62, -r * 0.72, r * 0.26, 0, TAU); c.arc(r * 0.62, -r * 0.72, r * 0.26, 0, TAU); fill(col); c.beginPath(); c.arc(-r * 0.62, -r * 0.72, r * 0.13, 0, TAU); c.arc(r * 0.62, -r * 0.72, r * 0.13, 0, TAU); fill(c2); break;
    case 'antlers': c.strokeStyle = c2; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
      for (const s of [-1, 1]) { c.moveTo(s * r * 0.35, -r * 0.8); c.lineTo(s * r * 0.6, -r * 1.35); c.moveTo(s * r * 0.5, -r * 1.1); c.lineTo(s * r * 0.85, -r * 1.2); c.moveTo(s * r * 0.56, -r * 1.27); c.lineTo(s * r * 0.4, -r * 1.5); } c.stroke(); break;
    case 'wings': case 'batwings': { const f = Math.sin(t * 9 + e.ph) * 0.25;
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(f); c.beginPath(); c.ellipse(r * 1.05, -r * 0.2, r * 0.6, r * 0.4, -0.5, 0, TAU); fill(L.acc === 'batwings' ? col : c2); c.restore(); }
      break; }
    case 'cap': c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.95, r * 0.42, 0, Math.PI, TAU); fill(c2); c.fillRect(-3, -r * 1.12, 6, r * 0.14); break;
    case 'leaves': for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.38; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.28, r * 0.15, a, 0, TAU); fill(i % 2 ? c2 : '#8df0a0'); } break;
    case 'mushcap': c.beginPath(); c.ellipse(0, -r * 0.55, r * 1.15, r * 0.65, 0, Math.PI, TAU); fill(col); for (const [x, y] of [[-0.55, -0.75], [0, -1.0], [0.55, -0.75]]) { c.beginPath(); c.arc(x * r, y * r, r * 0.13, 0, TAU); fill(c2); } break;
    case 'veil': c.globalAlpha = 0.7; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * r * 0.28, -r * 0.8); c.quadraticCurveTo(i * r * 0.32 + Math.sin(t * 2 + i) * 6, r * 0.2, i * r * 0.3, r * 0.95); c.lineWidth = 4; c.strokeStyle = c2; c.stroke(); } c.globalAlpha = 1; break;
    case 'shine': case 'crystals': for (let k = -2; k <= 2; k++) { tri(k * r * 0.3 - 7, -r * 0.72, k * r * 0.3, -r * 1.3 + Math.abs(k) * 9, k * r * 0.3 + 7, -r * 0.72); fill(k % 2 ? c2 : '#ffffff'); } break;
    case 'shell': c.beginPath(); c.ellipse(0, -r * 0.2, r * 1.0, r * 0.7, 0, Math.PI, TAU); fill(c2); c.strokeStyle = col; c.lineWidth = 2; for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * r * 0.45, -r * 0.4, r * 0.2, 0, TAU); c.stroke(); } break;
    case 'heads': for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.85, -r * 0.75, r * 0.32, 0, TAU); fill(col); c.beginPath(); c.arc(s * r * 0.85 + face * 2, -r * 0.8, r * 0.08, 0, TAU); fill('#2a1440'); } break;
    case 'fins': for (const s of [-1, 1]) { tri(s * r * 0.8, -r * 0.1, s * r * 1.45, -r * 0.5 + Math.sin(t * 4) * 5, s * r * 1.3, r * 0.3); fill(c2); } tri(-r * 0.25, -r * 0.85, 0, -r * 1.35, r * 0.25, -r * 0.85); fill(c2); break;
    case 'horns': for (const s of [-1, 1]) { tri(s * r * 0.3, -r * 0.8, s * r * 0.55, -r * 1.4, s * r * 0.65, -r * 0.65); fill(c2); } break;
    case 'jester': for (const s of [-1, 0, 1]) { c.beginPath(); c.moveTo(s * r * 0.4, -r * 0.75); c.quadraticCurveTo(s * r * 0.9, -r * 1.4, s * r * 0.7 + (s || 0.01) * 4, -r * 1.2); c.lineWidth = 7; c.strokeStyle = s ? c2 : '#ffe27a'; c.stroke(); c.beginPath(); c.arc(s * r * 0.72, -r * 1.22, 5, 0, TAU); fill('#ffe27a'); } break;
    case 'whips': c.strokeStyle = c2; c.lineWidth = 5; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.8, 0); c.quadraticCurveTo(s * r * 1.5, -r * 0.4 + Math.sin(t * 5) * 10, s * r * 1.3, r * 0.6); c.stroke(); } break;
    case 'icing': c.strokeStyle = c2; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12; c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85 + (i % 2) * 5); } c.stroke();
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * r * 0.3, r * 0.45, 4, 0, TAU); fill(['#ff7aa8', '#7ff0a0', '#7ab8ff'][i + 1]); } break;
    case 'crown': c.beginPath(); c.moveTo(-r * 0.5, -r * 0.78); c.lineTo(-r * 0.5, -r * 1.2); c.lineTo(-r * 0.25, -r * 0.98); c.lineTo(0, -r * 1.3); c.lineTo(r * 0.25, -r * 0.98); c.lineTo(r * 0.5, -r * 1.2); c.lineTo(r * 0.5, -r * 0.78); c.closePath(); fill(c2);
      c.beginPath(); c.arc(0, -r * 1.02, 4, 0, TAU); fill('#ffffff'); break;
    case 'tophat': c.fillStyle = c2; c.fillRect(-r * 0.4, -r * 1.5, r * 0.8, r * 0.65); c.fillRect(-r * 0.65, -r * 0.9, r * 1.3, r * 0.12); c.fillStyle = col; for (let i = 0; i < 3; i++) c.fillRect(-r * 0.4, -r * 1.4 + i * r * 0.2, r * 0.8, r * 0.07); break;
    case 'bow': for (const s of [-1, 1]) { tri(0, -r * 0.85, s * r * 0.55, -r * 1.2, s * r * 0.55, -r * 0.55); fill(c2); } c.beginPath(); c.arc(0, -r * 0.88, 6, 0, TAU); fill('#ffffff'); break;
    case 'shako': c.fillStyle = '#2a2a5a'; c.fillRect(-r * 0.4, -r * 1.45, r * 0.8, r * 0.7); c.fillStyle = c2; c.fillRect(-r * 0.45, -r * 0.85, r * 0.9, r * 0.1); c.beginPath(); c.arc(0, -r * 1.5, 6, 0, TAU); fill('#ffffff'); break;
    case 'tutu': c.beginPath(); c.ellipse(0, r * 0.35, r * 1.25, r * 0.3, 0, 0, TAU); fill(c2); c.beginPath(); c.arc(0, -r * 0.95, r * 0.22, 0, TAU); fill(col); break;
    case 'pendulum': { const a = Math.sin(t * 2.5) * 0.6; c.strokeStyle = c2; c.lineWidth = 3; c.beginPath(); c.moveTo(0, r * 0.2); c.lineTo(Math.sin(a) * r * 0.9, r * 0.2 + Math.cos(a) * r * 0.9); c.stroke(); c.beginPath(); c.arc(Math.sin(a) * r * 0.9, r * 0.2 + Math.cos(a) * r * 0.9, 8, 0, TAU); fill('#ffd27a'); break; }
    case 'key': c.save(); c.translate(r * 0.95, -r * 0.1); c.rotate(t * 3); c.fillStyle = c2; c.fillRect(-3, -3, 14, 6); c.beginPath(); c.ellipse(14, 0, 5, 9, 0, 0, TAU); fill(c2); c.restore(); break;
    case 'pipes': c.fillStyle = c2; for (const s of [-1, 1]) { c.fillRect(s * r * 0.55 - 6, -r * 1.25, 12, r * 0.5); } c.globalAlpha = 0.5; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.55, -r * 1.35 - ((t * 30) % 14), 7, 0, TAU); fill('#ffffff'); } c.globalAlpha = 1; break;
    case 'hourglass': c.beginPath(); c.moveTo(-r * 0.3, -r * 1.4); c.lineTo(r * 0.3, -r * 1.4); c.lineTo(-r * 0.3, -r * 0.8); c.lineTo(r * 0.3, -r * 0.8); c.closePath(); fill(c2); break;
    case 'gears': c.save(); c.rotate(t); c.fillStyle = c2; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.fillRect(-4, -r * 1.12, 8, r * 0.22); } c.restore(); break;
    case 'mask': c.beginPath(); c.ellipse(0, -r * 0.1, r * 0.75, r * 0.6, 0, 0, TAU); fill('#ffffff'); c.strokeStyle = c2; c.lineWidth = 3; c.beginPath(); c.moveTo(-r * 0.5, -r * 0.45); c.lineTo(-r * 0.2, -r * 0.3); c.moveTo(r * 0.5, -r * 0.45); c.lineTo(r * 0.2, -r * 0.3); c.stroke();
      for (const s of [-1, 1]) { tri(s * r * 0.3, -r * 0.75, s * r * 0.75, -r * 1.35, s * r * 0.85, -r * 0.6); fill(col); } break;
    case 'mane': for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.arc(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.9, r * 0.2, 0, TAU); fill(c2); } break;
    case 'umbrella': c.beginPath(); c.arc(0, -r * 0.35, r * 1.1, Math.PI, TAU); fill(col); c.strokeStyle = c2; c.lineWidth = 2; for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; c.beginPath(); c.moveTo(0, -r * 0.35); c.lineTo(Math.cos(a) * r * 1.1, -r * 0.35 + Math.sin(a) * r * 1.1); c.stroke(); } break;
    case 'tengu': c.beginPath(); c.moveTo(-r * 0.1, -r * 0.15); c.lineTo(face * r * 0.75, -r * 0.05); c.lineTo(r * 0.1, r * 0.08); c.closePath(); fill('#ff5a7a');
      c.fillStyle = c2; c.fillRect(-r * 0.3, -r * 1.05, r * 0.6, r * 0.25); break;
    case 'halo': c.strokeStyle = c2; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -r * 1.15, r * 0.6, r * 0.18, 0, 0, TAU); c.stroke(); glowAt(c, 0, -r * 1.15, r * 0.9, c2, 0.4); break;
    default: if (typeof drawBossLook2 === 'function') drawBossLook2(c, e, t, r, face, L, c2, col);   // Build 15 looks (stages2.js)
  }
}
