// The first stages, their enemies and bosses, and the Endless Nights twists. Build 15 adds five more stages in
// stages2.js and moves the Moonlit Shrine (last in this list) to the end, as Stage 10.
// Enemy behaviours (beh) are handled in game.js; shapes are drawn in draw.js.
Object.assign(ETYPES, {
  // Crystal Caverns
  crab:     { name: 'Shard Crab',     hp: 16, spd: 60,  dmg: 8,  r: 13, xp: 1, pc: '#8fd8ff', beh: 'split' },
  wisp:     { name: 'Echo Wisp',      hp: 10, spd: 70,  dmg: 6,  r: 11, xp: 1, pc: '#c9f2ff', beh: 'ranged', flyer: true },
  golem:    { name: 'Geode Golem',    hp: 60, spd: 34,  dmg: 15, r: 21, xp: 3, pc: '#9a86d8', beh: 'armor' },
  // Candy Cloud Kingdom
  hopper:   { name: 'Gumdrop Hopper', hp: 14, spd: 0,   dmg: 8,  r: 13, xp: 1, pc: '#ff9ad5', beh: 'hop' },
  sour:     { name: 'Sour Cloud',     hp: 12, spd: 52,  dmg: 6,  r: 14, xp: 1, pc: '#b8f27a', beh: 'poison', flyer: true },
  knight:   { name: 'Cookie Knight',  hp: 55, spd: 40,  dmg: 14, r: 18, xp: 3, pc: '#d9a066', beh: 'shield' },
  // Clockwork Tower
  mouse:    { name: 'Wind-up Mouse',  hp: 6,  spd: 112, dmg: 5,  r: 9,  xp: 1, pc: '#c9c9d9', beh: 'swarm' },
  sentry:   { name: 'Cog Sentry',     hp: 40, spd: 0,   dmg: 8,  r: 16, xp: 3, pc: '#d9a35b', beh: 'turret' },
  moth:     { name: 'Brass Moth',     hp: 14, spd: 70,  dmg: 9,  r: 13, xp: 1, pc: '#e0b050', beh: 'dive', flyer: true },
  // Moonlit Shrine
  fox:      { name: 'Shadow Fox',     hp: 16, spd: 76,  dmg: 9,  r: 13, xp: 1, pc: '#ff9f5a', beh: 'blink', flyer: true },
  lantern:  { name: 'Paper Lantern',  hp: 14, spd: 45,  dmg: 7,  r: 13, xp: 1, pc: '#ffd27a', beh: 'burst' },
  guardian: { name: 'Stone Guardian', hp: 80, spd: 30,  dmg: 18, r: 22, xp: 4, pc: '#a8a8b8', beh: 'tank' },
  // Themed ranged foes (Build 12): every stage now has something that shoots, so you have to weave.
  // Crystal Caverns keeps its Echo Wisps and Moonlit Shrine its Paper Lanterns (which burst into flames).
  // max = most of that foe alive at once, so the shooting never piles up into a bullet wall.
  spore:    { name: 'Puffcap',        hp: 18, spd: 40,  dmg: 7,  r: 14, xp: 2, pc: '#ff8fc8', beh: 'spore', max: 5 },
  cupcake:  { name: 'Cupcake Popper', hp: 20, spd: 48,  dmg: 8,  r: 14, xp: 2, pc: '#ffb3d9', beh: 'lob', max: 8 },
  cuckoo:   { name: 'Cuckoo Gunner',  hp: 16, spd: 84,  dmg: 7,  r: 13, xp: 2, pc: '#7ff0e0', beh: 'gunner', flyer: true, max: 8 },
  // Bosses: pat = attack patterns cycled in order
  mole:      { name: 'Prism Mole',             hp: 6000,  spd: 58, dmg: 22, r: 44, xp: 0, pc: '#9fd4ff', boss: true, pat: ['ring', 'dash', 'summon:crab'] },
  empress:   { name: 'Crystal Empress Opaline', hp: 24000, spd: 52, dmg: 30, r: 52, xp: 0, pc: '#bfe3ff', boss: true, final: true, pat: ['spiral', 'aimed', 'summon:golem', 'ring'] },
  ogre:      { name: 'Marshmallow Ogre',       hp: 7000,  spd: 50, dmg: 24, r: 48, xp: 0, pc: '#ffd6ec', boss: true, pat: ['dash', 'ring', 'summon:hopper'] },
  baron:     { name: 'Baron Bitterbon',        hp: 26000, spd: 54, dmg: 32, r: 50, xp: 0, pc: '#c08050', boss: true, final: true, pat: ['aimed', 'spiral', 'summon:knight', 'ring'] },
  clockboss: { name: 'Grandfather Clockwork',  hp: 8000,  spd: 46, dmg: 26, r: 50, xp: 0, pc: '#e0b050', boss: true, pat: ['ring', 'aimed', 'summon:mouse'] },
  machinist: { name: 'The Midnight Machinist', hp: 28000, spd: 56, dmg: 34, r: 50, xp: 0, pc: '#7ff0e0', boss: true, final: true, pat: ['spiral', 'summon:sentry', 'dash', 'aimed'] },
  foxes:     { name: 'Twin Moon Foxes',        hp: 4500,  spd: 80, dmg: 24, r: 40, xp: 0, pc: '#ffb37a', boss: true, pat: ['dash', 'aimed', 'ring'] },
  witch:     { name: 'Eclipse Witch Selene',   hp: 32000, spd: 54, dmg: 36, r: 54, xp: 0, pc: '#c79bff', boss: true, final: true, pat: ['spiral', 'ring', 'summon:fox', 'aimed', 'summon:lantern'] },
});
ETYPES.owl.pat = ['ring', 'dash']; ETYPES.queen.pat = ['spiral', 'summon:slime'];

// ground: base colour, light patches, grass, decor style; gimmick: stage terrain rule (game.js)
const STAGES = [
  { id: 'grove', name: 'Starlit Grove', sub: 'Moonlit forest, glowing mushrooms', color: '#7be08a', gimmick: 'none',
    ground: { base: '#143a31', patch: '#1f5a48', grass: '#2c7a5c', decor: 'trees', fly: ['#e8ff9a', '#ffd6f0'] },
    enemies: [['slime', 0, 5], ['bat', 50, 3], ['spore', 150, 0.7], ['stump', 150, 2]], swarm: ['bat', 'slime'], mid: 'owl', boss: 'queen',
    win: 'The grove is saved!' },
  { id: 'caverns', name: 'Crystal Caverns', sub: 'Shining crystals bounce your shots', color: '#9fd4ff', gimmick: 'crystals',
    ground: { base: '#1a1c3a', patch: '#2a3570', grass: '#3a4a8a', decor: 'crystals', fly: ['#bfe3ff', '#e6d0ff'] },
    enemies: [['crab', 0, 5], ['wisp', 50, 3], ['golem', 150, 2]], swarm: ['crab', 'wisp'], mid: 'mole', boss: 'empress',
    win: 'The caverns sparkle again!' },
  { id: 'candy', name: 'Candy Cloud Kingdom', sub: 'Sticky candy slows you down', color: '#ff9ad5', gimmick: 'sticky',
    ground: { base: '#3a2244', patch: '#5a3366', grass: '#ff9ad5', decor: 'candy', fly: ['#fff2a8', '#b8f27a'] },
    enemies: [['hopper', 0, 5], ['sour', 50, 3], ['cupcake', 70, 2], ['knight', 150, 2]], swarm: ['hopper', 'sour'], mid: 'ogre', boss: 'baron',
    win: 'Sweet victory!' },
  { id: 'tower', name: 'Clockwork Tower', sub: 'Conveyor belts carry you along', color: '#e0b050', gimmick: 'conveyor',
    ground: { base: '#26222c', patch: '#3a3242', grass: '#5a4a3a', decor: 'gears', fly: ['#ffd27a', '#7ff0e0'] },
    enemies: [['mouse', 0, 5], ['moth', 50, 3], ['cuckoo', 70, 2], ['sentry', 150, 1]], swarm: ['mouse', 'mouse'], mid: 'clockboss', boss: 'machinist',
    win: 'The tower chimes in your honour!' },
  { id: 'shrine', name: 'Moonlit Shrine', sub: 'Moonbeams make you stronger', color: '#c79bff', gimmick: 'moonbeam',
    ground: { base: '#161a36', patch: '#262c58', grass: '#3a4a7a', decor: 'shrine', fly: ['#fff2c8', '#ffb3d9'] },
    enemies: [['fox', 0, 4], ['lantern', 50, 3], ['guardian', 150, 2]], swarm: ['fox', 'lantern'], mid: 'foxes', boss: 'witch', far: 1.25,
    win: 'The eclipse is broken!' },
];

// Endless Nights: Night n adds the first (n-1) twists of a per-save shuffled order.
const TWISTS = {
  bursting:  { name: 'Bursting Slimes', desc: 'Small foes leave sticky puddles when defeated' },
  restless:  { name: 'Restless Flyers', desc: 'Flying foes are 30% faster' },
  elitehour: { name: 'Elite Hour', desc: 'A glowing elite appears every 60 seconds' },
  bloodmoon: { name: 'Blood Moon', desc: 'Bosses grow furious at half health' },
  thorny:    { name: 'Thorny Ground', desc: 'Brambles hurt you if you stand still' },
};
const nightMul = n => ({ hp: 1.6 ** (n - 1), dmg: 1.25 ** (n - 1), spawn: 1 + 0.1 * (n - 1), dust: 1.5 ** (n - 1) });
// Build 15 (ten stages): Stages 1-4 keep the old steps (+25% health, +12% damage each). From Clockwork Tower
// (index 3: 1.75 / 1.36) the curve rises evenly to the Moonlit Shrine, now Stage 10 (index 9), which keeps
// exactly its old values (2.00 / 1.48). Stages 5-9 bridge the gap with no cliff; their foes add more shots.
const stageMul = s => s <= 3 ? { hp: 1 + 0.25 * s, dmg: 1 + 0.12 * s }
  : { hp: 1.75 + 0.25 * Math.min(1, (s - 3) / 6), dmg: 1.36 + 0.12 * Math.min(1, (s - 3) / 6) };

// Terrain features are derived from the same tile hash for drawing and for collision.
const TILE = 200;
function terrainAt(tx, ty, gim) {
  if (gim === 'crystals' && hsh(tx, ty, 81) < 0.32) return { k: 'crystal', x: tx * TILE + 30 + hsh(tx, ty, 82) * 140, y: ty * TILE + 30 + hsh(tx, ty, 83) * 140, r: 20 + hsh(tx, ty, 84) * 14 };
  if (gim === 'sticky' && hsh(tx, ty, 85) < 0.3) return { k: 'sticky', x: tx * TILE + 50 + hsh(tx, ty, 86) * 100, y: ty * TILE + 50 + hsh(tx, ty, 87) * 100, r: 40 + hsh(tx, ty, 88) * 22 };
  if (gim === 'conveyor' && hsh(tx, ty, 89) < 0.26) { const d = (hsh(tx, ty, 90) * 4) | 0; return { k: 'belt', x: tx * TILE + 100, y: ty * TILE + 100, w: 150, h: 46, dx: [1, -1, 0, 0][d], dy: [0, 0, 1, -1][d] }; }
  return typeof terrainAt2 === 'function' ? terrainAt2(tx, ty, gim) : null;   // Build 15 stages (stages2.js)
}
function terrainNear(x, y, fn, gim) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const t = terrainAt(tx + i, ty + j, gim); if (t) fn(t); }
}

// Solid scenery: trees (Starlit Grove), lollipops (Candy Cloud Kingdom), stone lanterns (Moonlit Shrine), and since
// Build 15 snowy pines (Aurora Snowfield) and book stacks (Enchanted Library).
// Positions come from the same tile hash the floor painter uses (drawGround/drawDecor in draw.js), so what
// you see is exactly what blocks you. Each is a circle over the drawn trunk and canopy.
function solidAt(tx, ty, dec) {
  const h = k => hsh(tx, ty, k), bx = tx * TILE, by = ty * TILE;
  if (dec === 'trees') return h(7) < 0.11 ? { x: bx + 40 + h(60) * (TILE - 80), y: by + 40 + h(61) * (TILE - 80) - 12, r: 30 } : null;
  if (dec === 'candy') return h(4) < 0.22 ? { x: bx + h(30) * TILE, y: by + h(31) * TILE - 16, r: 18 } : null;
  if (dec === 'shrine') return h(4) < 0.16 ? { x: bx + h(30) * TILE, y: by + h(31) * TILE - 14, r: 17 } : null;
  if (dec === 'snow') return h(4) < 0.13 ? { x: bx + h(30) * TILE, y: by + h(31) * TILE - 16, r: 16 } : null;      // snowy pines (Build 15)
  if (dec === 'library') return h(4) < 0.15 ? { x: bx + h(30) * TILE, y: by + h(31) * TILE - 12, r: 17 } : null;   // book stacks (Build 15)
  return null;
}
function solidsNear(x, y, fn) {
  const dec = STAGE.ground.decor; if (dec !== 'trees' && dec !== 'candy' && dec !== 'shrine' && dec !== 'snow' && dec !== 'library') return;
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const t = solidAt(tx + i, ty + j, dec); if (t) fn(t); }
}
// Push a circle (o.x, o.y, radius r) out of any solid it overlaps.
function pushOutOfSolids(o, r) {
  solidsNear(o.x, o.y, t => {
    let ox = o.x - t.x, oy = o.y - t.y, d = Math.hypot(ox, oy);
    if (d < 0.01) { o.x = t.x; o.y = t.y + t.r + r; return; }   // dead centre: step out toward the viewer
    const m = t.r + r - d; if (m > 0) { o.x += ox / d * m; o.y += oy / d * m; } });
}
