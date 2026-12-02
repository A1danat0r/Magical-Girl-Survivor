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
- `build12.js` — Build 12: the chest + level-up freeze (and other simultaneous events), solid scenery, the six-charm cap, the weapon damage breakdown, the health bar on top, damage numbers and enemy health bars, the chest animation, all 28 weapon gear sets, the new ranged foes and the Moonlit Shrine spawn distance.
- `build14.js` — Build 14: evolved orbital shot clearing (cooldown, mines and big orbs immune), the speed button beside pause, charm slot boxes, the new menus (Girls screen, stage start bar, gear grid with filters, 28 set icons, aligned Wish Pods, pickers, best-first results).
- `build13.js` — Build 13: boss pools (5 minibosses and 5 main bosses per stage) and their patterns, 2x speed, level-up weapon and charm slots with evolution icons, missions and the Starlight Pass, the bestiary, developer options.

Simulated-phone results are not real-device verification.
