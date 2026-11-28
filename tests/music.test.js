const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { launch } = require('./helper');

function loadAudio() {
  const sandbox = { window: {}, Save: { read: () => ({}), update() {} } };
  vm.createContext(sandbox);
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'core', 'audio.js'), 'utf8').replace(/^const /gm, 'var ');
  vm.runInContext(src, sandbox, { filename: 'audio.js' });
  return vm.runInContext('Audio_', sandbox);
}

const A = loadAudio();
const P = (world, enemies, extra) => JSON.parse(JSON.stringify(A.musicParams(Object.assign({ world, enemies }, extra))));
const BASE = { jungle: 148, beach: 132, city: 156, cave: 120, tower: 140 };

test('muzyka: bez wrogów tempo jest bazowe i bez dodatkowych warstw', () => {
  for (const [w, bpm] of Object.entries(BASE)) {
    const p = P(w, []);
    assert.equal(p.bpm, bpm, w);
    assert.equal(p.k, 0);
    assert.equal(p.density, 0);
    assert.deepEqual(p.motifs, []);
    assert.equal(p.battle, false);
  }
  assert.equal(P('nieznany', []).bpm, 148, 'nieznany świat gra jak dżungla');
});

test('muzyka: tempo i gęstość rosną płynnie z bliskością wroga, w granicach ±25%', () => {
  const table = [[400, 0, 0], [200, 0, 0], [170, 1, 0.25], [140, 2, 0.5], [110, 2, 0.75], [80, 3, 1], [10, 3, 1]];
  for (const [d, density, k] of table) {
    const p = P('jungle', [{ type: 'frog', d }]);
    assert.ok(Math.abs(p.k - k) < 1e-9, 'k przy d=' + d + ': ' + p.k);
    assert.equal(p.density, density, 'gęstość przy d=' + d);
    assert.ok(Math.abs(p.bpm - 148 * (1 + 0.25 * k)) < 1e-9, 'tempo przy d=' + d);
  }
  let prev = 0;
  for (let d = 220; d >= 60; d -= 5) {
    const p = P('beach', [{ type: 'jrt', d }]);
    assert.ok(p.bpm >= prev, 'tempo nie maleje przy zbliżaniu (d=' + d + ')');
    prev = p.bpm;
  }
  assert.equal(P('jungle', [{ type: 'frog', d: 500 }]).density, 0, 'daleko spokojnie');
  assert.equal(P('jungle', [{ type: 'frog', d: 70 }]).density, 3, 'blisko najgęściej');
  assert.equal(P('jungle', [{ type: 'frog', d: 70 }]).bpm, 148 * 1.25);
  assert.equal(P('jungle', [{ type: 'frog', d: 150 }, { type: 'jrt', d: 60 }]).density, 3, 'liczy się najbliższy');
});

test('muzyka: boss i mini boss dają stałe bojowe tempo niezależnie od odległości', () => {
  for (const extra of [{ boss: true }, { mini: true }]) {
    const a = P('tower', [], extra), b = P('tower', [{ type: 'jrt', d: 30 }], extra), c = P('tower', [{ type: 'frog', d: 190 }], extra);
    assert.equal(a.bpm, b.bpm);
    assert.equal(a.bpm, c.bpm);
    assert.ok(a.battle && a.bpm > 140 && a.bpm <= 140 * 1.25);
    assert.ok(a.density >= 2);
  }
});

test('muzyka: motywy zwierzaków zależą od typu i odległości', () => {
  assert.deepEqual(P('jungle', [{ type: 'dachshund', d: 100 }]).motifs, ['dachshund']);
  assert.deepEqual(P('jungle', [{ type: 'dachshund', d: 190 }]).motifs, [], 'za daleko na motyw');
  assert.deepEqual(P('jungle', [{ type: 'frog', d: 100 }, { type: 'frog', d: 120 }]).motifs, ['frog'], 'ten sam typ raz');
  assert.deepEqual(P('jungle', [{ type: 'jrt', d: 140 }, { type: 'parrot', d: 90 }]).motifs, ['parrot', 'jrt'], 'bliższy pierwszy');
  assert.equal(P('jungle', [{ type: 'ktos', d: 50 }, { type: 'frog', d: 60 }, { type: 'jrt', d: 70 }, { type: 'parrot', d: 80 }]).motifs.length, 2, 'najwyżej dwa naraz');
  const notes = t => Object.keys(Array.from({ length: 16 }, (_, i) => i).reduce((o, i) => (A.motifNote(t, i) ? (o[i] = A.motifNote(t, i), o) : o), {}));
  const len = t => Math.max(...notes(t).map(i => A.motifNote(t, +i)[1]));
  assert.ok(len('dachshund') > 4 && notes('dachshund').length <= 3, 'jamnik: długie, rzadkie nuty');
  assert.ok(len('frog') < 1 && A.motifNote('frog', 14)[0] > A.motifNote('frog', 2)[0], 'żaba: staccato w górę');
  assert.ok(A.motifNote('parrot', 2)[0] >= 36, 'papuga: wysoko');
  assert.ok(notes('jrt').length >= 8 && new Set(notes('jrt').map(i => A.motifNote('jrt', +i)[0])).size === 1, 'jrt: szybkie powtórki jednej nuty');
  const hh = notes('hedgehog').map(Number), gaps = hh.slice(1).map((v, i) => v - hh[i]);
  assert.ok(new Set(gaps).size >= 3, 'jeż: nieregularny rytm');
});

test('muzyka: światy mają różne tempo, a wygładzanie jest powolne i ograniczone', () => {
  assert.equal(new Set(Object.values(BASE)).size, 5);
  assert.equal(A.ease(0, 1), 0.02);
  assert.equal(A.ease(1, 0), 0.99);
  assert.equal(A.ease(0.995, 1), 1);
});

test('muzyka: poziom z wrogami, bossem i mini bossem gra bez błędów konsoli', async t => {
  const g = await launch();
  t.after(() => g.close());
  const run = (id, boss) => g.page.evaluate(({ id }) => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === id), false);
    Audio_.music(true);
    const out = [];
    for (let i = 0; i < 6; i++) { Engine.step(30); out.push(Game.musicInput()); }
    return { world: Game.level.tileset, inputs: out, scene: { k: Audio_.scene.k, world: Audio_.scene.world } };
  }, { id, boss });

  const jungle = await run('jungle-1');
  assert.equal(jungle.world, 'jungle');
  assert.ok(jungle.inputs[0].enemies.length > 0, 'poziom ma wrogów');
  assert.ok(jungle.inputs[0].enemies.every(e => typeof e.type === 'string' && e.d >= 0));
  assert.equal(jungle.inputs[0].boss, false);
  assert.equal(jungle.scene.world, 'jungle');
  await g.shot('muzyka-poziom1');

  const mini = await g.page.evaluate(() => {
    const m = Game.miniboss;
    if (!m) return null;
    Game.players.forEach(p => { p.x = m.lo + 30; p.y = m.gy - 20; p.vx = 0; p.vy = 0; p.invuln = 1e9; });
    Engine.step(70);
    return Game.musicInput();
  });
  if (mini) assert.equal(mini.mini, true, 'walka z mini bossem');

  const boss = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.boss), false);
    Engine.step(120);
    return { input: Game.musicInput(), world: Audio_.scene.world, params: Audio_.musicParams(Game.musicInput()) };
  });
  assert.equal(boss.input.boss, true);
  assert.equal(boss.world, 'tower');
  assert.equal(boss.params.battle, true);

  const muted = await g.page.evaluate(() => {
    Audio_.toggleMute();
    const k = Audio_.scene.k, w = Audio_.scene.world;
    Audio_.adapt({ world: 'cave', enemies: [{ type: 'jrt', d: 10 }] });
    const same = Audio_.scene.k === k && Audio_.scene.world === w;
    Audio_.toggleMute();
    return same;
  });
  assert.equal(muted, true, 'przy wyciszeniu adaptacja nic nie robi');
  assert.deepEqual(g.errors, []);
});
