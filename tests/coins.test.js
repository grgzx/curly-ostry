const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

async function game(t, two = false, level = 'jungle-2') {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(([two, level]) => {
    Save.reset();
    Audio_.play = () => {};
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === level), two);
    window.finish = () => {
      const L = Game.level, c = L.things.find(x => x.type === 'candle');
      L.candleLocked = false;
      Game.players.forEach((p, i) => { p.x = c.x + i * 2; p.y = c.y; p.vx = 0; p.vy = 0; });
      Engine.step(2);
    };
  }, [two, level]);
  return g;
}

test('monety: 20-30 na poziomach 1-10, żadnej na poziomie 11, żadnej w pokojach łamigłówek', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => LEVELS.map((d, i) => {
    Game.start(i, false);
    const L = Game.level;
    const rooms = L.things.filter(x => x.type === 'puzzle');
    const coins = L.things.filter(x => x.type === 'coin');
    const inRoom = coins.filter(c => rooms.some(r => c.x >= r.x && c.x < r.x + r.w * TS && c.y >= r.y && c.y < r.y + r.h * TS)).length;
    const arena = Game.miniboss ? Game.miniboss.lo : 1e9;
    return { id: d.id, n: coins.length, inRoom, inArena: coins.filter(c => c.x >= arena).length, solid: coins.filter(c => L.solid(Math.round(c.x / TS), Math.round(c.y / TS))).length };
  }));
  assert.equal(r.length, 11);
  for (const l of r.slice(0, 10)) {
    assert.ok(l.n >= 20 && l.n <= 30, l.id + ': ' + l.n + ' monet');
    assert.equal(l.inRoom, 0, l.id + ': monety w pokojach');
    assert.equal(l.inArena, 0, l.id + ': monety w arenie');
    assert.equal(l.solid, 0, l.id + ': monety w skale');
  }
  assert.equal(r[10].id, 'boss');
  assert.equal(r[10].n, 0);
  assert.deepEqual(g.errors, []);
});

test('moneta: dotyk gracza zbiera ją, licznik rośnie, drugi raz nie liczy', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const c = Game.level.things.find(x => x.type === 'coin');
    const p = Game.players[0];
    p.invuln = 1e9; p.x = c.x; p.y = c.y - 4; p.vx = 0; p.vy = 0;
    Engine.step(1);
    const after = { coins: Game.coins, taken: c.taken };
    Engine.step(5);
    return { after, again: Game.coins };
  });
  assert.equal(r.after.coins, 1);
  assert.equal(r.after.taken, true);
  assert.equal(r.again, 1);
});

test('2P: monety obu graczy idą do wspólnej puli', async t => {
  const g = await game(t, true);
  const r = await g.page.evaluate(() => {
    const [c1, c2] = Game.level.things.filter(x => x.type === 'coin');
    const [a, b] = Game.players;
    a.invuln = b.invuln = 1e9;
    a.x = c1.x; a.y = c1.y - 4; b.x = c2.x; b.y = c2.y - 4;
    Engine.step(1);
    return Game.coins;
  });
  assert.equal(r, 2);
});

test('drop z wroga: deterministyczne 1/3 przez Engine.rand', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const out = [];
    for (let s = 1; s <= 60; s++) {
      const e = Game.enemies.find(x => !x.dead && !x.helper) || (Game.start(0, false), Game.enemies[0]);
      Engine.seed(s);
      const expect = Engine.rand() < 1 / 3;
      Engine.seed(s);
      const before = Game.level.things.filter(x => x.type === 'coin').length;
      Game.killEnemy(e);
      const dropped = Game.level.things.filter(x => x.type === 'coin').length - before;
      out.push({ expect, dropped });
    }
    return out;
  });
  assert.ok(r.every(x => x.dropped === (x.expect ? 1 : 0)), 'zgodne z rand');
  const n = r.filter(x => x.dropped).length;
  assert.ok(n >= 8 && n <= 32, 'około 1/3: ' + n + '/60');
});

test('drop z wroga: moneta spada na ziemię i można ją zebrać', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    Game.dropCoins(Game.players[0].x + 40, Game.players[0].y, 1);
    const c = Game.level.things[Game.level.things.length - 1];
    const y0 = c.y;
    Engine.step(120);
    const landed = { drop: c.drop, below: c.y >= y0, solidUnder: Game.level.solid(Math.floor((c.x + 8) / TS), Math.floor((c.y + 16) / TS)) };
    const p = Game.players[0];
    p.invuln = 1e9; p.x = c.x; p.y = c.y - 4; p.vx = 0; p.vy = 0;
    Engine.step(1);
    return { landed, coins: Game.coins };
  });
  assert.equal(r.landed.drop, false);
  assert.ok(r.landed.solidUnder, 'leży na gruncie');
  assert.equal(r.coins, 1);
});

test('mini boss po pokonaniu zostawia 5 monet', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    const before = Game.level.things.filter(x => x.type === 'coin').length;
    m.mode = 'fight'; m.hp = 1; m.hit(Game);
    return { mode: m.mode, added: Game.level.things.filter(x => x.type === 'coin').length - before };
  });
  assert.equal(r.mode, 'dying');
  assert.equal(r.added, 5);
});

test('ukończenie bez respawnów: bonus 5 za HP najsłabszego gracza trafia do portfela', async t => {
  const g = await game(t, true);
  const r = await g.page.evaluate(() => {
    Game.coins = 7;
    Game.players[0].hp = 3; Game.players[1].hp = 2;
    finish();
    return { state: Game.state, res: Game.coinResult, balance: Wallet.balance(), respawns: Game.respawns };
  });
  assert.equal(r.state, 'done');
  assert.equal(r.respawns, 0);
  assert.equal(r.res.collected, 7);
  assert.equal(r.res.bonus, 10);
  assert.equal(r.res.total, 17);
  assert.equal(r.res.balance, 17);
  assert.equal(r.balance, 17);
});

test('po respawnie (upadek, śmierć partnera, powrót do checkpointu) bonus wynosi 0', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const p = Game.players[0];
    p.hp = 3; Game.coins = 4;
    p.fall = true; Engine.step(1);
    const afterFall = Game.respawns;
    p.hp = 3;
    finish();
    return { afterFall, res: Game.coinResult };
  });
  assert.equal(r.afterFall, 1);
  assert.equal(r.res.bonus, 0);
  assert.equal(r.res.total, 4);
});

test('2P: respawn po śmierci jednego gracza też zeruje bonus', async t => {
  const g = await game(t, true);
  const r = await g.page.evaluate(() => {
    const [a, b] = Game.players;
    b.hp = 1; b.hurt(Game, 1); b.invuln = 0; b.hp = 0; b.dead = true; b.respawnT = 1;
    Engine.step(3);
    a.hp = 3; b.hp = 3;
    const respawns = Game.respawns;
    finish();
    return { respawns, bonus: Game.coinResult.bonus };
  });
  assert.ok(r.respawns >= 1);
  assert.equal(r.bonus, 0);
});

test('ponowne przejście nie pozwala farmić: do portfela tylko nadwyżka ponad rekord', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const run = (coins, hp) => {
      Game.start(Game.levelIndex, false);
      Game.coins = coins; Game.players[0].hp = hp;
      finish();
      return { earned: Game.coinResult.earned, balance: Wallet.balance() };
    };
    return [run(10, 3), run(10, 3), run(12, 3), run(5, 1)];
  });
  assert.deepEqual(r.map(x => x.earned), [25, 0, 2, 0]);
  assert.deepEqual(r.map(x => x.balance), [25, 25, 27, 27]);
});

test('śmierć gubi monety próby, checkpoint je zachowuje', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const coinsTaken = () => Game.level.things.filter(x => x.type === 'coin' && x.taken).length;
    Game.coins = 6;
    Game.players.forEach(p => { p.hp = 0; p.dead = true; p.respawnT = 999; });
    Engine.step(100);
    const over = Game.state;
    Game.retry();
    const noCp = { coins: Game.coins, respawns: Game.respawns, taken: coinsTaken(), balance: Wallet.balance() };
    const cp = Game.level.things.find(x => x.type === 'checkpoint');
    const c = Game.level.things.find(x => x.type === 'coin');
    const p = Game.players[0];
    p.invuln = 1e9; p.x = c.x; p.y = c.y - 4; Engine.step(1);
    Game.checkpointX = cp.x; Game.checkpointY = cp.y - 8;
    p.invuln = 0; p.hp = 0; p.dead = true; p.respawnT = 999; Engine.step(100);
    const over2 = Game.state;
    Game.retry();
    return { over, over2, noCp, withCp: { coins: Game.coins, respawns: Game.respawns, taken: coinsTaken() } };
  });
  assert.equal(r.over, 'gameover');
  assert.equal(r.over2, 'gameover');
  assert.deepEqual(r.noCp, { coins: 0, respawns: 0, taken: 0, balance: 0 });
  assert.deepEqual(r.withCp, { coins: 1, respawns: 1, taken: 1 });
});

test('HUD i ekran końca poziomu rysują się bez błędów, poziom 11 bez licznika monet', async t => {
  const g = await game(t);
  await g.page.evaluate(() => { Game.coins = 12; Engine.step(2); });
  await g.wait(150);
  await g.page.evaluate(() => { Game.coins = 12; Game.players[0].hp = 3; finish(); Game.doneT = 0; });
  await g.wait(150);
  const r = await g.page.evaluate(() => ({ state: Game.state, c: Game.coinResult }));
  assert.equal(r.state, 'done');
  assert.equal(r.c.total, 27);
  await g.page.evaluate(() => { Game.start(LEVELS.length - 1, false); Engine.step(2); });
  await g.wait(150);
  assert.deepEqual(g.errors, []);
});

test('wróg po respawnie z checkpointu nie daje monety drugi raz', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const e = Game.enemies.find(x => !x.dead && !x.helper);
    const key = e.spawnKey;
    const cp = Game.level.things.find(x => x.type === 'checkpoint');
    Game.checkpointX = cp.x; Game.checkpointY = cp.y;
    let first = null;
    for (let s = 1; s < 200 && first === null; s++) {
      Game.start(Game.levelIndex, false); Game.checkpointX = null;
      const en = Game.enemies.find(x => x.spawnKey === key);
      Engine.seed(s);
      const before = Game.level.things.filter(x => x.type === 'coin').length;
      Game.killEnemy(en);
      if (Game.level.things.filter(x => x.type === 'coin').length > before) first = s;
    }
    const en = Game.enemies.find(x => x.spawnKey === key);
    const set = Game.coinDrops;
    Game.checkpointX = cp.x; Game.checkpointY = cp.y;
    Game.retry();
    const again = Game.enemies.find(x => x.spawnKey === key);
    Engine.seed(first);
    const before = Game.level.things.filter(x => x.type === 'coin').length;
    Game.killEnemy(again);
    return { first, kept: set.has(key), dropped: Game.level.things.filter(x => x.type === 'coin').length - before };
  });
  assert.ok(r.first !== null);
  assert.equal(r.kept, true);
  assert.equal(r.dropped, 0);
});

test('reset zapisu (R, nowa gra) zachowuje monety, stroje i założone stroje', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    Save.update(s => { s.coins = 120; s.skins = ['classic', 'pirate']; s.look = { curly: 'pirate' }; s.lv = { 'jungle-2': { done: true } }; });
    Game.resetProgress();
    const s = Save.read();
    return { coins: s.coins, skins: s.skins, look: s.look, lv: s.lv || null };
  });
  assert.equal(r.coins, 120);
  assert.deepEqual(r.skins, ['classic', 'pirate']);
  assert.deepEqual(r.look, { curly: 'pirate' });
  assert.equal(r.lv, null);
});
