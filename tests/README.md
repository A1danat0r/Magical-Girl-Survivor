# Automated checks (headless Chromium, simulated Pixel 7)

These drive the game through Playwright. Point `PLAYWRIGHT` at an existing Playwright install (for example `PLAYWRIGHT=/path/to/node_modules/playwright`), or install it with `npm i playwright`.
Chromium needs libnspr4, libnss3 and libasound, which are not installed system-wide. Fetch them locally without sudo:

    mkdir -p /tmp/sglibs && cd /tmp/sglibs && apt-get download libnspr4 libnss3 libasound2t64
    for d in *.deb; do dpkg -x "$d" root; done
    PLAYWRIGHT=/path/to/node_modules/playwright LD_LIBRARY_PATH=/tmp/sglibs/root/usr/lib/x86_64-linux-gnu node playthrough.js

- `playthrough.js` — two full 12-minute runs (Stella, Momo) with auto-picked cards; prints state every 30 s; must end "The grove is saved!" with no errors.
- `judder.js` — scroll-speed steadiness under uneven frame times, and how often the screen shakes with evolved weapons.
- `flicker.js` — screen-shake share and forest-floor popping between frames.
- `ground.js` — cached floor vs direct drawing, floor cost per frame, touch-drag run, pause-menu frame stats.
- `repaint.js` — the cached floor stays identical when it is repainted.
- `scaling.js` — static scenery stays pixel-stable on the real-resolution screen while scrolling.
- `jitter.js` — crowded enemies don't shudder; eyes don't flip every frame.
- `buffered.js` — buffered drawing gives the same picture as direct drawing.
- `firefox_ua.js` — with a Firefox user agent, buffered drawing switches on by itself.

- `wishpetals.js` — Build 11: petals, both Wish Pods, odds and pity, stars and signature upgrades, the summon animation, save upgrade.
- `build12.js` — Build 12: the chest + level-up freeze (and other simultaneous events), solid scenery, the six-charm cap, the weapon damage breakdown, the health bar on top, damage numbers and enemy health bars, the chest animation, all 31 weapon gear sets (28 before Build 18), the new ranged foes and the Moonlit Shrine spawn distance.
- `build14.js` — Build 14: evolved orbital shot clearing (cooldown, mines and big orbs immune), the speed button beside pause, charm slot boxes, the new menus (Girls screen, stage start bar, gear grid with filters, 31 set icons, aligned Wish Pods, pickers, best-first results).
- `build13.js` — Build 13: boss pools (5 minibosses and 5 main bosses per stage) and their patterns, 2x speed, level-up weapon and charm slots with evolution icons, missions and the Starlight Pass, the bestiary, developer options.
- `build15-stages.js` — Build 15: ten stages (the Moonlit Shrine last and unchanged), a 10-minute run on each new stage, all 50 new pool bosses, measured pool balance, the enemy-shot ramp from Stage 4 to 10 (printed as INFO), the five new terrain rules, the bestiary and stage list, and the Build 14 save migration (Shrine stage index 4 → 9). Takes about 40 minutes.
- `build15-girls.js` — Build 15: 31 girls covering all 31 base weapons (28 before Build 18), each new girl's bonus measured against Stella, her three signature tiers, reveal poses and portraits.
- `build15-ui.js` — Build 15: the first wish (one full girl guaranteed, rerolls, the lock, nothing saved before Keep, no pity or mission progress), no starting gear, the title bar with the back button staying on screen on every menu screen, folds and tabs.
- `build15-popping.js` — Build 15: the stage difficulty curve (Stage 10 = the old Stage 5), Streamer and Buzzsaw gear popping shots before evolution, Soda Pop bubbles soaking shots, mines and big orbs immune, and how much a Shrine-style lantern swarm is thinned (printed as INFO).
- `build16.js` — Build 16: eight gear slots, gear per girl (one girl per piece) and the save upgrade, the new stats and specials, set combinations, the eight-slot gear screen, late-run laser foes (one per stage, each with its own drawing, from 6:00 only), boss lasers, and laser warnings drawn above weapon effects.
- `build17.js` — Build 17: the weapon identity pass. Cog Saw hunting and leg limits, Star Bell rhythm and facing, comet strikes and gravity wells, Crystal Spikes pillars and shards, Thorn Vines lanes and snag limits, matching sets, star upgrades and fusions, plus the shot-clearing and effect-count caps.
- `build19.js` — Build 19: the Nightshade Curse (spawns, alive cap and swarm rings at each level, foe health, damage and movement speed, Stardust and run petals, garden controls, stage note) and limit breaks (cards, one of seven stats a level, kept to that weapon, fusions, chests, the snack fallback), plus the pre-drawn gem stamps.
- `cooler.js` — Build 20: frame pacing at 60, 90, 120 and 144 Hz, the still scene behind pause, level-up cards and results, "Cooler" effects, the pre-drawn foe trial against the live art, and the developer crowd test.
- `build18.js` — Build 18: weapon variety and status effects. A source scan that only Noelle's kit slows and only Ivy's snags, the 16 status rules (owners, refusals, stacking, boss and elite limits, immunity), every girl at 10 stars with her 4-piece set applying only her own status, one check per reworked weapon, the Build 17 fixes (field scenario), and the three new girls (roster, weapons, full kit, reveal poses).
- `seed.js` — helper: older suites seed a save that is past the first wish, since a fresh save now opens it.

Simulated-phone results are not real-device verification.
