// Game content: playable girls, passive charms and enemies. Weapons live in weapons.js.
const MAX_WEAPONS = 6;   // weapon slots, the starting weapon included
const MAX_WLVL = 5;      // a weapon at this level plus its charm can evolve
const MAX_PLVL = 5;

const CHARS = [
  { id: 'stella', name: 'Stella', role: 'Celestial archer', weapon: 'arrows', bonus: 'Weapons recharge 8% faster',
    hair: '#ffd76a', hair2: '#e9b54a', dress: '#3b4cc0', trim: '#fff2a8', eye: '#3f8cff', shoe: '#22296e', style: 'pony', acc: 'star',
    apply: p => { p.bCd = 0.92; } },
  { id: 'ivy', name: 'Ivy', role: 'Nature guardian', weapon: 'vines', bonus: '+30 health and gentle healing',
    hair: '#8ad98f', hair2: '#5fb36b', dress: '#3fa86b', trim: '#ffc0dd', eye: '#2f8f4f', shoe: '#2b5e3a', style: 'long', acc: 'leaf',
    apply: p => { p.bHp = 30; p.bRegen = 0.3; } },
  { id: 'noctia', name: 'Noctia', role: 'Gothic curse-weaver', weapon: 'grimoire', bonus: 'Attacks are 12% bigger',
    hair: '#3a2f52', hair2: '#261d38', dress: '#3a1f4f', trim: '#c79bff', eye: '#ff4f8a', shoe: '#1a1024', style: 'long', acc: 'bow',
    apply: p => { p.bArea = 0.12; } },
  { id: 'tinka', name: 'Tinka', role: 'Clockwork inventor', weapon: 'drones', bonus: 'Deals 10% more damage',
    hair: '#e58a4a', hair2: '#c06a30', dress: '#2f8f8f', trim: '#f0c070', eye: '#ffb347', shoe: '#5a3a22', style: 'bob', acc: 'goggles',
    apply: p => { p.bDmg = 0.1; } },
  { id: 'momo', name: 'Momo', role: 'Bubbly brawler', weapon: 'hammer', bonus: 'Moves 10% faster, +15 health',
    hair: '#ff8fc8', hair2: '#e66aa8', dress: '#ffcf4a', trim: '#ffffff', eye: '#ff5fa0', shoe: '#c0457f', style: 'twin', acc: 'bigbow',
    apply: p => { p.bSpd = 0.1; p.bHp = 15; } },
];

const PASSIVES = {
  moon:    { name: 'Moonstone Amulet', g: '☾', color: '#bfe3ff', desc: 'Weapons recharge 8% faster' },
  blossom: { name: 'Blossom Charm',    g: '❀', color: '#ffb3d9', desc: 'Attacks are 10% bigger' },
  clover:  { name: 'Lucky Clover',     g: '♣', color: '#8df0a0', desc: 'Gather gems from further away and move 6% faster' },
  tiara:   { name: 'Starlight Tiara',  g: '♛', color: '#ffe27a', desc: 'Deal 12% more damage' },
  mirror:  { name: 'Mirror Compact',   g: '◐', color: '#e6d0ff', desc: 'Weapons fire extra projectiles (levels 1, 3 and 5)' },
  rose:    { name: 'Rose Locket',      g: '♡', color: '#ff7a9c', desc: '+20 max health and slow healing' },
};

const ETYPES = {
  slime: { name: 'Gloomdrop',      hp: 11,  spd: 52, dmg: 7,  r: 13, xp: 1, pc: '#a98ce0' },
  bat:   { name: 'Hush Bat',       hp: 7,   spd: 92, dmg: 6,  r: 11, xp: 1, pc: '#8a6fc9' },
  stump: { name: 'Grumble Stump',  hp: 42,  spd: 38, dmg: 15, r: 20, xp: 3, pc: '#c99a6b' },
  owl:   { name: 'Nightmare Owl',  hp: 5000,  spd: 62, dmg: 25, r: 46, xp: 0, pc: '#c79bff', boss: true },
  queen: { name: 'Withering Queen', hp: 22000, spd: 56, dmg: 35, r: 56, xp: 0, pc: '#ff7aa8', boss: true, final: true },
};

// Run schedule (seconds).
const OWL_AT = 300, QUEEN_AT = 600;
const SWARMS = [120, 240, 420, 540];
