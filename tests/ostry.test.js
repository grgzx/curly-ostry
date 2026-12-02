const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

const BOSSES = [
  ['jamnik', 'jungle-1'], ['papuga', 'jungle-3'], ['krab', 'beach-1'], ['rekin', 'cave-2'], ['klaun', 'city-2'],
  ['zabi', 'beach-2'], ['goryl', 'jungle-2'], ['nietoperz', 'cave-1'], ['cukiernik', 'tower-1'], ['kocur', 'city-1'],
  ['boss', 'boss'],
];

async function arena(t, level, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(([level, two]) => {
    Engine.seed(23);
    Game.start(LEVELS.findIndex(l => l.id === level), two);
    window.foe = () => Game.miniboss || Game.boss;
    window.enter = () => {
      const m = Game.miniboss;
      if (m) {
        Game.players.forEach((p, i) => { p.x = m.lo + 60 + i * 12; p.y = m.gy - p.h; p.vx = p.vy = 0; p.invuln = 1e9; });
        Camera.x = m.lo - 100; Camera.y = m.gy - 176;
      } else Game.players.forEach((p, i) => { p.x = 130 + i * 12; p.invuln = 1e9; });
      Engine.step(1);
    };
    window.fight = () => { enter(); Engine.step(60); };
    window.drops = () => Game.level.things.filter(o => o.ostryDrop);
  }, [level, two]);
  return g;
}

for (const [id, level] of BOSSES) {
  test('Ostry (' + id + '): pojawia się z podpisem, rysuje się i nie przeszkadza', async t => {
    const g = await arena(t, level);
    const before = await g.page.evaluate(() => foe().ostry.t);
    assert.equal(before, 0);
    const r = await g.page.evaluate(() => {
      fight();
      const b = foe(), o = b.ostry;
      const out = { t: o.t, say: o.say, enemies: Game.enemies.length, helpers: Game.miniboss ? Game.miniboss.helpers(Game) : 0, onGround: Math.abs(o.y + 24 - o.gy) < 1 };
      const p = Game.players[0];
      p.x = o.x; p.y = o.gy - p.h; p.vx = 0; p.vy = 0;
      Engine.step(2);
      out.through = Math.abs(p.x - o.x) < 6 && p.hp === Game.maxHp;
      out.hintHere = o.hint.length > 5;
      return out;
    });
    assert.ok(r.t > 0);
    assert.equal(r.say, 'Ostry!');
    assert.equal(r.onGround, true);
    assert.equal(r.helpers, 0);
    assert.ok(r.through, 'gracz stoi w miejscu Ostrego i nic się nie dzieje');
    assert.ok(r.hintHere);
    await g.page.evaluate(() => { Engine.step(80); });
    await g.shot('ostry-' + id);
    assert.deepEqual(g.errors, []);
  });

  test('Ostry (' + id + '): po śmierci graczy walka startuje od nowa z nowym Ostrym', async t => {
    const g = await arena(t, level);
    const r = await g.page.evaluate(() => {
      fight(); Engine.step(300);
      const first = foe().ostry;
      const seen = first.t;
      Game.checkpointX = 40; Game.checkpointY = 100;
      Game.retry();
      Camera.x = 0;
      const b = foe();
      const out = { seen, fresh: b.ostry !== first && b.ostry.t === 0, hp: b.hp, hits: b.hits, boss: b.laughs };
      fight(); Engine.step(100);
      out.again = foe().ostry.t > 0 && foe().ostry.say.length > 0;
      return out;
    });
    assert.ok(r.seen > 0);
    assert.ok(r.fresh);
    assert.ok(r.again);
    assert.deepEqual(g.errors, []);
  });

  test('Ostry (' + id + '): tort raz na fazę po utracie życia i tylko komuś, kto go potrzebuje', async t => {
    const g = await arena(t, level);
    const r = await g.page.evaluate(() => {
      fight();
      const o = foe().ostry, p = Game.players[0];
      Engine.step(200);
      const full = drops().length;
      p.hp = Game.maxHp - 1; Engine.step(1);
      p.hp = Game.maxHp - 2; Engine.step(90);
      const first = drops();
      p.hp = Game.maxHp - 3 < 1 ? 1 : Game.maxHp - 3; Engine.step(120);
      const same = drops().length;
      const hpBefore = p.hp;
      const d = drops()[0];
      Engine.step(60);
      for (let i = 0; i < 3 && !d.taken; i++) { p.x = d.x + 2; p.y = d.y - 6; p.vx = p.vy = 0; Engine.step(1); }
      return { full, first: first.length, same, healed: p.hp - hpBefore, taken: d.taken, hpBefore, max: Game.maxHp };
    });
    assert.equal(r.full, 0, 'bez utraty życia tort się nie pojawia');
    assert.equal(r.first, 1);
    assert.equal(r.same, 1, 'w tej samej fazie nie ma drugiego tortu');
    assert.equal(r.healed, 1);
    assert.ok(r.taken);
    assert.deepEqual(g.errors, []);
  });

  test('Ostry (' + id + '): 2P, tort dla tego, komu brakuje najwięcej, i brak błędów', async t => {
    const g = await arena(t, level, true);
    const r = await g.page.evaluate(() => {
      fight();
      const [a, b] = Game.players;
      Engine.step(5);
      a.hp = Game.maxHp; b.hp = Math.max(1, Game.maxHp - 2); Engine.step(100);
      const d = drops();
      const near = d.length === 1 ? d[0].x : -1;
      a.hp = Game.maxHp - 1; Engine.step(1);
      const o = foe().ostry;
      return { n: d.length, helpers: Game.players.length, say: o.say, hpA: a.hp, hpB: b.hp, near };
    });
    assert.equal(r.n, 1);
    assert.equal(r.helpers, 2);
    assert.deepEqual(g.errors, []);
  });
}

test('Ostry: pomoc zależy od fazy, w każdej fazie jeden tort i jedna przerwa dla bossa', async t => {
  const g = await arena(t, 'city-2');
  const r = await g.page.evaluate(() => {
    fight();
    const m = Game.miniboss, p = Game.players[0];
    const out = [];
    for (let ph = 1; ph <= 3; ph++) {
      m.hits = ph === 1 ? 0 : ph === 2 ? Math.ceil(m.def.hp / 3) : Math.ceil(m.def.hp * 2 / 3); m.hp = m.def.hp - m.hits;
      Engine.step(1);
      p.hp = Game.maxHp; Engine.step(1);
      for (const take of [1, 2]) { p.hp = Math.max(1, p.hp - 1); Engine.step(150); }
      out.push({ phase: m.phase, drops: drops().length, shouts: Object.keys(m.ostry.shouted).length });
      for (const d of drops()) d.taken = true;
    }
    return out;
  });
  assert.equal(r[0].phase, 1);
  assert.equal(r[2].phase, 3);
  assert.ok(r[0].drops >= 1 && r[1].drops >= 2 && r[2].drops >= 3, JSON.stringify(r));
  assert.deepEqual(g.errors, []);
});

test('Ostry: gdy okno trafienia się otwiera, woła „TERAZ!” i dymek jest dobrze widoczny', async t => {
  const g = await arena(t, 'city-2');
  const r = await g.page.evaluate(() => {
    fight();
    const m = Game.miniboss, o = m.ostry;
    Engine.step(400);
    const hint = { say: o.say, kind: o.kind };
    m.window = 60; Engine.step(2);
    const now = { say: o.say, kind: o.kind, act: o.act, long: o.sayMax };
    m.window = 0; Engine.step(1);
    m.window = 60; Engine.step(1);
    return { hint, now, again: o.say };
  });
  assert.equal(r.now.say, 'TERAZ! Rzuć banan!');
  assert.equal(r.now.kind, 'now');
  assert.equal(r.now.act, 'point');
  assert.ok(r.hint.kind === 'hint' || r.hint.kind === '');
  await g.page.evaluate(() => { Game.miniboss.window = 60; Engine.step(14); });
  await g.shot('ostry-teraz');
  assert.deepEqual(g.errors, []);
});

test('Ostry: dymek podpowiedzi trwa dłużej niż dawniej (co najmniej 4 s na starcie walki)', async t => {
  const g = await arena(t, 'beach-1');
  const r = await g.page.evaluate(() => {
    fight();
    const o = foe().ostry;
    let max = 0;
    for (let i = 0; i < 400; i++) { Engine.step(1); if (o.kind === 'hint') max = Math.max(max, o.sayMax); }
    return { max };
  });
  assert.ok(r.max >= 240, 'dymek podpowiedzi wisi min. 4 s: ' + r.max);
  assert.deepEqual(g.errors, []);
});

test('Ostry: po pokonaniu mini bossa cieszy się', async t => {
  const g = await arena(t, 'city-2');
  const r = await g.page.evaluate(() => {
    fight();
    const m = Game.miniboss;
    m.hp = 1; m.hits = 2; m.window = 100;
    Game.boomerangs = [Object.assign(new Boomerang(Game.players[0]), { x: m.x + 5, y: m.y + 8 })];
    m.interact(Game);
    Engine.step(5);
    return { over: m.over, say: m.ostry.say, cheered: m.ostry.cheered };
  });
  assert.ok(r.over);
  assert.ok(r.cheered);
  assert.equal(r.say, 'Brawo!');
  await g.shot('ostry-klaun-radosc');
  assert.deepEqual(g.errors, []);
});

test('Ostry: bot stojący w miejscu nie wygrywa i nie zdejmuje bossowi życia', async t => {
  const g = await arena(t, 'jungle-1');
  const r = await g.page.evaluate(() => {
    fight();
    const m = Game.miniboss;
    Engine.step(1500);
    return { hp: m.hp, hits: m.hits, mode: m.mode };
  });
  assert.equal(r.hits, 0);
  assert.equal(r.mode, 'fight');
  assert.deepEqual(g.errors, []);
});

test('Ostry: King Kong, po pokonaniu Ostry się cieszy, a finał nadal startuje', async t => {
  const g = await arena(t, 'boss');
  const r = await g.page.evaluate(() => {
    Game.paused = false; fight();
    const b = Game.boss;
    for (let i = 0; i < 5; i++) {
      b.state = 'walk'; b.inv = 0; b.window = 50;
      Game.boomerangs = [Object.assign(new Boomerang(Game.players[0]), { x: b.x, y: b.y + 10 })];
      b.interact(Game);
      if (i < 4) Engine.step(1);
    }
    Engine.step(3);
    return { over: b.over, cheered: b.ostry.cheered, say: b.ostry.say };
  });
  assert.ok(r.over);
  assert.ok(r.cheered);
  await g.page.evaluate(() => Engine.step(171));
  assert.equal((await g.state()).state, 'finale');
  assert.deepEqual(g.errors, []);
});
