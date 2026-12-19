// Runs the Build 17 field scenario (tools/reference-sims.js field) for every weapon the Build 17 identity pass and
// the Build 18 reworks change, and writes the table as JSON. Usage: PLAYWRIGHT=<playwright> node tools/run-field.js out.json [seconds]
// With a third argument "compare=<baseline.json>" it also prints each row's change against that baseline.
const path = require('path'), fs = require('fs');
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const SIMS = require('./reference-sims');
(async () => {
  const out = path.resolve(process.argv[2] || 'field.json'), secs = +(process.argv[3] || 60), cmp = (process.argv.find(a => a.startsWith('compare=')) || '').slice(8);
  const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5);
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + path.join(__dirname, '..', 'index.html')); await pg.waitForTimeout(400);
  let rows = await SIMS.fieldTable(pg, secs, only ? only.split(',') : null);
  await b.close();
  fs.writeFileSync(out, JSON.stringify(rows, null, 1));
  const key = r => [r.id, r.lvl, r.evo, r.set, r.girl, r.sig].join('|');
  const base = cmp ? new Map(JSON.parse(fs.readFileSync(cmp, 'utf8')).map(r => [key(r), r])) : null;
  for (const r of rows) { const o = base && base.get(key(r)); const d = o && o.dps ? Math.round((r.dps / o.dps - 1) * 100) : null;
    console.log([r.id, 'L' + r.lvl + (r.evo ? 'E' : ''), r.set ? 'set' + r.set : '', r.girl ? r.girl + '*' + r.sig : '', 'dps ' + r.dps, 'cleared ' + r.cleared, d === null ? '' : (d >= 0 ? '+' : '') + d + '%' + (Math.abs(d) > 15 ? ' OUT' : '')].filter(Boolean).join('  ')); }
  if (errs.length) { console.log('PAGE ERRORS: ' + errs.slice(0, 5).join(' | ')); process.exitCode = 1; }
})();
