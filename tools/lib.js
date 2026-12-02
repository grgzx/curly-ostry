const { launch, OUT } = require('../tests/helper');
const path = require('path');

function args(argv = process.argv.slice(2)) {
  const opt = {}, rest = [];
  for (const a of argv) {
    const m = /^--([\w-]+)(?:=(.*))?$/.exec(a);
    if (m) opt[m[1]] = m[2] === undefined ? true : m[2]; else rest.push(a);
  }
  return { opt, rest };
}

async function open(level, { two = false, seed = 23, quiet = true } = {}) {
  const g = await launch();
  await g.page.evaluate(([level, two, seed, quiet]) => {
    if (quiet) { Audio_.music = () => {}; Audio_.play = () => {}; }
    Engine.seed(seed);
    const i = /^\d+$/.test(level) ? Number(level) - 1 : LEVELS.findIndex(l => l.id === level);
    if (i < 0) throw new Error('Nieznany poziom: ' + level + ' (id: ' + LEVELS.map(l => l.id).join(', ') + ')');
    Game.start(i, two);
  }, [level, two, seed, quiet]);
  return g;
}

module.exports = { launch, OUT, args, open, path };
