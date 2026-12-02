// Uruchamia poziom i wykonuje kod JS w grze, wypisuje wynik jako JSON (zamiast czytania zrzutów).
// node tools/eval.js <poziom: id lub numer> "<kod z return>" [--two] [--seed=23] [--step=N]
// Przykład: node tools/eval.js cave-2 "return Game.players.map(p => [p.x, p.y, p.hp])" --step=60
const { args, open } = require('./lib');

(async () => {
  const { opt, rest } = args();
  if (rest.length < 2) { console.log('Użycie: node tools/eval.js <poziom> "<kod z return>" [--two] [--seed=N] [--step=N]'); process.exit(1); }
  const g = await open(rest[0], { two: !!opt.two, seed: Number(opt.seed || 23) });
  const out = await g.page.evaluate(([code, step]) => {
    if (step) Engine.step(step);
    return new Function(code)();
  }, [rest[1], Number(opt.step || 0)]);
  console.log(JSON.stringify(out));
  if (g.errors.length) console.log('BŁĘDY W KONSOLI: ' + g.errors.join(' | '));
  await g.close();
})();
