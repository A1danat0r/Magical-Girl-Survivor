# Magical Girl Survivors – Handover for Maya

**Build 19 (19 December, newest):** the Nightshade Curse and limit breaks, on branch `build19` from `build18`; committed (00b0bcd) and pushed to `origin/build19` on 23 December as a backup at the owner's request; no pull request, not merged. App version 13 (from the working tree, with the curse's foe speed) is in the owner's Drive for playtesting; version 12 had the earlier defense version. See "Build 19".

**Status (23 December): Builds 1 to 18 are merged into `main` (cb4e809; Build 18 through pull request #13 on 23 December at the owner's request). Build 19 is backed up on branch `build19` (00b0bcd), not merged. No pull requests are open. Android app version 11 (Build 18) and versions 12 and 13 (Build 19) are in the owner's Drive. See "Build 18" and "Build 19".**

As of 2026-12-10, with status lines updated on 23 December. A copy of the private handover doc, with personal details left out. The private Claude copy was brought up to date on 10 December.

## Pickup state (checked 2026-12-10, branch rows updated 23 December; read this first)

Everything below was checked directly, not taken from earlier notes. Exception: Build 17 is newer than this table; see the Build 17 row and the "Build 17" section.

| What | Actual state |
| --- | --- |
| `main` (local and GitHub) | cb4e809, the merge of pull request #13 (Build 18, 23 December). Pull requests #1 to #13 are all merged and none are open. Local `main` and GitHub `main` were the same commit on 23 December. |
| Build 16 (newest) | Merged into `main` on 7 December: pull request #8 (Build 15) and #9 (Build 16), a storm backup at the owner's request. The game reads "Build 16 (Eight gear slots, gear per girl, lasers)". It holds eight gear slots, gear per girl, a themed laser foe per stage with its own laser type, see-through laser warnings at about 50%, and boss lasers (see "Build 16"). Pull request #10 (10 December) added only the measured reference-spreadsheet tooling and handover notes. |
| Build 19 (newest, not merged) | The Nightshade Curse and limit breaks, on branch `build19` from `build18`. Committed as 00b0bcd and pushed to `origin/build19` on 23 December as a backup, at the owner's request. No pull request, not merged, not published to the playable link. See "Build 19". |
| Build 18 | Weapon variety and status effects. Committed (4d7eb3c, 19 December) and merged into `main` through pull request #13 (cb4e809) on 23 December at the owner's request. Not published to the playable link. See "Build 18". |
| Build 17 | The weapon identity pass. Committed (40fd95b) and merged into `main` through pull request #12 (83eb735). |
| Build 15 | Merged into `main` through pull request #8 on 7 December. |
| Playable Claude link | Still runs Build 12 (artifact version 1796125261-f738, published on 1 December; checked 10 December). Builds 13 to 16 have not been published there. Publishing needs the owner's yes. |
| Android app | Version 10 = "1.8 (Build 17, weapon identity)", built on 13 December at the owner's request from the then-uncommitted `build17-weapons` working tree; its 25 game files match the Build 17 commit exactly (checked 16 December). MagicalGirlSurvivors-v10.apk (268,789 bytes, SHA-256 f78d3a26dda280e08c8a2425fa5f4a91db6898ce8f7845c8acee414715a8c25b), same signing key, version code 10, in the Drive folder "Anime Survivors" (link in the private handover copy). Before that: version 9 = "1.7.1 (Build 16, laser update)", built on 6 December from the `build16` working copy with the owner's approval: see-through laser warnings at about 50%, a different laser behaviour for each stage, and every laser starting from its enemy. All 24 game files in the app match `main` exactly (checked 10 December), so the app the owner plays is what is on GitHub. In the owner's Google Drive folder "Anime Survivors" (MagicalGirlSurvivors-v9.apk, 256,429 bytes, SHA-256 8b24f86e252394a52b8017f45db8edadc8a4e8c35955de584f8fc7c65bf324c5): (link in the private handover copy), with the regenerated reference spreadsheet beside it: (link in the private handover copy). Same signing key, so it installs over version 8 (5 December, (link in the private handover copy), which has the first, dashed laser warnings). The app kit and signing key are on the owner's machine and are not in this repository. |
| Automated tests | Last full run on 6 December, on the Build 16 code now in `main` (before app version 9): build16 51/51, build15-stages 40/40, build15-ui 51/51, build15-girls 67/67, build15-popping 16/16, build14 34/34, build13 43/43, build12 48/48, wishpetals 30/30, gear and expansion with no errors. Not rerun since: pull request #10 changed no game file. Known flaky checks: the build13 orbit-curve check and the build12 pause row. All on a simulated Pixel 7 (headless Chromium), not a real device. |
| Owner playtest (evening of 2026-12-03, app version 7) | The owner played through all ten stages. He found the game "a blast" and really liked all the new stages. No bugs were passed on. |
| Reference spreadsheet | Build 18: MagicalGirlSurvivors-Reference-Build18.xlsx (93,814 bytes, 19 December; 31 girls, 31 weapons, 31 sets; game-file fingerprint c3ec071b31a2dc92) is on the build machine only, not uploaded. Before it, the newest uploaded copy is MagicalGirlSurvivors-Reference-Build17.xlsx (87,666 bytes, 13 December, with the Weapon field tab), uploaded beside app version 10 (link in the private handover copy). Before it, the 8 December copy adds measured tabs (weapon stats, laser foe and boss laser timings, Night 1 runs) made by `tools/reference-sims.js`; it is in the Drive folder "Anime Survivors" (link in the private handover copy), and the version 9 copy was moved to the folder's Archive. Documentation only. |
| Not yet tested | **Gear-bag stress testing.** On 5 December the owner reported that the bag scrolled smoothly (no item count; not a formal stress test). A full bag, equipping, selling and set icons are not reported yet. The other Build 15 playtest items are still to be checked one by one. |

**Decisions made:** the Shrine's clear reward stays at 550 Stardust. Shiori was recoloured from the usual shrine-maiden red and white to teal and jade. The owner felt this wasn't needed, since shrine-maiden colours are a common look, but he did not ask for it to be changed back. Leave it unless he asks.

**Reference spreadsheet (made 3 Dec at the owner's request):** a log of everything important in the game, generated from the code: enemies, bosses, stages and scaling, girls, weapons, charms, gear and the main rules. It is in the owner's Drive folder "Anime Survivors" as MagicalGirlSurvivors-Reference-Build15.xlsx (59,015 bytes), and on this machine in `~/mgs-reference/`. See "Reference spreadsheet" below for how to refresh it.

**How to pick up:**
1. `cd` into the repository. Run `git fetch`, then check that `main` matches `origin/main` and that you are on `build19`, which should match `origin/build19`. Everything up to Build 18 is merged into `main`; Build 19 is only on `build19` (see "Build 19"). If what you see differs, stop and ask before changing anything.
2. To run the tests, see "How it was tested". Playwright comes from a separate project's `node_modules` (`/path/to/node_modules/playwright`), used read-only; never change that project.
3. Builds 18 and 19 are built and tested on the simulated phone (rerun 23 December: build19 37/37, build18 40/40, build17 62/62). Next: the owner's playtest of app version 13 (Build 19); then, each only with the owner's yes, a pull request and merge for Build 19. Gear-bag results and the Build 15/16 playtest items below are still open.
4. The owner must say yes separately to each of these: commit, push, open a pull request, merge it, publish to the playable link, and build another app version. Approval for one does not cover the next. Don't publish while the owner could be playing.
5. Not wanted: paid services, store uploads, secrets in the app, making the repository or game public, or clearing anyone's saves.

**Build 13 playtest (app version 4):** the bestiary's stage buttons were hidden by a layout bug, so only Stage 1 could be viewed. This is fixed on the branch and in app version 5; app version 4 still has the bug. The tester's notes for the next build are in `docs/PLAYTEST-NOTES.md` and in the open items below.

## Status at a glance

Builds 1 to 18 are merged into `main` (pull requests #1 to #13). Build 19 (the Nightshade Curse and limit breaks) is the newest build, pushed to branch `build19` but not merged; the owner playtests it through Android app version 13. The playable link still runs Build 12. The game has ten stages, Endless Nights, the Wish Garden, 31 weapons, 6 fusions, 16 status effects, transformations, 31 girls and gear with eight slots per girl. Balance is not tuned yet, so bugs and rough edges go in the Playtest notes doc.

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

- Keep this project's files and context separate from the other project that supplies Playwright.
- No commits, pushes, merges or deployments without the owner's explicit yes. Approval for one step does not carry over to the next.
- The owner mostly talks over a voice call. Lead with the answer, keep replies short, number questions and ask at most three.
- Everything is touch-first and must work one-handed on a phone.
- Announce before publishing a new build to the playable link.
- Keep personal details (names, emails, machine paths) out of the public repository.

## The game now

A run lasts about 10 minutes on one stage, ends when the stage's final boss falls, and pays out Stardust. You drag anywhere to move, attacks fire on their own, and a level-up pauses the game with three cards.

### Stages

Build 15 makes this ten stages, with the Moonlit Shrine moving to Stage 10; see "Build 15". The table below is the original five.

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

Build 15 adds 18 girls (28 in all) and replaces the free Stella with a first wish; see "Build 15". The table below is the original ten.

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

Classic scripts that share globals, loaded in this order: util, data, stages, bosses, stages2, lasers, save, draw, poses, weapons, weapons2, weapons3, weapons4, girls2, signature, girls3, gearsets, icons, game, status, gear, summon, firstwish, missions, bestiary, hub. Always publish all of the files together.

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
| js/weapons3.js | Build 17: Cog Saw, Star Bell, Wishing Comets, Crystal Spikes and Thorn Vines redefined (same ids) |
| js/weapons4.js | Build 18: the fifteen reworked weapons (same ids), the status each owner's shots apply (KIND_HIT), the Sakura vortex, and the three new girls' weapons |
| js/girls3.js | Build 18: Clementine, Saffron and Dottie (roster, star upgrades, looks, reveal poses) |
| js/status.js | Build 18: the 16 status effects, one owner weapon each; wraps hit, kill and updateEnemies; status badges |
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
- [x] Build 13 merged by the owner (pull request #6, 2026-12-02 11:23 UTC). Not published.
- [x] Build 14 merged by the owner (pull request #7, 2026-12-02 11:25 UTC). Not published; publishing needs the owner's yes.
- [ ] Playtest Build 14: the new menus on the phone, the Girls screen flow, the gear grid, and whether shot-clearing makes Stage 5 fairer without trivialising it.
- [ ] Playtest Build 13: boss variety and fairness per stage, mission and pass reward amounts, 2x speed on the phone.
- [ ] Check on the phone whether Phone saver keeps it cooler, and whether the 2× pixel cap looks soft. Turn it off in Settings to compare.
- [ ] Next build, from the Build 13 playtest (details in `docs/PLAYTEST-NOTES.md`):
  - fuller mechanics text for every enemy in the bestiary;
  - teleports, recorded but with no change requested: Shadow Foxes show where they will reappear, but give no tell before they vanish ("not really a huge issue at the moment"). Masked Kitsune and Lady Tsukuyomi have no landing marker;
  - Paper Lanterns: 8 flames each, and the 2:00 Moonlit Shrine swarm is 34 lanterns (up to 272 flames); the tester suggests 6;
  - test Phone saver on the real phone;
  - keep the highlighting of owned items and upgrades, which the tester loves.
- [x] Build 15 committed (2e57af8) and pushed to `build15` on 3 December. A pull request, merging and publishing each still need the owner's yes.
- [ ] Playtest Build 15 (app version 7). On 3 December the owner played all ten stages, loved them; no bugs were passed on. Still to check:
  - **gear-bag stress test: not done yet, planned for 4 December;**
  - the first wish and the lock;
  - Stage 1 with no starting gear (it should still be beatable after a few tries);
  - the five new stages and their ground rules;
  - whether shot popping gives a fighting chance at the Shrine (now Stage 10);
  - the new girls' bonuses and signature tiers;
  - the back button and scrolling on the phone.
- [x] Stage-clear Stardust: the owner chose to keep 100 + 50 × stage index, so the Shrine pays 550 (3 Dec).
- [x] Builds 15 and 16 merged into `main` (pull requests #8 and #9, 7 December, a storm backup at the owner's request). Not published.
- [ ] **Next build idea (owner, 8 December; notes only, not approved to build):** the pink heart weapon (Heart Wand, `heart`) could apply **Charm**, turning foes it hits into temporary allies. A small cap on how many foes can be charmed at once keeps it fun without neutralising a whole swarm or becoming overpowered. The exact cap, how long Charm lasts and the rest of the tuning are still undecided.
- [ ] Twin Moon Foxes balance is still open, now as a Stage 10 miniboss.
- [ ] Stage 5 minibosses: Twin Moon Foxes measure far more dangerous than the four new ones (see Build 13). Decide whether to tone the foxes down or raise the others.

### Weapon identity pass (agreed 10 December; built as Build 17, see below)

A weapons-only pass. The original brief:
- Cog Saw hunts the nearest foe, cuts straight through and snaps back.
- Star Bell rings a rhythmic knockback arc, then a piercing wave.
- Wishing Comets strike single targets and leave gravity-well craters.
- Crystal Spikes raise pillars that shatter into piercing shards.
- Thorn Vines anchor damaging bramble lanes; stronger foes break free faster, and nothing is locked down for good.
- Lantern Light keeps its close-range aura (unchanged).
- Evolutions amplify each weapon's own identity instead of all becoming screen-wide attacks.
- Review only the matching weapon gear sets for redesign needs; no general gear overhaul.
- On hold: general balance, girl nerfs, late-run difficulty and enemy scaling, laser-foe changes, and any new content. The Heart Wand Charm idea stays a separate, undecided proposal.

### Next build proposal (2026-12-02; approved by the owner the same day and built as Build 15, see below)

The full proposal and the new-girl roster pitch are in a private Claude page for the owner: https://claude.ai/artifact/K2NWcmKR7gqEhqp96ChjPK. Please keep the roster's individual designs out of progress updates, so they stay a surprise.

**New requests:**
1. Every main screen gets a top-left back button that stays visible while scrolling, with less scrolling overall.
2. New players get a free first ten-pull with a guaranteed girl and unlimited rerolls. They can lock one result and reroll the rest. This replaces the automatic Stella.
3. No starting gear set, including the Build 13 starter kit.
4. Ten stages instead of five. Stage 10 should match today's Stage 5, with Stages 5 to 9 bridging the gap from Stage 4.
5. One girl for every base weapon: 18 new girls. The roster must be approved before any is built.
6. Some orbital gear sets pop enemy shots before evolution.

**Already done:** set icons and the gear grid (14), the bestiary (13; its text could be fuller), boss pools (13), evolution icons and charm slots (13/14), missions and the pass (13), 2× speed (13/14), removal of gear without a set (13), developer options (13).

**Future idea, not this build:** a 30-minute endgame mode with shifting scenery.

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

## Build 15: ten stages, 18 new girls, the first wish, early shot popping

The owner approved the proposal and the roster on 2026-12-02 and asked for one big build. It is on the branch `build15`, committed as 2e57af8, pushed on 3 December and merged into `main` through pull request #8 on 7 December. The 30-minute shifting-scenery mode is still a future idea and is not in it.

### Ten stages (`js/stages2.js`; small hooks in `game.js`, `draw.js`, `stages.js`, `bosses.js`, `save.js`)

| # | Stage | Ground rule | Foes (★ shoots) |
| --- | --- | --- | --- |
| 1–4 | Starlit Grove, Crystal Caverns, Candy Cloud Kingdom, Clockwork Tower | Unchanged | Unchanged |
| 5 | Seafoam Lagoon | Current pools push you sideways | Bubble Jelly, Ribbon Eel, ★ Pearl Clam, Snapshell Turtle |
| 6 | Sky Garden Isles | Every 9 s a gust (with warning streaks) pushes foes and all shots, not you | ★ Dandelion Puff, Bumble Guard, ★ Kite Sprite, Topiary Bear |
| 7 | Midnight Carnival | Merry-go-rounds carry you round and fling you off after 0.7 s | Confetti Imp, ★ Balloon Pup, ★ Jack-in-the-Box, Carousel Horse |
| 8 | Aurora Snowfield | Ice: you glide and turn wide | Snow Bunny, Penguin Slider, ★ Frost Sprite, ★ Snow Yeti |
| 9 | Enchanted Library | Ink halves your speed; floating pages soak up enemy shots (8 each) | Flapping Tome, ★ Ink Blot, ★ Quill Sprite, ★ Grimoire Golem |
| 10 | Moonlit Shrine | Unchanged (moved from 5 to 10) | Unchanged |

- **Boss pools:** each new stage has 5 minibosses and 5 main bosses (50 new), tuned with `bossThreat` and measured the Build 13 way. The Shrine's bosses are unchanged.
- **Difficulty (`stageMul` in `js/stages.js`):** Stages 1–4 keep +25% health and +12% damage per stage. From Clockwork Tower (×1.75 / ×1.36) health and damage rise evenly to Stage 10, which keeps the old Stage 5 numbers exactly (×2.00 / ×1.48). Boss shot damage follows the same idea (`bossShotBase`).
- **Enemy shots rise step by step.** The measured average number of enemy shots on screen from the stage's own foes (0:00–4:50) is:

  | Stage | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | Average shots on screen | 11 | 26 | 28 | 41 | 51 | 52 | 55 |

- **Endless Nights:** a Night is now ten stages.
- **Stage clear Stardust:** still 100 + 50 × stage index, so the Shrine now pays 550 instead of 300. The owner decided on 3 Dec to keep it.
- **Save migration (`migrateStages10`):** runs once for any save without `stageLayout ≥ 10`.
  - Shrine stars, fastest time and best stage move from index 4 to 9.
  - The frontier number is kept, so a save that had reached the Shrine now has Stage 5 open and Stages 6–10 open one by one.
  - The old stage data is kept in the save (`stages5`), and the raw old save under `mgs-save-v1-pre10`.

### 18 new girls (`js/girls2.js`, `js/poses.js`, `js/signature.js`, small hooks in `draw.js`)

There is now one girl per base weapon (28). An evolution is the same girl powered up, and fusions have no girl of their own. All join through the Character Pod. Each girl has her own look, a reveal pose, a passive bonus and three signature tiers (5, 7 and 10 stars).

| Girl | Weapon | Bonus |
| --- | --- | --- |
| Lulu | Orbital Ribbons | Orbiting weapons spin 10% faster |
| Mimi | Heart Wand | 8% chance to heal 1 when a foe is defeated |
| Marina | Bubble Barrier | Takes 6% less damage |
| Hana | Sakura Storm | Attacks 8% bigger |
| Noelle | Star Bell | Gem pickup range ×1.3 |
| Iris | Crystal Prism Laser | Beams deal 10% more |
| Opal | Geode Grenade | +10% against armoured foes |
| Wren | Echo Chime | Knockback ×1.25 |
| Quinn | Crystal Spikes | Ground effects last 10% longer |
| Pippa | Gumball Blaster | 10% of shots fire twice |
| Nimbus | Cotton Cloud | Foes within 150 px move 8% slower |
| Sunny | Sprinkle Rain | Moves 8% faster |
| Rivet | Cog Saw | Orbiting weapons 10% bigger |
| Kiki | Steam Vent | Clouds and vents 12% bigger |
| Bo | Spring Punch | +15 health, knockback ×1.2 |
| Shiori | Paper Talisman | Shots pierce 1 more foe |
| Akari | Lantern Light | Glows reach 12% further |
| Kagura | Moon Blade | +10% against bosses |

Shiori was recoloured (teal hair, indigo and jade, no red bow) so she doesn't resemble an existing shrine-maiden character.

### First wish and no starting gear (`js/firstwish.js`, `js/save.js`, `js/gear.js`)

- **First wish:** a brand-new save starts with no girl and opens "Your first wish". It is a free ×10 from the Character Pod with exactly one full girl guaranteed; the other nine are shard bundles from the usual odds.
- **Rerolls and the lock:** rerolls are unlimited and instant. Tap one result to lock it (one at a time, movable), and Reroll changes the other nine.
- **What is saved:** nothing, until Keep. Keep grants the results like normal wishes, but they don't count for pity, missions or the pass. The girl received becomes the chosen girl.
- **Existing saves:** they never see the first wish and keep Stella.
- **No starting gear:** `starterKit()` gives nothing now. Existing saves keep any kit they have.

### Back buttons and less scrolling (`index.html`, `css/style.css`, `js/hub.js`)

- **Title bar:** every menu screen (stages, Girls, Wish Garden, gear, Wish Pods, picker, missions, bestiary, records, settings) has the same bar, ◀ at the top left and the title in the middle. It stays on screen while the page scrolls, and the old bottom Back buttons are gone.
- **Girls screen:** Stars, Signature, Talents and Gear are now tabs.
- **Gear screen:** the set list is folded under the bag.
- **Settings:** grouped into folds.
- **Effect:** the Girls screen scrolls 100 px instead of 870, the gear screen about 490 instead of 1,023, and records 734 instead of 1,803.

### Early shot popping (`js/weapons.js` `orbPop`, `js/gearsets.js`)

The owner asked for this to be "decently powerful". Only shots heading your way are popped, and mines and big orbs stay immune.

- **Streamer (Orbital Ribbons) and Buzzsaw (Cog Saw):**
  - 2 pieces: the base weapon pops shots, each orb every 0.5 s within 1.5× its size.
  - 4 pieces: every 0.3 s within 2×.
  - Evolved, with the full set: every 0.25 s.
- **Soda Pop (Bubble Barrier):** each bubble soaks up 1 shot (2 pieces) or 2 shots (4 pieces), then pops.
- **Measured:** in a Shrine-style lantern swarm, level 3 ribbons let about 30% fewer flames through with 2 pieces and about 50% fewer with 4.

### Tests

Run on the `build15` working tree on a simulated Pixel 7 (headless Chromium), 2026-12-02. This is not real-device verification.

- **New suites:**
  - `build15-stages.js` 40/40 (about 40 minutes);
  - `build15-girls.js` 67/67;
  - `build15-ui.js` 51/51;
  - `build15-popping.js` 16/16.
- **Older suites:**
  - `build14.js` 34/34;
  - `build13.js` 43/43;
  - `wishpetals.js` 30/30;
  - `build12.js` 47/48 once, then 48/48 twice. The pause-row check is the flaky one noted in Build 14.
  - `gear.js`, `expansion.js` (all 10 stages, Nights 1 and 3), `expansion2.js`, `flicker.js`, `repaint.js`, `ground.js`, `judder.js`, `jitter.js`, `scaling.js`, `buffered.js` and `firefox_ua.js` all ran with no errors.
- **Test changes:** the last six of those had been broken since the hub was added (they tapped the old Start button). They now seed a save and start the run directly.
- **Fresh saves in tests:** older suites seed a save that is past the first wish (`tests/seed.js`), and `build14.js` counts girls from `CHARS`.
- **`playthrough.js`:** no errors. Both bot runs (Stella, Momo) lost Stage 1. With the old starter set put back, Stella clears it again, so her loss comes from the intended no-starting-gear change. Momo's survival over five runs is the same on Build 14 (122–702 s) and Build 15 (167–699 s), so it is chance.

## Build 20: cooler running (trial)

On branch `claude/project-thread-sirv92`, started from `build19` (b5bd0f5), at the owner's request on 23 December. Not merged, no pull request, no app version. No gameplay or balance change. The owner's goal is Vampire Survivors-size crowds without heating the phone.

### What changed

- **Still scenes (`js/game.js` sceneStill).** Behind the pause screen, level-up cards and results the scene is drawn once, then left alone until the state, screen size or a display setting changes. Screen shake and flashes fade out first. Menus still animate at 30.
- **Frame limit (`paceFrame`).** Leftover time now carries over, so Phone saver averages 60 in play and 30 in menus at 60, 90, 120 and 144 Hz. Before, 90 Hz screens played at 45 and 120 Hz menus ran at 40.
- **Effects: full, cooler, light.** "Cooler" is full effects until more than 250 foes are alive, then fewer particles and damage numbers and smaller glows on her shots and particles. The default is still full.
- **Pre-drawn foes, trial (`FOE_ART`, `stampFoe`).** Gloomdrop, Hush Bat and Grumble Stump only, off by default. Poses are painted once by the normal drawing code into one shared image and stamped. Elites keep the live art. The "Foe art" switch is on the pause screen when developer options are on or during a crowd test.
- **Crowd test (developer options).** Stage 1 with 300, 500 or 1,000 undying foes kept on screen, six evolved weapons and no danger, with the frame rate shown. Nothing from it is saved.

### Measured (headless Chromium, Pixel 7 size, no graphics chip: compare the columns, not a phone)

| Foes on screen | Filled shapes, live → pre-drawn | Outlines | Whole frame including pixels |
| --- | --- | --- | --- |
| 300 | 1,700 → 182 | 528 → 200 | 25.6 → 19.4 ms |
| 500 | 2,698 → 182 | 777 → 278 | 31.1 → 23.1 ms |
| 1,000 | 5,201 → 182 | 1,586 → 381 | 39.6 → 27.3 ms |

- In one simulated Stage 1 run (wandering, auto-picked cards, invulnerable), 9 to 49 foes were on screen on average in each minute, 114 at most, although up to 252 were alive. At curse 5 it was 29 to 65, 123 at most. So the alive cap (290) is not what keeps the screen emptier than Vampire Survivors; spawn distance, spawn rate and how fast foes die are. No spawner change was made.
- Phone heat is not measured yet.

### Tests

`tests/cooler.js` is new. `build13.js` now expects the paused scene not to redraw.

## Build 19: Nightshade Curse and limit breaks

Built on 19 December on branch `build19`, started from `build18` (4d7eb3c), at the owner's request. Committed as 00b0bcd and pushed to `origin/build19` on 23 December as a backup; not merged. The owner's idea and answers on the call: a toggleable curse with five levels, +20% foes a level; Stardust and Wish Petals scale the same way; the alive-foe cap rises with the curse, with code made cooler for phones; limit breaks give one random small stat a level, no cap.

### What changed

- **Nightshade Curse (`js/save.js` CURSE, `js/hub.js` garden row, `js/game.js` startGame and spawner).** A free Wish Garden setting, listed first: level buttons 1 to 5 (tapping one turns the curse on) and an on/off toggle that keeps the level. Saved as `SAVE.curse = { on, lvl }`; older saves have none and play normally. Each level multiplies the spawn rate, the alive cap (`maxAlive`, 290 → 580 at level 5) and swarm rings by 1 + 0.2 × level. At the owner's request (19 December) it also multiplies every foe's health (bosses included), damage (contact, shots, lasers, hazards) and movement speed (`RUN.spdMul`, in `spawn`) by 1 + 0.2 × level. The first version also raised foe defense; the owner swapped defense for movement speed the same day, so hits deal normal damage. The number of bosses and elites is unchanged. Stardust and the run's own Wish Petals (bosses, clear, time, new stars) are multiplied the same way, each with a "Nightshade Curse" line on the results screen. Mission and Starlight Pass petals are not scaled. The stage screen shows the active curse beside the Night's twists. The extra XP comes from the extra foes.
- **Limit break (`js/game.js` LB_STATS, lbCard, lbApply, lbRun, lbMerge).** An evolved weapon or a fusion keeps appearing on level-up cards (weight 0.6 each in the card pool) as "Limit Break +N". Each card rolls one stat, the per-weapon stats a survivor game levels: +1% damage, +1% area, recharges 1% faster, effects last 1% longer, shots fly 1% faster, +1% knockback, or +1% chance of a double-damage hit. Points add up with no cap. Damage, crit and knockback apply at hit time for that weapon (`srcMul`, `P.lbHit`); area, recharge, duration and shot speed are scaled only while that weapon updates and draws, so other weapons are untouched. A fusion keeps both parts' limit breaks. Treasure chests give limit breaks too. The Sweet Treat snack now only appears when no weapon can level or limit break.
- **Cooler drawing (`js/game.js` stamp, gemSprite).** Gems are drawn once per kind into a small canvas at the screen's real pixel scale and stamped (same look as before, checked side by side). Gem drawing measured about 35% cheaper.

### Measured: where a phone's frame time goes (headless Chromium, Pixel 7 size, software canvas)

- A crowded scene (450 foes, 380 gems, 150 enemy shots) draws in about 10 to 11 ms a frame; the foes alone are about 9 ms (about 20 µs each, spread over every foe type), gems about 1.7 ms before the change (1.1 ms after), enemy shots about 0.5 ms. Updating the game costs 2 to 3 ms at curse 5.
- The real cost is drawing foes: each is several shapes drawn every frame. Stamping shadows or shots was slower or no better in this software canvas, so those were not kept. A phone draws with its graphics chip, so these numbers only show where the work is, not how hot a phone gets.
- Not done (owner decision): pre-drawn foe animation frames would be the big saving, but they make foe animations step between a set number of frames instead of moving smoothly.

### Decisions taken during the build (for the owner to confirm)

1. The name "Nightshade Curse" and its skull glyph are placeholders.
2. Swarm rings ignore the alive cap, as before; at curse 5 a ring of up to 104 foes can arrive on top of a full field (up to about 690 alive).
3. The owner asked for every fitting stat from that kind of game: seven are in. Amount (extra shots) and Pierce are left out because they come in whole steps, far bigger than 1%. Girl-wide stats (move speed, health, pickup range, luck) are not limit breaks, since a limit break belongs to one weapon; the owner confirmed on 19 December that he does not want them.
4. At curse 5 foes have double health and move twice as fast, on top of twice as many foes hitting twice as hard. Bosses get the same. Fast foes can now outrun the girl (base speed 165): with the in-run speed-up at 10:00, 8 of 45 foe types are faster than her at curse 3 and 19 at curse 5 (none without the curse; the fastest, the mouse, has base speed 112). Lucky Clover and speed boosts from gear or the Wish Garden help. The owner chose (20 December) not to cap foe speed and to playtest first; a cap is the simple fix if it feels unfair.
5. Limit breaks share the card pool with charms and new weapons, at a low weight, rather than waiting until everything else is maxed.

### Tests (simulated Pixel 7, headless Chromium, not a real device)

`tests/build19.js` (37 checks): curse levels, cap and swarm scaling, foe and boss health, damage and movement speed, no extra defense, rewards and results lines, garden controls (tap size, saving, free), the stage note, limit-break cards and stats, per-weapon isolation, fusion merge, chests, the snack fallback, and gem stamps. The other suites' results are listed below when run.

## Build 18: weapon variety and status effects

Built on 19 December on branch `build18` from `main` 83eb735, from the design doc "Weapon variety proposals (Build 17)" (a private Claude doc; the doc is the spec). The owner approved all 15 reworks, the duplicate and full-circle sweep swaps, the status system with one owner per status and slows only in Noelle's kit, damage lifts for low outliers (not Gear Drones on sheet numbers alone), Sealed and Stopped briefly delaying boss attacks, and the three new girls. Lantern Light's behaviour and the other Build 17 weapons stay as they were, apart from the doc's four fixes. Committed and pushed to `origin/build18` on 19 December as a backup; a pull request and merge wait for the owner's yes.

### What changed

- **Statuses (`js/status.js`).** Sixteen statuses, each owned by one weapon: Burn (Fox Fire), Hex (Curse Grimoire), Bleed (Sakura Storm), Shock (Gear Drones), Cracked (Geode Grenade), Soaked (Bubble Barrier), Chill (Star Bell), Sleep (Cotton Cloud), Charm (Heart Wand), Stun (Magic Hammer), Snag (Thorn Vines, the Build 17 rules), Stopped (Pocket Watch), Scalded (Steam Vent), Sealed (Paper Talisman), Slippery (Sprinkle Rain) and Glazed (Honey Hive). `addStatus()` refuses any source that is not the owner (or a fusion holding it) and counts it in `P.stRefused`. The numbers are in one table, `ST`. Elite and boss rules follow the doc: bosses slow at most 20% and never freeze, never sleep or charm, Stun 0.2 s, Stopped 0.3 s, and Sealed adds 0.5 s to a boss's next attack. A control status leaves 3 s immunity when it ends. Badges over foes use the owner weapon's glyph and colour.
- **Slows removed.** The 17 slows in the doc and the other holds it lists are gone or moved to their owner (audit: `docs/superpowers/specs/2026-12-19-build18-slow-audit.md`). Only Noelle's kit applies Chill. `e.slow`, `P.vulnSlow` and the Nimbus slow hook no longer exist; Nimbus's bonus is now "foes asleep near her sleep 20% longer".
- **Fifteen reworks (`js/weapons4.js`, same ids, girls, charms, set names and fusions):** Gumball pinball bounces with a score, Talisman stick-and-clap seals, Spring Punch launching foes, Moon Blade's moon cycle, Prism focus beam, Echo Chime network, Steam Vent pressure gauge, Pocket Watch rewind, Sprinkle Rain path trail, rolling Geodes, Cotton sleep clouds, Grimoire spreading Hex, Candy Cane posts and taffy strands, Heart Wand fans, and Gear Drones turrets. The Sakura evolution is now a vortex that follows her. Status hooks were added to Fox Fire, Sakura, Bubbles, Star Bell (Chill 1, Grand Carillon 2) and Magic Hammer (every third swing Stuns).
- **Sets and star upgrades** follow the doc's rows, the duplicate fixes and the sweep swaps (Lulu and Momo keep the full-circle sweeps).
- **Build 17 fixes:** Crystal Spikes evolved now beats level 5, Lantern Light level 5 beats level 3 (its glow ticks faster with levels; its text now says "warms"), and Cog Saw's level 4 and 5 damage is lifted.
- **New girls (`js/girls3.js`, weapons in `weapons4.js`, sets in `gearsets.js`, emblems in `icons.js`):** Clementine (Marionette Threads, Hourglass Charm), Saffron (Honey Hive, Lucky Clover) and Dottie (Toy Blocks, Gear Spring), with their evolutions, sets, bonuses, 5/7/10-star upgrades, looks and reveal poses. 31 girls, 31 weapons and 31 sets in all.

### Decisions taken during the build (for the owner to confirm)

1. Gemma 5★: the doc's "stuns an elite or boss" would give Gemma Momo's Stun, against the one-owner rule. It is now Giant Breaker: a shard that hits an elite or boss deals a second hit (double damage).
2. Clementine's threads share damage (60%; 40% each with three or more), not statuses, so no weapon applies another girl's status.
3. Two of the doc's tier labels differ from the code: Bo's Spring Back is his 7★ (the doc says 5★), and Sunny's Scoop Toss is her 5★ (the doc's slow list says 7★). The effects the doc names were changed at the tiers where they really are.
4. Nimbus 5★ clouds also slowed but were not in the doc's 17; they now lull foes to sleep like her weapon.
5. The new girls' fusions are only "possible" in the doc and were not built.
6. Clementine 5★ "Encore Bow" had no description: a thread that runs out of time ties its foes again, once. Dottie 5★ "Stacker" had none either: every third wall is built double. Saffron 7★ pollen heals 1 health a puff.
7. Toy Blocks walls fall away from her, onto the foes held behind them; the doc says "topples forward".
8. Iris 10★ keeps its name, Spectrum Shine, because Spectrum Lock is now the Prism evolution's name.

### Tuning results (field scenario, 30 s, damage per second; Build 17 baseline in brackets)

| Weapon | Level 3 | Level 5 | Evolved |
| --- | --- | --- | --- |
| Gumball Blaster | 174 (40) | 278 (79) | 351 (127) |
| Paper Talisman | 184 (183) | 224 (237) | 295 (287) |
| Spring Punch | 136 (92) | 207 (164) | 349 (230) |
| Moon Blade | 266 (112) | 247 (200) | 266 (269) |
| Crystal Prism Laser | 189 (96) | 240 (192) | 273 (222) |
| Echo Chime | 294 (219) | 294 (234) | 344 (377) |
| Steam Vent | 183 (130) | 234 (168) | 242 (282) |
| Pocket Watch | 128 (150) | 212 (191) | 317 (285) |
| Sprinkle Rain | 194 (147) | 191 (214) | 291 (239) |
| Geode Grenade | 288 (189) | 300 (255) | 354 (373) |
| Cotton Cloud | 240 (194) | 307 (263) | 281 (254) |
| Curse Grimoire | 296 (282) | 368 (395) | 420 (481) |
| Candy Cane | 220 (166) | 211 (251) | 288 (295) |
| Heart Wand | 190 (104) | 237 (180) | 267 (251) |
| Gear Drones | 29 (32) | 76 (80) | 349 (317) |
| Marionette Threads (new) | 154 | 266 | 301 |
| Honey Hive (new) | 144 | 234 | 289 |
| Toy Blocks (new) | 112 | 176 | 242 |
| Cog Saw | 36 (36) | 150 (50) | 169 (54) |
| Crystal Spikes | 202 (202) | 263 (263) | 274 (198) |
| Lantern Light | 213 (240) | 247 (217) | 292 (292) |

The field scenario caps damage where a weapon kills foes as fast as they spawn, so some level 3 and level 5 numbers sit close together. Gear Drones were not lifted, as agreed.

### Tests (simulated Pixel 7, headless Chromium, not a real device)

All on the final Build 18 code, 19 December: build18 40/40 (new), build12 48/48, build15-stages 40/40, build15-ui 51/51, build16 51/51, build15-popping 16/16, wishpetals 30/30, build13 43/43, build14 34/34, build15-girls 67/67 and build17 62/62. playthrough, judder, flicker, ground, repaint, scaling, jitter, buffered, firefox_ua, expansion, expansion2 and gear ran with no errors. A smoke run of every weapon at level 5 and evolved, and of all 31 girls at 10 stars with their 4-piece set, showed no page errors.

- Known flaky: build15-stages "enemy shots rise step by step" failed once (the Shrine read 39 against 51.9 at Stage 9) and passed on the rerun (60.3). Seeded runs do not repeat exactly, so the automatic level-ups pick different weapons. The build13 phone-saver frame rate and the build15-girls reveal check can fail under heavy parallel load; both passed when run alone.
- Fixed (19 December): reference-sheet builds sometimes stopped on a page error ("createRadialGradient ... non-finite", later "Cannot read properties of null (reading 'v')" in `addGem`). The cause was the reference bot in `tools/reference-sims.js`, not the game: when a gem lay exactly under the girl, the bot divided by a distance of zero, which made her position not-a-number, and foes chasing her followed. The bot now skips a gem closer than 1 px. A real touch joystick cannot give such a value. With the fix, 30 bot runs (all ten stages, three each) had no broken positions and no errors. The Build 19 reference sheet (Build 19 copy, with the Nightshade Curse tab) was then rebuilt cleanly.
- Updated older tests for the new rules: counts to 31 (build12, build14, build15-girls), the Kiki and Nimbus checks (steam beams, sleep instead of slow), the Peppermint fusion's extra post, the Midnight Carol Chill check, and Quinn's 10★ (walls foes out instead of snagging).

## Build 17: weapon identity pass

Status: **committed and pushed to branch `build17-weapons` on 16 December, merged into `main` through pull request #12 the same day, at the owner's request; not published to the playable link.** App version 10 and the Build 17 reference spreadsheet were made and uploaded on 13 December at the owner's request. Scope set by the owner on 13 December: the approved weapon reworks and the matching gear sets and girls only, no general balance changes. Spec: `docs/superpowers/specs/2026-12-10-weapon-identity-design.md`; plan beside it.

### What changed

- New `js/weapons3.js` (loaded after `js/weapons2.js`) redefines five weapons under the same ids, so saves, fusions and weapon order are untouched. The `saw` and `spikes` `genW` lines in `js/weapons2.js` were removed and Starfall Requiem's description updated.
- **Cog Saw:** a hunting saw. It flies to the nearest foe within 420 px, pierces, slows and snaps back. Each leg hits at most 4 foes. Grinder Galaxy chains three golden saws and still grinds up enemy shots (today's cooldown, reach, "only shots heading at her" limits; mines, big orbs and lasers never cleared).
- **Star Bell:** arc, arc, wave, rest, facing the way she moves. Grand Carillon: four beats, three healing waves.
- **Wishing Comets:** single-target comet strikes on the toughest foe in view, each leaving a gravity well. Wells never move heavy foes or bosses. Wishing Star merges overlapping wells.
- **Crystal Spikes:** pillars rise, hit once and shatter into 5 piercing shards. Diamond Garden: clusters of three that chain-shatter once per pillar.
- **Thorn Vines:** bramble lanes that snag foes. Snag rule in `js/game.js`: 0.45 s normal, 0.25 s heavy or elite, 0.12 s boss; at most 1.5 s snagged, then 2 s immune. Applies to vines, its fusion, Rosebriar, Ivy and Quinn's 10 stars only. World-Tree Bloom heals where lanes cross.
- Engine additions in `js/game.js`: `snag()`, lane-shaped zones, single-target strikes, drawing for lane, pillar, well, shard and wave. Enemy shots and laser warnings are drawn above these effects.
- Gear sets rewritten for the five weapons only (Buzzsaw, Carillon, Wishing Well, Geode Heart, Rosebriar) and the star upgrades of Rivet, Noelle, Lumi, Quinn and Ivy. Noelle's 10-star Midnight Carol is now a circle of about 300 px (no screen-wide hit). No evolution hits every foe on screen. Lantern Light, the Festival set and Akari are unchanged.
- Test and tool support: `tests/build17.js`, `tools/run-field.js`, a "Weapon field" scenario in `tools/reference-sims.js` and a matching tab in `tools/build-reference.js` (the Build 17 spreadsheet was generated with it on 13 December). The field harness is deterministic (sound muted, level-up picks stubbed); `tests/weapon-baseline.json` holds the pre-change figures. Older tests `build14.js`, `build15-girls.js`, `build15-popping.js` were updated only where they asserted the old behaviour of these five weapons.

### Tuning results (field scenario, 60 s, damage per second vs the pre-change baseline)

Single-seed noise is about ±8% (particles and kill effects share the seeded random stream with spawns), so the ±15% limit is effectively ±7% real. Cog Saw and Rivet are listed with the caveats below.

| Weapon | L1 | L3 | L5 | Evolved | Set 2-piece | Set 4-piece |
|---|---|---|---|---|---|---|
| Cog Saw | +2% | -10% | -6% | +0% | -4% | +0% |
| Star Bell | +6% | -4% | -2% | -5% | +4% | +6% |
| Wishing Comets | +9% | -8% | +3% | -5% | +2% | -1% |
| Crystal Spikes | +3% | -5% | -6% | -5% | -1% | -4% |
| Thorn Vines | +2% | +2% | -7% | -14% | -7% | -11% |

Fusions: Starfall Requiem +1%, Eternal Night Garden +8%. Lantern Light unchanged (+0%).

Girl star tiers (0 / 1 / 2 / 3 stars of signature):

| Girl | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| Rivet (saw) | +31% OUT | -2% | -8% | +5% |
| Noelle (bell) | -2% | -8% | -8% | -10% |
| Lumi (comets) | +3% | +3% | +30% OUT | +30% OUT |
| Quinn (spikes) | -6% | -6% | -1% | +6% |
| Ivy (vines) | -7% | -5% | -6% | -10% |

Rows outside ±15% (for the owner):
- **Rivet with no stars, +31%:** her old baseline was about 27% below Stella's on the same saw, and the new saw puts her level with the field. Accepted as a deliberate correction.
- **Lumi 7 and 10 stars, about +30%:** halving the 7-star small-comet damage did not move the figure (inside the noise). Parked for the owner's playtest.
- Vines evolved -14% is just inside the limit.

Per-hit saw damage was retuned to about 4 at level 5 (the brief's 14 + 4 per level scored 5 to 15 times too high in a crowd because pierce was unlimited), hence the 4-foe leg cap. Lane length grows 10% a level (the brief said 6%).

### Enemy shots cleared per minute (Cog Saw, field scenario)

| | Before (Grinder Galaxy / Buzzsaw) | After |
|---|---|---|
| Evolved saw | 139 | 86 |
| Buzzsaw 2-piece | 84 | 98 |
| Buzzsaw 4-piece | 248 | 206 |

Evolved clears fewer shots than before (it now spends time chaining); the Buzzsaw 2-piece clears slightly more. The limits (cooldown, reach, only shots heading at her, immune shots and lasers) are unchanged.

### Parked and owner-decision items

- Wishing-well boss exclusion also stops Hexbound gear's curse circles pulling bosses (same `!e.heavy` pull code). Intended for comets; the owner should know it reaches Hexbound.
- Geode Heart 4-piece text was reworded to "shards split once and hit harder": the planned "+2 pierce" did nothing on top of pierce 99.
- A hold that would take a foe past 1.5 s is refused, so normal foes top out around 1.35 to 1.40 s. Old vines held a boss for 5.99 s; the new longest stretch is 0.13 s.
- Lumi's 7-star and 10-star strength (above).
- Saves: no migration; weapon, set and girl ids are unchanged, so nothing should break.

### Tests (simulated Pixel 7, headless Chromium, not a real device)

build17 PASS, build16 PASS, build15-ui PASS, build15-girls 67/67, build15-popping 16/16, build14 34/34, build13 43/43, build12 48/48, wishpetals 30/30, gear and expansion and expansion2 no errors. build15-stages: 40/40 (the full run takes about 40 minutes). No flaky checks needed a rerun.

Rerun before the commit on 16 December, same setup: build17, build16, build15-ui, build15-girls, build15-popping, build13, build12 and wishpetals PASS with no page errors; gear, expansion, expansion2 and playthrough no errors. build15-stages: 39/40 on the first run (the whole-run enemy-shot ramp check: Stage 5 at 2.68 times Stage 4, limit 2.5), 40/40 on the rerun (2.1 times). build14: 34/34 in 2 of 4 runs; the other two stopped at "Wear from the item card" because the piece the test picks was already worn. That is an old random flake: the test pulls 30 gear pieces and fails when only one is a brooch (about 8% of the time; measured 21/300 on `main` and 25/300 on Build 17), and `main` passed 6 of 6. Not fixed (test-only, outside this pass).

Preview screenshots (mid-fight, each weapon base and evolved) looked right: enemy shots stay visible above every weapon effect. Saws and the Star Bell arc are only on screen part of each cycle, so a single frame can miss them.

Done: app version 10 and the Build 17 spreadsheet (13 December), commit and push (16 December). Not done: pull request, merge, publishing to the playable link. The app kit now includes `js/weapons3.js` in its game folder.

## Build 16: eight gear slots, gear per girl, lasers

Approved by the owner on 5 December ("start"), after he settled the slots, their stats and the gear screen layout. Built on the branch `build16` (from `build15`, 22b13b4), committed as 3f125fa and merged into `main` through pull request #9 on 7 December. Not published to the playable link. The two endgame modes come in later builds (gauntlet next, then the shifting dungeon); see "Next-build notes".

### Eight slots (`js/gear.js`, `js/icons.js`)

| Slot | Stat per point of gear power (Common level 1 = 1 point) | Epic and better special |
| --- | --- | --- |
| Wand | +3% damage | Every 10th hit casts a free starburst (unchanged) |
| Outfit | +8 health | Taking damage drops a healing petal (unchanged) |
| Ribbon | 1.5% less damage taken (all ribbon total capped at 30%) | Below half health, take 10% less damage |
| Brooch | +2% recharge (capped at 35%) | Start every run with a random charm (unchanged) |
| Tiara (new) | +2.5% experience | +1 banish every run |
| Gloves (new) | +2% attack size | +5% critical hit chance |
| Boots (new) | +2% speed and +5% pickup range | Every 15 s, a 2 s burst of +30% speed |
| Earrings (new) | +1% chest luck (better 3- and 5-upgrade chests) | +1 level-up reroll every run |

- The owner's decisions: boots took movement speed and pickup range from the ribbon, which now gives less damage taken only. The old ribbon special (5% more experience) is gone; the tiara carries experience now.
- Set bonuses keep the 2-piece and 4-piece thresholds. Eight slots allow two 4-piece sets, a 4-piece and two 2-piece sets, or four 2-piece sets; eight of one set still gives only the 4-piece bonus. Balance of the stronger combinations is not tuned yet.
- The Gear Pod draws from all eight slots, so each slot now comes up half as often as before.
- The bag holds 120 pieces (was 60), since each girl now needs her own set.

### Gear per girl (`js/gear.js`, `js/save.js`, `js/gearsets.js`, `js/hub.js`, `js/summon.js`)

- Each girl has her own loadout (`SAVE.gear.eqBy[girl][slot]`). A piece can be worn by only one girl at a time: wearing it on another girl takes it off the first ("Take and wear", with a line saying who has it).
- Runs, set bonuses and the Girls screen's gear tab use the playing or viewed girl's own gear. New Gear Pod pieces are worn by the girl chosen for runs if they are an upgrade.
- Save upgrade (`migrateGearPerGirl`): the old shared loadout goes to the chosen girl (or Stella, or the first girl owned); the other girls start with empty slots. No piece is removed. The gear screen says so once (`SAVE.gearPerGirl`).

### Gear screen (`index.html`, `css/style.css`)

A smaller girl in the middle with four slots down each side, as the owner agreed: tiara, earrings, brooch and outfit on the left; ribbon, wand, gloves and boots on the right, each with a line to the part of her it dresses. The filter tabs cover all eight slots. Bag tiles worn by another girl show her initial.

### Lasers (`js/lasers.js`)

- **Laser foes, one per stage** (changed on 5 December at the owner's request: at first one shared "Beam Sprite"; now each stage has its own themed laser foe). Starlit Grove: Moonbloom (a night flower). Crystal Caverns: Prism Shard (a crystal). Candy Cloud Kingdom: Lolly Spinner (a swirl lollipop). Clockwork Tower: Lens Drone (a brass cog). Seafoam Lagoon: Lantern Angler (an anglerfish). Sky Garden Isles: Glint Dragonfly. Midnight Carnival: Spotlight Bulb. Aurora Snowfield: Frost Flake (a snowflake). Enchanted Library: Reading Glass (a magnifying glass). Moonlit Shrine: Moon Mirror (a shrine mirror). On 5 December they shared one behaviour; since 6 December each has its own (below). Each has one eye that follows its aim and turns red while winding up. They appear only from 6:00 (the last four minutes), so the early game is unchanged. Every 4.6-5.6 s (within 520 px) it stops and attacks; since 6 December each one moves and fires in its own way (see below). Defeating it during the warning cancels the beam. Code: `LASER_FOES` and `LASER_DRAW` in js/lasers.js.
- **Laser warning reworked (6 December, owner's request).** The wind-up is now a see-through copy of the beam itself: the same width, colour and white core, at about half opacity (0.4 rising to 0.6 over the warning, so the timing reads), then the beam fires at full strength. The owner asked for about 50%; no published industry figure exists, and common practice is a warning the same shape as the attack that stays distinct and shows when it will land. The old dashed line, dark edge and source ring are gone. Timing, damage and cancelling are unchanged, and it is still drawn above weapon effects. Boss lasers use the same look. Code: `drawLasers`, `drawLaserBeam` and `LASER_GHOST` in js/lasers.js.
- **Each stage's laser foe now has its own behaviour and laser type (6 December, owner's request; designed as one set).** Shared rules stay: only from 6:00, health 26, at most 5 alive, a 1 s see-through warning of every beam, and defeating the foe during the warning cancels all of its beams. Code: `LASER_KIND`, `laserAttack` and `laserFoeStep` in js/lasers.js; the bestiary text comes from `LASER_KIND`.
  - Moonbloom (Starlit Grove): plants itself once within 380 px and stops moving; one long laser (12 damage).
  - Prism Shard (Crystal Caverns): three beams, one straight at her and one each side at ±0.42 rad (9 each). (Was a V of two until the Lolly Spinner change made the two look alike.)
  - Lolly Spinner (Candy Cloud Kingdom): two candy-stripe beams from the lollipop, angled to pass 46 px either side of her; standing still between them is safe (10 each).
  - Lens Drone (Clockwork Tower): four shorter beams (520 px) in a plus, turned 22.5° more each time (10 each).
  - Lantern Angler (Seafoam Lagoon): slow swimmer; one extra-wide beam (half-width 18, 640 px, 16 damage).
  - Glint Dragonfly (Sky Garden Isles): fast; darts sideways for 0.35 s, then a thin beam that reaches 1150 px (11).
  - Spotlight Bulb (Midnight Carnival): a beam that sweeps 1 rad across her over 0.9 s; the warning shows the start, a fainter end and the arc between (12).
  - Frost Flake (Aurora Snowfield): drifts in close (150-220 px); six short beams (300 px) outward in a star (9 each).
  - Reading Glass (Enchanted Library): the same line twice, the second 0.6 s after the first (10 each).
  - Moon Mirror (Moonlit Shrine): one bent beam: from the mirror to 70 px past her, then reflecting off to one side for 520 px (10 per part).
  Owner rule (6 December): every laser must start from its enemy (the Lolly Spinner's stripes and the Moon Mirror's second beam used to start beside it); tests/build16.js checks this. Neither change is in app version 8; both are in version 9 (6 December). The per-beam damage and patterns are first values and have not been playtested.
- **Boss lasers**: two new attacks. `laser:n` fans n beams at her; `cross` fires four beams in a plus that turns each time. Both warn for 1.1 s and hit once for 1.5 × the boss shot base.
- **Reworked bosses** (one attack swapped for a laser attack of about the same threat score, so the Build 13 tempo calibration still roughly holds; not re-measured): Lumen Moth Matron, Prism Jelly, Sugarplum Dragon, Gear Wyrm, Moonlit Whale, Thunderbird, Ferris Wheel Golem, Aurora Queen Borealis, Icicle Wraith, Chronicle Sphinx, Lady Tsukuyomi and Moonmoth Priestess. The original boss of each pool is unchanged.
- Warning lines and beams are drawn after every weapon effect and particle, with a dark edge, so they stay readable. Shot clearing and popping never remove a laser.
- The bestiary explains both.

### Tests

`tests/build16.js` (42 checks): the save upgrade, eight slots, one girl per piece, each girl's own loadout, every new stat and special, set combinations, merging, the 120-piece bag, the gear screen layout (no overlaps, nothing clipped), the Girls tab, laser foe timing (never before 6:00), wind-up, a single hit, a safe miss, cancelling, immunity to popping, drawing order, and every reworked boss firing. Older tests were updated for per-girl gear (`build12`, `build13`, `build14`, `build15-ui`, `wishpetals`), for the two new boss attacks and for the extra bestiary row (`build13`).

## Reference spreadsheet

`tools/build-reference.js` builds a spreadsheet log of the game from its own code. It opens `index.html` in headless Chromium and reads the live data tables (ETYPES, STAGES, BOSS_POOLS, CHARS, SIG, WEAPONS, FUSIONS, PASSIVES, GSET, gear, Wish Pods, Wish Garden, missions), so the numbers come from the definitions, not from memory. It changes no game file.

**Tabs:** About (build, branch, commit, uncommitted-file count and a fingerprint of the game files), Stages, Scaling (stage × Night multipliers as live formulas, plus the Endless Nights twists), Foes, Telegraphs, Bosses (all 100, with their attack cycles and tempo), Boss attacks, Girls (bonus, finisher, 5★/7★/10★ signatures), Stars, Weapons (with charms, evolutions and gear sets), Fusions, Charms, Gear, Gear sets, Run rules, Progression (Wish Garden, talents, pod odds and pity, first wish, missions, pass) and Notes (uncertainties).

**Hand-written parts:** enemy attack timings, telegraphs, boss pattern details, stage terrain rules, the per-level charm effects, run rules and gear formulas exist only as code. They are typed into the script with the source file named beside them. When that code changes, update those rows in the script.

**Verified telegraphs (3 Dec):**
- Shadow Fox: no warning before it vanishes, only an orange puff as it goes. After 0.45 s it reappears 165 px from where she was, and a dashed orange circle marks the landing spot during that 0.45 s.
- Teleporting bosses (Masked Kitsune, Lady Tsukuyomi, Midnight Magician, Aurora Fox, Thousand Crane): no warning before or after. They appear 240 px away and fire a ring of 8.
- Boss charges: no warning.
- Carousel Horse: rears up with a gold ring for 0.6 s before it charges.
- Sky Garden wind: faint streaks warn 1.2 s before each gust.

**To refresh after a game change:**
1. ExcelJS is not part of the repository. Install it outside the repository: `mkdir -p ~/mgs-reference/tool && cd ~/mgs-reference/tool && npm init -y && npm install exceljs@4`.
2. From the repository, run: `PLAYWRIGHT=/path/to/node_modules/playwright EXCELJS=/path/to/node_modules/exceljs node tools/build-reference.js /path/to/MagicalGirlSurvivors-Reference-Build<N>.xlsx`. Headless Chromium needs the same libraries as the tests (see "How it was tested").
3. Check the counts the script prints: 10 stages, 38 foes, 100 bosses, 28 girls, 28 weapons, 6 fusions, 12 charms and 28 sets in Build 15 (Build 16 added the laser foes, 48 foes in all; Build 18 has 31 girls, 31 weapons and 31 sets).
4. Upload the file to the Drive folder only with the owner's yes. Uploading a new reference is not a game release.

## Android app (APK)

The private Claude link cannot be wrapped in an app: logged out it shows only "Sign in to view this page", and Claude sign-in generally does not work inside an embedded app view. So the APK bundles the game files instead and runs offline; nothing was made public.

- Package `com.mgs.magicalgirlsurvivors`, version 1 = "1.0 (Build 10)", game files byte-identical to the playable link and `main`.
- Delivered privately to the owner as MagicalGirlSurvivors-v1.apk.
- Version 2 = "1.1 (Build 11)", the Wish Petals update from the `wish-petals` branch, same key and package; delivered the same way as MagicalGirlSurvivors-v2.apk. It installs over v1 and upgrades the app's save to version 2 on first launch, keeping the old save as a backup.
- Version 3 = "1.2 (Build 12)", the playtest fixes and weapon gear sets from the `playtest-dec1` branch, same key and package; delivered the same way as MagicalGirlSurvivors-v3.apk. It installs over v2 and keeps the app's save.
- Version 4 = "1.3 (Build 13)", built from the uncommitted `build13` branch for testing, same key and package; delivered the same way as MagicalGirlSurvivors-v4.apk. It installs over version 3. On first launch it removes the app save's gear without a set and refunds Stardust.
- Version 5 = "1.3.1 (Build 13, bestiary fix)": the same as version 4 plus the bestiary stage-button fix, same key and package; delivered as MagicalGirlSurvivors-v5.apk.
- Version 6 = "1.4 (Build 14)", built from the `build14` working tree before it was committed (files copied directly, since `git archive` needs a commit); the game files are identical to commit cbccec3, now on `main`; same key and package; delivered as MagicalGirlSurvivors-v6.apk. Installs over version 5 and keeps the app's save.
- Version 7 = "1.6 (Build 15)", built on 3 Dec from the uncommitted `build15` working tree (files copied directly); same key and package; delivered as MagicalGirlSurvivors-v7.apk (248,167 bytes, SHA-256 fb860702…c76d9). Installs over version 6 and keeps the app's save, which the game migrates to the ten-stage layout.
- Version 8 = "1.7 (Build 16)", built on 5 Dec from the uncommitted `build16` working tree (files copied directly; all 24 match); same key and package; delivered as MagicalGirlSurvivors-v8.apk (256,429 bytes, SHA-256 766fcf26…30c1a) with the regenerated MagicalGirlSurvivors-Reference-Build16.xlsx (61,277 bytes) beside it in Drive. Packaging checks: signature verified (v2/v3, same certificate as version 7), version code 8, archive intact, and the packaged game loads and runs a stage past 6:00 with no errors.
- Version 9 = "1.7.1 (Build 16, laser update)", built on 6 Dec from the uncommitted `build16` working tree (all 24 files match); same key and package; MagicalGirlSurvivors-v9.apk (256,429 bytes, the same size as version 8 by coincidence of signing padding; SHA-256 8b24f86e…bf324c5) with MagicalGirlSurvivors-Reference-Build16-v9.xlsx (62,201 bytes) beside it. Checks: signature verified with the same certificate as versions 7 and 8, version code 9, archive intact, the packaged lasers.js has the laser types, and the packaged game runs a stage past 6:00 with no errors. Tests run on the same code first: build16 51/51, build15-stages 40/40, build15-ui 51/51, build15-girls 67/67, build15-popping 16/16, build14 34/34, build13 43/43, build12 48/48, wishpetals 30/30, gear and expansion with no errors.
- Version 10 = "1.8 (Build 17, weapon identity)", built on 13 Dec from the uncommitted `build17-weapons` working tree (25 game files, now identical to the Build 17 commit); same key and package, version code 10; MagicalGirlSurvivors-v10.apk (268,789 bytes, SHA-256 f78d3a26…a8c25b) with MagicalGirlSurvivors-Reference-Build17.xlsx (87,666 bytes) beside it. The packaged game loaded headless with no errors.
- Version 11 = "1.9 (Build 18, weapon variety)", built on 19 Dec from the `build18` working tree just before it was committed (28 game files, identical to the Build 18 commit); same key and package, version code 11; MagicalGirlSurvivors-v11.apk (305,865 bytes, SHA-256 3476c02b…38ab4e), uploaded to the owner's Drive folder at his request (link in the private handover copy). The bundled game was smoke-run in simulated Chrome (each new girl one minute, no errors).
- Version 12 = "1.10 (Build 19, curse and limit breaks)", built on 19 Dec from the uncommitted `build19` working tree (28 game files, all matching); same key and package, version code 12; MagicalGirlSurvivors-v12.apk (309,961 bytes, SHA-256 01eabbdb…aa77ae3), uploaded to the owner's Drive folder at his request. The bundled game was smoke-run at curse 5 in simulated Chrome (3 minutes, no errors).
- Version 13 = "1.11 (Build 19, curse speed)", built on 20 Dec from the uncommitted `build19` working tree after the owner swapped the curse's foe defense for foe movement speed (28 game files, all matching); same key and package, version code 13; MagicalGirlSurvivors-v13.apk (309,961 bytes, SHA-256 c0d0c3a3…52800f76), in the owner's Drive for playtesting. Not checked on a real phone here.
- The build kit, signing key and rebuild script live outside the repository on the build machine, with its own README. Keep the key: every update must use the same key and package to install over the old one.
- The app keeps its own save. Browser or Claude-page saves do not carry over automatically: copy the backup code from Settings in the browser and load it in the app.
- Tested: build, signature (v2 and v3), package contents, and the bundled game at the app's internal address in simulated Chrome (full run, save kept across reload, backup code). No emulator (no hardware acceleration here) and no real-phone test yet.
