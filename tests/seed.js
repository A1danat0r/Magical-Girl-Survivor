// Build 15 test helper: a brand-new save now opens the first wish with no girl and no gear. Older suites that
// expect the Build 14 start (Stella alone, ready to play) seed a save that is past the first wish instead.
// seedPastFirstWish(pg, url, extra): clears storage, stores a Build 14-shaped new-player save (plus extra fields),
// and reloads the page with it.
const B14_SAVE = { v: 2, stardust: 0, petals: 20, flowers: {}, talents: {}, girls: { stella: { stars: 1, shards: 0 } }, maxNight: 1, frontier: 0, stars: {},
  records: { bestNight: 1, bestStage: 0, fastest: {}, mostKills: 0, runs: 0, clears: 0 }, book: { evo: {}, fusion: {} },
  gear: { inv: [], eq: {}, next: 1 }, daily: null, seen: {}, twistSeed: 12345, pity: { char: 0, charEpic: 0, gear: 0, gearEpic: 0 }, focus: null, lastPull: null, origin: 'new' };
// The Build 13/14 starter kit (four common Shooting Star pieces, worn), for saves that already had it.
const STARTER_KIT = { inv: [{ id: 1, slot: 'wand', rar: 0, lvl: 1, set: 'arrows' }, { id: 2, slot: 'outfit', rar: 0, lvl: 1, set: 'arrows' },
  { id: 3, slot: 'ribbon', rar: 0, lvl: 1, set: 'arrows' }, { id: 4, slot: 'brooch', rar: 0, lvl: 1, set: 'arrows' }], eq: { wand: 1, outfit: 2, ribbon: 3, brooch: 4 }, next: 5, starter: 1 };
async function seedPastFirstWish(pg, url, extra = {}) {
  await pg.goto(url); await pg.waitForTimeout(200);
  await pg.evaluate(s => { localStorage.clear(); localStorage.setItem('mgs-save-v1', JSON.stringify(s)); }, Object.assign(JSON.parse(JSON.stringify(B14_SAVE)), extra));
  await pg.goto(url); await pg.waitForTimeout(400);
}
module.exports = { seedPastFirstWish, B14_SAVE, STARTER_KIT };
