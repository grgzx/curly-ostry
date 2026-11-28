const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
function walk(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(dir + '/' + e.name) : (e.name.endsWith('.js') ? [dir + '/' + e.name] : []));
}
const files = vm.runInNewContext(read('js/files.js') + ';GAME_FILES');

test('lista plików: każdy plik z js/ jest na liście i odwrotnie', () => {
  const onDisk = walk('js').filter(f => f !== 'js/files.js').sort();
  assert.deepEqual([...files].sort(), onDisk);
});

test('index.html i sw.js biorą listę plików z js/files.js', () => {
  assert.match(read('index.html'), /js\/files\.js/);
  assert.match(read('sw.js'), /importScripts\('js\/files\.js'\)/);
});

test('globalne nazwy najwyższego poziomu nie powtarzają się między plikami', () => {
  const seen = new Map();
  const re = /^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm;
  for (const f of files) {
    for (const m of read(f).matchAll(re)) {
      assert.ok(!seen.has(m[1]), `${m[1]} jest w ${seen.get(m[1])} i w ${f}`);
      seen.set(m[1], f);
    }
  }
});

test('poziomy: każdy ma id z LEVEL_ORDER, boss jest ostatni', () => {
  const sandbox = { document: {}, window: {}, localStorage: {}, location: { pathname: '/' } };
  vm.createContext(sandbox);
  for (const f of files.filter(f => f.startsWith('js/levels/'))) {
    vm.runInContext(read(f).replace(/^(const|let) /gm, 'var '), sandbox, { filename: f });
  }
  vm.runInContext('finalizeLevels()', sandbox);
  const ids = vm.runInContext('LEVELS.map(l => l.id)', sandbox);
  const order = vm.runInContext('LEVEL_ORDER.filter(id => LEVEL_DEFS[id])', sandbox);
  assert.deepEqual(ids, order);
  assert.equal(ids[ids.length - 1], 'boss');
  assert.equal(new Set(ids).size, ids.length);
});

test('zapis: stare klucze l0, l1, l2 trafiają do poziomów po id', () => {
  const store = {};
  const sandbox = { document: { cookie: '' }, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => delete store[k] }, location: { pathname: '/' } };
  vm.createContext(sandbox);
  vm.runInContext(read('js/core/save.js').replace(/^const /gm, 'var '), sandbox);
  store['curly-ostry-save'] = JSON.stringify({ maxHp: 4, l0: { done: true, gifts: 3 }, l2: { done: true, gifts: 1 } });
  const s = JSON.parse(JSON.stringify(vm.runInContext('Save.read()', sandbox)));
  assert.equal(s.v, 2);
  assert.deepEqual(s.lv, { 'jungle-1': { done: true, gifts: 3 }, boss: { done: true, gifts: 1 } });
  assert.equal(s.l0, undefined);
  assert.equal(s.maxHp, 4);
});

test('nazwy plików poziomów: level_<numer>_<tło>.js zgadza się z kolejnością i tłem', () => {
  const sandbox = { document: {}, window: {}, localStorage: {}, location: { pathname: '/' } };
  vm.createContext(sandbox);
  const lv = files.filter(f => /^js\/levels\/level_\d+_/.test(f));
  vm.runInContext(read('js/levels/level.js').replace(/^(const|let) /gm, 'var '), sandbox, { filename: 'level.js' });
  for (const f of lv) {
    const before = new Set(vm.runInContext('Object.keys(LEVEL_DEFS)', sandbox));
    vm.runInContext(read(f).replace(/^(const|let) /gm, 'var '), sandbox, { filename: f });
    const added = vm.runInContext('Object.keys(LEVEL_DEFS)', sandbox).filter(id => !before.has(id));
    assert.equal(added.length, 1, f + ' ma definiować dokładnie jeden poziom');
    const m = /level_(\d+)_([a-z]+)\.js$/.exec(f);
    const order = vm.runInContext('LEVEL_ORDER', sandbox);
    const def = vm.runInContext(`LEVEL_DEFS['${added[0]}']`, sandbox);
    assert.equal(Number(m[1]), order.indexOf(added[0]) + 1, f + ': numer w nazwie to pozycja w LEVEL_ORDER');
    assert.equal(m[2], def.bg || def.tileset, f + ': tło w nazwie pliku');
  }
  const ordered = Array.from(lv, f => Number(/level_(\d+)_/.exec(f)[1]));
  assert.deepEqual(ordered, Array.from(ordered).sort((a, b) => a - b), 'pliki poziomów w files.js idą rosnąco');
});

test('Level kopiuje nieznane pola z definicji, ale nie build, things ani grid', () => {
  const sandbox = { document: {}, window: {}, localStorage: {}, location: { pathname: '/' }, TS: 16 };
  vm.createContext(sandbox);
  vm.runInContext(read('js/levels/level.js').replace(/^(const|let) /gm, 'var '), sandbox, { filename: 'level.js' });
  const r = vm.runInContext(`(() => {
    const L = new Level({ id: 'x', name: 'X', tileset: 'jungle', w: 4, pulse: 7, nowePole: { a: 1 }, things: ['nie'], grid: ['nie'], build(l) { l.add('gift', 1, 1); } });
    return { pulse: L.pulse, nowePole: L.nowePole.a, things: L.things.length, grid: L.grid.length, build: typeof L.build, h: L.h, bg: L.bg, boss: L.boss };
  })()`, sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(r)), { pulse: 7, nowePole: 1, things: 1, grid: 14, build: 'undefined', h: 14, bg: 'jungle', boss: false });
});

test('ENEMY_DEFS nie ma martwego pola stomp (wrogów pokonuje tylko banan)', () => {
  const src = read('js/actors/enemies.js');
  assert.ok(!/\bstomp\s*:/.test(src), 'pole stomp w ENEMY_DEFS');
  const sandbox = { TS: 16, MAXFALL: 8, GRAV: 0.3 };
  const defs = vm.runInNewContext(src.slice(src.indexOf('const ENEMY_DEFS'), src.indexOf('function walkBody')) + ';ENEMY_DEFS', sandbox);
  for (const [k, d] of Object.entries(defs)) assert.ok(!('stomp' in d), k);
  assert.ok(Object.keys(defs).length >= 5);
});
