# Magical Girl Survivors – Handover for Maya

As of 2026-12-01. A copy of the private handover doc, with personal details left out.

**Latest:** Build 13 (boss pools, missions and the Starlight Pass, bestiary, 2x speed, developer options) is built and tested on a simulated phone on branch `build13`. It is not merged or published to the playable link; that waits for the owner's review. Build 12 is on `main` and live on the playable link. See "Build 13" below.

**Build 13 playtest (app version 4):** the bestiary's stage buttons were hidden by a layout bug, so only Stage 1 could be viewed. This is fixed on the branch and in app version 5; app version 4 still has the bug. The tester's notes for the next build are in `docs/PLAYTEST-NOTES.md` and in the open items below.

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

Classic scripts that share globals, loaded in this order: util, data, stages, bosses, save, draw, poses, weapons, weapons2, signature, gearsets, game, gear, summon, missions, bestiary, hub. Always publish all of the files together.

| File | Holds |
| --- | --- |
| index.html | Canvas, pause and transform buttons, every screen and overlay |
| css/style.css | All styling (Fredoka font, plum and candy-pink palette) |
| js/util.js | Math helpers, tile hash, sweep, glow sprites (#rrggbb colours only), Snd synth |
| js/data.js | The original girls, charms, enemies, boss and swarm times |
| js/stages.js | New enemies and bosses, STAGES, TWISTS, Night and stage scaling, terrain |
| js/bosses.js | Build 13 boss pools (5 minibosses + 5 main bosses per stage), attack patterns, threat score and tempo, boss looks |
| js/save.js | Save and backup code, Wish Garden, talents, settleRun, bestiary seeding for older saves |
| js/draw.js | All art, drawn in code: girls, monsters, bosses, each stage's ground and decor, chests |
| js/weapons.js | The 12 original weapons |
| js/weapons2.js | New charms, the 16 data-driven weapons (genUpdate), fusions, the 5 new girls |
| js/game.js | Loop, touch joystick, spawner, boss AI, combat, terrain, level-ups, chests, transformation, HUD, results |
| js/signature.js | Girl stars and the 5/7/10-star signature weapon upgrades |
| js/gearsets.js | A gear set for every weapon (Build 12): 2-piece and 4-piece effects |
| js/gear.js | Gear slots, rarities, merge, upgrade and attune, gear screen |
| js/poses.js | Signature poses for the full-character reveal |
| js/summon.js | Wish Pods: odds, pity, pulls, the Gear Pod's set focus, the summon animation |
| js/missions.js | Build 13 daily and weekly missions and the free Starlight Pass |
| js/bestiary.js | Build 13 bestiary screen |
| js/hub.js | Hub, stage select, girl select, garden, records, settings, developer options |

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
- [x] Build 12 reviewed, merged (pull request #5) and published with the owner's yes; Android app version 3 delivered.
- [ ] Playtest Build 12: Stage 1 with Puffcaps, Stages 3 and 4 with the new shooters, Stage 5, gear set strength, damage numbers.
- [ ] Character shard prices: deliberately unchanged; revisit after more playtesting.
- [ ] Possible next creative round, for Maya to propose: more twists, new stages.
- [ ] Review Build 13 (branch `build13`); merge and publish only with the owner's yes.
- [ ] Review Build 14 (branch `build14`, built on `build13`); merge and publish only with the owner's yes.
- [ ] Playtest Build 14: the new menus on the phone, the Girls screen flow, the gear grid, and whether shot-clearing makes Stage 5 fairer without trivialising it.
- [ ] Playtest Build 13: boss variety and fairness per stage, mission and pass reward amounts, 2x speed on the phone.
- [ ] Check on the phone whether Phone saver keeps it cooler, and whether the 2× pixel cap looks soft. Turn it off in Settings to compare.
- [ ] Next build, from the Build 13 playtest (details in `docs/PLAYTEST-NOTES.md`):
  - fuller mechanics text for every enemy in the bestiary;
  - teleports, recorded but with no change requested: Shadow Foxes show where they will reappear, but give no tell before they vanish ("not really a huge issue at the moment"). Masked Kitsune and Lady Tsukuyomi have no landing marker;
  - Paper Lanterns: 8 flames each, and the 2:00 Moonlit Shrine swarm is 34 lanterns (up to 272 flames); the tester suggests 6;
  - test Phone saver on the real phone;
  - keep the highlighting of owned items and upgrades, which the tester loves.
- [ ] Stage 5 minibosses: Twin Moon Foxes measure far more dangerous than the four new ones (see Build 13). Decide whether to tone the foxes down or raise the others.

## Build 11: Wish Petals update

Status: merged (pull request #4), published to the playable link and in Android app version 2. Superseded by Build 12.

**Currency.** Wish Petals (❀) are earned only by playing; no real-money purchases exist. A run pays 10 + 2 × (Night − 1) per boss defeated, plus 5 for a clear, 1 per 3 minutes survived, 5 per new star and 10 for the daily wish. A Night 1 clear pays about 43. Boss gear drops are gone; Stardust keeps its upgrade role (Wish Garden, talents, gear upgrades and merges).

**Wish Pods screen** (hub → Wish Pods): a Character Pod and a Gear Pod side by side. One wish costs 10 petals; ×10 costs 100 and carries a guarantee. Odds, costs and pity are written on the screen.

| Character Pod | Chance | Result |
| --- | --- | --- |
| Common | 60% | 3 shards |
| Rare | 28% | 6 shards |
| Epic | 9% | 12 shards |
| Legendary | 2.4% | 25 shards |
| Mythic | 0.6% | Full character |

- Pity: a full character is guaranteed by the 90th wish (measured about 1.4% effective); an Epic bundle at least every 10 wishes, and every ×10 includes one.
- Half of all shard bundles go to the girl the player is "wishing for"; the rest go to any girl still short of 10 stars.
- A full character brings the wished-for girl (or another locked girl) with 20 bonus shards; a duplicate becomes 40 shards. Shards beyond what 10 stars need become 25 Stardust each, so nothing is wasted.
- Gear Pod: Common 50%, Uncommon 30%, Rare 14%, Epic 4.5%, Legendary 1.2%, Mythic 0.3% (Lucky Sprout nudges the rare end up). Epic or better at least every 30 wishes; every ×10 has a Rare or better. Better pieces are worn automatically. Gear merging and upgrades are unchanged; gear duplicates are never character shards.

**Girls and stars.** New games start with Stella only; every other girl joins with 10 shards. Star costs after joining: 8, 10, 12, 15 to reach 5 stars (55 shards in all, smooth: simulated average 1.3 Night 1 clears to unlock the first wished-for girl and 4.6 to reach 5 stars), then 40, 70, 120, 200, 320 for stars 6 to 10 (the long grind; 805 shards in all). Each star above 1 adds +3% damage and +5 health. Run-XP girl levels are gone.

**Signature upgrades** at 5, 7 and 10 stars change how the girl's own starting weapon attacks. They apply only in her hands, and keep working after evolution and inside fusions (js/signature.js wraps the weapon update and modifies what it fires).

| Girl | 5 stars | 7 stars | 10 stars |
| --- | --- | --- | --- |
| Stella | Twin Star: arrows split on first hit | Great Arrow every 4th volley | Starfall Bow: six falling stars every 3 s |
| Ivy | Creeping Briar: patches creep to the next foe | Thorn Lash: rooting whips every 2.5 s | Overgrowth: rooted kills sprout patches |
| Noctia | Hungry Curse: circles chase foes | Page Storm: six homing pages every 2 s | Final Chapter: circles detonate |
| Tinka | Ricochet Bolts | Focus Fire on the toughest foe every 6 s | Gear Fortress: gear mines every 4 s |
| Momo | Aftershock rings on every swing | Hammer Toss boomerang every 3 s | Superstar Slam every 5th swing |
| Gemma | Prism Split | Crystal Garden spikes every 3rd hit | Diamond Halo of six shard turrets |
| Coco | Sugar Trail slow zones | Sweet Return sprinkle bursts | Candy Carousel: two orbiting canes |
| Ada | Clock Hand sweep every 2.6 s | Time Lock: enemy shots vanish in her field | Stopped Moment: screen freeze every 9 s |
| Yuzu | Kitsune Burst on hit | Fox Leap: flames chain | Nine Tails volley every 4 s |
| Lumi | Wish Trail stardust pools | Shooting Star Rain splits | Supernova Heart every 10 s, heals |

**Summon animation.** The pod rumbles, light leaks through its seams, the shake grows and the colour turns to the top reward's rarity, then one smooth burst (rays for Epic and better; no strobing). A full character gets a silhouette, a circular unveil, her signature pose (js/poses.js, all ten girls) and her name sweeping in on a ribbon. Skip is always available; reduced motion shortens it and removes shaking. Rewards are spent, rolled and saved before the animation starts, so skip or reload never loses or repeats them; the screen shows the last wish after a reload.

**Equipment screen.** The girl stands in the top half with her four slots around her and lines to the hair (ribbon), hand (wand), dress (outfit) and chest (brooch). The bag of the selected slot sits below, with a "worn → this" comparison, Wear, Upgrade and Merge 3. Gear stays shared by all girls.

**Saves.** Save version 2. A version 1 save is upgraded in place, without losing anything: every girl it could play stays unlocked at 1 star, old girl levels become shards (3 per level), gear and Stardust are kept, a 50-petal gift is added, and the original is copied to `mgs-save-v1-backup` in the same browser. Old backup codes still import. Settings states whether a save is a new game or an upgraded one.

**Tests.** `tests/wishpetals.js` (30 checks, all pass) covers new and migrated saves, petal payouts, 100,000-wish odds and pity, ×10 guarantees, early-unlock pacing, full and duplicate results, star costs, all ten girls at 1/5/7/10 stars, signatures with evolution and fusion, gear pulls, merge, upgrade, the equipment screen, the animation, skip, reload mid-animation and reduced motion. `gear`, `expansion`, `expansion2` and `playthrough` were updated for the new unlock system and pass. `playthrough` had already been failing on main since the expansion, because it tapped a menu hidden behind the home screen.

**Not checked by a person yet:** feel and balance on a real phone, the reveal art on Android, and whether 43 petals per clear feels right.

## Build 12: playtest fixes and weapon gear sets

Status: merged (pull request #5), live on the playable link and in Android app version 3. Tested on a simulated phone; real play will confirm balance.

From the 1 December 2026 playtest. Every request, the crash report and the findings are recorded in `docs/PLAYTEST-NOTES.md`. Tests: `tests/build12.js` (48 checks).

- **Freeze fix:** a level-up and a chest in the same moment used to open both screens at once and lock the game. Now only one is open at a time, and the rest wait their turn.
- **Solid scenery:** trees (Starlit Grove), lollipops (Candy Cloud Kingdom) and stone lanterns (Moonlit Shrine). Positions come from the same hash as the painted floor (`solidAt` in stages.js).
- **Six-charm cap.**
- **Pause menu:** a "Weapon damage" tab (name, icon, damage, DPS, active time) beside the Evolution book. Every weapon tags what it fires (`src`); `curSrc` says whose attack is being processed.
- **Health bar** drawn on top of everything in the world.
- **Damage numbers and enemy health bars,** each with a setting (pause menu and Settings).
- **Treasure chest opening animation.**
- **New ranged foes:** Puffcap (Stage 1), Cupcake Popper (Stage 3), Cuckoo Gunner (Stage 4), each capped in number.
- **Moonlit Shrine:** Shadow Fox blinks now warn and land further away; spawns are 25% further out.
- **Shard prices:** unchanged on purpose.

### Weapon gear sets

Every new Gear Pod piece belongs to one weapon's set; half of all pieces come from the set chosen on the Gear Pod. Two worn pieces of the same set (gear is shared by every girl) change how that weapon attacks. All four add the 4-piece effect and +15% damage for that weapon. Sets work for any girl who picks the weapon up, in base and evolved form and inside fusions: `gsWrap` wraps each weapon's update, like the signature upgrades. Older pieces have no set; "Attune" on the Gear screen moves a piece into the chosen set for 120 × (rarity + 1) Stardust. Merging keeps the set of the piece you merge from.

| Weapon | Set | 2 pieces | 4 pieces (also +15% damage for that weapon) |
| --- | --- | --- | --- |
| Starlight Arrows | Shooting Star | Arrows home in gently and pierce 2 more foes. | An arrow that defeats a foe fires a fresh arrow at the next one. |
| Thorn Vines | Rosebriar | Every vine patch flings 4 thorns outward as it sprouts. | Vine patches are 30% bigger and last 50% longer. |
| Curse Grimoire | Hexbound | Curse circles pull foes toward their centre. | Foes defeated inside a curse circle release a homing curse page. |
| Gear Drones | Tinker's Toolkit | One more drone at every level, drones fire 20% faster and their bolts pierce a foe. | A second extra drone, bolts ricochet to another foe, and evolved lasers are 30% wider. |
| Magic Hammer | Earthshaker | Every swing sends a shockwave rolling outward. | Swings leave a glittering crater that keeps hurting foes. |
| Orbital Ribbons | Streamer | Every 2 seconds each ribbon flings a silk dart outward. | Silk darts home in and slice through 4 foes. |
| Prismatic Shards | Prism Heart | Shards bounce 3 more times and speed up with every bounce. | Each shard splits off a mini shard on its first two bounces. |
| Heart Wand | Sweetheart | Hearts fly out and loop back to you like boomerangs. | Hearts are 30% bigger and every 15 foes they pass through heal 1 health. |
| Bubble Barrier | Soda Pop | Bubbles drift toward foes instead of floating at random. | Popped bubbles leave a fizzy puddle that slows and hurts foes. |
| Sakura Storm | Hanami | Petals pierce 3 more foes and spiral out wider. | Every 4th burst adds a full ring of 12 petals. |
| Wishing Comets | Wishing Well | Each comet scatters three little sparks where it lands. | Comet craters leave a patch of stardust that keeps hurting foes. |
| Star Bell | Carillon | Every chime also sends out 6 music notes. | The chime reaches 25% further and the notes home in. |
| Crystal Prism Laser | Refraction | Each beam forks into two side beams. | Beams freeze foes in place for a moment. |
| Geode Grenade | Amethyst | Each geode bursts into 5 crystal shards. | Geode bursts are 30% bigger and their shards ricochet twice more. |
| Echo Chime | Resonance | Every wave rings twice: an echo follows close behind. | Waves slow every foe they touch. |
| Crystal Spikes | Geode Heart | Spike patches creep toward the nearest foe. | Spike patches shatter in a crystal burst when they end. |
| Candy Cane Boomerang | Peppermint | Canes leave a trail of peppermint swirls that hurt foes. | Canes are 40% bigger and fly 25% further. |
| Gumball Blaster | Jawbreaker | Gumballs ricochet to another foe twice. | One gumball in four is a giant jawbreaker that smashes through 6 foes. |
| Cotton Cloud | Candy Floss | Cotton clouds drift after foes and are 25% bigger (the evolved cloud grows 15%). | Every 1.5 seconds a candy drizzle falls on a foe near you. |
| Sprinkle Rain | Hundreds and Thousands | Sprinkles leave foes sticky and slow. | One sprinkle in four is a big rainbow sprinkle with double the blast. |
| Pocket Watch | Stopped Clock | Every 3 seconds the watch stops time: foes in its field freeze for a second. | Slowed or frozen foes take 20% more damage from everything, and the field is 15% wider. |
| Cog Saw | Buzzsaw | Every 2.5 seconds a saw flies off and ricochets between foes. | One more saw circles you. |
| Steam Vent | Pressure Valve | Steam lingers as a slowing mist. | One more steam burst every time. |
| Spring Punch | Homing Glove | Punches aim at the nearest foe instead of straight ahead. | Punches burst in a shockwave when they land. |
| Fox Fire | Kitsune | Each flame splits into two little flames on its first hit. | One more flame every volley. |
| Paper Talisman | Binding Seal | Seals leave a binding circle that holds foes in place. | Seals pass through 2 foes, bursting on each. |
| Lantern Light | Festival | Every 2 seconds a paper lantern floats out and bursts on a foe. | Lanterns come in threes and the glow reaches 15% further. |
| Moon Blade | Lunar Tide | Crescents swing back to you like boomerangs. | Crescents leave a trail of moonlight that hurts foes. |

## Build 13: boss pools, missions and the Starlight Pass

Status: on branch `build13`, tested on a simulated phone only. Not merged or published to the playable link. Every number below is a placeholder to tune after playtesting. Not added, on purpose: a screen shake or flash on critical hits (not approved).

### Boss pools

Each stage has 5 minibosses (at 5:00) and 5 main bosses (at 10:00). Each run picks one of each at random. The first of each pool is the original boss, unchanged. Data, patterns and looks are in `js/bosses.js`.

- **Attack patterns:** ring:n, double (two offset rings), spiral, aimed:n (a fan), flower, wall (a marching line with a two-shot gap), rain (slow shots falling in from a circle around her), orbit (curving shots), mines (shots that slow to a stop), burst (an orb that splits into 10), dash, teleport (lands 240 px from her, then a small ring), summon:foe:count.
- **Comparable threat.** Busier bullet patterns come with fewer minions, and simple patterns with more. Two steps keep each stage's pools even:
  1. A threat score (`bossThreat`) sets a first attack tempo for each boss.
  2. Each new boss's tempo was then calibrated in simulated 50-second fights (a player circling at 170 px, Night 1) until the damage she took per second was close to the stage's original boss (`BOSS_TUNE`).
- **Calibration results:** most new bosses land within about 15% of their stage's original. Quartz Bat King and Licorice Lasher got lower touch damage (16 and 20) because their charges did the damage. Pendulum Knight (79%) and Quartz Bat King (120%) are the furthest off. The originals keep a tempo of 1.
- **Stage 5 minibosses:** Twin Moon Foxes (the original pair) measured about 55 damage per second, far above every other miniboss. The four new Shrine minibosses sit at about 37 to 64% of the foxes. They were not raised to match, because Stage 5 is already the hardest. It is an open question whether to tone the foxes down.
- **Looks:** one cute body (round, tall, wide or cloud) with a themed accessory, a second colour and eyes. They are drawn in code like everything else.

{table}

### Level-up screen

- The level-up screen shows six weapon slots and six charm slots, styled like the in-run weapon slots. They replace the "New charm (3 of 6)" text.
- Cards show evolution partners as icons. A weapon card shows its charm. A charm card shows every weapon it evolves. Partners she already holds are lit. Each icon has its name as a label for screen readers.

### 2x game speed

The toggle is in the pause menu and in Settings, and the setting is remembered. The world updates twice per frame; menus, the chest and the evolution animations stay at normal speed. The in-run display shows "2× speed". Run times and records count game time.

### Missions and the Starlight Pass (`js/missions.js`)

All of this is earned by playing; there are no purchases. Rewards are Wish Petals for the existing Wish Pods, so the targeted Gear Pod decides the gear set, not the missions.

- **Daily:** 3 missions from a pool of 10, each worth +15 petals and +60 pass XP. Finishing all three gives +20 petals more.
- **Weekly:** 5 missions from a pool of 9 (weeks start on Monday), each worth +40 petals and +250 pass XP.
- **Pass XP from playing:** every run gives 5 pass XP per minute survived.
- **Starlight Pass:** free, 28-day seasons starting on Mondays from 30 November 2026.
  - 30 tiers of 400 XP each.
  - Tier rewards: 25 petals plus 200 Stardust; every fifth tier 100 petals; the last tier 200 petals. A whole season is worth 1,300 petals and 4,800 Stardust.
  - Tiers are claimed on the Missions screen. Anything unclaimed when a season ends is given automatically.
- **Rough income** if someone finishes everything: 1,820 petals a season from daily missions (65 a day), 800 from weekly missions and 1,300 from the pass. That is about 3,900 petals a season, roughly 39 ten-wishes, or about 140 petals a day. For comparison, a Night 1 clear pays about 43 petals. This may be too generous; tune it after play.
- Missions count when a run ends (wishes count right away). The old single daily wish is gone; its save field is kept but unused.

### Bestiary (`js/bestiary.js`)

- **Contents:** every foe, miniboss and main boss of each stage. Foes show health at the start and at 10:00 of a run, plus touch damage and speed. Bosses show health, touch damage, shot damage, speed, attack patterns and summons.
- **Night scaling:** choose any Night up to the highest reached.
- **Unmet entries:** foes and bosses not met yet show as a silhouette and "???".
- **Older saves:** they count every foe of the stages already reached, and the original bosses of stages already cleared, as met.

### Developer options

- **Opening:** tap the build number on the home screen seven times; the options then show in Settings, under a backup warning.
- **Options:**
  - +1,000 Wish Petals;
  - +10,000 Stardust;
  - +50 shards for every girl;
  - reset wish pity;
  - +1,000 pass XP;
  - finish all missions;
  - reveal the bestiary;
  - force the next run's miniboss or main boss (used only on that boss's stage).
- **Effects:** these change the real save. Each use is counted in `devGrants` in the save. "Hide developer options" turns them off again.

### Legacy gear (approved by the owner)

- **Removal:** gear pieces without a weapon set are removed once, when a save loads: the old starter kit and pieces from before Build 12. Pieces in a weapon set always stay, common ones included.
- **Refund:** each removed piece refunds its salvage value (20 × (rarity + 1)) plus all the Stardust spent upgrading it. For example, an Epic level 4 piece refunds 1,040.
- **Empty slots:** a slot whose worn piece was removed stays empty until a new piece fills it.
- **Where it shows:** the save records what happened (`legacyGear`). The Gear screen and Settings both mention it.
- **New players:** they get a common starter kit in their first girl's weapon set (Stella: Shooting Star, for Starlight Arrows). All four pieces are worn, so the four-piece set bonus is active from the first run. Existing players do not get a new kit.
- **Bug fixed along the way:** an empty gear slot drew its glow with a short colour code (`#666`), which the glow code cannot read. Before this build no slot was ever empty.

### Phone saver (overheating report)

**Report:** the phone gets hot during long play.

**Findings:**
- **Script time is small:** on a simulated Pixel 7 the game's script takes under 2 ms a frame, even late in a run with six evolved weapons.
- **The heat is most likely the GPU,** from three causes:
  1. Drawing the full screen at up to 3× pixel density (about 2.4 million pixels a frame on a 2.6× phone).
  2. No frame-rate cap, so a 90 or 120 Hz screen redraws up to twice as often as a 60 Hz one.
  3. Animating the full game world at full rate behind every menu, the pause screen and level-up cards.
- **Not measured:** a simulated phone cannot measure GPU load or temperature, so the effect on the real phone is not verified.

**Change: "Phone saver"** (pause menu and Settings, on by default, remembered):

- **Pixel cap:** at most 2× pixel density, about 40% fewer pixels on a 2.6× phone. This applies to the game, the chest, gear and wish canvases.
- **Frame cap:** at most 60 frames a second in play, evolutions and chests. Skipped screen refreshes do no work.
- **Menus:** 30 frames a second behind menus, the pause screen, level-up cards and results.
- **Off:** turning it off restores the old behaviour (3× and every refresh). 2× game speed runs the world update twice per frame, so it costs a little more.

**Test:** with Phone saver on, the simulated phone drew 60 frames a second in play and 30 paused, and 59 paused with it off.

### Tests

`tests/build13.js`: 43 checks covering:

- the boss pools and random picks, every pattern, all 50 bosses fighting, and boss arrival times;
- 2x speed;
- the level-up slots and icons;
- missions, the pass and season rollover;
- the bestiary and save seeding;
- developer options;
- the legacy gear removal and refund, and the starter kit;
- Phone saver;
- a full run.

The older suites run as regression checks. `build12.js` and `wishpetals.js` were updated where Build 13 intentionally changed behaviour:

- the charm counter text;
- mission petals on the results screen;
- the starter kit's set;
- old set-less gear becoming Stardust.

The Build 7 flicker-era scripts (`buffered.js`, `flicker.js`, `jitter.js` and others) look for a home-screen Start button that an earlier build replaced. They fail the same way on `main`.

## Build 14: menu overhaul, Girls screen, gear grid and set icons, shot-clearing orbitals

Approved by the owner from preview screenshots (Drive folder "UI Redesign Proposal - Previews for approval (2026-12-02)") and bundled as one update. The look is unchanged on purpose: same font, colours, buttons, panels and canvas art. The Grok mockups in the owner's "UI Redesign" folder were used only for layout and flow; their names and labels are wrong and were ignored.

### Menus (`index.html`, `js/hub.js`, `css/style.css`)

- **Home:** currencies as pills, the best run, a "playing as" card for the chosen girl (tap to change), one big Play button, today's three daily missions with progress (tap to open Missions), and the menu in two columns with round glyph badges. Missions shows a badge with the number of pass rewards to claim.
- **Stage select:** Play opens it at the highest Night. Tapping a stage now *chooses* it (gold "Chosen" tag); each card shows its stars and best time. A bar at the bottom shows the chosen girl (tap to change) and Start.
- **Girls screen (new; was the girl list on the old stage flow):** a 3-column grid of all ten girls (locked ones as silhouettes with a shard bar), then everything about the girl being looked at: portrait, role, weapon, bonus; stars with the shard bar, Star up and "Wish for her"; the three signature upgrades; the three talents with Buy buttons. "Choose" sets the girl for runs. The chosen girl is saved (`SAVE.girl`) so she stays chosen after a reload. Opened from the start bar it returns to the stages with the stage kept.
- **Wish Garden:** one row per flower: icon, name with level, effect, pips, and the Bloom button (with its cost) on the right.

### Gear (`js/gear.js`, `js/icons.js`)

- The bag is a 4-column grid with filters: All, Wand, Outfit, Ribbon, Brooch (with counts). Tiles show the item icon, rarity (frame colour and label), level and a ✓ when worn. Tapping a tile opens its card: big icon, name, level and stat, comparison with the worn piece, the set line with the set's icon and how many of its pieces are worn, and Wear / Upgrade / Merge / Attune in a 2×2 block. Worn sets are listed as chips under the card.
- **Set icons:** every one of the 28 weapon sets has its own emblem (`ICONS.emblem(set)`), drawn as flat SVG shapes in the set's colour to match the canvas art. A piece's icon (`ICONS.item(slot, set)`) is its slot's shape (wand, outfit, ribbon or brooch) in the set colour, carrying the set's emblem. The slot buttons around the girl show the worn pieces' icons.

### Wish Pods (`js/summon.js`)

- The two pods are laid out on a shared grid, so Wish ×1 and Wish ×10 line up across both pods whatever the set or girl names.
- "Wishing for" is a card (girl portrait, or set icon) that opens a picker: a girl grid, or all 28 sets with their icons. The ◀ ▶ buttons and the drop-down are gone.
- Odds moved behind an Odds button. Results are a two-column grid, best result first (an Epic or better gets the full width), with gear icons; "Wish again" repeats the same size of wish.

### Combat screen (`js/game.js`)

- **Speed button:** a 1× / 2× button beside pause; it glows gold at 2×, uses the same setting as the menus, and hides whenever pause hides. The "2× speed" text under the timer was removed.
- **Charm slots:** a second row of six boxes under the six weapon boxes, styled the same; empty charm boxes have a faint dashed outline.

### Shot-clearing orbitals (`js/weapons.js` `orbClear`)

From the Build 13 orbital analysis, with the owner's decisions:

- Only evolved forms clear: **Rainbow Cyclone** and **Grinder Galaxy**, and **Spring Tempest** through its ribbons. Base Orbital Ribbons, Cog Saw and every other weapon do not.
- Each orb destroys at most one enemy shot every 0.5 s (`ORB_CLEAR_CD`).
- **Immune:** mines (shots with `drag`) and big splitting orbs (shots with `split`).
- Expected effect (simulated upper bounds, from the analysis): Rainbow Cyclone clears about 99% of shots that reach it in light fire and about 81% in heavy fire; Grinder Galaxy about 77% and 41%. Needs a real playtest on Stage 5.
- The evolution text says so. `RUN.cleared` counts cleared shots (not shown yet).

### Not in this build

- The thirty-minute shifting-scenery / adaptive-boss mode stays a future idea.
- Still open from Build 13: lantern flames 8 → 6, Twin Moon Foxes balance, fuller bestiary text, mission reward amounts, Phone saver on the real phone.

### Tests

`tests/build14.js`: 34 checks (clearing rules, cooldown and immunity, speed button, charm boxes, every new screen and flow, 28 distinct set icons, aligned pod buttons), all passing on a simulated Pixel 7.

Regression results on the branch: `build13.js` 43/43, `build12.js` 48/48, `wishpetals.js` 30/30; `gear.js`, `expansion.js` and `expansion2.js` run with no errors; `playthrough.js` has no page errors, and Stella clears the stage. The second run (Momo, 1 star, auto-picked cards) is defeated, which also happens on unchanged Build 13 (at 4:08), so it is not a Build 14 regression. These tests were updated for the new menus: `build12.js` (set picker and set chips), `build13.js` (home missions panel), `wishpetals.js` (gear grid tiles and filters), `playthrough.js` (choose on the Girls screen, start from the stages). One run of `build12.js` once failed its pause check and then passed three times in a row; treat it as flaky.

## Android app (APK)

The private Claude link cannot be wrapped in an app: logged out it shows only "Sign in to view this page", and Claude sign-in generally does not work inside an embedded app view. So the APK bundles the game files instead and runs offline; nothing was made public.

- Package `com.mgs.magicalgirlsurvivors`, version 1 = "1.0 (Build 10)", game files byte-identical to the playable link and `main`.
- Delivered privately to the owner as MagicalGirlSurvivors-v1.apk.
- Version 2 = "1.1 (Build 11)", the Wish Petals update from the `wish-petals` branch, same key and package; delivered the same way as MagicalGirlSurvivors-v2.apk. It installs over v1 and upgrades the app's save to version 2 on first launch, keeping the old save as a backup.
- Version 3 = "1.2 (Build 12)", the playtest fixes and weapon gear sets from the `playtest-dec1` branch, same key and package; delivered the same way as MagicalGirlSurvivors-v3.apk. It installs over v2 and keeps the app's save.
- Version 4 = "1.3 (Build 13)", built from the uncommitted `build13` branch for testing, same key and package; delivered the same way as MagicalGirlSurvivors-v4.apk. It installs over version 3. On first launch it removes the app save's gear without a set and refunds Stardust.
- Version 5 = "1.3.1 (Build 13, bestiary fix)": the same as version 4 plus the bestiary stage-button fix, same key and package; delivered as MagicalGirlSurvivors-v5.apk.
- Version 6 = "1.4 (Build 14)", built from the uncommitted `build14` working tree (files copied directly, since `git archive` needs a commit) for the owner to playtest before any push; same key and package; delivered as MagicalGirlSurvivors-v6.apk. Installs over version 5 and keeps the app's save.
- The build kit, signing key and rebuild script live outside the repository on the build machine, with its own README. Keep the key: every update must use the same key and package to install over the old one.
- The app keeps its own save. Browser or Claude-page saves do not carry over automatically: copy the backup code from Settings in the browser and load it in the app.
- Tested: build, signature (v2 and v3), package contents, and the bundled game at the app's internal address in simulated Chrome (full run, save kept across reload, backup code). No emulator (no hardware acceleration here) and no real-phone test yet.
