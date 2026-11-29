# Magical Girl Survivors – Handover for Maya

As of 2026-11-29. A copy of the private handover doc, with personal details left out.

## Status at a glance

Build 10 (expansion 3: gear) is merged into `main` and is the current game. The pull requests are [#1](https://github.com/A1danat0r/Magical-Girl-Survivor/pull/1) (prototype) and [#2](https://github.com/A1danat0r/Magical-Girl-Survivor/pull/2) (expansion). The game has five stages, Endless Nights, the Wish Garden, 28 weapons, 6 fusions, transformations, 10 girls and gear. Balance is not tuned yet, so bugs and rough edges go in the Playtest notes doc.

- **Playable:** the private Claude artifact (owner only). Publishing a new build there reloads any open copy, so announce a publish before doing it.
- **Testing:** the owner plays on an Android phone in Chrome. Firefox is out of scope; the small flicker left there is accepted.
- **Next decision:** whether to host the game on GitHub Pages as an installable app (needs a web app manifest and a service worker). Not started; it needs the owner's yes, because Pages makes the game public.

## Links and where things live

| What | Where |
| --- | --- |
| GitHub repository | [A1danat0r/Magical-Girl-Survivor](https://github.com/A1danat0r/Magical-Girl-Survivor), branch `main` |
| Expansion design doc | Private Claude doc, "Starlit Grove – Expansion Design" |
| Playtest notes | Private Claude doc, the list of known issues and balance notes |
| Unrelated project | The owner's idle game; keep it completely separate and never change it |

The game is plain HTML, CSS and JavaScript with no build step. The same files are in the repository and on the playable link.

## Working agreements

Maya leads the creative work and proposes; the owner approves rather than inventing the design.

- Keep this project's files and context separate from the idle-game project.
- No commits, pushes, merges or deployments without the owner's explicit yes. Approval for one step does not carry over to the next.
- The owner mostly talks over a voice call. Lead with the answer, keep replies short, number questions and ask at most three.
- Everything is touch-first and must work one-handed on a phone.
- Announce before publishing a new build to the playable link.
- Keep personal details (names, emails, machine paths) out of the public repository.

## The game now

A run lasts about 10 minutes on one stage, ends when the stage's final boss falls, and pays out Stardust. You drag anywhere to move, attacks fire on their own, and a level-up pauses the game with three cards.

### Stages

Each stage has three enemy types, a midpoint boss at 5:00 and a final boss at 10:00. Later stages hit harder (+25% enemy health and +12% damage per stage).

| # | Stage | Terrain rule | Enemies | Midpoint boss | Final boss |
| --- | --- | --- | --- | --- | --- |
| 1 | Starlit Grove | None | Gloomdrop slime, Hush Bat, Grumble Stump | Nightmare Owl | Withering Queen |
| 2 | Crystal Caverns | Crystals bounce your shots | Shard Crab (splits), Echo Wisp (shoots), Geode Golem (armoured) | Prism Mole | Crystal Empress Opaline |
| 3 | Candy Cloud Kingdom | Sticky candy slows you | Gumdrop Hopper, Sour Cloud (poison), Cookie Knight (shield) | Marshmallow Ogre | Baron Bitterbon |
| 4 | Clockwork Tower | Conveyor belts carry you | Wind-up Mouse (swarms), Brass Moth (dives), Cog Sentry (turret) | Grandfather Clockwork | The Midnight Machinist |
| 5 | Moonlit Shrine | Moonbeams make you stronger | Shadow Fox (blinks), Paper Lantern (bursts), Stone Guardian (tank) | Twin Moon Foxes | Eclipse Witch Selene |

### Endless Nights

In the newest Night, stages open in order. Clearing all five starts the next Night. Each Night multiplies enemy health by 1.6, damage by 1.25, spawns by +10% and Stardust by 1.5. From Night 2, one twist is added per Night, in an order shuffled for each save:

- Bursting Slimes
- Restless Flyers
- Elite Hour
- Blood Moon
- Thorny Ground

A clear earns 1 to 3 stars: one for clearing, one for finishing above half health and one for evolving 2 or more weapons.

### Weapons, evolutions and fusions

There are 28 weapons:

- **The 12 originals.** Each one evolves when it reaches level 5 and you also hold its charm.
- **16 new ones.** Each of the four new stages has its own theme, such as Crystal Prism Laser, Candy Cane Boomerang, Pocket Watch and Fox Fire.
- **12 charms.** These are the 6 original charms plus Crystal Lens, Hourglass Charm, Gear Spring, Fox Tail, Sugar Star and Lantern Charm.

Fusions merge two specific evolved weapons into one stronger weapon, which frees up a slot:

| Fusion | Made from |
| --- | --- |
| Starfall Requiem | Starlight Arrows + Wishing Comets |
| Starquake Fortress | Magic Hammer + Bubble Barrier |
| Spring Tempest | Orbital Ribbons + Sakura Storm |
| Eternal Night Garden | Curse Grimoire + Thorn Vines |
| Glitter Cascade | Prismatic Shards + Crystal Prism Laser |
| Sugar Rush Hurricane | Candy Cane Boomerang + Gumball Blaster |

Level-ups include rerolls and banishes, and chests can drop during a run.

**Transformation:** picking up experience gems fills a meter. When it is full, tap the Transform! button. The girl plays her own finisher cinematic (for example, Stella's Constellation Volley), which blasts the foes nearby. Then for 15 seconds her weapons recharge twice as fast.

### Girls

| Girl | Role | Starting weapon | How to unlock |
| --- | --- | --- | --- |
| Stella | Celestial archer | Starlight Arrows | Start |
| Ivy | Nature guardian | Thorn Vines | Start |
| Noctia | Gothic curse-weaver | Curse Grimoire | Start |
| Tinka | Clockwork inventor | Gear Drones | Start |
| Momo | Bubbly brawler | Magic Hammer | Start |
| Gemma | Crystal dancer | Prismatic Shards | Defeat Crystal Empress Opaline |
| Coco | Candy chef | Candy Cane Boomerang | Clear Candy Cloud Kingdom |
| Ada | Time keeper | Pocket Watch | Evolve 3 weapons in one run |
| Yuzu | Shrine fox | Fox Fire | Clear the Moonlit Shrine |
| Lumi | The secret star | Wishing Comets | Reach Night 3 |

Each girl levels up from her runs and has three talents to buy with Stardust: Power, Vitality and Head start.

### Meta progression

Everything below is bought or earned between runs.

- **Wish Garden:** 10 flowers bloom with Stardust, giving health, damage, recharge, speed, pickup range, more Stardust, rerolls, banishes and better luck. The Second Wind revive needs 6 stars.
- **Gear:** four slots (wand, outfit, ribbon, brooch) and six rarities, from Common up to Mythic.
  - Bosses drop gear, at most 3 pieces a run, and rarity rises every 3 Nights.
  - Three pieces of the same slot and rarity merge into the next rarity.
  - Upgrades cost Stardust, and Epic and better pieces add a special power.
  - The bag holds 60 pieces; past that, the weakest unworn piece turns into Stardust.
- **Daily wish:** one goal a day that pays 200 Stardust.
- **Records:** best Night, clears, fastest times, and the evolution and fusion book.
- **Save:** progress is stored in the browser (localStorage key `mgs-save-v1`). Settings has a backup code to copy, load or reset. Progress does not carry between sites, for example from the Claude page to GitHub Pages, unless you use that code.

## Code structure

Classic scripts that share globals, loaded in this order: util, data, stages, save, draw, weapons, weapons2, game, gear, hub. Always publish all of the files together.

| File | Holds |
| --- | --- |
| index.html | Canvas, pause and transform buttons, every screen and overlay |
| css/style.css | All styling (Fredoka font, plum and candy-pink palette) |
| js/util.js | Math helpers, tile hash, sweep, glow sprites (#rrggbb colours only), Snd synth |
| js/data.js | The original girls, charms, enemies, boss and swarm times |
| js/stages.js | New enemies and bosses, STAGES, TWISTS, Night and stage scaling, terrain |
| js/save.js | Save and backup code, Wish Garden, talents, daily wish, settleRun |
| js/draw.js | All art, drawn in code: girls, monsters, bosses, each stage's ground and decor, chests |
| js/weapons.js | The 12 original weapons |
| js/weapons2.js | New charms, the 16 data-driven weapons (genUpdate), fusions, the 5 new girls |
| js/game.js | Loop, touch joystick, spawner, boss AI, combat, terrain, level-ups, chests, transformation, HUD, results |
| js/gear.js | Gear slots, rarities, drops, merge and upgrade, gear screen |
| js/hub.js | Hub, stage select, girl select, garden, records, settings |

The game stays fast on phones in a few ways:

- A spatial grid answers hit queries.
- Dead items are swept out each frame.
- The ground is painted once into a cached image.
- The canvas draws at the phone's real pixel density, up to 3×.
- The camera is locked to the player and snapped to whole pixels.

A `window.__sg` hook and `window.__god` exist only for automated tests.

## How it was tested

Testing used headless Chromium simulating a Pixel 7 (412×839, touch). This is not a real-device check; only the owner's phone counts as on-device.

- **Scripts:** in `tests/`; setup is in `tests/README.md`. Playwright's location comes from the `PLAYWRIGHT` environment variable.
- **Verified on the simulated phone:**
  - All five stages run without errors, and Night 1 clears at about 10:30. Night 3 is harder.
  - All 16 new weapons work in base and evolved form, and all 6 fusions are offered and fuse.
  - All 10 girls transform, and the unlocks fire.
  - Gear drops, merges and upgrades.
- **Not yet checked by a person:** balance (Stardust may be too generous), sound and long-term pacing.

## History: the flicker bug

The flicker showed up only in Firefox on Android; Chrome was smooth. A run of fixes reduced it:

- Builds 3 to 6 locked the camera, cached the ground, raised the pixel density and steadied crowds of enemies.
- Build 7 added buffered drawing, which is on by default in Firefox.

A tiny flicker remains in Firefox, and the owner chose to test in Chrome only.

## Open items and next steps

- [ ] Decide on GitHub Pages plus a manifest and service worker for an installable, offline, full-screen app. This needs the owner's yes.
- [ ] Do a balance pass from the Playtest notes, covering Stardust income, boss health, Night scaling and evolution strength.
- [ ] Keep run rewards if the page closes mid-run (today they are lost).
- [ ] Possible next creative round, for Maya to propose: gear sets, more twists, new stages.
