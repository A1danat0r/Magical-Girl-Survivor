# Build 18: audit of slow and root uses (before any edits)

Taken on branch build18 at 83eb735 (Build 17). A plain grep for `slow|root` in js/ gives 93 matches, but many are not foe slows
(bestiary and stage text about "slow pearls", `root` as a DOM element in hub.js, the fps meter, the Cog Saw's `'slow'` flight
state, the Rose Locket's "slow healing", laser foes' own `rooted` flag). The table below lists the uses that slow, hold or freeze
foes, which is what the spec covers.

## The 17 slows the spec removes (doc: "Where the 17 slows go")

1. weapons.js:107 Curse Grimoire circles `slow: true` -> circles apply Hex
2. weapons2.js:94 Cotton Cloud `B.slow` and `E.slow` (evolution) -> clouds build Sleep only
3. weapons2.js:100 Pocket Watch `B.slow` aura (and `E.root`) -> rewind (rework 8)
4. girls2.js:113 Nimbus bonus `e.spd *= P.g2slow` -> Sleep lasts 20% longer near her
5. signature.js:127 Coco 5★ Sugar Trail zones `slow: true` -> Toffee Snap
6. signature.js:218 Mimi 7★ Lovestruck `e.slow` -> Fan Chant (+4% damage per fan)
7. signature.js:239 Marina 7★ Undertow ring `slow: true` -> tide pushes back and Soaks
8. signature.js:275 Noelle 10★ Midnight Carol `e.slow = 2.5` -> kept as 3 Chill stacks
9. signature.js:351 Pippa 5★ Sticky Gum `e.slow` -> Combo Meter
10. signature.js:384 Sunny 7★ Scoop Toss puddle `slow: true` -> Slippery puddle
11. signature.js:416 Kiki 7★ Steeping Puddle `slow: true` -> Scalds
12. signature.js:442 Shiori 5★ Sealing Ink `e.slow` -> Calligraphy
13. gearsets.js:69 Soda Pop 4-piece fizzy puddle `slow: true` -> Soaks
14. gearsets.js:91 Resonance 4-piece rings `r.slow` -> waves reach 30% further
15. gearsets.js:111 Hundreds and Thousands 2-piece `e.slow = 1.2` -> trail lasts 1 s longer
16. gearsets.js:120 Pressure Valve 2-piece mist and rings `slow` -> mist Scalds
17. Star Bell wave (weapons3.js:92; no slow in Build 17 code) -> gains 1 Chill stack (Grand Carillon 2)

## Other holds and freezes moved to their owners (doc: "Other freezes and holds")

- gearsets.js:84 + game.js:363 Refraction 4-piece `bm.root` -> focus ramps 30% faster
- gearsets.js:115 Stopped Clock 2-piece `e.root = 1` -> rewound foes Stopped 0.5 s
- gearsets.js:172 + game.js:81 `P.vulnSlow` (Stopped Clock 4-piece) -> rewound or Stopped foes take +20%
- gearsets.js:132 Binding Seal 2-piece root circle -> circle Seals
- signature.js:93 Momo 10★ Superstar Slam `e.root = 0.8` -> Stun (her own status)
- signature.js:151 Ada 10★ Stopped Moment `e.root = 1.6` -> Stopped (her own status)
- signature.js:242 Marina 10★ `e.root = 1.5` -> Soaking pearl that knocks foes back
- signature.js:325 Wren 10★ Resonant Hush `e.root = 1.2` -> rings every chime at once for triple damage
- weapons3.js spikePillar `snag: true` from Quinn 10★ Diamond Bloom -> pillars wall foes out, then shatter
- signature.js:366 Nimbus 5★ Sleepy Puffs clouds `slow: true` -> Sleep clouds (not in the doc's list of 17, but the doc's
  "clouds build Sleep only" and "only Noelle slows" cover it)
- signature.js:368-369 Nimbus 7★ Dreamy Drizzle `e.root` -> Pillow Fight
- signature.js:372 Nimbus 10★ `e.root = 2` -> Sleep (her own status)

## Kept

- Snag (Ivy): game.js:373-376 `snag()`, weapons3.js lanes `snag: true`, signature.js:40 Ivy 7★ check on `e.root > 0`
- Laser foes' `e.rooted` (lasers.js:110-115): enemy behaviour, not a status
- weapons.js:79 and :87: Build 16 Thorn Vines, already superseded by weapons3.js (dead code, left alone)

## Engine plumbing (rewired to the status system)

game.js:178 (spawn fields), :253-254 (speed and timers), :363 (beam root), :397 (zone slow/root), :417 (ring slow);
weapons2.js:24 and :54 (genW aura and zone flags).
