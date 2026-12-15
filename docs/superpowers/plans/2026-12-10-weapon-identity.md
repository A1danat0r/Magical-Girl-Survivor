# Weapon Identity Pass (Build 17) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Cog Saw, Star Bell, Wishing Comets, Crystal Spikes and Thorn Vines the distinct behaviours in the approved design, with evolutions, matching gear sets, matching girls' star upgrades and two fusions fitted to them, at roughly today's strength.

**Architecture:** A new `js/weapons3.js`, loaded right after `js/weapons2.js`, redefines the five weapons with `defW` (same ids, so saves, sets, fusions and `WEAPON_IDS` order are untouched). Two small engine additions go in `js/game.js`: a `snag()` rule for breaking free, lane-shaped zones, and single-target comet strikes. Gear sets (`js/gearsets.js`) and star upgrades (`js/signature.js`) are rewritten only for the five weapons. A second "field" scenario in `tools/reference-sims.js` measures strength before and after.

**Tech Stack:** plain HTML/CSS/JavaScript (classic scripts, no build step); tests in Playwright + headless Chromium (simulated Pixel 7).

**Spec:** `docs/superpowers/specs/2026-12-10-weapon-identity-design.md` (approved 10 December 2026; private copy in the owner's Claude doc). Read it before any task.

## Global Constraints

- Weapon ids stay `saw`, `bell`, `comets`, `spikes`, `vines`, `lanternlight`; set ids and girl ids unchanged; no save migration is planned. The owner said on 10 December that breaking existing saves is acceptable during testing, so a save problem found late is reported, not a blocker; still, don't break saves on purpose.
- Lantern Light, the Festival set and Akari: no change at all.
- No change to any other weapon, set, girl, enemy, stage, laser foe, scaling or balance value. No new weapons, girls, sets or content.
- Strength target: each changed weapon at levels 1, 3, 5, evolved, and Starfall Requiem / Eternal Night Garden, within ±15% of today's figure in the field scenario (Task 1).
- No evolution may hit every foe on screen; Noelle's 10★ becomes a circle of about 300 px.
- Star Bell arcs face her movement direction (`facing()`), keeping her last direction when still.
- Cog Saw shot clearing keeps today's limits: `orbPop('saw', evo)` cooldown, `orbReach('saw')`, only shots heading at her, `shotImmune` shots and lasers never cleared.
- Snag: 0.45 s normal, 0.25 s heavy or elite, 0.12 s boss; 1.5 s snagged in total → 2 s immune. Applies only to vines, its fusion, Rosebriar, Ivy and Quinn's 10★.
- Art: the game's existing style (canvas shapes, existing colours per weapon). Phone first; enemy shots and laser warnings stay visible above weapon effects.
- **No commit, push, pull request, merge, publish, APK or Drive upload without the owner's separate yes.** Where this skill would commit, this plan has a "Checkpoint" step instead: run the suites, leave changes uncommitted on branch `build17-weapons`.
- Keep personal details and machine paths out of repo files (the repo is public).

## Review Focus

1. A hunting saw with no foe in range: it must not fire at nothing or stall; it waits (or idles beside her) and is ready the moment a foe enters 420 px.
2. Star Bell while she stands still for a long time: arcs keep her last direction; no `NaN` angle when `P.fx = P.fy = 0` at the start of a run.
3. A comet whose marked target dies (or is banished) during the 0.6 s fall: it lands on the spot and hits the nearest foe within 30 px, or nothing; no error.
4. Bosses and heavy foes on lanes for a long time: they slow briefly and are never held more than 1.5 s at a stretch; gravity wells do not move bosses or heavy foes (existing `!e.heavy` rule; bosses too).
5. Busy late-run screens: pillars, shards, lanes and saws respect the existing caps (`zones.length`, `bullets.length` checks used today, e.g. 150/600) so effects never explode in count.

Each line has a test in the owning task below.

## Files

- Create `js/weapons3.js` – the five redefined weapons and their drawing helpers.
- Modify `index.html` – add `<script src="js/weapons3.js"></script>` after `js/weapons2.js`.
- Modify `js/game.js` – `snag(e)`, lane zones (`z.seg`), single-target strikes (`s.target`), drawing for `lane`, `pillar`, `well` zones and `shard` / `wave` bullets.
- Modify `js/gearsets.js` – `saw`, `bell`, `comets`, `spikes`, `vines` entries only.
- Modify `js/signature.js` – `rivet`, `noelle`, `lumi`, `quinn`, `ivy` entries only.
- Modify `js/girls2.js` – Rivet's bonus text/apply only.
- Modify `js/weapons2.js` – delete the `saw` and `spikes` `genW` lines; update Starfall Requiem's description.
- Modify `tools/reference-sims.js`, `tools/build-reference.js` – field scenario and its tab.
- Create `tests/build17.js`; modify `tests/build14.js`, `tests/build15-popping.js`, `tests/build15-girls.js`, `tests/build12.js` where they assert old behaviour; `tests/README.md`.
- Modify `docs/HANDOVER.md` – Build 17 section; `js/game.js` `BUILD` string.

Shared test header for `tests/build17.js` (copy `tests/build16.js` lines 1–15: `ok()`, `seedPastFirstWish`, Pixel 7 context, `errs`). Weapon tests start a run with `selStage = 0; selNight = 1; charIdx = 0; window.__god = 1; startGame(); RUN.spawnMul = 0;`, place foes with the same helper `tests/build14.js` uses for its clear test, and step the game with the 1/30 s step the other suites use.

Run command for every test step (Task 0 sets up the libraries):

```bash
PLAYWRIGHT=/path/to/node_modules/playwright LD_LIBRARY_PATH=/path/to/sglibs/root/usr/lib/x86_64-linux-gnu node tests/build17.js
```

(Playwright comes from a separate project and is used read-only; never change that project.)

---

### Task 0: Workspace and test libraries

**Files:** none in the repo.

- [ ] **Step 1:** Confirm branch `build17-weapons` from `main` (a4247df) with only the spec and this plan added: `git status --short` lists `docs/superpowers/`.
- [ ] **Step 2:** Fetch Chromium libraries as in `tests/README.md` into `/path/to/sglibs`.
- [ ] **Step 3:** Run `node tests/build16.js` with the run command. Expected: all PASS (51/51). This proves the harness works before any change.

### Task 1: Field scenario and baseline (before any weapon change)

**Files:** Modify `tools/reference-sims.js`, `tools/build-reference.js`. Create `tests/weapon-baseline.json` (generated).

**Interfaces:**
- Produces: `weaponsField(pg, ids)` → `[{ id, form, dmg, dps, cleared }]`, exported beside `weapons`; `form` is `'Level 1' | 'Level 3' | 'Level 5' | 'Evolved' | 'Fused'`. Also `setField(pg, id, tier)` and `sigField(pg, girlId, tier)` → `{ id, tier, dps }` (weapon dps with that set tier or star tier on, same scenario).

- [ ] **Step 1: Implement the field scenario.** 60 s per form, at 30 steps per second; girl moves in a circle of radius 160 px at 40% of her speed; every 2 s spawn foes from the stage 3 (Clockwork Tower) Night 1 pool at the screen edge, capped at 40 alive, with normal health ×20 so they survive to be measured; `window.__god = 1`; all player bonuses neutral (reuse `neutral()` from `weapons()`); same random seed per form (`Math.random` seeded the way `runs()` does, or a fixed LCG). Count damage through `P.dmgBy[id]` and shots cleared through `RUN.cleared` (spawn the stage's shooters so there are shots).
- [ ] **Step 2: Baseline.** Before touching any weapon, run it for `saw, bell, comets, spikes, vines, lanternlight` and the two fusions (`fusion_starfall`, `fusion_nightgarden`), plus `setField` tiers 1 and 2 for the five sets and `sigField` tiers 1–3 for Rivet, Noelle, Lumi, Quinn, Ivy. Write the results to `tests/weapon-baseline.json`. Run it twice; expected: each figure within ±5% between runs (otherwise lengthen to 90 s and rerun).
- [ ] **Step 3:** Add a "Weapon field" tab to `tools/build-reference.js` (same table style as "Weapon stats"); the old tab stays.
- [ ] **Checkpoint:** baseline file exists with 8 weapons × forms, 10 set rows, 15 star rows. No game file changed (`git status --short js` empty).

### Task 2: Engine – snag, lanes, single-target strikes

**Files:** Modify `js/game.js` (zone loop near line 374, strike loop near line 384, zone drawing near line 649). Test: `tests/build17.js` section "engine".

**Interfaces:**
- Produces: `snag(e)` → `boolean` (true if the foe is now held). Durations `SNAG = { normal: 0.45, tough: 0.25, boss: 0.12 }`, `SNAG_MAX = 1.5`, `SNAG_IMMUNE = 2`. Tough = `e.heavy || e.elite`. Tracks `e.snagSum`, `e.snagLast`, `e.snagImm`; `e.snagSum` resets to 0 if the last snag was more than 2 s ago.
- Produces: zone field `snag: true` → each tick calls `snag(e)` instead of setting `e.root` (zones with `root: true` keep today's 0.45 s unchanged).
- Produces: zone field `seg: { a, len }` → the zone is a lane from `(z.x, z.y)` along angle `a` for `len` px, half-width `z.r`; `inLane(z, e)` → boolean (point-to-segment distance ≤ `z.r + e.r`). Lane zones use `seek`-free behaviour.
- Produces: strike field `target` (an enemy) and `single: true` → on landing: `hit(target, s.dmg, s.x, s.y, 0)` if alive and within 40 px of the strike point, else `hit` the nearest foe within 30 px, else nothing; no `explode`. `s.after` still runs.
- Produces: zone kinds `lane`, `pillar`, `well` drawn in the existing style (lane: green bramble strip with thorns; pillar: blue-white crystal column; well: soft ring spiralling inward).

- [ ] **Step 1: Write the failing tests:**
  - `snag holds a normal foe 0.45 s, heavy 0.25 s, boss 0.12 s` – call `snag()` on three test foes; assert `e.root` ≈ 0.45/0.25/0.12 (±0.01).
  - `after 1.5 s snagged a foe is immune for 2 s` – call `snag()` repeatedly on one normal foe while stepping 0.45 s; assert the 5th call returns false and `e.root <= 0` within 2 s after the 4th; assert it returns true again after 2 s.
  - `a lane hits foes along its line and not beside it` – lane at her position, `a = 0`, `len = 220`, `r = 18`; foes at (+200, 0) and (+100, +60); step 0.5 s; assert first foe lost health, second did not.
  - `a single-target strike hits only its target` (Review Focus 3) – two foes 20 px apart; strike with `target` = first; assert only first lost health; then kill the target before landing and assert the nearest-within-30 px rule and no page error.
- [ ] **Step 2:** Run; expected FAIL (`snag is not defined`).
- [ ] **Step 3:** Implement the interfaces above in `js/game.js`.
- [ ] **Step 4:** Run; expected PASS. Run `build16.js` and `build13.js`; expected all PASS (nothing else changed).

### Task 3: Cog Saw, Buzzsaw, Rivet

**Files:** Create `js/weapons3.js`; modify `index.html`, `js/weapons2.js` (remove `genW('saw', …)`), `js/gearsets.js` (`saw`), `js/signature.js` (`rivet`), `js/girls2.js` (Rivet bonus). Tests: `tests/build17.js` "saw"; update `tests/build14.js` lines 41–43 and `tests/build15-popping.js` saw checks, `tests/build15-girls.js` Rivet check.

**Interfaces:**
- Produces in `js/weapons3.js`: `defW('saw', { name: 'Cog Saw', g: '✹', color: '#d9a35b', pas: 'spring', … update, draw })`. Saw bullets are `fireAt(...)` bullets with `kind: 'saw'`, `pierce: 999`, `boomer: true`, plus `hunt: true`, `chain` (evolved: 2), and are listed in `w.live` so shot clearing can find them. Base: cooldown 1.6 s via `cdv`, range 420, speed 520, turn after 260 px, damage 14 + 4 × level (evolved 30), saws = 1 + (level ≥ 3) + (level ≥ 5) + `gsExtra('saw')` + `P.extra`. Evolved: 3 saws, each re-targets the next-nearest unhit foe within 260 px up to `chain` times before returning.
- Shot clearing: for each saw in `w.live`, `const pc = orbPop('saw', w.evo); if (pc) orbClear(w, i, b.x, b.y, b.r * P.area * orbReach('saw'), pc);` (same call as the old orbit, index = saw slot).
- Buzzsaw (`GSET.saw`): 2-piece: each saw chains to one more foe; keeps `orbPop` behaviour. 4-piece: `gsExtra` +1 saw; faster/further popping unchanged. Text per spec.
- Rivet: bonus text "Saws are 10% bigger", `apply` sets the existing orbit-size bonus field to also scale saw bullet radius; 7★ Torque: saw speed ×1.35 and return speed ×1.35; 10★ Full Throttle: every 9 s for 3 s, `chain += 2` and return speed ×2. 5★ Sparks Fly unchanged in effect (sparks when a saw hits).

- [ ] **Step 1: Write the failing tests:**
  - `the saw flies to the nearest foe, passes through it and comes back` – one foe at 200 px; record the saw's max distance (> 240) and that it ends within 30 px of her inside 2 s; foe lost health; a second foe behind the first on the same line also lost health.
  - `no foe in range: no saw is thrown and no error` (Review Focus 1) – no foes for 3 s, then a foe at 300 px; assert no saw before, a saw within 1.7 s after.
  - `evolved saws chain to more foes before returning` – evolved, 4 foes in a line of 80 px gaps; assert ≥ 3 foes hit by one throw.
  - Rewritten `build14.js` clear test: evolved saw on a lane toward a shooter clears shots heading at her, at most one per saw per 0.5 s; mines and big orbs immune (keep the old assertions' numbers).
  - Rewritten `build15-popping.js`: base saw + Buzzsaw 2-piece pops shots; without the set it does not.
  - Rewritten `build15-girls.js` Rivet check: her saw bullet radius is 10% bigger than Stella's carrying the saw.
  - `caps` (Review Focus 5): with `bullets.length` forced to 600, no new saw is created and no error.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Implement the interfaces; add the script tag; remove the old `genW('saw', …)`.
- [ ] **Step 4:** Run build17, build14, build15-popping, build15-girls; expected all PASS.
- [ ] **Step 5:** Run Task 1's field scenario for `saw` (all forms), Buzzsaw tiers and Rivet tiers; tune damage/cooldown until each is within ±15% of the baseline; record shots cleared per minute vs baseline in the task notes (expected lower; no target).

### Task 4: Star Bell, Carillon, Noelle

**Files:** `js/weapons3.js` (`bell`), `js/gearsets.js` (`bell`), `js/signature.js` (`noelle`). Tests: build17 "bell"; `tests/build12.js` Carillon check if it asserts the aura.

**Interfaces:**
- `defW('bell', …)` keeps name, glyph, colour, `pas: 'clover'`. State `w.beat` (0..2, evolved 0..3), `w.bt` timer. Beat gap 0.55 s, rest 1.0 s (via `cdv`). Arc helper `arcHit(x, y, R, a, spread, dmg, knock)` in `js/weapons3.js`: hits foes within `R` whose angle from her is within `spread / 2` of `a`. Base arcs: R 90 × (1 + 0.1 × level) × `P.area`, spread 120°, damage 4 + 1.5 × level, knock 260. Beat-3 wave: `fireAt(a, 420, { kind: 'wave', r: 20 * P.area, pierce: 999, life: 320 / 420, dmg: 10 + 4 × level, knock: 60 })`. Evolved **Grand Carillon**: four beats, spread 180°, beat 4 fires waves at `a`, `a + 90°`, `a − 90°`, each heals 0.6. Direction `a = facing()`, falling back to `w.lastA` (initially 0) when `P.fx` and `P.fy` are both 0. Each beat pushes an `fx` entry `{ k: 'arc', … }` that gear sets and signatures hook into (replacing today's `'pulse'`).
- Carillon: 2-piece notes on beat 3 only; 4-piece arcs +25% reach, notes home.
- Noelle: 5★ Echoing Peal: beat-3 wave fires a second wave 0.2 s later; 7★ heal 0.4 on beat 3; 10★ Midnight Carol: every 10 s, foes within 300 × `P.area` px take the old damage and slow; no foe beyond 300 px is touched.

- [ ] **Step 1: Write the failing tests:**
  - `beats come in order: arc, arc, wave, rest` – record `fx` kinds over 2.7 s; assert sequence `arc, arc, wave` and a 1.0 s gap.
  - `arcs face her movement` – set `P.fx = 0, P.fy = 1`; foes at (0, +60) and (0, −60); after one arc, front foe pushed and hurt, back foe untouched.
  - `standing still from the start: no NaN` (Review Focus 2) – `P.fx = P.fy = 0` at run start; step 3 s; assert no foe has `NaN` x/y and no page error.
  - `the wave pierces` – 3 foes in a line ahead; all three hurt by one wave.
  - `Grand Carillon: four beats, three waves, heals` – evolved; assert 3 wave bullets on beat 4 and health rises.
  - `Midnight Carol stays inside 300 px` – Noelle 10★; foes at 250 px and 400 px; after the toll, near foe hurt, far foe not.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run build17 and build12; expected PASS.
- [ ] **Step 5:** Field scenario for `bell`, Carillon tiers, Noelle tiers; tune to ±15%.

### Task 5: Wishing Comets, Wishing Well, Lumi, Starfall Requiem

**Files:** `js/weapons3.js` (`comets`), `js/gearsets.js` (`comets`), `js/signature.js` (`lumi`), `js/weapons2.js` (Starfall Requiem `desc`). Tests: build17 "comets".

**Interfaces:**
- `defW('comets', …)`; evolved name **Wishing Star**, new `evoDesc` per spec. Target choice `toughestInView()` → enemy (highest current `hp` in view, ties → nearest), else no comet. Strike: `{ single: true, target, t: 0.6, dmg: 40 + 14 × level (evolved 90), r: 20, after: s => zones.push(mkZone({ x: s.x, y: s.y, r: 70 × P.area, life: 1.5, tick: 0.3, dmg: 2 + level, pull: 40, kind: 'well' })) }`. Evolved: cooldown 1.2 s, well r 110, life 2.5, pull 70; overlapping wells (centres closer than the larger radius) merge into one with r × 1.2 and pull × 1.3. Comet count 1 + (level ≥ 2) + (level ≥ 4) + `P.extra`. Pull never moves `e.heavy` or `e.boss` (add `!e.boss` to the existing pull line in `game.js`).
- Wishing Well: 2-piece sparks kept; 4-piece wells pull ×1.5 and last ×1.5.
- Lumi: 5★ trail zones along the fall; 7★ three small single-target comets on foes within 120 px of the landing, each 35% damage; 10★ unchanged.
- Starfall Requiem: `desc` "Supernova beams and wishing stars with their gravity wells, stronger than both."; its comet half retuned in Step 5 only through the fusion's existing ×1.5 or a fused-only comet cooldown, whichever lands within ±15%.

- [ ] **Step 1: Write the failing tests:**
  - `a comet hits only its marked foe` – two foes 25 px apart (the tougher one marked); assert only the marked one lost health from the impact.
  - `the crater pulls nearby normal foes in` – normal foe 50 px from the landing; after 1 s it is closer; a heavy foe and a boss are not moved (Review Focus 4).
  - `the comet prefers the toughest foe in view`.
  - `Wishing Star: overlapping wells merge` – two landings 30 px apart; assert one well with the larger radius.
  - `no screen-wide rain` – evolved for 10 s with 40 foes spread over the screen; assert strikes created ≤ 10 × (1 / 1.2) × count + 2.
- [ ] **Step 2–4:** fail, implement, pass (build17).
- [ ] **Step 5:** Field scenario for `comets`, `fusion_starfall`, Wishing Well tiers, Lumi tiers; tune to ±15%.

### Task 6: Crystal Spikes, Geode Heart, Quinn

**Files:** `js/weapons3.js` (`spikes`), `js/weapons2.js` (remove `genW('spikes', …)`), `js/gearsets.js` (`spikes`), `js/signature.js` (`quinn`). Tests: build17 "spikes"; `tests/expansion2.js` if it asserts spike zones.

**Interfaces:**
- `defW('spikes', …)` keeps name, glyph, colour, `pas: 'foxtail'`. Pillar = zone `{ kind: 'pillar', r: 22 × P.area, life: 1.0, tick: 99, dmg: 10 + 3 × level (rise hit, applied once on creation), onEnd: shatter }`. `shatter(z, n = 5)` fires `n` bullets `{ kind: 'shard', pierce: 99, r: 5, dmg: 6 + 2 × level, life: 180 / 380 }` at speed 380, evenly spread with a random start angle. Pillars per cast 1 + floor(level / 2) + `P.extra`, cooldown 2.0 s, placed under foes via `enemyOrSpot(380)`. Evolved **Diamond Garden**: clusters of three pillars (60 px apart), cooldown 1.2 s; a shard that comes within 22 px of another live pillar ends that pillar early (calls its `onEnd`), once per pillar.
- Geode Heart: 2-piece: pillars placed 40 px ahead of the target along its velocity; 4-piece: shards `pierce += 2` and each splits once into 2 at half damage after 90 px.
- Quinn: 5★ three extra shards on rise; 7★ every 3 s a row of four pillars in front of her (`facing()`); 10★ every 9 s six pillars in a flower that `snag()` foes inside, then shatter together.
- Caps: no new pillar if `zones.length >= 150`; no new shard if `bullets.length >= 600` (Review Focus 5).

- [ ] **Step 1: Write the failing tests:** `a pillar rises, hits once, and shatters into 5 shards after 1 s`; `shards pierce`; `Diamond Garden chains: a shard shatters a neighbouring pillar early`; `Quinn 10★ snags follow the snag rule`; `caps respected with zones at 150`.
- [ ] **Step 2–4:** fail, implement, pass (build17, expansion2).
- [ ] **Step 5:** Field scenario for `spikes`, Geode Heart, Quinn; tune to ±15%.

### Task 7: Thorn Vines, Rosebriar, Ivy, Eternal Night Garden

**Files:** `js/weapons3.js` (`vines`), `js/gearsets.js` (`vines`), `js/signature.js` (`ivy`), `js/weapons2.js` (Night Garden `desc` only if it mentions the circle). Tests: build17 "vines".

**Interfaces:**
- `defW('vines', …)` keeps name, glyph, colour, `pas: 'rose'`, evolved name World-Tree Bloom with new `evoDesc`. Lane = zone `{ kind: 'lane', seg: { a, len: 220 × P.area × (1 + 0.06 × level) }, r: 18 × P.area, life: 3, tick: 0.35, dmg: 4 + 2 × level, snag: true }`, starting 20 px from her toward `aimAt(P.x, P.y, 380)`. Cooldown 2.4 − 0.12 × level s via `cdv`; lanes per cast 1 + floor(level / 3) + `P.extra`. Evolved: 3 lanes (spread ±35°), len ×1.4, r ×1.3; where two live lanes cross (segment intersection), a `bloom` zone (r 40, life = shorter remaining life) heals her 0.35 per tick while ≥ 1 foe is inside. Old briar circle and its `drawBriar` call removed from vines (keep `drawBriar` if other code uses it).
- Rosebriar: 2-piece 4 thorns along the lane on creation; 4-piece lane r ×1.3, life ×1.5.
- Ivy: 5★ a fading lane regrows toward the nearest foe (75% length); 7★ Thorn Lash beams use `snag()` instead of `e.root = 0.6` (beam `root` → `snag`); 10★ snagged foes defeated sprout a 110 px lane.
- Every root these create goes through `snag()`.

- [ ] **Step 1: Write the failing tests:** `a lane damages and snags foes along it`; `a boss on a lane is held at most 0.12 s per snag and never more than 1.5 s at a stretch` (Review Focus 4: step 6 s with a boss standing on a lane; assert the longest continuous `e.root > 0` stretch ≤ 1.5 s); `World-Tree Bloom: crossing lanes make a healing bloom`; `Ivy's Thorn Lash obeys the snag rule`.
- [ ] **Step 2–4:** fail, implement, pass (build17).
- [ ] **Step 5:** Field scenario for `vines`, `fusion_nightgarden`, Rosebriar, Ivy; tune to ±15%.

### Task 8: Text, reference, full regression and previews

**Files:** `js/game.js` (`BUILD = 'Build 17 (Weapon identity pass)'`), `tools/build-reference.js` hand-written rows for the five weapons, `tests/README.md` (add `build17.js` line), `docs/HANDOVER.md` (Build 17 section: what changed, tuning results table vs baseline, shots cleared vs Grinder Galaxy).

- [ ] **Step 1:** Check every changed weapon's `desc`, `up`, `evo`, `evoDesc`, set `two`/`four` text and star-tier text against the spec; bestiary/level-up cards show them.
- [ ] **Step 2:** Run every suite: build17, build16, build15-stages, build15-ui, build15-girls, build15-popping, build14, build13, build12, wishpetals, gear, expansion, expansion2. Expected: all PASS (known flaky: build13 orbit curve, build12 pause row — rerun once).
- [ ] **Step 3:** Final field-scenario table for all changed weapons, sets, stars and fusions vs `tests/weapon-baseline.json`; every row within ±15% or listed for the owner.
- [ ] **Step 4:** Preview screenshots (simulated Pixel 7, mid-fight) of each of the five weapons, base and evolved, into the scratchpad.
- [ ] **Checkpoint – stop and report to the owner:** results, previews, anything outside ±15%. Then ask separately: commit/push, pull request/merge, APK version 10 (copy all game files including `js/weapons3.js` into the app kit's game folder, then the kit's build script with version 10 and "1.8 (Build 17)"), spreadsheet regeneration and Drive upload, publishing.
