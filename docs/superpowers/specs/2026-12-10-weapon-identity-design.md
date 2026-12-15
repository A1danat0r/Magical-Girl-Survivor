# Weapon identity pass – design (Build 17)

Approved by the owner on 10 December 2026. Private copy: the "Weapon identity pass – design (Build 17)" Claude doc.

## Why

Several weapons blur together. Star Bell is a damage aura around her, almost the same as Lantern Light. Several evolutions turn into "hit everything on screen". This pass gives five weapons a clear, readable job, keeps Lantern Light as the close-range aura, and makes each evolution a bigger version of that same job.

## Goals, non-goals, anti-goals

**Goals**
- Each of the five weapons is recognisable at a glance from how it moves and hits.
- Each evolution amplifies its own weapon's identity; none becomes a screen-wide attack.
- The matching gear set and the matching girl's star upgrades (5★/7★/10★) still make sense, changed only where the new behaviour breaks or duplicates them.

**Non-goals (on hold, owner 10 December)**
- General balance, girl nerfs, late-run difficulty or enemy scaling, laser-foe changes, new content (no new weapons, girls, sets or stages).
- The Heart Wand Charm idea (separate, undecided).
- Lantern Light, its Festival set and Akari: unchanged.

**Anti-goals (a failure even if it works)**
- A weapon gets clearly stronger or weaker overall. Target: each weapon's measured damage at levels 1, 3, 5, evolved and inside its fusion stays within about ±15% of today's, unless the owner agrees otherwise.
- **How that is measured (Maya's call):** today's Weapon stats sim uses 30 still, heavy dummies around a girl who never moves, which undercounts single-target hits, directional attacks, pulls and knockback. The pass adds a second scenario to tools/reference-sims.js: a real wave of mixed foes that walk at her, while she moves in a slow circle. Today's six weapons are measured in it first (the baseline), and the ±15% target applies to that scenario. The old figure stays in the spreadsheet for reference.
- Any foe can be held in place for good (Thorn Vines).
- Effects that are hard to read on a phone, or that hide enemy shots and laser warnings.
- Breaking saves on purpose: weapon, set and girl ids stay the same. (The owner said on 10 December that breaking saves is acceptable while testing, so it is not a blocker.)

## Rules for all six

- Numbers in this document are first values to tune with the simulation, not promises.
- Weapon ids (saw, bell, comets, spikes, vines, lanternlight), names, icons and colours stay. Evolution names may change where the old name describes the old behaviour (noted per weapon).
- Base descriptions, upgrade text, evolution text, bestiary/reference text and the level-up cards are rewritten to match.
- Gear sets and star upgrades keep working in base, evolved and fused forms, as today (they wrap the weapon's update and change what it creates).

## The six weapons

### Cog Saw – the hunter
- **Base:** every 1.6 s a saw launches at the nearest foe within 420 px, flies straight through it and on (pierces every foe in its path), slows after about 260 px, then snaps back to her fast and is ready again. Hits on the way back count too. More saws at levels 3 and 5 (each picks the next-nearest foe).
- **Evolution – Grinder Galaxy (name kept):** three golden saws. After cutting through its target, each saw chains to the next-nearest foe up to 2 more times before snapping back.
- **Shot clearing (owner, 10 December): kept, same limits as today.** Evolved saws, or base saws with the Buzzsaw set, pop enemy shots they touch that are heading her way, each saw at most once every 0.5 s (faster with the 4-piece set, as today); mines and big orbs immune; lasers never cleared. To check after building: shots cleared per minute in simulation, compared with today's Grinder Galaxy; expected to be lower (it guards one line at a time, not a ring).

### Star Bell – the rhythm
- **Base:** a three-beat rhythm, one beat every 0.55 s. Beats 1 and 2: a 120° knockback arc in the direction she is moving (owner, 10 December: so it works as an escape weapon that clears the way ahead; when she stands still it keeps her last direction), 90 px, small damage, strong push. Beat 3: a piercing wave rolls out in the same direction, 40 px tall, travelling 320 px, hitting every foe it passes. Then a 1.0 s rest. A soft chime sound on each beat, louder on beat 3. Level-ups: wider arcs, longer wave, more damage.
- **Evolution – Grand Carillon (renamed from Miracle Chorus):** the rhythm becomes four beats and the arcs cover 180°; beat 4 sends three piercing waves (front and both sides). Each beat-4 wave heals her a little (keeps the old evolution's healing).
- Clear difference from Lantern Light: Bell pushes and cuts in a direction to a beat; Lantern burns all around her constantly.

### Wishing Comets – the heavy single hit
- **Base:** every 2.3 s (faster with levels) a comet picks one foe, preferring the toughest in view, and lands on it after a 0.6 s marked fall: one heavy hit on that foe only (no splash damage). The crater then becomes a gravity well for 1.5 s: 70 px, pulling nearby foes gently toward its centre, with light damage over time. More comets at levels 2 and 4.
- **Evolution – Wishing Star (renamed from Meteor Shower):** bigger comets every 1.2 s, aimed at the toughest foes; wells are 110 px, pull harder and last 2.5 s; two wells that overlap merge into one stronger well. No screen-wide rain.

### Crystal Spikes – pillars that shatter
- **Base:** every 2.0 s, crystal pillars rise under foes (hit on rising), stand for 1.0 s, then shatter into 5 piercing shards that fly outward 180 px. More pillars with levels.
- **Evolution – Diamond Garden (name kept):** pillars rise in clusters of three; their shards shatter any other pillar they hit early, so clusters set off chain reactions. Replaces today's ring around her.

### Thorn Vines – bramble lanes
- **Base:** every 2.4 s a bramble lane grows from near her toward a foe: a straight strip 220 px long, 36 px wide, lasting 3 s. Foes inside take damage over time and are snagged (rooted).
- **Breaking free (owner's rule):** each snag lasts 0.45 s for normal foes, 0.25 s for heavy and elite foes, 0.12 s for bosses. A foe snagged for 1.5 s in total is immune to snags for 2 s, so nothing is held for good.
- **Scope (Maya's call):** the rule covers every snag from Thorn Vines, its fusion, the Rosebriar set, Ivy's star upgrades and Quinn's 10★ Diamond Bloom. Roots from other weapons and sets (for example the evolved Pocket Watch) are left as they are, since changing them would be a general balance change, which is on hold; they neither count toward the 1.5 s nor are blocked by the immunity.
- **Evolution – World-Tree Bloom (name kept):** three lanes at once, longer and wider; where two lanes cross, a bloom opens that heals her while foes stand in it. Replaces today's briar circle around her.

### Lantern Light – unchanged
Close-range garlic-style aura, as today. Festival set and Akari unchanged.

## Gear sets (only the five matching sets)

| Set | Today | Proposal |
| --- | --- | --- |
| Buzzsaw (Cog Saw) | 2: every 2.5 s a saw flies off and ricochets; pops shots. 4: one more saw; pops faster and further. | 2: saws ricochet to one more foe before snapping back; pops shots (as today). 4: one more saw; pops faster and further (as today). The old 2-piece now overlaps the base weapon. |
| Carillon (Star Bell) | 2: every chime sends 6 music notes. 4: chime reaches 25% further and notes home in. | Keep, retimed: notes come on beat 3 only. |
| Wishing Well (Comets) | 2: three sparks where a comet lands. 4: craters leave a stardust patch that keeps hurting. | 2: keep sparks. 4: wells pull harder and last 50% longer (the stardust patch is now close to the base crater). |
| Geode Heart (Crystal Spikes) | 2: patches creep toward the nearest foe. 4: patches shatter in a burst when they end. | 2: pillars rise under the nearest foe's path ahead of it. 4: shards pierce 2 more foes and each splits once. The old 4-piece is now the base weapon. |
| Rosebriar (Thorn Vines) | 2: every patch flings 4 thorns as it sprouts. 4: patches 30% bigger, 50% longer. | Keep, applied to lanes (thorns fly out along the lane; lanes 30% wider and 50% longer-lasting). |

**Maya's call (sets and star upgrades):** where a changed set piece or star upgrade loses damage it dealt today (Wishing Well 4-piece, Buzzsaw 2-piece, Lumi 5★, Noelle 10★), its numbers are raised to keep its measured contribution roughly level, measured with the same sim with and without the set or star tier.

## Matching girls (fitting only, not a rebalance)

Bonuses stay unless noted; star upgrades keep their names and slot.

- **Rivet (Cog Saw):** bonus "orbiting weapons 10% bigger" becomes "saws 10% bigger". 5★ Sparks Fly: keep (sparks thrown when a saw hits). 7★ Torque: saws fly and return 35% faster. 10★ Full Throttle: every 9 s, for 3 s, her saws chain to 2 extra foes and return twice as fast (was a wider orbit).
- **Noelle (Star Bell):** 5★ Echoing Peal: the beat-3 wave rings twice. 7★ Hymn of Warmth: keep (beat 3 heals a little). 10★ Midnight Carol: every 10 s a great bell tolls in a wide circle (about 300 px, not the whole screen): heavy hit and slow. Today it hits every foe on screen; the owner chose the wide circle on 10 December.
- **Lumi (Comets):** 5★ Wish Trail: comets leave a stardust trail as they fall (was a pool, now too close to the base crater). 7★ Shooting Star Rain: each comet splits into three small single-target comets on nearby foes. 10★ Supernova Heart: keep.
- **Quinn (Crystal Spikes):** 5★ Gem Sprouts: keep (three shards as each pillar rises). 7★ Hedge Row: a row of four pillars in front of her. 10★ Diamond Bloom: six pillars in a flower that snag foes, then shatter together.
- **Ivy (Thorn Vines):** 5★ Creeping Briar: a fading lane regrows toward the nearest foe. 7★ Thorn Lash: keep, under the breaking-free rule. 10★ Overgrowth: foes defeated while snagged sprout a short lane.
- **Akari (Lantern Light):** unchanged.

## Fusions

- **Starfall Requiem** (Starlight Arrows + Wishing Comets) and **Eternal Night Garden** (Curse Grimoire + Thorn Vines) run their evolved parts, so they inherit the new behaviour. Only their descriptions change ("a meteor storm" → "wishing stars and their gravity wells").
- **Maya's call:** fused forms fall under the same ±15% target. Starfall Requiem loses today's near-constant comet rain, so its comet half is retuned (bigger hits, faster comets inside the fusion) to keep its measured damage level.

## Approaches considered

1. **Rewrite each weapon as its own custom definition (chosen).** Cog Saw and Crystal Spikes move from the shared generic weapon types to their own code, like Star Bell, Comets and Vines already have. Each weapon owns its movement and timing; sets and star upgrades keep hooking into what it creates. Clearest code, least risk to other weapons.
2. Add new generic types (hunter, pillar, lane, rhythm) to the shared weapon builder. Reusable, but each type has one user, and touching the shared builder risks the other 20 weapons.
3. Fake the new behaviour through gear-set-style wrappers on the old weapons. Fastest, but messy and fragile; rejected.

The owner handed the how to Maya; approach 1 is Maya's call.

## Testing and proof

- A new test file for the five weapons: each behaves as described (saw goes out and returns; bell beats in order; comet hits only its target and the well pulls; pillars shatter into shards; snags shorten for tougher foes and stop after 1.5 s).
- Existing tests that check the old behaviour (shot clearing on an orbiting saw, Rivet's orbit size, the bell aura, spike zones) are updated to the new behaviour.
- All existing suites rerun. Weapon stats regenerated in the reference spreadsheet and compared with today's (±15% target).
- Preview screenshots or short clips of each weapon for the owner before anything is committed.

## Left to the builder

Exact numbers within the ±15% target, visuals (in the game's existing art style), sound reuse, internal data shapes, and how the level-up text is worded.
