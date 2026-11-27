const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const files = vm.runInNewContext(read('js/files.js') + ';GAME_FILES');

test('lista plików: każdy plik z js/ jest na liście i odwrotnie', () => {
  const onDisk = fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js') && f !== 'files.js').map(f => 'js/' + f).sort();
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
  for (const f of ['js/level.js', 'js/levels_a.js', 'js/levels_b.js', 'js/levels_boss.js']) {
    if (fs.existsSync(path.join(root, f))) vm.runInContext(read(f).replace(/^(const|let) /gm, 'var '), sandbox, { filename: f });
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
  vm.runInContext(read('js/save.js').replace(/^const /gm, 'var '), sandbox);
  store['curly-ostry-save'] = JSON.stringify({ maxHp: 4, l0: { done: true, gifts: 3 }, l2: { done: true, gifts: 1 } });
  const s = JSON.parse(JSON.stringify(vm.runInContext('Save.read()', sandbox)));
  assert.equal(s.v, 2);
  assert.deepEqual(s.lv, { 'jungle-1': { done: true, gifts: 3 }, boss: { done: true, gifts: 1 } });
  assert.equal(s.l0, undefined);
  assert.equal(s.maxHp, 4);
});
