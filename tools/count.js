// Zlicza wrogów i obiekty na poziomach z uruchomionej gry (jedna linia na poziom).
// node tools/count.js [id lub numer poziomu]
const { args, launch } = require('./lib');

(async () => {
  const { rest } = args();
  const g = await launch();
  const lines = await g.page.evaluate(only => LEVELS.map((l, i) => {
    if (only && only !== l.id && only !== String(i + 1)) return null;
    Game.start(i, false);
    const tally = list => { const c = {}; for (const x of list) { const k = x.type || x.kind || '?'; c[k] = (c[k] || 0) + 1; } return c; };
    return (i + 1) + ' ' + l.id + ' bg=' + (l.bg || '-') + ' wrogowie ' + JSON.stringify(tally(Game.enemies)) + ' obiekty ' + JSON.stringify(tally(Game.level.things));
  }).filter(Boolean), rest[0] || '');
  console.log(lines.join('\n'));
  await g.close();
})();
