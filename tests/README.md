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

Simulated-phone results are not real-device verification.
