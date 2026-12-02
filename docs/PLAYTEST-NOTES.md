# Playtest notes

Feedback from real play on a phone (Chrome on Android, and the Android app). Newest first. Each item records what was asked and what happened to it, so the notes survive handover.

## 1 December 2026, evening (testing Build 13, app version 4)

The tester has played all five stages.

| # | Note | Status |
|---|------|--------|
| 1 | The bestiary seems to show only Stage 1 enemies. | **Bug, fixed** in the Build 13 branch and app version 5 (version 4 still has it). The five stage buttons were squeezed to zero height by the page layout, so only Stage 1 could be viewed. Enemies met before Build 13 were counted correctly. The buttons now show; tests cover it. |
| 2 | The bestiary should explain every enemy's mechanics. | **For the next build.** Today each foe has a one-line note, and bosses list their attack patterns and minions. |
| 3 | Small Stage 5 enemies (Shadow Foxes) teleport. Corrected by the tester: they **do** show where they will reappear (the dashed circle), but give **no tell before they vanish**. "Not really a huge issue at the moment." | **Recorded; no change requested.** Separately, two new bosses, Masked Kitsune (miniboss) and Lady Tsukuyomi (main boss), teleport with no landing marker; that could be looked at later. |
| 4 | The Stage 5 lantern swarm around 2:00 is overwhelming. | **Checked; change for the next build.** Each Paper Lantern bursts into **8** flames when defeated. The first Moonlit Shrine swarm, at 2:00, is a ring of **34 lanterns**, so up to **272 flames**. The tester suggests 6 flames (up to 204). Not changed yet. |
| 5 | Phone saver needs testing on the real phone. | **Open.** Compare heat and sharpness with it on and off (Settings). |
| 6 | Loves that items and upgrades already owned are highlighted (level-up slots and lit evolution icons). | **Keep.** |

## 1 December 2026, later (after Build 12)

Requests for Build 13, approved by the owner. Details are in the Build 13 section of `docs/HANDOVER.md`.

| # | Request | Status |
|---|---------|--------|
| 1 | Developer options to add currency for testing wishes and systems | **Done.** Tap the build number 7 times; they show under a backup warning. |
| 2 | A 2× game speed toggle | **Done.** It is in the pause menu and Settings. |
| 3 | Level-up screen: six charm slots like the weapon slots instead of a text counter; evolution partners as weapon icons | **Done.** |
| 4 | Remove leftover legacy gear only; keep all weapon-set gear, common pieces included | **Done.** Set-less pieces are removed and refunded in Stardust. New players get a common starter kit in their girl's weapon set. |
| 5 | More daily missions, weekly missions and a free battle pass paying summoning currency; no paywall | **Done** with placeholder amounts. |
| 6 | About five minibosses and five main bosses per stage, picked at random, with comparable threat | **Done.** 40 new bosses, with tempo calibrated in simulated fights. |
| 7 | Bestiary with stats at each Night reached | **Done.** |
| — | Not approved: a screen shake or flash on critical hits | Not added. |
| — | The phone overheats in long play | **Phone saver**, on by default: a 2× pixel cap, a 60 fps cap, and 30 fps behind menus. Not yet verified on a real phone. |

## 1 December 2026 (after Build 11, Wish Petals)

The tester has played all five stages. The fixes below are in Build 12. They were tested on a simulated phone; the owner then approved Android app version 3, which contains them. Balance still needs real play (see the end of this section).

### Crash report: a level-up and a treasure chest at the same time

**Report.** A second player hit a crash only when she levelled up and picked up an in-run treasure chest at the same moment. Picking up a chest on its own was fine. The report named the trigger; it was not a technical diagnosis.

**Finding (reproduced on Build 11 in a simulated phone).** It was a freeze rather than a browser crash. When the chest and the level-up landed in the same frame:

1. The chest screen opened.
2. In the same frame, the level-up cards opened underneath it.
3. The chest screen covered the cards, so they could not be tapped.
4. The chest's Collect button did nothing, because the game believed it was on the level-up screen.

Nothing could be tapped and the run could not continue.

**Fix (Build 12).** Only one of these screens is ever open at a time. A level-up never opens on top of a chest. A chest touched while another screen is open waits its turn. Closing anything shows the next waiting level-up, then the next waiting chest, then play resumes. A chest or level-up open in the frame she is defeated is closed before the results show.

**Regression tests** (`tests/build12.js`):

- A chest and a level-up in the same frame, cleared by real taps.
- Two chests and several level-ups at once.
- A level-up already open when a chest is touched.
- Defeat in the same frame as a chest.

### Issues and requests

| # | Request | Status |
|---|---------|--------|
| 1 | Tree collisions in Starlit Grove: Stella can run through trees. | **Done.** Trees are solid. Ground foes also go around them; flying foes pass over. A chest dropped inside a tree is moved out where she can reach it. |
| 2 | Cap charms at six, matching the six weapon slots (charms could be picked up without limit). | **Done.** With six charms held, no new charm is offered by a level-up or a chest; held charms still level up. New charm cards say "New charm (3 of 6)". |
| 3 | Pause-menu weapon breakdown tab: each weapon's name, icon, total damage, DPS and active time, kept out of the way during play. | **Done.** It is the first pause-menu tab, beside the Evolution book. DPS is damage per second since the weapon was picked up. Explosions, splits and set effects count for the weapon that made them. A fusion carries its two parts' damage. |
| 4 | Draw the health bar above weapon effects so it stays visible in chaotic combat. | **Done.** It is drawn last in the world, a little larger, with a dark backing and a white outline. |
| 5 | Candy Cloud Kingdom lollipops: the player can run through them, like the trees. | **Done.** Moonlit Shrine's stone lanterns are solid too, for consistency. |
| 6 | Settings toggles for damage numbers and enemy health bars. | **Done.** Both are new features, on by default. They can be switched in the pause menu or in Settings, and the choice is remembered. Each foe shows at most one number every quarter second, so auras don't flood the screen. Bars show only on hurt foes. Bosses keep their big bar. |
| 7 | An opening animation for in-run treasure chests (one to five upgrades), similar to the Wish Pod animation. | **Done.** The chest drops in and rattles, then bursts open with light rays and sparkles. The colour shows the haul: blue for 1, purple for 3, gold for 5. The upgrades pop in one by one. It takes about 1.3 to 1.8 seconds. Tap to skip. Reduced motion makes it about a third of a second. Rewards are given before the animation, so skipping loses nothing. The odds are unchanged (1, 3 or 5 upgrades). |
| 8 | Character unlock shard costs might be too low. | **Not changed on purpose.** No new price has been chosen; revisit after more playtesting. |
| 9 | A unique gear set for every weapon, with weapon-changing effects (projectile changes, piercing and so on). Designs left to Claude. | **Done: 28 sets.** See "Weapon gear sets" in `docs/HANDOVER.md`. Two worn pieces of a weapon's set change how it attacks. All four pieces add a stronger change and +15% damage for that weapon. The Gear Pod wishes for one chosen set (half of all pieces). Older pieces without a set can be attuned to the chosen set for Stardust. |
| 10 | Gear Drones: evolved drones are really fun, but the drones struggle early. Their gear set should help them early, not only once evolved, and keep what makes the evolved drones fun. | **Done.** Tinker's Toolkit, 2 pieces: one more drone at every level, 20% faster fire, and bolts pierce a foe. 4 pieces: a second extra drone, bolts ricochet, and evolved lasers are 30% wider. The evolved lasers are otherwise unchanged. Simulated damage over 40 s from a level-1 drone: about 400 with no set, 1,800 with 2 pieces, 3,900 with 4. Evolved: about 15,000, rising to 29,000. This may be too strong; check it in play. |
| 11 | A themed projectile enemy for each stage, especially stages 3 and 4, which felt easier than stage 2 because they had no ranged enemies. Stage 2's ghosts (Echo Wisps) forced fun weaving. Keep existing projectile enemies rather than duplicating them. Attacks left to Claude. | **Done.** See the table below. Each new shooter has a cap on how many can be alive at once. |
| 12 | Stage 5 is very hard (not beaten yet); enemies seem to spawn too close. Suggested: spawn roughly 20 to 30% further away. Find the cause and report the chosen adjustment. | **Done.** See "Stage 5 spawn distance" below. |

### New ranged foes

| Stage | Foe | Attack | From | Most alive at once |
|-------|-----|--------|------|--------------------|
| 1 Starlit Grove | Puffcap (pink mushroom) | A slow ring of 5 spores every 4.2 s, kept gentle for the starter stage | 2:30 | 5 |
| 2 Crystal Caverns | Echo Wisp (existing) | Kept as it is | | |
| 3 Candy Cloud Kingdom | Cupcake Popper | Keeps its distance like the Wisps and fires a 3-sprinkle fan every 2.8 s | 1:10 | 8 |
| 4 Clockwork Tower | Cuckoo Gunner (flying clock bird) | Circles her at range and fires a quick burst of 3 bolts every 3.2 s | 1:10 | 8 |
| 5 Moonlit Shrine | Paper Lantern (existing) | Kept; it already bursts into 8 flames. No new shooter, because Stage 5 is already the hardest. | | |

Clockwork Tower's Cog Sentry turrets also stay.

**Stage 1 tuning during testing.** The first Puffcap version (from 2:00, slowing down near her, a ring of 6 every 3.4 s, no cap) piled up to 20 to 50 at once. In a simple bot test that never dodges, it made Stage 1 far harder: Build 11 cleared 5 of 6 runs, that version 1 of 6. After toning it down (above), the bot cleared 3 of 6, and one more run was still alive at almost 12 minutes. Every Stella-bot run cleared, as on Build 11. Two Momo-bot runs died early (about 2:20 and 2:55), before many Puffcaps were around; Momo-bot also died once on Build 11. The bot cannot clear Stages 3 and 4 on either build, so it says nothing about them. Real play will tell.

### Stage 5 spawn distance

**Cause.** Shadow Foxes blink: every 3.6 s, once within 500 px, a fox teleported to just 130 px from her, with no warning. Normal spawns were already off screen.

**Chosen adjustment.**

- Fox blink: a fox now vanishes and lands 0.45 s later, 165 px away (+27%). A dashed orange circle marks where it will land, and it cannot hurt her while it is gone.
- Moonlit Shrine only: off-screen spawns, swarm rings and boss summons all happen 25% further out. That sits in the middle of the suggested 20 to 30% range. Other stages are unchanged.

### Also fixed along the way

- Chest cards showed every upgrade at its final level (four arrow upgrades all read "Level 6"). They now show the level each upgrade reached (2, 3, 4, 5).
- A worn gear piece that went missing from the bag could stop new gear from being added.

### What feels good (keep it)

- Fun gameplay, cute little monsters and the overall atmosphere.
- Pretty effects, escalating chaos, transformations that feel like fireworks.
- Candy Cloud Kingdom's cute theme and its slow puddles.
- Evolved Gear Drones.
- Stella has had the most playtime as the starter; other girls and weapons need more testing.

### Run context

One Stella death halfway through a run came from a distraction (slimes caught her while the tester looked away), not from difficulty.

### Things to check in the next playtest

- Is Starlit Grove still gentle with Puffcaps?
- Are Stages 3 and 4 now closer to Stage 2?
- Can Stage 5 be beaten now?
- Are any gear sets too strong (Tinker's Toolkit especially) or too weak?
- Are the damage numbers fun or too busy?
- Do the chest, level-up and boss chest combinations ever freeze again?
