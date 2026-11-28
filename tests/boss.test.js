const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(11);
    Game.start(LEVELS.findIndex(l => l.boss), two);
    Game.paused = true;
  }, two);
  return g;
}

test('boss: pięć śmiechów, trzy fazy i finał ze świeczkami', async t => {
  const g = await arena(t);
  for (let i = 0; i < 5; i++) {
    const result = await g.page.evaluate(() => {
      const b = Game.boss;
      b.state = 'walk'; b.inv = 0; b.window = 50;
      Game.boomerangs = [Object.assign(new Boomerang(Game.players[0]), { x: b.x, y: b.y + 10 })];
      b.interact(Game);
      return { laughs: b.laughs, phase: b.phase, inv: b.inv, stun: b.stun };
    });
    assert.equal(result.laughs, i + 1);
    assert.equal(result.phase, i + 1 >= 4 ? 3 : i + 1 >= 2 ? 2 : 1);
    assert.equal(result.inv, 20);
    if (i < 4) assert.equal(result.stun, 24);
    if ([0, 2, 3].includes(i)) await g.shot('boss-faza-' + result.phase);
  }
  await g.page.evaluate(() => { Game.paused = false; Game.boomerangs = []; Engine.step(171); Game.paused = true; });
  assert.equal((await g.state()).state, 'finale');
  await g.page.evaluate(() => { Finale.skip && Finale.skip(); });
  await g.tap('Escape');
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Finale.stage), 'blow');
  await g.shot('12-finale-swieczki');
  for (let i = 0; i < 11; i++) { await g.tap('KeyW'); await g.step(4); }
  await g.step(100);
  assert.equal(await g.page.evaluate(() => Finale.stage), 'fire');
  await g.shot('13-finale-fajerwerki');
  assert.deepEqual(g.errors, []);
});

test('boss: wskok uczy w fazie pierwszej, kolce odbijają i odbierają tort w kolejnych', async t => {
  const g = await arena(t);
  for (const laughs of [0, 2, 4]) {
    const r = await g.page.evaluate(laughs => {
      const b = Game.boss, p = Game.players[0];
      b.laughs = laughs; b.state = 'walk'; b.inv = 0; b.window = 50;
      p.x = b.x + 5; p.y = b.y - 18; p.prevFeet = b.y; p.vy = 2;
      p.hp = 3; p.invuln = 0;
      b.interact(Game);
      return { laughs: b.laughs, hp: p.hp, vy: p.vy };
    }, laughs);
    assert.equal(r.laughs, laughs === 0 ? 1 : laughs);
    assert.equal(r.hp, laughs === 0 ? 3 : 2);
    assert.ok(r.vy < 0);
  }
  assert.deepEqual(g.errors, []);
});

test('boss: zapowiedziane ataki kończą się, fale i jamniki mają limity', async t => {
  const g = await arena(t);
  for (const name of ['throw', 'mega', 'rain', 'summon']) {
    await g.page.evaluate(name => {
      Game.start(LEVELS.findIndex(l => l.boss), false); Engine.seed(19);
      Game.players[0].invuln = 1e9;
      const b = Game.boss; b.laughs = 4; b.onGround = true; b.beginAttack(name);
      Engine.step(20); Game.paused = true;
    }, name);
    await g.shot('boss-zapowiedz-' + name);
    const r = await g.page.evaluate(name => {
      Game.paused = false;
      const b = Game.boss;
      let saw = false, ended = false;
      for (let i = 0; i < 140; i++) {
        Engine.step(1);
        saw ||= name === 'mega' ? b.waves.length === 2 : name === 'rain' ? b.gifts.some(g => g.falling) : name === 'summon' ? Game.enemies.length > 0 : b.gifts.length === 3;
        if (b.state !== name) { ended = true; break; }
      }
      Game.paused = true;
      return { saw, ended, enemies: Game.enemies.length };
    }, name);
    assert.equal(r.saw, true, name);
    assert.equal(r.ended, true, name);
    assert.ok(r.enemies <= 2);
    await g.shot('boss-atak-' + name);
  }
  assert.deepEqual(g.errors, []);
});

test('boss: deszcz zostawia bezpieczne kolumny przy obu graczach dla wielu ziaren', async t => {
  const g = await arena(t, true);
  const r = await g.page.evaluate(() => {
    for (let seed = 1; seed <= 100; seed++) {
      Engine.seed(seed);
      Game.players[0].x = seed % 23 * TS;
      Game.players[1].x = (seed * 7) % 23 * TS;
      Game.boss.planRain(Game);
      if (Game.boss.rain.length < 5 || Game.boss.rain.length > 8) return false;
      for (const s of Game.boss.safeColumns) if (Game.boss.rain.some(r => Math.abs(r.column - s) <= 1 || r.wait !== 40)) return false;
    }
    return true;
  });
  assert.equal(r, true);
  assert.deepEqual(g.errors, []);
});

test('boss: bliższy gracz jest celem w 2P, wspólny śmiech i oddzielne zdrowie', async t => {
  const g = await arena(t, true);
  const r = await g.page.evaluate(() => {
    const b = Game.boss, [p, q] = Game.players;
    p.x = 30; q.x = 260; q.y = p.y = 150;
    const target = b.nearest(Game).id;
    b.laughs = 4; b.throwGifts(Game, b.nearest(Game));
    const direction = b.gifts[1].vx;
    p.hurt(Game, 1);
    Game.boomerangs = [Object.assign(new Boomerang(q), { x: b.x, y: b.y + 10 })];
    b.window = 50; b.interact(Game);
    const laughs = b.laughs; b.laughs = 4;
    b.summon(Game); b.summon(Game); b.summon(Game);
    const e = Game.enemies[0];
    Game.boomerangs = [{ x: e.x, y: e.y, w: 10, h: 10 }]; Game.checkCombat();
    return { target, direction, hp: [p.hp, q.hp], laughs, count: Game.enemies.length, killed: e.dead };
  });
  assert.equal(r.target, 'p2'); assert.ok(r.direction < 0);
  assert.deepEqual(r.hp, [2, 3]); assert.equal(r.laughs, 5); assert.equal(r.count, 2); assert.equal(r.killed, true);
  assert.deepEqual(g.errors, []);
});

test('boss: losowanie nie powtarza ataku, leczenie tylko na starcie i po śmiechach 2 i 4', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const b = Game.boss;
    const start = Game.level.things.filter(t => t.type === 'heart').length;
    let repeated = false;
    for (const laughs of [0, 2, 4]) {
      b.laughs = laughs;
      for (let i = 0; i < 100; i++) { const last = b.lastAttack; b.chooseAttack(); repeated ||= last === b.state; }
    }
    b.laughs = 0;
    const hearts = [];
    for (let i = 0; i < 5; i++) { b.laugh(Game); hearts.push(Game.level.things.filter(t => t.type === 'heart').length); }
    return { start, repeated, hearts };
  });
  assert.deepEqual(r, { start: 1, repeated: false, hearts: [1, 2, 2, 3, 3] });
  assert.deepEqual(g.errors, []);
});

test('boss: krótki śmiech zamyka okno, start respektuje zapis tortu', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    Save.update(s => { s.maxHp = 5; });
    Game.start(LEVELS.findIndex(l => l.boss), false);
    const b = Game.boss, p = Game.players[0]; p.invuln = 1e9;
    b.laugh(Game);
    Engine.step(23); const before = b.state;
    Engine.step(1); const after = b.state, inv = b.inv;
    Game.boomerangs = [Object.assign(new Boomerang(p), { x: b.x, y: b.y + 5 })];
    b.interact(Game);
    Game.paused = true;
    return { hp: p.hp, before, after, inv, laughs: b.laughs };
  });
  assert.equal(r.hp, 5); assert.equal(r.before, 'laugh');
  assert.ok(['mega', 'throw'].includes(r.after)); assert.equal(r.inv, 0); assert.equal(r.laughs, 1);
  assert.deepEqual(g.errors, []);
});

test('boss: tarcza odbija banana raz, nie ogłusza; okno pozwala na jeden śmiech', async t => {
  const g = await arena(t);
  const blocked = await g.page.evaluate(() => {
    const b = Game.boss;
    const banana = Object.assign(new Boomerang(Game.players[0]), { x: b.x + 2, y: b.y + 5 });
    Game.boomerangs = [banana]; b.inv = 7;
    b.interact(Game); const fx = Game.fx.length;
    b.interact(Game);
    return { laughs: b.laughs, state: b.state, window: b.window, inv: b.inv, back: banana.back, reflected: banana.bossReflected, fx, after: Game.fx.length };
  });
  assert.equal(blocked.laughs, 0); assert.equal(blocked.state, 'walk');
  assert.equal(blocked.window, 0); assert.equal(blocked.inv, 7);
  assert.equal(blocked.back, true); assert.equal(blocked.reflected, true);
  assert.equal(blocked.fx, 6); assert.equal(blocked.after, 6);
  await g.shot('boss-odbicie-tarcza');
  await g.page.evaluate(() => { const b = Game.boss; b.inv = 0; b.rest('mega'); });
  assert.equal(await g.page.evaluate(() => Game.boss.window), 70);
  await g.shot('boss-okno-gwiazdki');
  const hit = await g.page.evaluate(() => {
    const b = Game.boss;
    Game.boomerangs = [Object.assign(new Boomerang(Game.players[0]), { x: b.x, y: b.y + 10 })];
    b.interact(Game); b.inv = 0; b.interact(Game);
    return { laughs: b.laughs, window: b.window, state: b.state };
  });
  assert.deepEqual(hit, { laughs: 1, window: 0, state: 'laugh' });
  assert.deepEqual(g.errors, []);
});

test('boss: pierwszy atak otwiera okno, kolejne cykle mają fałszywe okazje i krótsze okna', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const result = [];
    for (const laughs of [0, 2, 4]) {
      const b = Game.boss; b.laughs = laughs; b.firstWindow = false; b.attacks = 0;
      b.rest('throw'); const closed = b.window;
      b.attacks = 10; b.rest('mega'); const mega = b.window;
      b.window = 0; b.rest('throw'); const volley = b.window;
      result.push({ closed, mega, volley });
    }
    return result;
  });
  assert.deepEqual(r, [{ closed: 0, mega: 70, volley: 70 }, { closed: 0, mega: 50, volley: 40 }, { closed: 0, mega: 36, volley: 30 }]);
  assert.deepEqual(g.errors, []);
});

test('boss: naturalne lądowanie i rzut otwierają okno, w fazie trzeciej deszcz towarzyszy fali', async t => {
  const g = await arena(t);
  for (const name of ['mega', 'throw']) {
    const r = await g.page.evaluate(name => {
      Game.start(LEVELS.findIndex(l => l.boss), false); Engine.seed(41);
      Game.players[0].invuln = 1e9;
      const b = Game.boss; b.laughs = 4; b.onGround = true;
      b.beginAttack(name); let rain = false, waves = false;
      for (let f = 0; f < 150 && b.window === 0; f++) {
        Engine.step(1); rain ||= b.rain.length > 0; waves ||= b.waves.length === 2;
      }
      Game.paused = true;
      return { window: b.window, state: b.state, rain, waves };
    }, name);
    assert.ok(r.window > 0, name); assert.equal(r.state, 'recover');
    if (name === 'mega') { assert.equal(r.rain, true); assert.equal(r.waves, true); }
  }
  assert.deepEqual(g.errors, []);
});
