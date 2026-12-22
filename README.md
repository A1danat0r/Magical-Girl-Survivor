# Magical Girl Survivors

A cute magical-girl survivor game for phones and browsers. Pick a girl, clear five stages (Starlit Grove, Crystal Caverns, Candy Cloud Kingdom, Clockwork Tower, Moonlit Shrine), then loop through Endless Nights that get harder every time. Earn Wish Petals from bosses and spend them on the Character Pod (new girls and star shards) or the Gear Pod, spend Stardust in the Wish Garden, merge gear, evolve and fuse weapons, and transform for screen-filling magic. No real-money purchases.

## Play
Open `index.html` in a browser (Chrome on Android works best). No build step, no dependencies.

- **Phone:** put your thumb anywhere and drag to move. Attacks fire automatically.
- **Desktop:** WASD or arrow keys (or click-drag). `P`/`Esc` pauses, `1`–`3` pick level-up cards.
- **Practice mode** on the title screen triples XP so you can see evolutions quickly.

A run lasts about ten minutes: swarms at 2, 4, 7 and 9 minutes, a miniboss at 5:00 and the stage's main boss at 10:00. Each stage has five of each, and every run meets one of each at random. Defeat the main boss to clear the stage.

Daily and weekly missions and the free Starlight Pass give Wish Petals. The Bestiary lists every foe and boss with its stats at each Night you have reached. Pause or Settings has a 2× game speed toggle.

## Girls
New games start with Stella; the other nine join through Character Pod shards (10 to join). Stars go up to 10, with signature weapon upgrades at 5, 7 and 10 stars. See `docs/HANDOVER.md` for odds and costs.

| Girl | Role | Starting weapon | Bonus |
|---|---|---|---|
| Stella | Celestial archer | Starlight Arrows | Weapons recharge 8% faster |
| Ivy | Nature guardian | Thorn Vines | +30 health, gentle healing |
| Noctia | Gothic curse-weaver | Curse Grimoire | Attacks 12% bigger |
| Tinka | Clockwork inventor | Gear Drones | +10% damage |
| Momo | Bubbly brawler | Magic Hammer | Moves 10% faster, +15 health |

## Status effects (Build 18)
Sixteen status effects, each owned by one girl's weapon: only that weapon, its gear set and her star upgrades apply it. Burn (Yuzu), Hex (Noctia), Bleed (Hana), Shock (Tinka), Cracked (Opal), Soaked (Marina), Chill (Noelle, the only slow), Sleep (Nimbus), Charm (Mimi), Stun (Momo), Snag (Ivy), Stopped (Ada), Scalded (Kiki), Sealed (Shiori), Slippery (Sunny) and Glazed (Saffron). Each shows a small badge over the foe. Bosses and elites resist the control effects, and a control effect leaves 3 seconds of immunity when it ends.

Build 18 also reworks fifteen weapons so each has one mechanic no other weapon has (for example Gumball Blaster's pinball bounces, Pocket Watch's rewind and Gear Drones' turrets), and adds three girls: Clementine (Marionette Threads), Saffron (Honey Hive) and Dottie (Toy Blocks), for 31 girls and 31 weapons.

## Nightshade Curse and limit breaks (Build 19)
The Wish Garden's Nightshade Curse is a free setting with five levels: each level brings 20% more foes, gives foes 20% more health, movement speed and damage, and gives 20% more Stardust and Wish Petals from runs (level 5 doubles them all). Once a weapon is evolved, later level-ups can give it a Limit Break: one random 1% boost (damage, area, recharge, duration, shot speed, knockback or critical chance) for that weapon, with no cap.

## Weapons and evolutions
Six weapon slots. A weapon at level 5 plus its charm offers an evolution card on the next level-up.

| Weapon | Charm | Evolution |
|---|---|---|
| Starlight Arrows | Moonstone Amulet | Cosmic Supernova |
| Thorn Vines | Rose Locket | World-Tree Bloom |
| Curse Grimoire | Starlight Tiara | Requiem Chain |
| Gear Drones | Mirror Compact | Clockwork Constellation |
| Magic Hammer | Blossom Charm | Star Hammer |
| Orbital Ribbons | Lucky Clover | Rainbow Cyclone |
| Prismatic Shards | Mirror Compact | Kaleidoscope Storm |
| Heart Wand | Starlight Tiara | Lovestruck Comet |
| Bubble Barrier | Rose Locket | Pearl Tide Dome |
| Sakura Storm | Blossom Charm | Thousand-Petal Blizzard |
| Wishing Comets | Moonstone Amulet | Wishing Star |
| Star Bell | Lucky Clover | Grand Carillon |

## Code layout
- `index.html` — page and menus
- `css/style.css` — overlay and card styling
- `js/util.js` — math helpers, glow sprites, synth sound effects
- `js/data.js` — girls, charms, enemies, run schedule
- `js/draw.js` — all hand-drawn art (no image files)
- `js/weapons.js` — the twelve weapons and their evolutions
- `js/game.js` — game loop, input, combat systems, stage terrain, Night twists, HUD, level-up, chests, evolution, fusion and transformation cinematics
- `js/stages.js` — the five stages, their enemies and bosses, Night twists and scaling
- `js/weapons2.js` — the 16 expansion weapons, 6 new charms, 6 fusions and the 5 expansion girls
- `js/weapons3.js` — Build 17: Cog Saw, Star Bell, Wishing Comets, Crystal Spikes and Thorn Vines redefined with a clearer identity each
- `js/weapons4.js` — Build 18: fifteen reworked weapons, the status each owner's shots apply, and the three new girls' weapons
- `js/status.js` — Build 18: the sixteen status effects, their rules and badges
- `js/girls3.js` — Build 18: Clementine, Saffron and Dottie
- `js/signature.js` — character stars and the 5/7/10-star signature weapon upgrades
- `js/poses.js` — signature poses for the full-character reveal
- `js/summon.js` — Wish Pods: odds, pity, pulls and the summon animation
- `js/save.js` — saved progress (version 2): Stardust, Wish Petals, girl stars and shards, Wish Garden, Nights and stars, records, daily wish, backup codes, upgrade of older saves
- `js/gear.js` — gear slots, rarities, upgrades, merging, attuning and the equipment screen
- `js/gearsets.js` — a gear set for every weapon: 2-piece and 4-piece effects that change how that weapon attacks
- `js/hub.js` — home, stage select, girl select, Wish Garden, records and settings screens
