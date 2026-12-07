// Build 15: ten stages. Five new environments sit between Clockwork Tower and the Moonlit Shrine, which moves from
// Stage 5 to Stage 10 with its tuning unchanged. Each new stage has its own foes, terrain rule, ground art, and a
// boss pool of 5 minibosses and 5 main bosses (the first of each is the stage's original).
//
// Difficulty bridge: the Shrine is hard mostly because of enemy shot density (Paper Lanterns burst into 8 flames).
// Stages 5 to 9 add shots step by step: Stage 5 has a few slow pearl shooters, Stage 9 comes close to the Shrine.
// Every shooter has a `max` (most alive at once), like the Build 12 ranged foes.
//
// Hooks (all tiny calls from shared files): BEH2 (enemy behaviours, game.js updateEnemies), KILL2 (on-defeat effects,
// game.js kill), stageTick2 (terrain movement, wind, pages; game.js update), drawStage2 (moving terrain art; game.js
// renderScene), terrainAt2 (stages.js terrainAt), drawDecor2 / drawTerrain2 / drawMonster2 (draw.js), drawBossLook2
// (bosses.js), migrateStages10 (save.js). Health and damage per stage come from stageMul (stages.js).

// ---------- Foes ----------
Object.assign(ETYPES, {
  // Seafoam Lagoon: a few slow shooters
  jellyfloat: { name: 'Bubble Jelly',      hp: 12, spd: 56,  dmg: 8,  r: 13, xp: 1, pc: '#9ff3e0', beh: 'drift', flyer: true },
  eel:        { name: 'Ribbon Eel',        hp: 10, spd: 96,  dmg: 7,  r: 11, xp: 1, pc: '#7fd8c8', beh: 'weave' },
  clam:       { name: 'Pearl Clam',        hp: 22, spd: 40,  dmg: 8,  r: 14, xp: 2, pc: '#ffc9a8', beh: 'clam', max: 10 },
  turtle:     { name: 'Snapshell Turtle',  hp: 70, spd: 32,  dmg: 16, r: 21, xp: 3, pc: '#7fbf9a', beh: 'shellup' },
  // Sky Garden Isles
  seedling:   { name: 'Dandelion Puff',    hp: 9,  spd: 74,  dmg: 7,  r: 12, xp: 1, pc: '#fff6d8', beh: 'seeds', flyer: true },
  bee:        { name: 'Bumble Guard',      hp: 16, spd: 72,  dmg: 9,  r: 13, xp: 1, pc: '#ffd34f', beh: 'dive', flyer: true },
  kite:       { name: 'Kite Sprite',       hp: 18, spd: 70,  dmg: 7,  r: 14, xp: 2, pc: '#ff9ad5', beh: 'kite', flyer: true, max: 6 },
  topiary:    { name: 'Topiary Bear',      hp: 70, spd: 34,  dmg: 16, r: 21, xp: 3, pc: '#5fb36b', beh: 'regrow' },
  // Midnight Carnival
  imp:        { name: 'Confetti Imp',      hp: 9,  spd: 96,  dmg: 7,  r: 11, xp: 1, pc: '#c79bff', beh: 'weave' },
  balloon:    { name: 'Balloon Pup',       hp: 12, spd: 60,  dmg: 7,  r: 13, xp: 1, pc: '#ff7a9c', beh: 'pop', flyer: true },
  jack:       { name: 'Jack-in-the-Box',   hp: 26, spd: 44,  dmg: 8,  r: 15, xp: 2, pc: '#ffd27a', beh: 'jack', max: 4 },
  horse:      { name: 'Carousel Horse',    hp: 72, spd: 40,  dmg: 17, r: 20, xp: 3, pc: '#fff2e0', beh: 'charge' },
  // Aurora Snowfield
  snowbun:    { name: 'Snow Bunny',        hp: 14, spd: 0,   dmg: 8,  r: 13, xp: 1, pc: '#f4f8ff', beh: 'hop' },
  penguin:    { name: 'Penguin Slider',    hp: 16, spd: 66,  dmg: 9,  r: 13, xp: 1, pc: '#33456a', beh: 'slide' },
  frostsprite:{ name: 'Frost Sprite',      hp: 16, spd: 72,  dmg: 7,  r: 12, xp: 2, pc: '#9fe8ff', beh: 'frost', flyer: true, max: 13 },
  yeti:       { name: 'Snow Yeti',         hp: 80, spd: 32,  dmg: 18, r: 22, xp: 4, pc: '#e6f0ff', beh: 'throw', max: 4 },
  // Enchanted Library: close to the Shrine's shot density
  tome:       { name: 'Flapping Tome',     hp: 14, spd: 78,  dmg: 9,  r: 13, xp: 1, pc: '#c86a7a', beh: 'dive', flyer: true },
  inkblot:    { name: 'Ink Blot',          hp: 14, spd: 48,  dmg: 7,  r: 13, xp: 1, pc: '#5a4a8a', beh: 'inkburst' },
  quill:      { name: 'Quill Sprite',      hp: 16, spd: 80,  dmg: 7,  r: 12, xp: 2, pc: '#fff4e0', beh: 'quill', flyer: true, max: 8 },
  grimoire:   { name: 'Grimoire Golem',    hp: 80, spd: 30,  dmg: 18, r: 22, xp: 4, pc: '#8a6a9a', beh: 'pages', max: 3 },
});

// ---------- Stages ----------
const STAGES2 = [
  { id: 'lagoon', name: 'Seafoam Lagoon', sub: 'Tide currents drift you sideways', color: '#7fe0d0', gimmick: 'tide',
    ground: { base: '#12333f', patch: '#1d4f5e', grass: '#2f7a7a', decor: 'lagoon', fly: ['#bff8ee', '#ffd6f0'] },
    enemies: [['jellyfloat', 0, 5], ['eel', 50, 3], ['clam', 50, 2.5], ['turtle', 150, 2]], swarm: ['jellyfloat', 'eel'], mid: 'pearlcrab', boss: 'coralie',
    win: 'The lagoon shimmers again!' },
  { id: 'sky', name: 'Sky Garden Isles', sub: 'Wind gusts push shots and foes', color: '#a8e6ff', gimmick: 'wind',
    ground: { base: '#1d3350', patch: '#2b4a70', grass: '#7fc8a8', decor: 'sky', fly: ['#fff6c8', '#bfe3ff'] },
    enemies: [['seedling', 0, 5], ['bee', 50, 3], ['kite', 60, 2], ['topiary', 150, 2]], swarm: ['bee', 'seedling'], mid: 'gustgriffin', boss: 'zephyra',
    win: 'The sky gardens bloom!' },
  { id: 'carnival', name: 'Midnight Carnival', sub: 'Spinning rides fling you off', color: '#ff7ab8', gimmick: 'rides',
    ground: { base: '#24163a', patch: '#3f2458', grass: '#ffd27a', decor: 'carnival', fly: ['#ffe27a', '#7ff0e0'] },
    enemies: [['imp', 0, 5], ['balloon', 40, 3], ['jack', 60, 2], ['horse', 150, 2]], swarm: ['imp', 'balloon'], mid: 'ringmaster', boss: 'carouselking',
    win: 'The carnival lights shine for you!' },
  { id: 'snow', name: 'Aurora Snowfield', sub: 'Icy patches make you slide', color: '#bfe8ff', gimmick: 'ice',
    ground: { base: '#1c2a48', patch: '#2c4470', grass: '#e6f6ff', decor: 'snow', fly: ['#9ff3e0', '#e6d0ff'] },
    enemies: [['snowbun', 0, 5], ['penguin', 50, 3], ['frostsprite', 45, 4], ['yeti', 150, 1.5]], swarm: ['penguin', 'snowbun'], mid: 'snowowl', boss: 'borealis',
    win: 'The aurora dances in your honour!' },
  { id: 'library', name: 'Enchanted Library', sub: 'Ink slows you; floating pages block enemy shots', color: '#ffb38a', gimmick: 'ink',
    ground: { base: '#221a2e', patch: '#3a2a4a', grass: '#c9a06b', decor: 'library', fly: ['#ffd27a', '#e6d0ff'] },
    enemies: [['tome', 0, 4], ['inkblot', 30, 3], ['quill', 50, 2.5], ['grimoire', 150, 1.5]], swarm: ['tome', 'inkblot'], mid: 'librarian', boss: 'archivist',
    win: 'Every story ends happily!' },
];
STAGES.splice(4, 0, ...STAGES2);   // the Moonlit Shrine is now the tenth stage (index 9)

// Boss shot damage (before Night and stage multipliers) was 12 + 4 per stage index. Stages 1-4 keep that; the
// Shrine keeps its old 28, and Stages 5-9 step evenly from 24 toward it.
const bossShotBase = s => s <= 3 ? 12 + 4 * s : 24 + 4 * Math.min(1, (s - 3) / 6);

// ---------- Boss pools ----------
// Health and damage step up from Clockwork Tower's bosses (8,000 / 28,000) toward the Shrine's (9,000 for the fox pair / 32,000).
const BOSS_POOLS2 = [
  { mid: ['pearlcrab', 'pufferprince', 'seahorse', 'octoling', 'starfishstar'], boss: ['coralie', 'leviathan', 'moonwhale', 'krakenette', 'shellsiren'] },
  { mid: ['gustgriffin', 'cloudram', 'windchime', 'gnomechief', 'hummingbird'], boss: ['zephyra', 'petaldragon', 'gardengolem', 'thunderbird', 'windmillwarden'] },
  { mid: ['ringmaster', 'jugglebear', 'tightropecat', 'flossclown', 'fortune'], boss: ['carouselking', 'harlequin', 'balloonbaron', 'ferrisgolem', 'magician'] },
  { mid: ['snowowl', 'glacierbear', 'snowman', 'aurorafox', 'iciclewraith'], boss: ['borealis', 'mammoth', 'snowglobe', 'yetiking', 'frostelk'] },
  { mid: ['librarian', 'bookworm', 'candleghost', 'inkwellimp', 'bookendlion'], boss: ['archivist', 'storydragon', 'inkqueen', 'sphinx', 'papercrane'] },
];
BOSS_POOLS.splice(4, 0, ...BOSS_POOLS2);
Object.assign(ETYPES, {
  // ---- Seafoam Lagoon ----
  pearlcrab: bossDef('Pearlback Crab', 8200, 50, 27, 48, '#ffb08a', ['ring:12', 'dash', 'summon:clam:3'], { body: 'wide', acc: 'claws', c2: '#fff6f0' }),
  pufferprince: bossDef('Puffer Prince', 7600, 56, 26, 46, '#ffe27a', ['burst', 'aimed:5'], { body: 'round', acc: 'spikes', c2: '#fff2c8' }),
  seahorse: bossDef('Seahorse Herald', 7800, 64, 26, 44, '#ff9ad5', ['orbit', 'aimed:5', 'dash', 'summon:eel:6'], { body: 'tall', acc: 'fins', c2: '#ffd6f0' }),
  octoling: bossDef('Inkling Octopus', 8000, 52, 26, 48, '#c79bff', ['mines', 'ring:12', 'summon:jellyfloat:6'], { body: 'round', acc: 'tentacles', c2: '#e6d0ff', eyes: 'sleepy' }),
  starfishstar: bossDef('Starfish Star', 7600, 60, 26, 44, '#ff9a5a', ['flower', 'dash'], { body: 'round', acc: 'starfish', c2: '#ffd27a', eyes: 'star' }),
  coralie: bossDef('Queen Coralie', 28500, 54, 34, 54, '#7fe0d0', ['spiral', 'summon:turtle:4', 'aimed:5', 'ring:14'], { body: 'tall', acc: 'coral', c2: '#ff9ac0' }, FINAL_BOSS),
  leviathan: bossDef('Lagoon Leviathan', 29000, 46, 36, 60, '#4fa8c8', ['wall', 'summon:eel:10', 'ring:16'], { body: 'wide', acc: 'fins', c2: '#bff8ee' }, FINAL_BOSS),
  moonwhale: bossDef('Moonlit Whale', 28500, 44, 34, 60, '#6a8ad8', ['rain', 'double', 'summon:jellyfloat:8'], { body: 'wide', acc: 'spout', c2: '#dfe6ff', eyes: 'sleepy' }, FINAL_BOSS),
  krakenette: bossDef('Krakenette', 28000, 56, 34, 54, '#b48cff', ['orbit', 'mines', 'summon:clam:3', 'aimed:5'], { body: 'round', acc: 'tentacles', c2: '#e6d0ff' }, FINAL_BOSS),
  shellsiren: bossDef('Shell Siren', 28000, 58, 34, 52, '#ffc9a8', ['flower', 'burst', 'dash', 'summon:turtle:2'], { body: 'tall', acc: 'pearl', c2: '#fff6f0', eyes: 'star' }, FINAL_BOSS),
  // ---- Sky Garden Isles ----
  gustgriffin: bossDef('Gust Griffin', 8400, 64, 27, 46, '#ffd9a0', ['dash', 'aimed:5', 'summon:bee:5'], { body: 'round', acc: 'wings', c2: '#fff6e0' }, { flyer: true }),
  cloudram: bossDef('Cloud Ram', 8800, 54, 28, 48, '#f4f8ff', ['dash', 'ring:14'], { body: 'cloud', acc: 'ramhorns', c2: '#c9a6ff' }),
  windchime: bossDef('Windchime Spirit', 7800, 58, 26, 44, '#bfe3ff', ['orbit', 'rain'], { body: 'tall', acc: 'chimes', c2: '#ffe27a', eyes: 'sleepy' }, { flyer: true }),
  gnomechief: bossDef('Garden Gnome Chief', 8400, 52, 28, 44, '#7ab8ff', ['wall', 'summon:topiary:2', 'aimed:5'], { body: 'round', acc: 'gnomehat', c2: '#ffffff' }),
  hummingbird: bossDef('Jewel Hummingbird', 7800, 74, 24, 42, '#7ff0a0', ['aimed:5', 'dash', 'flower'], { body: 'round', acc: 'wings', c2: '#ff7ab8', eyes: 'star' }, { flyer: true }),
  zephyra: bossDef('Empress Zephyra', 29000, 56, 35, 54, '#a8e6ff', ['spiral', 'summon:kite:4', 'wall', 'ring:14'], { body: 'tall', acc: 'crown', c2: '#fff6c8' }, FINAL_BOSS),
  petaldragon: bossDef('Petal Storm Dragon', 29500, 58, 36, 56, '#ff9ad5', ['flower', 'burst', 'dash', 'summon:seedling:8'], { body: 'round', acc: 'horns', c2: '#ffd6f0', eyes: 'star' }, FINAL_BOSS),
  gardengolem: bossDef('Grand Garden Golem', 30000, 44, 37, 60, '#7fbf7a', ['wall', 'summon:topiary:4', 'ring:16'], { body: 'wide', acc: 'leaves', c2: '#ffb3d9' }, FINAL_BOSS),
  thunderbird: bossDef('Thunderbird', 28500, 62, 34, 52, '#ffe27a', ['aimed:7', 'double', 'summon:bee:6'], { body: 'round', acc: 'wings', c2: '#7ab8ff' }, { final: true, flyer: true }),
  windmillwarden: bossDef('Windmill Warden', 29000, 50, 35, 56, '#d9c9a8', ['orbit', 'rain', 'summon:kite:3', 'aimed:5'], { body: 'tall', acc: 'windmill', c2: '#ff9ad5' }, FINAL_BOSS),
  // ---- Midnight Carnival ----
  ringmaster: bossDef('Ringmaster Rabbit', 8600, 58, 28, 46, '#ff5a7a', ['ring:14', 'aimed:5', 'summon:imp:6'], { body: 'tall', acc: 'bunnyhat', c2: '#ffe27a' }),
  jugglebear: bossDef('Juggling Bear', 8800, 52, 28, 48, '#c8864a', ['burst', 'ring:12'], { body: 'round', acc: 'juggle', c2: '#ff7ab8' }),
  tightropecat: bossDef('Tightrope Cat', 8200, 70, 26, 44, '#c9a6ff', ['dash', 'flower'], { body: 'tall', acc: 'foxears', c2: '#ffd6f0', eyes: 'sleepy' }),
  flossclown: bossDef('Candy Floss Clown', 8400, 56, 27, 46, '#ffb3d9', ['rain', 'summon:balloon:6', 'aimed:5'], { body: 'round', acc: 'clownhair', c2: '#7ff0e0' }),
  fortune: bossDef('Madame Fortune', 8200, 54, 26, 44, '#9f7aff', ['orbit', 'mines'], { body: 'tall', acc: 'crystalball', c2: '#bfe3ff', eyes: 'one' }),
  carouselking: bossDef('The Carousel King', 30000, 52, 36, 56, '#ffd27a', ['spiral', 'summon:horse:3', 'double', 'aimed:7'], { body: 'wide', acc: 'carousel', c2: '#ff7ab8' }, FINAL_BOSS),
  harlequin: bossDef('Harlequin Queen', 30000, 58, 35, 52, '#ff5a7a', ['wall', 'aimed:7', 'summon:imp:8', 'ring:14'], { body: 'tall', acc: 'jester', c2: '#9f7aff' }, FINAL_BOSS),
  balloonbaron: bossDef('Balloon Baron', 29500, 48, 34, 56, '#7ab8ff', ['burst', 'summon:balloon:8', 'rain'], { body: 'round', acc: 'balloons', c2: '#ffe27a' }, { final: true, flyer: true }),
  ferrisgolem: bossDef('Ferris Wheel Golem', 30500, 44, 37, 60, '#c79bff', ['orbit', 'double', 'summon:jack:2'], { body: 'wide', acc: 'ferris', c2: '#ffe27a' }, FINAL_BOSS),
  magician: bossDef('Midnight Magician', 29500, 58, 35, 54, '#6a7aff', ['teleport', 'flower', 'summon:imp:6', 'aimed:5'], { body: 'tall', acc: 'tophat', c2: '#ffffff', eyes: 'star' }, FINAL_BOSS),
  // ---- Aurora Snowfield ----
  snowowl: bossDef('Snowy Owl Sentinel', 8800, 62, 28, 46, '#f4f8ff', ['ring:14', 'dash', 'summon:snowbun:6'], { body: 'round', acc: 'wings', c2: '#bfe3ff', eyes: 'star' }, { flyer: true }),
  glacierbear: bossDef('Glacier Bear', 9200, 50, 30, 50, '#bfe8ff', ['dash', 'aimed:5', 'ring:14', 'summon:penguin:4'], { body: 'round', acc: 'earmuffs', c2: '#ff9ad5' }),
  snowman: bossDef('Sir Snowman', 8600, 48, 28, 48, '#ffffff', ['wall', 'burst', 'aimed:5'], { body: 'round', acc: 'scarf', c2: '#ff5a7a' }),
  aurorafox: bossDef('Aurora Fox', 8400, 70, 27, 44, '#9ff3e0', ['aimed:5', 'teleport', 'summon:frostsprite:3'], { body: 'round', acc: 'foxears', c2: '#e6d0ff', eyes: 'sleepy' }),
  iciclewraith: bossDef('Icicle Wraith', 8400, 58, 27, 44, '#c9d8ff', ['rain', 'orbit'], { body: 'tall', acc: 'icicles', c2: '#ffffff' }, { flyer: true }),
  borealis: bossDef('Aurora Queen Borealis', 31000, 54, 36, 54, '#9fe8ff', ['spiral', 'summon:yeti:3', 'aimed:7', 'ring:16'], { body: 'tall', acc: 'aurora', c2: '#c79bff' }, FINAL_BOSS),
  mammoth: bossDef('Woolly Mammoth', 32000, 44, 38, 60, '#a88a7a', ['dash', 'wall', 'summon:penguin:8'], { body: 'wide', acc: 'tusks', c2: '#fff6f0' }, FINAL_BOSS),
  snowglobe: bossDef('Snowglobe Sprite', 30500, 52, 35, 54, '#bfe3ff', ['double', 'rain', 'summon:frostsprite:3'], { body: 'round', acc: 'globe', c2: '#ffffff', eyes: 'sleepy' }, FINAL_BOSS),
  yetiking: bossDef('Yeti King', 31500, 50, 37, 58, '#e6f0ff', ['burst', 'summon:yeti:3', 'ring:16', 'dash'], { body: 'wide', acc: 'crown', c2: '#7ab8ff' }, FINAL_BOSS),
  frostelk: bossDef('Frost Elk', 31000, 60, 36, 54, '#dfe6ff', ['flower', 'aimed:7', 'dash', 'summon:snowbun:8'], { body: 'tall', acc: 'antlers', c2: '#9fe8ff', eyes: 'star' }, FINAL_BOSS),
  // ---- Enchanted Library ----
  librarian: bossDef('Owl Librarian', 9000, 56, 28, 46, '#c9a06b', ['ring:14', 'aimed:5', 'summon:tome:6'], { body: 'round', acc: 'glasses', c2: '#fff2c8' }),
  bookworm: bossDef('Bookworm', 9200, 54, 29, 48, '#9fe07a', ['dash', 'aimed:5', 'ring:12', 'summon:inkblot:4'], { body: 'wide', acc: 'book', c2: '#ff9ac0' }),
  candleghost: bossDef('Candle Ghost', 8600, 58, 27, 44, '#fff2c8', ['orbit', 'rain'], { body: 'tall', acc: 'candle', c2: '#ffb347', eyes: 'sleepy' }, { flyer: true }),
  inkwellimp: bossDef('Inkwell Imp', 8600, 62, 27, 44, '#7a6ac8', ['burst', 'aimed:5', 'summon:quill:2'], { body: 'round', acc: 'quill', c2: '#c9a6ff' }),
  bookendlion: bossDef('Bookend Lion', 9200, 52, 29, 48, '#e0b050', ['wall', 'ring:14'], { body: 'round', acc: 'mane', c2: '#a86a4a' }),
  archivist: bossDef('The Grand Archivist', 31500, 54, 36, 54, '#d9b8ff', ['spiral', 'summon:grimoire:2', 'wall', 'ring:14'], { body: 'tall', acc: 'wizardhat', c2: '#ffe27a', eyes: 'star' }, FINAL_BOSS),
  storydragon: bossDef('Storybook Dragon', 32000, 56, 37, 56, '#ff7a7a', ['flower', 'burst', 'aimed:7', 'summon:tome:6'], { body: 'round', acc: 'horns', c2: '#fff2c8' }, FINAL_BOSS),
  inkqueen: bossDef('Ink Queen Sepia', 31500, 52, 36, 54, '#6a5a9a', ['wall', 'aimed:7', 'summon:inkblot:6', 'double'], { body: 'tall', acc: 'veil', c2: '#c9a6ff' }, FINAL_BOSS),
  sphinx: bossDef('Chronicle Sphinx', 32000, 48, 37, 58, '#e0c080', ['double', 'rain', 'summon:quill:3'], { body: 'wide', acc: 'book', c2: '#7a5a9a', eyes: 'sleepy' }, FINAL_BOSS),
  papercrane: bossDef('Thousand Crane', 30500, 62, 35, 52, '#fff6f0', ['orbit', 'aimed:7', 'teleport', 'summon:tome:6'], { body: 'round', acc: 'crane', c2: '#ff9ac0' }, { final: true, flyer: true }),
});
// Attack tempo for the new pools, the same way as bosses.js does for the first five: match the stage original's
// threat score, then a measured correction (simulated 50-second fights, a player circling at 170 px, Night 1)
// so the damage she takes per second is close to the stage original's. Placeholder: retune after real play.
for (const pool of BOSS_POOLS2) for (const k of ['mid', 'boss']) { const t0 = bossThreat(pool[k][0]); for (const id of pool[k]) BOSS_TEMPO[id] = Math.min(1.75, Math.max(0.55, t0 / bossThreat(id))); }
const BOSS_TUNE2 = { pufferprince: 2.45, seahorse: 1.6, octoling: 2.37, starfishstar: 1.26, leviathan: 0.91, moonwhale: 0.81, krakenette: 0.76, shellsiren: 1,
  cloudram: 0.5, windchime: 0.25, gnomechief: 0.79, hummingbird: 0.47, petaldragon: 1.97, gardengolem: 1.25, thunderbird: 1.85, windmillwarden: 1,
  jugglebear: 0.27, tightropecat: 0.59, flossclown: 0.69, fortune: 0.41, harlequin: 1.97, balloonbaron: 1, ferrisgolem: 0.55, magician: 1.38,
  glacierbear: 1, snowman: 2.15, aurorafox: 0.42, iciclewraith: 0.41, mammoth: 2.34, snowglobe: 0.81, yetiking: 1, frostelk: 2.6,
  bookworm: 0.82, candleghost: 0.28, inkwellimp: 0.48, bookendlion: 0.61, storydragon: 2.6, inkqueen: 2.6, sphinx: 1.16, papercrane: 2.6 };
Object.assign(BOSS_TUNE, BOSS_TUNE2);
for (const id in BOSS_TUNE2) BOSS_TEMPO[id] *= BOSS_TUNE2[id];

// ---------- Terrain ----------
// Static features come from the tile hash (like crystals, sticky candy and belts) and are painted into the cached
// floor. Moving things (wind streaks, floating pages, the spinning horses on rides) are drawn each frame by drawStage2.
function terrainAt2(tx, ty, gim) {
  const h = k => hsh(tx, ty, k);
  if (gim === 'tide' && h(91) < 0.3) return { k: 'current', x: tx * TILE + 100, y: ty * TILE + 45 + h(92) * 110, w: 176, h: 70, dx: h(93) < 0.5 ? -1 : 1 };
  if (gim === 'rides' && h(94) < 0.17) return { k: 'ride', x: tx * TILE + 100, y: ty * TILE + 100, r: 60 + h(95) * 16, spin: h(96) < 0.5 ? -1 : 1 };
  if (gim === 'ice' && h(97) < 0.34) { const rx = 62 + h(98) * 34; return { k: 'ice', x: tx * TILE + 70 + h(99) * 60, y: ty * TILE + 60 + h(100) * 80, rx, ry: rx * 0.62 }; }
  if (gim === 'ink' && h(101) < 0.28) return { k: 'ink', x: tx * TILE + 50 + h(102) * 100, y: ty * TILE + 50 + h(103) * 100, r: 34 + h(104) * 16 };
  return null;
}
const inside2 = (t, x, y, pad = 0) => t.k === 'current' ? ((x - t.x) / (t.w / 2)) ** 2 + ((y - t.y) / (t.h / 2)) ** 2 < 1
  : t.k === 'ice' ? ((x - t.x) / t.rx) ** 2 + ((y - t.y) / t.ry) ** 2 < 1 : (x - t.x) ** 2 + (y - t.y) ** 2 < (t.r + pad) ** 2;

// Per-run state of the new terrain rules; reset when a new run starts.
let S2 = { run: null };
function s2State() {
  if (S2.run !== RUN) S2 = { run: RUN, vx: 0, vy: 0, fx: 0, fy: 0, rideT: 0, windT: 4, wa: 0, wx: 0, wy: 0, ww: 0, pages: [], pageT: 1, on: null };
  return S2;
}
const WIND = { every: 9, warn: 1.2, gust: 3.2, force: 150 };
// Called from update() right after her own movement. (ix, iy) = stick, spd = her speed this frame.
function stageTick2(dt, ix, iy, spd) {
  const g = STAGE.gimmick; if (!RUN || !['tide', 'wind', 'rides', 'ice', 'ink'].includes(g)) return;
  const S = s2State(); S.on = null;
  if (g === 'tide') terrainNear(P.x, P.y, t => { if (inside2(t, P.x, P.y)) { P.x += t.dx * 92 * dt; S.on = 'current'; } }, g);
  if (g === 'ink') terrainNear(P.x, P.y, t => { if (!S.on && inside2(t, P.x, P.y)) { P.x -= ix * spd * 0.5 * dt; P.y -= iy * spd * 0.5 * dt; S.on = 'ink'; } }, g);   // half speed
  if (g === 'ice') {   // on ice her speed follows the stick slowly, so she glides on and turns wide
    let ice = false; terrainNear(P.x, P.y, t => { if (inside2(t, P.x, P.y)) ice = true; }, g);
    const k = 1 - Math.exp(-(ice ? 1.4 : 14) * dt), wx = P.moving ? ix * spd : 0, wy = P.moving ? iy * spd : 0;
    S.vx += (wx - S.vx) * k; S.vy += (wy - S.vy) * k;
    P.x += (S.vx - wx) * dt; P.y += (S.vy - wy) * dt; if (ice) S.on = 'ice';
  }
  if (g === 'rides') {   // a ride carries her round and outward; stay on for 0.7 s and it flings her off
    let on = null; terrainNear(P.x, P.y, t => { if (!on && inside2(t, P.x, P.y)) on = t; }, g);
    if (on) {
      const ox = P.x - on.x, oy = P.y - on.y, d = Math.hypot(ox, oy) || 1, nx = ox / d, ny = oy / d, tan = on.spin * (50 + 120 * d / on.r);
      P.x += (-ny * tan + nx * 25) * dt; P.y += (nx * tan + ny * 25) * dt; S.on = 'ride';
      if ((S.rideT += dt) > 0.7) { S.rideT = -0.6; S.fx = (nx - ny * on.spin * 0.6) * 430; S.fy = (ny + nx * on.spin * 0.6) * 430; burst(P.x, P.y, '#ffe27a', 10, 160, 'star'); }
    } else S.rideT = Math.max(0, S.rideT - dt * 2);
    const dec = Math.exp(-3 * dt); P.x += S.fx * dt; P.y += S.fy * dt; S.fx *= dec; S.fy *= dec;
  }
  if (g === 'wind') {   // every 9 s: 1.2 s of warning streaks, then a 3.2 s gust that pushes foes and every shot
    S.windT -= dt;
    if (S.windT <= 0) { S.windT = WIND.every; S.wa = Math.random() * TAU; }
    const ph = WIND.every - S.windT;   // time since this cycle began
    S.ww = ph < WIND.warn ? 0 : ph < WIND.warn + WIND.gust ? Math.min(1, (ph - WIND.warn) * 3, (WIND.warn + WIND.gust - ph) * 3) : 0;
    S.warn = ph < WIND.warn && S.windT < WIND.every;
    S.wx = Math.cos(S.wa) * WIND.force * S.ww; S.wy = Math.sin(S.wa) * WIND.force * S.ww;
    if (S.ww > 0) {
      for (const e of enemies) if (!e.dead && !e.boss) { const k = e.heavy ? 0.3 : e.flyer ? 1.2 : 0.8; e.x += S.wx * k * dt; e.y += S.wy * k * dt; }
      for (const b of ebullets) { b.x += S.wx * 0.6 * dt; b.y += S.wy * 0.6 * dt; }
      for (const b of bullets) { b.x += S.wx * 0.5 * dt; b.y += S.wy * 0.5 * dt; }
    }
  }
  if (g === 'ink') {   // floating pages drift near her and soak up enemy shots (8 each), then crumple
    S.pageT -= dt;
    if (S.pageT <= 0 && S.pages.length < 5) { S.pageT = 2.4; const a = Math.random() * TAU, d = rand(90, 230); S.pages.push({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, vx: rand(-14, 14), vy: rand(-14, 14), a: rand(-0.5, 0.5), life: 10, max: 10, hits: 0, ph: Math.random() * TAU, dead: false }); }
    for (const p of S.pages) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.life <= 0 || p.hits >= 8) { p.dead = true; burst(p.x, p.y, '#fff2dc', 8, 110); continue; }
      for (const b of ebullets) if (!b.dead && b.life > 0 && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < (22 + b.r) ** 2) { b.dead = true; b.life = -1; b.split = undefined; p.hits++; part(b.x, b.y, 0, -30, 0.4, 3, '#fff2dc'); }
    }
    sweep(S.pages);
  }
}

// ---------- Behaviours (called from updateEnemies; return [mx, my, speed] to steer, or nothing) ----------
const BEH2 = {
  drift(e, dt, d, ux, uy, sp) { const w = Math.sin(T * 2.2 + e.ph) * 0.8; return nrm2(ux - uy * w, uy + ux * w, sp); },
  weave(e, dt, d, ux, uy, sp) { const w = Math.sin(T * 6 + e.ph) * 1.1; return nrm2(ux - uy * w, uy + ux * w, sp); },
  seeds(e, dt, d, ux, uy, sp) { return BEH2.drift(e, dt, d, ux, uy, sp); },
  pop(e, dt, d, ux, uy, sp) { return BEH2.drift(e, dt, d, ux, uy, sp); },
  clam(e, dt, d, ux, uy, sp) {   // stops at range, opens, fires one slow pearl
    if (e.bt <= 0 && d < 420) { e.bt = 2.8; const a = Math.atan2(uy, ux); for (const o of [-0.25, 0, 0.25]) eshot(e.x, e.y, a + o, 95, 7, '#fff0f6'); e.puff = 0.5; }
    return [ux, uy, d < 260 ? 0 : sp];
  },
  shellup(e, dt) {   // hides in its shell for 1.6 s every 5 s, taking 85% less damage
    e.heavy = true; if (e.bt <= 0) { e.bt = 5; e.shell = 1.6; }
    if (e.shell > 0) { e.shell -= dt; e.armor = 0.15; return [0, 0, 0]; }
    e.armor = 1;
  },
  kite(e, dt, d, ux, uy, sp) {   // hovers at range, sways, fires pairs of shots
    if (e.bt <= 0 && d < 460) { e.bt = 2.6; const a = Math.atan2(uy, ux); for (const o of [-0.12, 0.12]) eshot(e.x, e.y, a + o, 140, 7, '#ff9ad5'); e.puff = 0.3; }
    const want = d > 300 ? 1 : d < 230 ? -1 : 0, s = Math.sin(T * 1.5 + e.ph);
    return nrm2(ux * want - uy * s * 0.7, uy * want + ux * s * 0.7, sp);
  },
  regrow(e, dt) {   // heals 5% a second after 2 s without being hit
    e.heavy = true; if (e.lastHp !== undefined && e.hp < e.lastHp) e.calm = 0; else e.calm = (e.calm || 0) + dt;
    if (e.calm > 2 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * 0.05 * dt); e.lastHp = e.hp;
  },
  jack(e, dt, d, ux, uy, sp) {   // stops at range and pops out a ring of 6
    if (e.bt <= 0 && d < 440) { e.bt = 3.2; e.ph += 0.5; for (let i = 0; i < 6; i++) eshot(e.x, e.y, e.ph + i * TAU / 6, 110, 7, '#ffd27a'); e.puff = 0.6; }
    return [ux, uy, d < 250 ? 0 : sp];
  },
  charge(e, dt, d, ux, uy, sp) {   // stops and rears up for 0.6 s (the tell), then charges
    e.heavy = true;
    if (e.bt <= 0 && d < 380 && !(e.rear > 0)) { e.bt = 3.6; e.rear = 0.6; }
    if (e.rear > 0) { e.rear -= dt; if (e.rear <= 0) { e.kx = ux * 430; e.ky = uy * 430; } return [ux, uy, 0]; }
  },
  slide(e, dt, d, ux, uy, sp) {   // long, fast glides on its belly
    if (e.bt <= 0 && d < 420) { e.bt = 2.4; e.kx = ux * 330; e.ky = uy * 330; }
    return [ux, uy, sp * 0.6];
  },
  frost(e, dt, d, ux, uy, sp) {   // keeps its distance and fires fans of 3 icicles
    if (e.bt <= 0 && d < 460) { e.bt = 2.5; const a = Math.atan2(uy, ux); for (const o of [-0.22, 0, 0.22]) eshot(e.x, e.y, a + o, 125, 7, '#bfe8ff'); e.puff = 0.3; }
    return d < 210 ? [-ux, -uy, sp] : d < 270 ? [ux, uy, 0] : [ux, uy, sp];
  },
  throw(e, dt, d, ux, uy, sp) {   // throws a big snowball that bursts into 6
    e.heavy = true;
    if (e.bt <= 0 && d < 420) { e.bt = 4.2; const b = eshot(e.x, e.y, Math.atan2(uy, ux), 115, 9, '#f4f8ff'); b.r = 13; b.split = 1.3; b.splitN = 6; e.puff = 0.5; }
  },
  inkburst() { },
  quill(e, dt, d, ux, uy, sp) {   // keeps its distance and fires bursts of 3 quills
    if (e.bt <= 0 && d < 470) { e.bt = 3; e.burst = 3; e.bT = 0; }
    if (e.burst > 0 && (e.bT -= dt) <= 0) { e.burst--; e.bT = 0.18; eshot(e.x, e.y, Math.atan2(uy, ux), 175, 7, '#fff2c8'); e.puff = 0.15; }
    const want = d > 300 ? 1 : d < 220 ? -1 : 0;
    return nrm2(ux * want - uy * e.side * 0.8, uy * want + ux * e.side * 0.8, sp);
  },
  pages(e, dt, d, ux, uy, sp) {   // fires slow rings of 8 pages
    e.heavy = true;
    if (e.bt <= 0 && d < 440) { e.bt = 4; e.ph += 0.4; for (let i = 0; i < 8; i++) eshot(e.x, e.y, e.ph + i * TAU / 8, 85, 8, '#fff2dc'); e.puff = 0.5; }
  },
};
function nrm2(x, y, sp) { const l = Math.hypot(x, y) || 1; return [x / l, y / l, sp]; }
// What some foes leave behind when defeated (called from kill in game.js).
const KILL2 = {
  seeds(e) { for (let i = 0; i < 2; i++) eshot(e.x, e.y, e.ph + i * TAU / 2, 80, 6, '#fff6d8').life = 2.2; },
  pop(e) { for (let i = 0; i < 4; i++) eshot(e.x, e.y, e.ph + i * TAU / 4, 85, 6, '#ff7a9c').life = 2.2; },
  inkburst(e) { for (let i = 0; i < 6; i++) eshot(e.x, e.y, e.ph + i * TAU / 6, 90, 6, '#b48cff').life = 2.4; },
};

// ---------- Save migration (Build 15) ----------
// Saves from before Build 15 stored the Moonlit Shrine as stage index 4; it is now index 9. Run once per save
// (stageLayout = 10 marks it done; writeSave stamps every save written from now on). Shrine stars, fastest time and
// best stage move to index 9. The frontier is unchanged: a save that had reached the Shrine (frontier 4) now has
// Stage 5, Seafoam Lagoon, open, and Stages 6-10 open one by one as before; none are marked cleared. Earlier Nights
// are fully open anyway. A copy of the old stage data is kept in the save (stages5) so nothing is lost.
function migrateStages10(out, s) {
  if ((s && s.stageLayout) >= 10) { out.stageLayout = 10; return out; }
  const rec = out.records || (out.records = {}), fast = rec.fastest || (rec.fastest = {}), stars = out.stars || (out.stars = {});
  out.stages5 = { frontier: out.frontier, stars: Object.assign({}, stars), fastest: Object.assign({}, fast), bestStage: rec.bestStage, date: todayStr() };
  const moved = [];
  for (const k of Object.keys(stars)) { const [n, st] = k.split('-'); if (+st === 4) { const nk = n + '-9'; stars[nk] = Math.max(stars[nk] || 0, stars[k]); delete stars[k]; moved.push(k); } }
  if (fast[4] !== undefined) { fast[9] = fast[4]; delete fast[4]; }
  if (rec.bestStage === 4) rec.bestStage = 9;
  out.stageLayout = 10; out.stageMigration = { from: 5, to: 10, shrineStars: moved.length, date: todayStr() };
  return out;
}

// ---------- Drawing: ground decor (cached floor) ----------
const CONFETTI = ['#ff7ab8', '#7ff0e0', '#ffe27a', '#c79bff'];
const BOOK_COLS = ['#b46b7a', '#6b8ab4', '#7aa86b', '#c9a06b', '#8a6aa8'];
function drawDecor2(c, dec, bx, by, h) {
  const x1 = bx + h(30) * 200, y1 = by + h(31) * 200, x2 = bx + h(40) * 200, y2 = by + h(41) * 200, x3 = bx + h(50) * 200, y3 = by + h(51) * 200;
  if (dec === 'lagoon') {
    for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#2a6a74' : '#235c66'; c.beginPath(); c.ellipse(bx + h(10 + i) * 200, by + h(20 + i) * 200, 4, 2.4, 0, 0, TAU); c.fill(); }
    if (h(7) < 0.35) { c.strokeStyle = '#2f8a6a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();   // seaweed
      for (const o of [-5, 4]) { c.moveTo(x3 + o, y3); c.quadraticCurveTo(x3 + o - 6, y3 - 9, x3 + o, y3 - 16); c.quadraticCurveTo(x3 + o + 6, y3 - 22, x3 + o + 1, y3 - 28 + Math.abs(o)); } c.stroke(); }
    if (h(5) < 0.45) { c.fillStyle = '#ffd6e0'; c.beginPath(); c.arc(x2, y2, 6, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = '#e8a8b8'; c.lineWidth = 1; c.beginPath();   // little shell
      for (let k = 1; k < 4; k++) { const a = Math.PI + k * Math.PI / 4; c.moveTo(x2, y2); c.lineTo(x2 + Math.cos(a) * 6, y2 + Math.sin(a) * 6); } c.stroke(); }
    if (h(4) < 0.2) { glowAt(c, x1, y1 - 12, 26, '#ff8fb8', 0.35); c.strokeStyle = '#ff8fb8'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();   // coral
      c.moveTo(x1, y1); c.lineTo(x1, y1 - 20); c.moveTo(x1, y1 - 9); c.lineTo(x1 - 9, y1 - 17); c.lineTo(x1 - 10, y1 - 24); c.moveTo(x1, y1 - 12); c.lineTo(x1 + 8, y1 - 20); c.lineTo(x1 + 12, y1 - 23); c.stroke();
      c.fillStyle = '#ffd6e8'; for (const [dx, dy] of [[0, -21], [-10, -25], [12, -24]]) { c.beginPath(); c.arc(x1 + dx, y1 + dy, 2.4, 0, TAU); c.fill(); } }
    if (h(6) < 0.22) { const sx = bx + h(60) * 200, sy = by + h(61) * 200; c.fillStyle = '#ff9a5a'; starPath(c, sx, sy, 8, 3.6, 5, h(62) * 3); c.fill(); c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(sx, sy, 1.6, 0, TAU); c.fill(); }
  } else if (dec === 'sky') {
    c.strokeStyle = STAGE.ground.grass; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 3; i++) { const gx = bx + h(10 + i) * 200, gy = by + h(20 + i) * 200; c.moveTo(gx - 4, gy); c.lineTo(gx - 6, gy - 7); c.moveTo(gx, gy); c.lineTo(gx, gy - 9); c.moveTo(gx + 4, gy); c.lineTo(gx + 6, gy - 6); }
    c.stroke();
    if (h(5) < 0.35) { c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(x2, y2, 22, 8, 0, 0, TAU); c.ellipse(x2 + 16, y2 - 4, 14, 7, 0, 0, TAU); c.ellipse(x2 - 14, y2 + 2, 12, 6, 0, 0, TAU); c.fill(); }   // a cloud wisp
    if (h(6) < 0.2) { c.fillStyle = '#3a5478'; c.beginPath(); c.ellipse(x3, y3, 10, 6, 0, 0, TAU); c.ellipse(x3 + 22, y3 + 6, 9, 5.5, 0, 0, TAU); c.ellipse(x3 + 42, y3 + 3, 10, 6, 0, 0, TAU); c.fill(); }   // stepping stones
    if (h(4) < 0.24) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x1, y1 + 6, 18, 5, 0, 0, TAU); c.fill();   // a flower bed
      c.fillStyle = '#2f6a5a'; c.beginPath(); c.ellipse(x1, y1, 17, 10, 0, 0, TAU); c.fill(); c.fillStyle = '#3f8a6a'; c.beginPath(); c.ellipse(x1 - 3, y1 - 3, 11, 6, 0, 0, TAU); c.fill();
      for (let k = 0; k < 5; k++) { c.fillStyle = FLOWER_COLS[(h(70 + k) * FLOWER_COLS.length) | 0]; c.beginPath(); c.arc(x1 - 11 + k * 5.5, y1 - 3 + (k % 2) * 5, 2.4, 0, TAU); c.fill(); } }
    if (h(8) < 0.07) { const lx = bx + h(63) * 200, ly = by + h(64) * 200; c.fillStyle = '#4a5a7a'; c.fillRect(lx - 1.5, ly - 24, 3, 24); c.fillRect(lx - 5, ly - 28, 10, 5); glowAt(c, lx, ly - 27, 16, '#fff6c8', 0.8); }   // a garden lamp
  } else if (dec === 'carnival') {
    for (let i = 0; i < 5; i++) { c.fillStyle = CONFETTI[i % 4]; c.save(); c.translate(bx + h(10 + i) * 200, by + h(20 + i) * 200); c.rotate(h(50 + i) * TAU); c.fillRect(-2, -2, 4, 4); c.restore(); }
    if (h(5) < 0.3) { c.save(); c.translate(x2, y2); c.rotate(h(52) - 0.5); c.fillStyle = '#ffb347'; c.fillRect(-7, -4, 14, 8); c.strokeStyle = '#c0457f'; c.lineWidth = 1; c.setLineDash([2, 2]); c.beginPath(); c.moveTo(3, -4); c.lineTo(3, 4); c.stroke(); c.setLineDash([]); c.restore(); }   // a ticket
    if (h(6) < 0.22) { c.fillStyle = '#fff6d8'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x3 + (h(80 + k) - 0.5) * 20, y3 + (h(86 + k) - 0.5) * 10, 2.4, 0, TAU); c.fill(); }   // spilled popcorn
      c.fillStyle = '#ff5a7a'; c.fillRect(x3 + 8, y3 - 8, 8, 10); c.fillStyle = '#ffffff'; c.fillRect(x3 + 10, y3 - 8, 2, 10); c.fillRect(x3 + 14, y3 - 8, 2, 10); }
    if (h(7) < 0.18) { const ax = bx + h(63) * 120, ay = by + h(64) * 160; c.strokeStyle = '#4a3a5a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + 40, ay + 22, ax + 80, ay); c.stroke();   // string lights
      for (let k = 1; k < 6; k++) { const s = k / 6, lx = ax + 80 * s, ly = ay + 44 * s * (1 - s); glowAt(c, lx, ly + 2, 7, CONFETTI[k % 4], 0.9); } }
    if (h(4) < 0.14) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x1, y1 + 2, 18, 5, 0, 0, TAU); c.fill();   // a little stall
      c.fillStyle = '#5a3a6a'; c.fillRect(x1 - 14, y1 - 16, 28, 18); c.fillStyle = '#ffd27a'; c.fillRect(x1 - 10, y1 - 12, 20, 6);
      for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#fff2e0' : '#ff5a7a'; c.beginPath(); c.moveTo(x1 - 17 + k * 8.5, y1 - 16); c.lineTo(x1 - 8.5 + k * 8.5, y1 - 16); c.lineTo(x1 - 12.75 + k * 8.5, y1 - 28 + 0); c.closePath(); c.fill(); } }
  } else if (dec === 'snow') {
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 4; i++) { const sx = bx + h(10 + i) * 200, sy = by + h(20 + i) * 200; c.moveTo(sx - 2.5, sy); c.lineTo(sx + 2.5, sy); c.moveTo(sx, sy - 2.5); c.lineTo(sx, sy + 2.5); }
    c.stroke();
    if (h(5) < 0.35) { c.fillStyle = 'rgba(230,246,255,.22)'; c.beginPath(); c.ellipse(x2, y2, 24, 9, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(x2 - 5, y2 - 3, 12, 4, 0, 0, TAU); c.fill(); }   // a snow drift
    if (h(6) < 0.2) { c.fillStyle = '#2c3f66'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x3 + k * 12, y3 + (k % 2) * 6, 3, 4.5, 0, 0, TAU); c.fill(); } }   // little footprints
    if (h(4) < 0.13) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x1, y1 + 3, 15, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#4a3a3a'; c.fillRect(x1 - 3, y1 - 6, 6, 9);   // a snowy pine (solid)
      for (let k = 0; k < 3; k++) { const w = 15 - k * 3.5, y = y1 - 6 - k * 10; c.fillStyle = k % 2 ? '#3f7080' : '#2f5a6a'; c.beginPath(); c.moveTo(x1 - w, y); c.lineTo(x1, y - 16); c.lineTo(x1 + w, y); c.closePath(); c.fill();
        c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(x1 - w * 0.45, y - 9); c.lineTo(x1, y - 16); c.lineTo(x1 + w * 0.45, y - 9); c.closePath(); c.fill(); } }
  } else if (dec === 'library') {
    c.strokeStyle = '#2a2036'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, by + 100); c.lineTo(bx + 200, by + 100); c.moveTo(bx + 60 + h(9) * 80, by); c.lineTo(bx + 60 + h(9) * 80, by + 100); c.stroke();   // floorboards
    if (h(3) < 0.1) { c.fillStyle = 'rgba(140,60,90,.3)'; c.fillRect(bx + 30, by + 120, 120, 60); c.strokeStyle = 'rgba(201,160,107,.45)'; c.lineWidth = 2; c.strokeRect(bx + 36, by + 126, 108, 48); }   // a rug
    for (let i = 0; i < 2; i++) { c.save(); c.translate(bx + h(10 + i) * 200, by + h(20 + i) * 200); c.rotate(h(55 + i) * TAU); c.fillStyle = '#e8dcc8'; c.fillRect(-4, -5, 8, 10); c.fillStyle = '#b8a890'; c.fillRect(-2.5, -3, 5, 1); c.fillRect(-2.5, 0, 5, 1); c.restore(); }   // loose pages
    if (h(6) < 0.2) { c.fillStyle = '#6a5a4a'; c.fillRect(x3 - 5, y3 - 2, 10, 4); c.fillStyle = '#fff6f0'; c.fillRect(x3 - 2.5, y3 - 12, 5, 10); glowAt(c, x3, y3 - 15, 14, '#ffd27a', 0.9); c.fillStyle = '#fff2c8'; c.beginPath(); c.ellipse(x3, y3 - 15, 1.6, 3, 0, 0, TAU); c.fill(); }   // a candle
    if (h(4) < 0.15) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x1, y1 + 3, 18, 5, 0, 0, TAU); c.fill();   // a stack of books (solid)
      for (let k = 0; k < 4; k++) { const w = 30 - k * 3 - (h(66 + k) * 4 | 0), y = y1 - k * 7, o = (h(70 + k) - 0.5) * 5; c.fillStyle = BOOK_COLS[(h(74 + k) * 5) | 0]; c.fillRect(x1 - w / 2 + o, y - 7, w, 7); c.fillStyle = 'rgba(255,240,210,.55)'; c.fillRect(x1 - w / 2 + o + 3, y - 4.5, w - 6, 1.4); } }
  }
}
function drawTerrain2(c, t) {
  if (t.k === 'current') {   // a stream of tide running sideways
    c.fillStyle = 'rgba(127,224,208,.2)'; c.beginPath(); c.ellipse(t.x, t.y, t.w / 2, t.h / 2, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(191,248,238,.35)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(t.x, t.y, t.w / 2, t.h / 2, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(191,248,238,.6)'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath();
    for (let i = -2; i <= 2; i++) { const x = t.x + i * 30, y = t.y + (i % 2 ? 9 : -9); c.moveTo(x - t.dx * 8, y - 8); c.lineTo(x + t.dx * 3, y); c.lineTo(x - t.dx * 8, y + 8); }
    c.stroke(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath();
    for (const o of [-22, 22]) { c.moveTo(t.x - 60, t.y + o); c.quadraticCurveTo(t.x - 30, t.y + o - 5, t.x, t.y + o); c.quadraticCurveTo(t.x + 30, t.y + o + 5, t.x + 60, t.y + o); } c.stroke();
  } else if (t.k === 'ride') {   // a merry-go-round floor; the horses on it are drawn moving by drawStage2
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(t.x, t.y + 6, t.r + 4, t.r * 0.92, 0, 0, TAU); c.fill();
    c.fillStyle = '#3a2450'; c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.fill();
    for (let k = 0; k < 12; k++) { c.fillStyle = k % 2 ? 'rgba(255,122,184,.45)' : 'rgba(255,242,224,.3)'; c.beginPath(); c.moveTo(t.x, t.y); c.arc(t.x, t.y, t.r - 5, k * TAU / 12, (k + 1) * TAU / 12); c.closePath(); c.fill(); }
    c.strokeStyle = '#ffd27a'; c.lineWidth = 4; c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.stroke();
    c.fillStyle = '#fff6c8'; for (let k = 0; k < 16; k++) { const a = k * TAU / 16; c.beginPath(); c.arc(t.x + Math.cos(a) * t.r, t.y + Math.sin(a) * t.r, 2, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath();   // arrows showing which way it turns
    for (const a0 of [0, Math.PI]) { const a1 = a0 + t.spin * 0.7; c.arc(t.x, t.y, t.r * 0.78, Math.min(a0, a1), Math.max(a0, a1));
      const ex = t.x + Math.cos(a1) * t.r * 0.78, ey = t.y + Math.sin(a1) * t.r * 0.78, tx = -Math.sin(a1) * t.spin, ty = Math.cos(a1) * t.spin;
      c.moveTo(ex - tx * 6 + Math.cos(a1) * 5, ey - ty * 6 + Math.sin(a1) * 5); c.lineTo(ex, ey); c.lineTo(ex - tx * 6 - Math.cos(a1) * 5, ey - ty * 6 - Math.sin(a1) * 5); }
    c.stroke();
    c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(t.x, t.y, t.r * 0.16, 0, TAU); c.fill(); c.fillStyle = '#ff7ab8'; c.beginPath(); c.arc(t.x, t.y, t.r * 0.08, 0, TAU); c.fill();
  } else if (t.k === 'ice') {
    c.fillStyle = 'rgba(191,232,255,.26)'; c.beginPath(); c.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    for (const [dx, dy, l] of [[-0.4, -0.3, 16], [-0.15, -0.45, 9], [0.3, 0.2, 12]]) { const x = t.x + dx * t.rx, y = t.y + dy * t.ry; c.moveTo(x, y); c.lineTo(x + l, y - l * 0.5); }
    c.stroke();
  } else if (t.k === 'ink') {
    c.fillStyle = 'rgba(24,12,44,.8)'; c.beginPath(); c.ellipse(t.x, t.y, t.r, t.r * 0.75, 0, 0, TAU);
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + t.x * 0.013, d = t.r * (0.95 + (k % 2) * 0.25); c.moveTo(t.x + Math.cos(a) * d + 6, t.y + Math.sin(a) * d * 0.75); c.arc(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d * 0.75, 4 + (k % 3) * 2, 0, TAU); }
    c.fill();
    c.fillStyle = 'rgba(180,140,255,.22)'; c.beginPath(); c.ellipse(t.x - t.r * 0.3, t.y - t.r * 0.25, t.r * 0.35, t.r * 0.12, -0.3, 0, TAU); c.fill();
  }
}

// ---------- Drawing: moving terrain (every frame, above the floor) ----------
function drawStage2(c, vis) {
  const g = STAGE.gimmick; if (!RUN || !['wind', 'rides', 'ink'].includes(g)) return;
  const S = s2State();
  if (g === 'rides') {   // the horses ride round each visible merry-go-round
    const hw = W / Z / 2 + 120, hh = H / Z / 2 + 120, x0 = Math.floor((camX - hw) / TILE), x1 = Math.floor((camX + hw) / TILE), y0 = Math.floor((camY - hh) / TILE), y1 = Math.floor((camY + hh) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = terrainAt(tx, ty, g); if (!t) continue;
      for (let k = 0; k < 4; k++) { const a = realT * t.spin * 1.1 + k * TAU / 4, x = t.x + Math.cos(a) * t.r * 0.6, y = t.y + Math.sin(a) * t.r * 0.6, b = Math.sin(realT * 3 + k) * 2;
        c.fillStyle = '#ffd27a'; c.fillRect(x - 1, y - 20, 2, 22);
        c.fillStyle = CONFETTI[k]; c.beginPath(); c.ellipse(x, y - 6 + b, 8, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 6 * t.spin, y - 11 + b, 3.6, 0, TAU); c.fill(); }
    }
  }
  if (g === 'wind' && (S.ww > 0 || S.warn)) {   // streaks blowing across the screen; faint during the warning
    const a = S.warn ? 0.18 : 0.45 * S.ww, dx = Math.cos(S.wa), dy = Math.sin(S.wa), hw = W / Z / 2 + 60, hh = H / Z / 2 + 60, w = hw * 2, h = hh * 2;
    c.strokeStyle = 'rgba(255,255,255,' + a + ')'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 26; i++) {
      const wx = hsh(i, 3, 17) * w + dx * realT * 520, wy = hsh(i, 4, 17) * h + dy * realT * 520, L = 22 + hsh(i, 5, 17) * 36;
      const x = camX - hw + ((wx % w) + w) % w, y = camY - hh + ((wy % h) + h) % h;
      c.moveTo(x, y); c.lineTo(x - dx * L, y - dy * L);
    }
    c.stroke();
    if (!S.warn) for (let i = 0; i < 8; i++) {   // petals carried on the gust
      const wx = hsh(i, 6, 17) * w + dx * realT * 380, wy = hsh(i, 7, 17) * h + dy * realT * 380 + Math.sin(realT * 4 + i) * 10;
      const x = camX - hw + ((wx % w) + w) % w, y = camY - hh + ((wy % h) + h) % h;
      c.globalAlpha = S.ww; c.fillStyle = FLOWER_COLS[i % 5]; c.beginPath(); c.ellipse(x, y, 3.4, 1.8, realT * 3 + i, 0, TAU); c.fill(); c.globalAlpha = 1;
    }
  }
  if (g === 'ink') for (const p of S.pages) if (vis(p.x, p.y, 30)) {   // floating pages
    const al = Math.min(1, p.life, (p.max - p.life) * 3) * (1 - p.hits / 10), bob = Math.sin(realT * 2 + p.ph) * 3;
    glowAt(c, p.x, p.y + bob, 30, '#fff2c8', 0.3 * al);
    c.save(); c.translate(p.x, p.y + bob); c.rotate(p.a + Math.sin(realT * 1.3 + p.ph) * 0.15); c.globalAlpha = al;
    c.fillStyle = '#f4ead8'; c.fillRect(-14, -18, 28, 36); c.fillStyle = '#e0d2b8'; c.fillRect(-14, -18, 3, 36);
    c.fillStyle = '#a89878'; for (let k = 0; k < 5; k++) c.fillRect(-8, -12 + k * 6, k === 4 ? 10 : 18, 1.6);
    c.globalAlpha = 1; c.restore();
  }
}

// ---------- Drawing: the new foes ----------
function drawMonster2(c, e, t, r, face) {
  const col = e.pc, pf = e.puff > 0 ? 1 + e.puff * 0.6 : 1;
  switch (e.type) {
    case 'jellyfloat': { const w = Math.sin(t * 4 + e.ph);
      glowAt(c, 0, 0, r * 2, col, 0.4); c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath();
      for (let k = -1.5; k <= 1.5; k++) { c.moveTo(k * r * 0.4, r * 0.1); c.quadraticCurveTo(k * r * 0.4 + w * 4, r * 0.6, k * r * 0.35 - w * 3, r * 1.05); } c.stroke();
      c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r, r * 0.85, 0, Math.PI, 0); c.closePath(); c.fill(); c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.45, r * 0.22, r * 0.12, -0.5, 0, TAU); c.fill();
      c.fillStyle = '#1d4f5e'; c.beginPath(); c.arc(-r * 0.3 + face, -r * 0.2, 2, 0, TAU); c.arc(r * 0.3 + face, -r * 0.2, 2, 0, TAU); c.fill(); return true; }
    case 'eel': { c.fillStyle = col; for (let k = 3; k >= 1; k--) { c.beginPath(); c.arc(-face * k * r * 0.55, Math.sin(t * 8 + e.ph + k) * 4, r * (0.8 - k * 0.13), 0, TAU); c.fill(); }
      c.beginPath(); c.ellipse(0, 0, r * 0.9, r * 0.75, 0, 0, TAU); c.fill(); c.fillStyle = '#ffb3d9'; c.beginPath(); c.moveTo(-r * 0.3, -r * 0.6); c.lineTo(0, -r * 1.05); c.lineTo(r * 0.3, -r * 0.6); c.fill();
      c.fillStyle = '#12333f'; c.beginPath(); c.arc(face * r * 0.4, -r * 0.15, 2.2, 0, TAU); c.fill(); return true; }
    case 'clam': { const open = e.puff > 0 ? e.puff * 1.2 : 0.12;
      c.fillStyle = '#e0a888'; c.beginPath(); c.ellipse(0, r * 0.2, r, r * 0.55, 0, 0, Math.PI); c.closePath(); c.fill();
      if (open > 0.2) { glowAt(c, 0, r * 0.1, r * 1.1, '#fff0f6', 0.7); c.fillStyle = '#fff6fa'; c.beginPath(); c.arc(0, r * 0.1, r * 0.3, 0, TAU); c.fill(); }
      c.save(); c.translate(0, r * 0.2); c.rotate(-open * 0.5); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r, r * 0.85, 0, Math.PI, 0); c.closePath(); c.fill();
      c.strokeStyle = '#e0a888'; c.lineWidth = 1.2; c.beginPath(); for (let k = 1; k < 5; k++) { const a = Math.PI + k * Math.PI / 5; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.78); } c.stroke();
      c.fillStyle = '#3a1a2a'; c.beginPath(); c.arc(-r * 0.3 + face, -r * 0.42, 2, 0, TAU); c.arc(r * 0.3 + face, -r * 0.42, 2, 0, TAU); c.fill(); c.restore(); return true; }
    case 'turtle': { const hid = e.shell > 0;
      if (!hid) { c.fillStyle = '#a8d8a0'; c.beginPath(); c.arc(face * r * 0.85, -r * 0.05, r * 0.38, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.6, r * 0.55, r * 0.22, r * 0.15, 0, 0, TAU); c.fill(); }
        c.fillStyle = '#12333f'; c.beginPath(); c.arc(face * r * 0.95, -r * 0.12, 2.2, 0, TAU); c.fill(); }
      c.fillStyle = hid ? '#5f9f7a' : '#4f8f6a'; c.beginPath(); c.ellipse(0, 0, r * 0.95, r * 0.75, 0, Math.PI * 1.02, -0.02); c.lineTo(r * 0.95, r * 0.3); c.lineTo(-r * 0.95, r * 0.3); c.closePath(); c.fill();
      c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let k = -1; k <= 1; k++) { c.moveTo(k * r * 0.45 + 7, -r * 0.2); c.arc(k * r * 0.45, -r * 0.2, 7, 0, TAU); } c.stroke();
      if (hid) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * 1.05, Math.PI * 1.1, -0.1 * Math.PI); c.stroke(); } return true; }
    case 'seedling': { c.strokeStyle = '#7fc8a8'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, r * 0.3); c.lineTo(-2, r * 1.0); c.stroke();
      glowAt(c, 0, 0, r * 1.6, '#fff6d8', 0.35); c.strokeStyle = 'rgba(255,246,216,.9)'; c.lineWidth = 1.2; c.beginPath();
      for (let k = 0; k < 12; k++) { const a = k * TAU / 12 + Math.sin(t * 2 + e.ph) * 0.1; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke();
      c.fillStyle = '#fff6d8'; for (let k = 0; k < 12; k++) { const a = k * TAU / 12; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 2, 0, TAU); c.fill(); }
      c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * 0.42, 0, TAU); c.fill(); c.fillStyle = '#3a4a5a'; c.beginPath(); c.arc(-2.5 + face, -1, 1.5, 0, TAU); c.arc(2.5 + face, -1, 1.5, 0, TAU); c.fill(); return true; }
    case 'bee': { const f = Math.sin(t * 30 + e.ph);
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-r * 0.45, -r * 0.75, r * 0.45, r * (0.25 + 0.1 * f), -0.4, 0, TAU); c.ellipse(r * 0.45, -r * 0.75, r * 0.45, r * (0.25 + 0.1 * f), 0.4, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r, r * 0.78, 0, 0, TAU); c.fill(); c.fillStyle = '#3a2a1a'; c.fillRect(-r * 0.25, -r * 0.72, r * 0.2, r * 1.44); c.fillRect(r * 0.25, -r * 0.65, r * 0.2, r * 1.3);
      c.beginPath(); c.moveTo(-face * r * 0.95, -3); c.lineTo(-face * r * 1.35, 0); c.lineTo(-face * r * 0.95, 3); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(face * r * 0.6, -r * 0.15, 3, 0, TAU); c.fill(); c.fillStyle = '#2a1440'; c.beginPath(); c.arc(face * r * 0.66, -r * 0.15, 1.6, 0, TAU); c.fill(); return true; }
    case 'kite': { const s = Math.sin(t * 3 + e.ph) * 0.15;
      c.strokeStyle = '#fff6f0'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, r); c.quadraticCurveTo(-8, r * 1.5, 4, r * 2); c.stroke();
      for (const [y, cc] of [[r * 1.35, '#7ff0e0'], [r * 1.8, '#ffe27a']]) { c.fillStyle = cc; c.beginPath(); c.moveTo(-1, y); c.lineTo(-6, y - 3); c.lineTo(-6, y + 3); c.moveTo(1, y); c.lineTo(6, y - 3); c.lineTo(6, y + 3); c.fill(); }
      c.save(); c.rotate(s); c.scale(1 / pf, pf); c.fillStyle = col; c.beginPath(); c.moveTo(0, -r * 1.1); c.lineTo(r * 0.8, 0); c.lineTo(0, r); c.lineTo(-r * 0.8, 0); c.closePath(); c.fill();
      c.fillStyle = '#ffd6f0'; c.beginPath(); c.moveTo(0, -r * 1.1); c.lineTo(r * 0.8, 0); c.lineTo(0, 0); c.closePath(); c.fill();
      c.strokeStyle = '#c0457f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -r * 1.1); c.lineTo(0, r); c.moveTo(-r * 0.8, 0); c.lineTo(r * 0.8, 0); c.stroke();
      c.fillStyle = '#3a1a2a'; c.beginPath(); c.arc(-r * 0.25 + face, r * 0.2, 1.8, 0, TAU); c.arc(r * 0.25 + face, r * 0.2, 1.8, 0, TAU); c.fill(); c.restore(); return true; }
    case 'topiary': { c.fillStyle = '#a86a4a'; c.beginPath(); c.moveTo(-r * 0.55, r * 0.45); c.lineTo(r * 0.55, r * 0.45); c.lineTo(r * 0.42, r * 0.95); c.lineTo(-r * 0.42, r * 0.95); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * 0.75, 0, TAU); c.arc(-r * 0.55, -r * 0.6, r * 0.28, 0, TAU); c.arc(r * 0.55, -r * 0.6, r * 0.28, 0, TAU); c.fill();
      c.fillStyle = '#3f8a4f'; for (let k = 0; k < 7; k++) { const a = k * 2.3; c.beginPath(); c.arc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.45, 2.4, 0, TAU); c.fill(); }
      if (e.calm > 2 && e.hp < e.max) glowAt(c, 0, 0, r * 1.3, '#8df0a0', 0.35);
      eyes(c, r * 0.8, face, '#fff', '#1e3350'); return true; }
    case 'imp': { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * 0.85, 0, TAU); c.fill();
      c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(-r * 0.5, -r * 0.55); c.lineTo(r * 0.1, -r * 1.55); c.lineTo(r * 0.5, -r * 0.6); c.closePath(); c.fill(); c.fillStyle = '#ff7ab8'; c.beginPath(); c.arc(r * 0.1, -r * 1.55, 2.6, 0, TAU); c.fill();
      for (let k = 0; k < 4; k++) { c.fillStyle = CONFETTI[k]; c.fillRect(Math.cos(t * 3 + k * 1.6) * r * 1.1 - 1.5, Math.sin(t * 3 + k * 1.6) * r * 1.1 - 1.5, 3, 3); }
      eyes(c, r * 0.85, face, '#fff', '#2a1440'); return true; }
    case 'balloon': { c.strokeStyle = '#fff2e0'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, r * 0.6); c.quadraticCurveTo(4, r * 1.0, -2, r * 1.4); c.stroke();
      c.fillStyle = col; for (const [x, y, a, b] of [[-r * 0.55, r * 0.15, 0.42, 0.3], [r * 0.45, r * 0.15, 0.42, 0.3], [-face * r * 0.75, -r * 0.4, 0.3, 0.2]]) { c.beginPath(); c.ellipse(x, y, r * a, r * b, 0, 0, TAU); c.fill(); }
      c.beginPath(); c.ellipse(face * r * 0.25, -r * 0.3, r * 0.55, r * 0.45, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(face * r * 0.05, -r * 0.8, r * 0.16, r * 0.3, -0.3 * face, 0, TAU); c.ellipse(face * r * 0.45, -r * 0.8, r * 0.16, r * 0.3, 0.3 * face, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(face * r * 0.1, -r * 0.5, r * 0.15, r * 0.08, -0.5, 0, TAU); c.fill();
      c.fillStyle = '#2a1440'; c.beginPath(); c.arc(face * r * 0.45, -r * 0.35, 1.8, 0, TAU); c.fill(); return true; }
    case 'jack': { const up = e.puff > 0 ? e.puff / 0.6 : 0, hy = -r * (0.75 + up * 0.5);
      c.strokeStyle = '#c0c0d0'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 4; k++) { const y = -r * 0.45 + (hy + r * 0.45) * k / 4; c.moveTo(-4, y); c.lineTo(4, y + (hy + r * 0.45) / 8); } c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, hy, r * 0.42, 0, TAU); c.fill(); c.fillStyle = '#ff5a7a'; c.beginPath(); c.arc(0, hy + 2, 2.6, 0, TAU); c.fill();
      c.fillStyle = '#2a1440'; c.beginPath(); c.arc(-r * 0.16 + face, hy - 3, 1.6, 0, TAU); c.arc(r * 0.16 + face, hy - 3, 1.6, 0, TAU); c.fill();
      c.fillStyle = '#7ff0e0'; c.beginPath(); c.moveTo(-r * 0.4, hy - r * 0.3); c.lineTo(0, hy - r * 0.9); c.lineTo(r * 0.4, hy - r * 0.3); c.closePath(); c.fill();
      c.fillStyle = col; c.fillRect(-r * 0.8, -r * 0.45, r * 1.6, r * 1.3); c.fillStyle = '#ff7ab8'; c.fillRect(-r * 0.8, -r * 0.45, r * 1.6, r * 0.22); c.fillRect(-r * 0.8, r * 0.3, r * 1.6, r * 0.18);
      c.fillStyle = '#c79bff'; starPath(c, 0, r * 0.05, 5, 2.2); c.fill(); return true; }
    case 'horse': { const rear = e.rear > 0 ? 0.35 : 0;
      c.save(); c.rotate(-face * rear); c.fillStyle = '#ffd27a'; c.fillRect(-1.5, -r * 1.5, 3, r * 2.2);
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * 0.85, r * 0.5, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(face * r * 0.75, -r * 0.45, r * 0.3, r * 0.5, face * 0.5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(face * r * 1.0, -r * 0.7, r * 0.32, r * 0.2, face * 0.3, 0, TAU); c.fill();
      c.strokeStyle = col; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); for (const s of [-0.5, 0.45]) { c.moveTo(s * r, r * 0.3); c.lineTo(s * r + (rear ? -face * 4 : 0), r * 0.85); } c.stroke();
      c.fillStyle = '#ff7ab8'; c.beginPath(); c.ellipse(-face * r * 0.05, -r * 0.4, r * 0.35, r * 0.15, 0, 0, TAU); c.fill();
      c.fillStyle = '#c79bff'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(face * r * (0.55 - k * 0.12), -r * (0.85 - k * 0.12), 3.2, 0, TAU); c.fill(); }
      c.fillStyle = '#2a1440'; c.beginPath(); c.arc(face * r * 1.0, -r * 0.78, 1.8, 0, TAU); c.fill(); c.restore();
      if (rear) { c.strokeStyle = 'rgba(255,226,122,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * 1.3, 0, TAU); c.stroke(); } return true; }
    case 'snowbun': { const sq = (T + e.ph) % 1.2 < 0.3 ? 0.85 : 1.05;
      c.fillStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.32, -r * 0.95 / sq, r * 0.18, r * 0.5, s * 0.15, 0, TAU); c.fill(); }
      c.fillStyle = '#ffc0dd'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.32, -r * 0.95 / sq, r * 0.08, r * 0.32, s * 0.15, 0, TAU); c.fill(); }
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * sq, r * 0.85 / sq, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffc0dd'; c.beginPath(); c.arc(0, r * 0.1, 1.8, 0, TAU); c.fill(); eyes(c, r * 0.85, face, '#2a3a5a', '#2a3a5a'); return true; }
    case 'penguin': { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * 0.8, r, 0, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.8, r * 0.1, r * 0.18, r * 0.45, s * 0.5, 0, TAU); c.fill(); }
      c.fillStyle = '#f4f8ff'; c.beginPath(); c.ellipse(face * r * 0.1, r * 0.15, r * 0.55, r * 0.75, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(face * r * 0.2, -r * 0.35); c.lineTo(face * r * 0.75, -r * 0.25); c.lineTo(face * r * 0.2, -r * 0.15); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.3, r * 0.95, r * 0.22, r * 0.1, 0, 0, TAU); c.fill(); }
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(face * r * 0.05 - 4, -r * 0.45, 3, 0, TAU); c.arc(face * r * 0.05 + 4, -r * 0.45, 3, 0, TAU); c.fill();
      c.fillStyle = '#1c2a48'; c.beginPath(); c.arc(face * r * 0.05 - 4 + face, -r * 0.45, 1.5, 0, TAU); c.arc(face * r * 0.05 + 4 + face, -r * 0.45, 1.5, 0, TAU); c.fill(); return true; }
    case 'frostsprite': { glowAt(c, 0, 0, r * 2.2, col, 0.6); c.save(); c.rotate(t * 1.5 + e.ph); c.scale(pf, pf); c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6, x = Math.cos(a) * r * 1.1, y = Math.sin(a) * r * 1.1; c.moveTo(0, 0); c.lineTo(x, y); const mx = x * 0.6, my = y * 0.6; c.moveTo(mx, my); c.lineTo(mx + Math.cos(a + 0.8) * 5, my + Math.sin(a + 0.8) * 5); c.moveTo(mx, my); c.lineTo(mx + Math.cos(a - 0.8) * 5, my + Math.sin(a - 0.8) * 5); }
      c.stroke(); c.restore(); c.fillStyle = '#e6f6ff'; c.beginPath(); c.arc(0, 0, r * 0.5, 0, TAU); c.fill();
      c.fillStyle = '#2c4470'; c.beginPath(); c.arc(-2.5 + face, -1, 1.5, 0, TAU); c.arc(2.5 + face, -1, 1.5, 0, TAU); c.fill(); return true; }
    case 'yeti': { c.fillStyle = col; c.beginPath(); for (let k = 0; k <= 18; k++) { const a = k * TAU / 18, d = r * (k % 2 ? 0.92 : 1.05); c.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.95); } c.closePath(); c.fill();
      c.fillStyle = '#9fb8e0'; c.beginPath(); c.ellipse(face * r * 0.08, -r * 0.1, r * 0.55, r * 0.45, 0, 0, TAU); c.fill();
      c.fillStyle = '#c9d8ff'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.35, -r * 0.75); c.lineTo(s * r * 0.55, -r * 1.2); c.lineTo(s * r * 0.65, -r * 0.7); c.fill(); }
      if (e.puff > 0) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(face * r * 0.9, -r * 0.7, r * 0.4, 0, TAU); c.fill(); }
      eyes(c, r * 0.8, face, '#fff', '#1c2a48'); c.fillStyle = '#ffffff'; c.fillRect(-4, r * 0.15, 3, 4); c.fillRect(1, r * 0.15, 3, 4); return true; }
    case 'tome': { const f = Math.sin(t * 14 + e.ph) * 0.6;
      for (const s of [-1, 1]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, -r * 0.6); c.lineTo(s * r * 1.15, -r * 0.6 - f * r * 0.5 * s * s); c.lineTo(s * r * 1.15, r * 0.6 - f * r * 0.5); c.lineTo(0, r * 0.6); c.closePath(); c.fill();
        c.fillStyle = '#f4ead8'; c.beginPath(); c.moveTo(0, -r * 0.5); c.lineTo(s * r * 1.0, -r * 0.5 - f * r * 0.45); c.lineTo(s * r * 1.0, r * 0.5 - f * r * 0.45); c.lineTo(0, r * 0.5); c.closePath(); c.fill(); }
      c.fillStyle = '#8a3a4a'; c.fillRect(-r * 0.18, -r * 0.65, r * 0.36, r * 1.3); c.fillStyle = '#ffd27a'; c.fillRect(-r * 0.18, -r * 0.35, r * 0.36, 2); c.fillRect(-r * 0.18, r * 0.3, r * 0.36, 2);
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-r * 0.45, -r * 0.05 - f * 2, 3, 0, TAU); c.arc(r * 0.45, -r * 0.05 - f * 2, 3, 0, TAU); c.fill();
      c.fillStyle = '#2a1440'; c.beginPath(); c.arc(-r * 0.45 + face, -r * 0.05 - f * 2, 1.5, 0, TAU); c.arc(r * 0.45 + face, -r * 0.05 - f * 2, 1.5, 0, TAU); c.fill(); return true; }
    case 'inkblot': { const w = Math.sin(t * 5 + e.ph) * 0.08;
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * (1 + w), r * (0.85 - w), 0, 0, TAU); c.arc(-r * 0.75, r * 0.35, r * 0.32, 0, TAU); c.arc(r * 0.8, r * 0.25, r * 0.28, 0, TAU); c.arc(r * 0.3, -r * 0.8, r * 0.25, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(-r * 0.2, r * 0.95 + Math.sin(t * 3 + e.ph) * 2, r * 0.12, r * 0.2, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(200,170,255,.35)'; c.beginPath(); c.ellipse(-r * 0.35, -r * 0.4, r * 0.25, r * 0.12, -0.4, 0, TAU); c.fill();
      eyes(c, r, face, '#fff', '#1a1028'); return true; }
    case 'quill': { glowAt(c, 0, 0, r * 2, '#fff2c8', 0.4); c.save(); c.rotate(-0.6 * face + Math.sin(t * 3 + e.ph) * 0.15); c.scale(1, pf);
      c.fillStyle = col; c.beginPath(); c.moveTo(0, r * 1.2); c.quadraticCurveTo(-r * 0.8, -r * 0.2, 0, -r * 1.3); c.quadraticCurveTo(r * 0.8, -r * 0.2, 0, r * 1.2); c.fill();
      c.strokeStyle = '#c9a06b'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, r * 1.5); c.lineTo(0, -r * 1.1); for (let k = 0; k < 4; k++) { c.moveTo(0, -r * 0.6 + k * r * 0.4); c.lineTo(-r * 0.35, -r * 0.85 + k * r * 0.4); c.moveTo(0, -r * 0.6 + k * r * 0.4); c.lineTo(r * 0.35, -r * 0.85 + k * r * 0.4); } c.stroke();
      c.fillStyle = '#3a2a5a'; c.beginPath(); c.moveTo(-2, r * 1.2); c.lineTo(0, r * 1.7); c.lineTo(2, r * 1.2); c.fill(); c.restore();
      c.fillStyle = '#3a2a5a'; c.beginPath(); c.arc(-3 + face, -1, 1.6, 0, TAU); c.arc(3 + face, -1, 1.6, 0, TAU); c.fill(); return true; }
    case 'grimoire': {
      for (let k = 0; k < 3; k++) { const y = r * 0.55 - k * r * 0.55, w = r * (1.7 - k * 0.2) * (k === 1 ? pf : 1); c.fillStyle = BOOK_COLS[(k * 2 + 1) % 5]; c.beginPath(); c.roundRect(-w / 2, y - r * 0.27, w, r * 0.54, 3); c.fill();
        c.fillStyle = 'rgba(255,240,210,.6)'; c.fillRect(-w / 2 + 4, y - 1, w - 8, 2); }
      c.fillStyle = col; c.beginPath(); c.roundRect(-r * 0.6, -r * 0.95, r * 1.2, r * 0.5, 4); c.fill();
      c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(-r * 0.25 + face * 1.5, r * 0.0, 2.6, 0, TAU); c.arc(r * 0.25 + face * 1.5, r * 0.0, 2.6, 0, TAU); c.fill();
      c.save(); c.translate(face * r * 0.95, -r * 0.9 + Math.sin(t * 2 + e.ph) * 3); c.rotate(0.3); c.fillStyle = '#f4ead8'; c.fillRect(-5, -7, 10, 14); c.restore(); return true; }
  }
  return false;
}

// ---------- Drawing: new boss accessories (drawBossLook falls through to this) ----------
function drawBossLook2(c, e, t, r, face, L, c2, col) {
  const fill = s => { c.fillStyle = s; c.fill(); };
  const tri = (x1, y1, x2, y2, x3, y3) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); };
  switch (L.acc) {
    case 'claws': for (const s of [-1, 1]) { const o = Math.sin(t * 4 + s) * 0.2; c.beginPath(); c.arc(s * r * 1.2, -r * 0.25, r * 0.32, 0, TAU); fill(col); tri(s * r * 1.2, -r * 0.25, s * r * 1.6, -r * (0.55 + o), s * r * 1.55, -r * 0.1); fill(c2); c.beginPath(); c.arc(s * r * 1.15, -r * 0.3, r * 0.1, 0, TAU); fill(c2); } break;
    case 'spikes': for (let k = 0; k < 12; k++) { const a = k * TAU / 12, x = Math.cos(a), y = Math.sin(a); tri(x * r * 0.85 - y * 6, y * r * 0.85 + x * 6, x * r * 1.3, y * r * 1.3, x * r * 0.85 + y * 6, y * r * 0.85 - x * 6); fill(c2); } break;
    case 'tentacles': c.strokeStyle = col; c.lineWidth = r * 0.17; c.lineCap = 'round'; for (let k = -2; k <= 2; k++) { const w = Math.sin(t * 3 + k) * 6; c.beginPath(); c.moveTo(k * r * 0.35, r * 0.6); c.quadraticCurveTo(k * r * 0.45 + w, r * 1.0, k * r * 0.5 - w, r * 1.3); c.stroke(); }
      c.fillStyle = c2; for (let k = -2; k <= 2; k++) { c.beginPath(); c.arc(k * r * 0.42, r * 0.95, 2.5, 0, TAU); c.fill(); } break;
    case 'starfish': starPath(c, 0, r * 0.05, r * 1.4, r * 0.75, 5); fill(col); c.fillStyle = c2; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * TAU / 5; c.beginPath(); c.arc(Math.cos(a) * r * 0.95, r * 0.05 + Math.sin(a) * r * 0.95, 3.5, 0, TAU); c.fill(); } break;
    case 'coral': c.strokeStyle = c2; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath();
      for (const s of [-1, 0, 1]) { const x = s * r * 0.4; c.moveTo(x, -r * 0.8); c.lineTo(x + s * 4, -r * 1.35); c.moveTo(x + s * 2, -r * 1.05); c.lineTo(x + s * 2 - 10, -r * 1.25); c.moveTo(x + s * 2, -r * 1.12); c.lineTo(x + s * 2 + 10, -r * 1.3); } c.stroke();
      glowAt(c, 0, -r * 1.2, r * 0.8, c2, 0.3); break;
    case 'spout': c.strokeStyle = c2; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -r * 0.75); c.lineTo(0, -r * 1.25);
      for (const s of [-1, 1]) { c.moveTo(0, -r * 1.25); c.quadraticCurveTo(s * r * 0.35, -r * 1.55, s * r * 0.6, -r * 1.2); } c.stroke();
      c.fillStyle = c2; for (let k = 0; k < 4; k++) { const p = (t * 1.2 + k / 4) % 1; c.beginPath(); c.arc((k % 2 ? 1 : -1) * r * (0.6 + p * 0.3), -r * 1.2 + p * r * 0.5, 3, 0, TAU); c.fill(); } break;
    case 'pearl': c.beginPath(); c.ellipse(0, -r * 0.85, r * 0.75, r * 0.5, 0, Math.PI, TAU); c.closePath(); fill(c2); c.strokeStyle = col; c.lineWidth = 2; c.beginPath();
      for (let k = 1; k < 6; k++) { const a = Math.PI + k * Math.PI / 6; c.moveTo(0, -r * 0.85); c.lineTo(Math.cos(a) * r * 0.75, -r * 0.85 + Math.sin(a) * r * 0.5); } c.stroke();
      glowAt(c, 0, -r * 0.9, r * 0.5, '#fff0f6', 0.8); c.beginPath(); c.arc(0, -r * 0.92, r * 0.15, 0, TAU); fill('#ffffff'); break;
    case 'ramhorns': c.strokeStyle = c2; c.lineWidth = r * 0.18; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.75, -r * 0.45, r * 0.3, s > 0 ? -Math.PI * 0.9 : -Math.PI * 0.1, s > 0 ? Math.PI * 0.6 : Math.PI * 1.4, s < 0); c.stroke(); } break;
    case 'chimes': c.fillStyle = '#a8a8b8'; c.fillRect(-r * 0.6, -r * 1.35, r * 1.2, 4); for (let k = 0; k < 4; k++) { const x = -r * 0.45 + k * r * 0.3, sw = Math.sin(t * 3 + k) * 0.25;
      c.save(); c.translate(x, -r * 1.3); c.rotate(sw); c.fillStyle = c2; c.fillRect(-2.5, 0, 5, r * (0.25 + (k % 2) * 0.12)); c.restore(); } break;
    case 'gnomehat': tri(-r * 0.75, -r * 0.55, 0.15 * r, -r * 1.75, r * 0.75, -r * 0.55); fill('#ff5a5a'); c.beginPath(); c.ellipse(0, r * 0.4, r * 0.55, r * 0.42, 0, 0, Math.PI); c.lineTo(-r * 0.55, r * 0.4); fill(c2);
      c.beginPath(); c.ellipse(0, r * 0.38, r * 0.55, r * 0.14, 0, 0, TAU); fill(c2); break;
    case 'windmill': c.fillStyle = '#8a6a4a'; c.fillRect(-3, -r * 1.25, 6, r * 0.5); c.save(); c.translate(0, -r * 1.3); c.rotate(t * 2.5); for (let k = 0; k < 4; k++) { c.rotate(TAU / 4); c.fillStyle = k % 2 ? c2 : '#ffffff'; c.fillRect(-3, -r * 0.6, 6, r * 0.55); } c.restore();
      c.beginPath(); c.arc(0, -r * 1.3, 4, 0, TAU); fill('#ffd27a'); break;
    case 'bunnyhat': c.fillStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.55, -r * 1.2, r * 0.15, r * 0.45, s * 0.25, 0, TAU); c.fill(); }
      c.fillStyle = '#2a1440'; c.fillRect(-r * 0.35, -r * 1.45, r * 0.7, r * 0.6); c.fillRect(-r * 0.6, -r * 0.9, r * 1.2, r * 0.12); c.fillStyle = c2; c.fillRect(-r * 0.35, -r * 1.05, r * 0.7, r * 0.1); break;
    case 'juggle': for (let k = 0; k < 3; k++) { const a = t * 4 + k * TAU / 3; c.beginPath(); c.arc(Math.cos(a) * r * 0.6, -r * 1.25 + Math.sin(a) * r * 0.3, r * 0.14, 0, TAU); fill([c2, '#7ff0e0', '#ffe27a'][k]); } break;
    case 'clownhair': for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(s * r * (0.85 + (k % 2) * 0.15), -r * 0.6 + k * r * 0.3, r * 0.22, 0, TAU); fill(c2); }
      c.beginPath(); c.arc(face * 3, r * 0.05, r * 0.13, 0, TAU); fill('#ff3f6a'); break;
    case 'crystalball': tri(-r * 0.6, -r * 0.7, 0, -r * 1.35, r * 0.6, -r * 0.7); fill('#ffe27a'); c.beginPath(); c.arc(0, -r * 1.3, 4, 0, TAU); fill('#ff7ab8');
      glowAt(c, 0, r * 0.6, r * 0.6, c2, 0.8); c.beginPath(); c.arc(0, r * 0.6, r * 0.28, 0, TAU); fill(c2); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-r * 0.08, r * 0.52, r * 0.07, 0, TAU); c.fill(); break;
    case 'carousel': c.fillStyle = '#ffd27a'; c.fillRect(-2, -r * 1.15, 4, r * 0.4); tri(-r * 0.85, -r * 1.1, 0, -r * 1.65, r * 0.85, -r * 1.1); fill(c2);
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(-r * 0.68 + k * r * 0.34, -r * 1.1, r * 0.17, 0, Math.PI); fill(k % 2 ? '#fff2e0' : c2); } c.beginPath(); c.arc(0, -r * 1.68, 4, 0, TAU); fill('#fff2e0'); break;
    case 'balloons': c.strokeStyle = '#fff2e0'; c.lineWidth = 1; c.beginPath(); for (let k = -1; k <= 1; k++) { c.moveTo(k * r * 0.2, -r * 0.8); c.lineTo(k * r * 0.55, -r * 1.35); } c.stroke();
      for (let k = -1; k <= 1; k++) { c.beginPath(); c.ellipse(k * r * 0.55, -r * 1.55 + Math.sin(t * 2 + k) * 3, r * 0.22, r * 0.28, 0, 0, TAU); fill([c2, '#ff7a9c', '#7ff0e0'][k + 1]); } break;
    case 'ferris': c.strokeStyle = c2; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r * 1.25, 0, TAU); c.stroke();
      for (let k = 0; k < 8; k++) { const a = t * 0.6 + k * TAU / 8; c.beginPath(); c.arc(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25 + 4, 5, 0, TAU); fill(CONFETTI[k % 4]); } break;
    case 'earmuffs': c.strokeStyle = c2; c.lineWidth = 5; c.beginPath(); c.arc(0, -r * 0.2, r * 0.9, Math.PI * 1.1, -Math.PI * 0.1); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.88, -r * 0.2, r * 0.25, 0, TAU); fill(c2); c.beginPath(); c.arc(s * r * 0.88, -r * 0.2, r * 0.14, 0, TAU); fill('#ffffff'); } break;
    case 'scarf': c.fillStyle = c2; c.beginPath(); c.roundRect(-r * 0.75, r * 0.2, r * 1.5, r * 0.22, 6); c.fill(); c.fillRect(face * r * 0.3 - 5, r * 0.3, 10, r * 0.55);
      c.fillStyle = '#ffffff'; c.fillRect(face * r * 0.3 - 5, r * 0.6, 10, 3); tri(0, -r * 0.08, face * r * 0.55, -r * 0.0, 0, r * 0.08); fill('#ffb347');
      c.beginPath(); c.arc(0, r * 0.6, 3, 0, TAU); c.arc(0, r * 0.78, 3, 0, TAU); fill('#2a2a3a'); break;
    case 'foxears': for (const s of [-1, 1]) { tri(s * r * 0.25, -r * 0.8, s * r * 0.6, -r * 1.45, s * r * 0.8, -r * 0.55); fill(col); tri(s * r * 0.35, -r * 0.8, s * r * 0.6, -r * 1.25, s * r * 0.7, -r * 0.65); fill(c2); } break;
    case 'icicles': for (let k = -3; k <= 3; k++) { const x = k * r * 0.24, y = Math.sqrt(Math.max(0, 1 - (x / r / 0.82) ** 2)) * r * 0.95; tri(x - 5, y - 4, x, y + 12 + (k % 2 ? 0 : 6), x + 5, y - 4); fill(c2); }
      for (let k = -2; k <= 2; k++) { tri(k * r * 0.3 - 6, -r * 0.82, k * r * 0.3, -r * 1.3 + Math.abs(k) * 8, k * r * 0.3 + 6, -r * 0.82); fill(c2); } break;
    case 'aurora': c.lineWidth = 5; c.lineCap = 'round'; ['#9ff3e0', c2, '#7ab8ff'].forEach((s, k) => { c.strokeStyle = s; c.globalAlpha = 0.75; c.beginPath();
      for (let i = 0; i <= 8; i++) { const x = -r * 0.9 + i * r * 0.225, y = -r * (1.15 + k * 0.17) + Math.sin(t * 2 + i * 0.8 + k) * 4; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }); c.globalAlpha = 1; break;
    case 'tusks': c.strokeStyle = col; c.lineWidth = r * 0.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, r * 0.0); c.quadraticCurveTo(face * r * 0.1, r * 0.7, face * r * 0.4, r * 0.85); c.stroke();
      c.strokeStyle = c2; c.lineWidth = 5; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * r * 0.3, r * 0.15); c.quadraticCurveTo(s * r * 0.55, r * 0.7, s * r * 0.2, r * 0.75); } c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 2; c.beginPath(); for (let k = -2; k <= 2; k++) { c.moveTo(k * r * 0.35, -r * 0.6); c.lineTo(k * r * 0.35 + 4, -r * 0.45); } c.stroke(); break;
    case 'globe': glowAt(c, 0, 0, r * 1.6, c2, 0.25); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -r * 0.05, r * 1.18, Math.PI * 0.85, Math.PI * 0.15); c.stroke();
      c.fillStyle = '#a86a4a'; c.fillRect(-r * 0.95, r * 0.7, r * 1.9, r * 0.3); c.fillStyle = '#ffffff'; for (let k = 0; k < 7; k++) { const p = (t * 0.3 + hsh(k, 1, 5)) % 1; c.beginPath(); c.arc((hsh(k, 2, 5) - 0.5) * r * 1.8, -r + p * r * 1.6, 2, 0, TAU); c.fill(); } break;
    case 'glasses': c.strokeStyle = c2; c.lineWidth = 2.5; c.beginPath(); c.arc(-r * 0.32 + face * 2, -r * 0.2, r * 0.23, 0, TAU); c.moveTo(r * 0.32 + face * 2 + r * 0.23, -r * 0.2); c.arc(r * 0.32 + face * 2, -r * 0.2, r * 0.23, 0, TAU); c.moveTo(-r * 0.09 + face * 2, -r * 0.22); c.lineTo(r * 0.09 + face * 2, -r * 0.22); c.stroke();
      for (const s of [-1, 1]) { tri(s * r * 0.4, -r * 0.78, s * r * 0.7, -r * 1.2, s * r * 0.8, -r * 0.6); fill(col); } break;
    case 'book': c.save(); c.translate(0, -r * 1.0); for (const s of [-1, 1]) { tri(0, 0, s * r * 0.7, -r * 0.15, s * r * 0.7, r * 0.2); c.lineTo(0, r * 0.32); fill(c2); tri(0, -2, s * r * 0.62, -r * 0.17, s * r * 0.62, r * 0.12); c.lineTo(0, r * 0.22); fill('#f4ead8'); }
      c.fillStyle = '#a89878'; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) c.fillRect(s > 0 ? r * 0.12 : -r * 0.52, -r * 0.08 + k * 5, r * 0.4, 1.4); c.restore(); break;
    case 'candle': c.fillStyle = '#fff6f0'; c.fillRect(-r * 0.15, -r * 1.35, r * 0.3, r * 0.6); c.fillStyle = c2; c.beginPath(); c.arc(-r * 0.15, -r * 1.2, 3, 0, TAU); c.arc(r * 0.12, -r * 1.05, 2.5, 0, TAU); c.fill();
      glowAt(c, 0, -r * 1.5, r * 0.6, '#ffb347', 0.9); c.fillStyle = '#fff2c8'; c.beginPath(); c.ellipse(0, -r * 1.48 + Math.sin(t * 9) * 1.2, 3.5, 7, 0, 0, TAU); c.fill(); break;
    case 'quill': c.save(); c.translate(r * 0.6, -r * 0.85); c.rotate(0.5 + Math.sin(t * 2) * 0.1); c.beginPath(); c.ellipse(0, -r * 0.3, r * 0.2, r * 0.55, 0, 0, TAU); fill(c2); c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, r * 0.3); c.lineTo(0, -r * 0.8); c.stroke(); c.restore(); break;
    case 'wizardhat': tri(-r * 0.8, -r * 0.65, r * 0.25, -r * 1.85, r * 0.8, -r * 0.65); fill('#3a2a6a'); c.beginPath(); c.ellipse(0, -r * 0.66, r * 0.95, r * 0.16, 0, 0, TAU); fill('#3a2a6a');
      c.fillStyle = c2; starPath(c, -r * 0.05, -r * 1.05, 6, 2.5); c.fill(); starPath(c, r * 0.2, -r * 1.4, 4, 1.7); c.fill(); c.beginPath(); c.arc(-r * 0.3, -r * 0.85, 2, 0, TAU); c.fill(); break;
    case 'crane': { const f = Math.sin(t * 3) * 0.2; for (const s of [-1, 1]) { tri(s * r * 0.5, -r * 0.1, s * r * 1.55, -r * (0.95 + f), s * r * 0.9, r * 0.3); fill(c2); tri(s * r * 0.5, -r * 0.1, s * r * 1.55, -r * (0.95 + f), s * r * 1.05, -r * 0.2); fill('#ffffff'); }
      tri(-r * 0.12, -r * 0.8, 0, -r * 1.45, r * 0.12, -r * 0.8); fill(col); tri(0, -r * 1.45, face * r * 0.35, -r * 1.35, 0, -r * 1.32); fill(c2); break; }
  }
}
