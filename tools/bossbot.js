// Symuluje walki z bossami i wypisuje jedną linię na bossa (wygrane, średni czas, średnie straty tortu).
// node tools/bossbot.js <id> [<id> ...|all] [--runs=30] [--bot=none|sensible] [--limit=7200] [--seed=1]
//   <id>: nazwa (jamnik, papuga, krab, rekin, klaun, zabi, goryl, nietoperz, cukiernik, kocur, boss) albo id poziomu (np. city-2)
//   none: gracz stoi i rzuca bananami bez uników; sensible: unika zagrożeń, w oknie trafienia podchodzi i rzuca
//   --limit: najwięcej klatek na bieg (7200 = 120 s gry); bez --bot liczone są oba boty
const { args, open } = require('./lib');
const { BOSSES, resolve, fightInPage } = require('./bossbot_lib');

(async () => {
  const { opt, rest } = args();
  const wanted = rest.includes('all') ? BOSSES.map(b => b[0]) : rest;
  const picks = wanted.map(a => ({ arg: a, hit: resolve(a) }));
  const bad = picks.filter(p => !p.hit);
  if (!picks.length || bad.length) {
    if (bad.length) console.log('Nieznany boss: ' + bad.map(p => p.arg).join(', '));
    console.log('Użycie: node tools/bossbot.js <id|all> [--runs=30] [--bot=none|sensible] [--limit=7200] [--seed=1]');
    console.log('Bossowie: ' + BOSSES.map(b => b[0] + ' (' + b[1] + ')').join(', '));
    process.exit(1);
  }
  const runs = Number(opt.runs || 30), limit = Number(opt.limit || 7200), seed0 = Number(opt.seed || 1);
  const bots = opt.bot === 'none' || opt.bot === 'sensible' ? [opt.bot] : ['none', 'sensible'];
  const g = await open(picks[0].hit.level);
  let engineErrors = 0;
  for (const { hit } of picks) {
    const parts = [];
    for (const bot of bots) {
      const r = await g.page.evaluate(fightInPage, { level: hit.level, name: hit.name, runs, bot, seed0, limit });
      engineErrors += r.engineErrors;
      const wins = r.results.filter(x => x.res === 'win');
      const avg = (list, f) => list.length ? list.reduce((n, x) => n + f(x), 0) / list.length : 0;
      let s = bot + ': wygrane ' + wins.length + '/' + runs;
      if (wins.length) s += ', śr. czas ' + Math.round(avg(wins, x => x.frames) / 60) + ' s';
      s += ', śr. strat ' + avg(r.results, x => x.lost).toFixed(1);
      const timeouts = r.results.filter(x => x.res === 'limit').length;
      if (timeouts) s += ', limit czasu ' + timeouts;
      parts.push(s);
    }
    console.log(hit.name.padEnd(10) + ' ' + parts.join(' | '));
  }
  if (g.errors.length || engineErrors) console.log('BŁĘDY W KONSOLI: ' + (engineErrors ? 'błędy pętli gry ' + engineErrors + '; ' : '') + g.errors.slice(0, 5).join(' | '));
  await g.close();
})();
