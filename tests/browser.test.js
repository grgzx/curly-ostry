const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('gra w przeglądarce', async (t) => {
  const g = await launch();
  t.after(() => g.close());

  await t.test('ładuje się bez błędów, pokazuje ekran tytułowy', async () => {
    assert.deepEqual(g.errors, []);
    assert.equal((await g.state()).state, 'title');
    const size = await g.page.evaluate(() => { const c = document.getElementById('game'); return [c.width, c.height]; });
    assert.deepEqual(size, [384, 216]);
    await g.shot('01-tytul');
  });

  await t.test('start jednego gracza', async () => {
    await g.tap('Digit1');
    await g.wait(200);
    const s = await g.state();
    assert.equal(s.state, 'play');
    assert.equal(s.players.length, 1);
    assert.equal(s.maxHp, 3);
    await g.shot('02-poziom1');
  });

  await t.test('bieg w prawo przesuwa gracza', async () => {
    const x0 = (await g.state()).players[0].x;
    await g.hold('KeyD');
    await g.wait(700);
    await g.release('KeyD');
    assert.ok((await g.state()).players[0].x > x0 + 20, 'gracz powinien się przesunąć');
  });

  await t.test('skok odrywa od ziemi', async () => {
    await g.wait(400);
    const y0 = (await g.state()).players[0].y;
    await g.hold('KeyW');
    await g.wait(220);
    const y1 = (await g.state()).players[0].y;
    await g.release('KeyW');
    assert.ok(y1 < y0 - 3, 'y powinno maleć w skoku: ' + y0 + ' -> ' + y1);
  });

  await t.test('bumerang leci i wraca', async () => {
    await g.wait(600);
    await g.tap('ShiftLeft');
    await g.wait(100);
    assert.equal(await g.page.evaluate(() => Game.boomerangs.length), 1);
    await g.step(120);
    assert.equal(await g.page.evaluate(() => Game.boomerangs.length), 0, 'bumerang powinien wrócić');
  });

  await t.test('pauza zatrzymuje grę', async () => {
    await g.tap('Escape');
    assert.equal((await g.state()).paused, true);
    const x0 = (await g.state()).players[0].x;
    await g.hold('KeyD');
    await g.wait(300);
    await g.release('KeyD');
    assert.equal((await g.state()).players[0].x, x0);
    await g.tap('Escape');
    assert.equal((await g.state()).paused, false);
  });

  await t.test('brak błędów po całej sesji', async () => {
    assert.deepEqual(g.errors, []);
  });
});

test('dwóch graczy na jednej klawiaturze', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.wait(200);
  assert.equal((await g.state()).players.length, 2);
  const [a, b] = (await g.state()).players;
  await g.hold('KeyD'); await g.hold('ArrowLeft');
  await g.wait(400);
  await g.release('KeyD'); await g.release('ArrowLeft');
  const [a2, b2] = (await g.state()).players;
  assert.ok(a2.x > a.x, 'P1 w prawo');
  assert.ok(b2.x < b.x, 'P2 w lewo');
  assert.deepEqual(g.errors, []);
});

test('P2 rzuca bananem kropką, a prawy Shift już nie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.wait(300);
  await g.page.evaluate(() => { Game.players.forEach(p => { p.invuln = 1e9; }); });
  await g.tap('ShiftRight');
  await g.wait(100);
  assert.equal(await g.page.evaluate(() => Game.boomerangs.length), 0, 'prawy Shift nie powinien rzucać');
  await g.tap('Period');
  await g.wait(100);
  assert.equal(await g.page.evaluate(() => Game.boomerangs.filter(b => b.owner === Game.players[1]).length), 1, 'kropka rzuca bananem P2');
  assert.deepEqual(g.errors, []);
});

test('huśtawka: ` łapie lianę P1, a / łapie lianę P2', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.wait(300);
  const li = await g.page.evaluate(() => {
    const L = Game.level; const v = L.things.find(t => t.type === 'vine');
    return v ? { x: v.x, y: v.y, len: v.len } : null;
  });
  assert.ok(li, 'poziom 1 ma liany');
  for (const [i, key] of [[0, 'Backquote'], [1, 'Slash']]) {
    await g.page.evaluate(({ li, i }) => {
      const p = Game.players[i];
      Game.players.forEach(q => { q.invuln = 1e9; q.vx = 0; q.vy = 0; q.hook = null; q.x = li.x + 20; q.y = li.y + li.len - 30; });
      Camera.x = li.x - 150; Camera.y = Math.max(0, li.y - 20);
      p.onGround = false;
    }, { li, i });
    await g.hold(key);
    await g.wait(250);
    const hooked = await g.page.evaluate(i => !!Game.players[i].hook, i);
    await g.release(key);
    assert.equal(hooked, true, key + ' powinien złapać lianę gracza ' + (i + 1));
  }
  assert.deepEqual(g.errors, []);
});

test('zapis i reset postępu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.maxHp = 4; s.lv = { 'jungle-1': { done: true, gifts: 2, bananas: 5 } }; }));
  await g.page.reload();
  await g.page.waitForFunction(() => typeof Game !== 'undefined');
  assert.equal(await g.page.evaluate(() => Save.read().maxHp), 4, 'zapis przeżywa przeładowanie');
  await g.tap('Digit1');
  assert.equal((await g.state()).maxHp, 4, 'gra czyta zapisane zdrowie');
  await g.page.evaluate(() => { Game.state = 'title'; });
  await g.tap('ArrowDown');
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.confirmReset), true);
  await g.shot('03-reset-pytanie');
  await g.tap('KeyT');
  assert.deepEqual(await g.page.evaluate(() => Save.read()), {});
  assert.equal((await g.state()).maxHp, 3);
  assert.deepEqual(g.errors, []);
});

test('service worker rejestruje się i cache zawiera grę', async (t) => {
  const g = await launch({ serviceWorkers: 'allow' });
  t.after(() => g.close());
  await g.page.waitForFunction(() => navigator.serviceWorker.ready.then(() => true));
  const cacheName = /const CACHE = '([^']+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', 'sw.js'), 'utf8'))[1];
  const cached = await g.page.evaluate(async (n) => (await (await caches.open(n)).keys()).map(r => new URL(r.url).pathname), cacheName);
  const gameFiles = await g.page.evaluate(() => GAME_FILES.map(f => '/' + f));
  for (const f of ['/index.html', '/js/files.js', ...gameFiles]) assert.ok(cached.includes(f), 'w cache brakuje ' + f);
});

test('intro pokazuje się raz i da się je pominąć', async (t) => {
  const g = await launch({ skipIntro: false });
  t.after(() => g.close());
  await g.tap('Digit1');
  assert.equal((await g.state()).state, 'intro');
  await g.wait(3000);
  await g.shot('04-intro');
  await g.tap('Space');
  await g.tap('Space');
  assert.equal((await g.state()).state, 'intro', 'spacja przechodzi dalej, nie startuje gry');
  await g.tap('Escape');
  assert.equal((await g.state()).state, 'play');
  assert.equal(await g.page.evaluate(() => Save.read().introSeen), true);
  await g.page.evaluate(() => { Game.state = 'title'; });
  await g.tap('Digit1');
  assert.equal((await g.state()).state, 'play', 'drugi raz bez intra');
  assert.deepEqual(g.errors, []);
});

test('intro da się obejrzeć do końca', async (t) => {
  const g = await launch({ skipIntro: false });
  t.after(() => g.close());
  await g.tap('Digit2');
  for (let i = 0; i < 12 && (await g.state()).state === 'intro'; i++) {
    await g.wait(900);
    await g.tap('Space');
  }
  const s = await g.state();
  assert.equal(s.state, 'play');
  assert.equal(s.players.length, 2);
  assert.deepEqual(g.errors, []);
});

test('po game over Spacja wraca do ostatniego checkpointu z zachowanymi prezentami i czasem', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const before = await g.page.evaluate(() => {
    const cp = Game.level.things.find(t => t.type === 'checkpoint');
    const gift = Game.level.things.find(t => t.type === 'gift');
    cp.taken = true; Game.checkpointX = cp.x; Game.checkpointY = cp.y - 8;
    gift.taken = true; Game.gifts = 3; Game.time = 500;
    const p = Game.players[0]; p.hp = 1; p.invuln = 0; p.hurt(Game, 1);
    return { x: cp.x, y: cp.y - 8 };
  });
  await g.step(120);
  assert.equal((await g.state()).state, 'gameover');
  await g.step(60);
  await g.tap('Space');
  const after = await g.page.evaluate(() => ({ state: Game.state, x: Game.players[0].x, y: Game.players[0].y, gifts: Game.gifts, time: Game.time, taken: Game.level.things.find(t => t.type === 'gift').taken, hp: Game.players[0].hp }));
  assert.equal(after.state, 'play');
  assert.ok(Math.abs(after.x - before.x) < 2 && Math.abs(after.y - before.y) < 4, 'gracz stoi przy checkpoincie');
  assert.equal(after.gifts, 3);
  assert.ok(after.time >= 500);
  assert.equal(after.taken, true);
  assert.ok(after.hp >= 3);
  assert.deepEqual(g.errors, []);
});

test('game over po stracie wszystkich kawałków tortu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.players[0].hp = 1; Game.players[0].invuln = 0; Game.players[0].hurt(Game, 1); });
  await g.step(120);
  assert.equal((await g.state()).state, 'gameover');
  await g.shot('06-gameover');
  await g.step(60);
  await g.tap('Space');
  const s = await g.state();
  assert.equal(s.state, 'play');
  assert.equal(s.players[0].hp, s.maxHp);
  assert.deepEqual(g.errors, []);
});

test('czas poziomu i historia wyników', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.step(30);
  assert.ok(await g.page.evaluate(() => Game.time) >= 30, 'licznik czasu rośnie');
  for (const frames of [3000, 2000]) {
    await g.page.evaluate(f => { Game.time = f; Game.recordTime(); }, frames);
  }
  const l0 = await g.page.evaluate(() => Save.read().lv['jungle-1']);
  assert.equal(l0.best, 33333, 'najlepszy czas to krótszy z dwóch');
  assert.equal(l0.history.length, 2);
  assert.deepEqual(g.errors, []);
});

test('muzyka gra w trakcie rozgrywki, nie na tytule i nie na pauzie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const on = () => g.page.evaluate(() => Audio_.musicOn);
  assert.equal(await on(), false, 'cicho na ekranie tytułowym');
  await g.tap('Digit1');
  await g.wait(600);
  assert.equal(await on(), true, 'gra po starcie');
  const s0 = await g.page.evaluate(() => Audio_.musicStep);
  await g.wait(800);
  assert.notEqual(await g.page.evaluate(() => Audio_.musicStep), s0, 'sekwencer idzie do przodu');
  await g.tap('Escape');
  await g.wait(100);
  assert.equal(await on(), false, 'cicho na pauzie');
  await g.tap('Escape');
  await g.wait(100);
  assert.equal(await on(), true, 'wraca po pauzie');
  assert.deepEqual(g.errors, []);
});

test('z pauzy da się wyjść do menu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.wait(200);
  await g.tap('Escape');
  assert.equal((await g.state()).paused, true);
  await g.shot('07-pauza');
  await g.tap('KeyQ');
  const s = await g.state();
  assert.equal(s.state, 'title');
  assert.equal(s.paused, false);
  await g.tap('Digit2');
  assert.equal((await g.state()).state, 'play', 'nową grę da się zacząć po wyjściu');
  assert.deepEqual(g.errors, []);
});

test('poziom 1: samo bieganie i skakanie w prawo nie wystarcza', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; });
  await g.hold('KeyD');
  for (let i = 0; i < 40; i++) { await g.tap('KeyW', 80); await g.wait(220); }
  await g.release('KeyD');
  const s = await g.state();
  assert.notEqual(s.state, 'done', 'poziom nie powinien się dać przejść biegnąc w prawo');
  assert.ok(await g.page.evaluate(() => Game.level.h) > 14, 'poziom ma kilka pięter');
  assert.ok(s.players[0].x < 40 * 16 + 40, 'gracz utknął przed pierwszą ścianą');
  assert.deepEqual(g.errors, []);
});

test('po zaliczeniu poziomu 1 Spacja prowadzi do poziomu 2', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.state = 'done'; Game.doneT = 0; });
  await g.wait(100);
  await g.tap('Space');
  await g.wait(200);
  const s = await g.state();
  assert.equal(s.state, 'play');
  assert.equal(s.level, 1);
  assert.deepEqual(g.errors, []);
});

test('poziom 2: w trybie 2P są dwa automaty i rozgrywka PvP', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.page.evaluate(() => { Game.start(1, true); Game.enemies.forEach(e => e.dead = true); });
  const n = await g.page.evaluate(() => Game.level.things.filter(x => /^slot/.test(x.type) && !x.taken).length);
  assert.equal(n, 2, 'dwa automaty w 2P');
  await g.page.evaluate(() => { const p = Game.players[0]; p.x = 85 * 16 + 4; p.y = 12 * 16 - 8; p.vy = 0; const q = Game.players[1]; q.x = 87 * 16; q.y = 12 * 16 - 8; q.vy = 0; Camera.x = 85 * 16 - 190; Camera.y = 8 * 16; });
  await g.wait(250);
  await g.tap('KeyS');
  await g.wait(100);
  assert.equal((await g.state()).state, 'slots', 'jeden gracz uruchamia grę dla obu');
  await g.shot('08-automat');
  await g.page.evaluate(() => { Engine.rand = () => 0.05; });
  for (let i = 0; i < 10; i++) { await g.tap('ShiftLeft'); await g.step(40); }
  await g.page.evaluate(() => { Engine.rand = () => 0.9; });
  for (let i = 0; i < 10; i++) { await g.tap('Period'); await g.step(40); }
  await g.step(70);
  const sc = await g.page.evaluate(() => Slots.machines.map(m => m.score));
  assert.deepEqual(sc, [30, 0], 'P1 trafił same małpy, P2 żadnej');
  assert.equal(await g.page.evaluate(() => Slots.firstId), 'p1', 'pierwszy z trzema małpami skacze z radości');
  await g.shot('09-automat-wynik');
  await g.tap('Space');
  await g.wait(100);
  assert.equal((await g.state()).state, 'play', 'powrót do gry');
  assert.deepEqual(g.errors, []);
});

test('automat: trzy małpy wypadają w ok. 10% ciągnięć, nigdy przez przypadek poza tym', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    let three = 0, bad = 0; const N = 20000;
    for (let i = 0; i < N; i++) { const x = Slots.rollTriple(); const m = x.filter(s => s === 0).length; if (m === 3) three++; if (x.length !== 3 || x.some(s => s < 0 || s > 4)) bad++; }
    return { p: three / N, bad };
  });
  assert.ok(r.p > 0.09 && r.p < 0.11, 'szansa na 3 małpy: ' + r.p);
  assert.equal(r.bad, 0);
});

test('poziom 2: w trybie 1P jest jeden automat', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => Game.start(1, false));
  const n = await g.page.evaluate(() => Game.level.things.filter(x => /^slot/.test(x.type) && !x.taken).length);
  assert.equal(n, 1);
  assert.deepEqual(g.errors, []);
});

test('boss Ostry: trzy śmiechy (banan i wskok) prowadzą do finału "Sto lat"', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.boss), false); Game.players[0].invuln = 1e9; });
  await g.wait(300);
  assert.equal(await g.page.evaluate(() => !!Game.boss), true);
  await g.shot('10-boss');
  await g.page.evaluate(() => { const b = Game.boss; const p = Game.players[0]; b.state = 'walk'; b.timer = 1e9; b.x = 200; b.y = 132; p.x = 120; p.y = 156; p.facing = 1; });
  await g.page.evaluate(() => { Game.boomerangs.push(Object.assign(new Boomerang(Game.players[0]), { x: Game.boss.x + 4, y: Game.boss.y + 10 })); });
  await g.wait(150);
  assert.equal(await g.page.evaluate(() => Game.boss.laughs), 1, 'banan rozśmiesza');
  await g.page.evaluate(() => { const b = Game.boss; b.inv = 0; b.state = 'walk'; b.timer = 1e9; b.vx = 0; const p = Game.players[0]; p.x = b.x + 5; p.y = b.y - 30; p.vy = 3; p.prevFeet = p.y + p.h; });
  await g.wait(150);
  assert.equal(await g.page.evaluate(() => Game.boss.laughs), 2, 'wskok rozśmiesza');
  await g.shot('11-boss-smiech');
  await g.page.evaluate(() => { const b = Game.boss; b.inv = 0; b.state = 'walk'; b.timer = 1e9; Game.boomerangs.push(Object.assign(new Boomerang(Game.players[0]), { x: b.x + 4, y: b.y + 10 })); });
  await g.wait(200);
  assert.equal(await g.page.evaluate(() => Game.boss.state), 'done');
  await g.page.evaluate(() => { Game.boss.doneT = 2; });
  await g.wait(300);
  assert.equal((await g.state()).state, 'finale');
  await g.tap('Escape');
  await g.wait(200);
  assert.equal(await g.page.evaluate(() => Finale.stage), 'blow');
  await g.shot('12-finale-swieczki');
  for (let i = 0; i < 11; i++) { await g.tap('KeyW'); await g.wait(60); }
  await g.wait(400);
  assert.equal(await g.page.evaluate(() => Finale.stage), 'fire');
  await g.wait(1200);
  await g.shot('13-finale-fajerwerki');
  assert.deepEqual(g.errors, []);
});

test('finał: "Sto lat" ma akompaniament (bas, akordy, perkusja) do każdej nuty', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => {
    window.__snd = { note: 0, bass: 0, stab: 0, pad: 0, kick: 0, snare: 0, hat: 0, crash: 0 };
    for (const k of ['note', 'bass', 'stab', 'pad']) { const o = Audio_[k]; Audio_[k] = (...a) => { __snd[k]++; return o(...a); }; }
    const h = Audio_.hit; Audio_.hit = (k, v) => { __snd[k]++; return h(k, v); };
    Game.start(LEVELS.findIndex(l => l.boss), false);
    Game.beatBoss && Game.beatBoss();
  });
  await g.wait(400);
  assert.equal((await g.state()).state, 'finale');
  await g.page.waitForFunction(() => Finale.stage === 'sing', null, { timeout: 8000 });
  await g.page.waitForFunction(() => Finale.stage === 'blow', null, { timeout: 40000 });
  const n = await g.page.evaluate(() => __snd);
  assert.equal(n.note, 36 + 3, 'melodia: 36 nut i 3 dźwięki fanfary');
  assert.equal(n.bass, 22 + 3, 'bas na parzystych nutach i na końcówkach, plus fanfara');
  assert.equal(n.stab, 18 + 1, 'akordy na nieparzystych nutach i końcówkach, plus fanfara');
  assert.equal(n.pad, 4 + 1, 'pad pod 4 długimi końcówkami, plus fanfara');
  assert.equal(n.kick, 22, 'stopa');
  assert.equal(n.snare, 14, 'werbel');
  assert.equal(n.hat, 32, 'hi-hat');
  assert.equal(n.crash, 3, 'talerz: start, ostatnia nuta, fanfara');
  assert.deepEqual(g.errors, []);
});

test('menu startowe: Kontynuuj wznawia od pierwszego niezaliczonego poziomu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; s.lv = { 'jungle-1': { done: true } }; }));
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'players');
  await g.tap('ArrowDown');
  await g.tap('Enter');
  const st = await g.page.evaluate(() => ({ state: Game.state, id: Game.level.id, two: Game.twoPlayers }));
  assert.deepEqual(st, { state: 'play', id: 'jungle-2', two: true });
  assert.deepEqual(g.errors, []);
});

test('menu startowe: bez zapisu Kontynuuj jest wyszarzone, Nowa gra startuje od poziomu 1', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; }));
  await g.tap('Enter');
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.level && Game.level.id), 'jungle-1');
  assert.deepEqual(g.errors, []);
});

test('pętla gry przeżywa wyjątek w update i draw, a licznik błędów rośnie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const r = await g.page.evaluate(async () => {
    const wait = ms => new Promise(res => setTimeout(res, ms));
    const update = Game.update, draw = Game.draw;
    const e0 = Engine.stats.errors;
    Game.update = () => { throw new Error('test-update'); };
    await wait(200);
    const afterUpdate = Engine.stats.errors - e0;
    Game.update = update;
    const t0 = Game.time;
    Game.draw = () => { throw new Error('test-draw'); };
    await wait(300);
    const timeRan = Game.time - t0;
    Game.draw = draw;
    const e1 = Engine.stats.errors;
    await wait(200);
    return { afterUpdate, timeRan, stable: Engine.stats.errors === e1, last: Engine.stats.lastError && Engine.stats.lastError.message };
  });
  assert.ok(r.afterUpdate > 3, 'błędy update są liczone, pętla trwa: ' + r.afterUpdate);
  assert.ok(r.timeRan > 5, 'logika idzie dalej mimo błędu w draw');
  assert.equal(r.stable, true, 'po naprawie błędy przestają się liczyć');
  assert.ok(g.errors.length >= 1 && g.errors.length <= 4, 'błąd trafia do konsoli co najwyżej raz na sekundę: ' + g.errors.length);
  assert.ok(g.errors.every(e => /Błąd w pętli gry/.test(e)));
});

test('utrata widoczności karty i fokusu pauzuje grę i zwalnia klawisze', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const held = () => g.page.evaluate(() => Engine.held('p1', 'right'));
  await g.page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal((await g.state()).paused, false, 'na ekranie tytułowym nie ma pauzy');
  await g.tap('Digit1');
  await g.hold('KeyD');
  assert.equal(await held(), true);
  await g.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal((await g.state()).paused, true, 'ukrycie karty pauzuje');
  assert.equal(await held(), false, 'klawisz nie jest przyklejony');
  await g.page.evaluate(() => { delete document.hidden; });
  await g.release('KeyD');
  await g.tap('Escape');
  assert.equal((await g.state()).paused, false);
  await g.hold('KeyD');
  await g.page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal((await g.state()).paused, true, 'utrata fokusu pauzuje');
  assert.equal(await held(), false);
  await g.release('KeyD');
  assert.deepEqual(g.errors, []);
});

test('skala: całkowita, gdy mieści się z zapasem, inaczej ułamkowa na całe okno', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const size = async () => (await g.wait(100), g.page.evaluate(() => ({ w: parseFloat(Engine.canvas.style.width), h: parseFloat(Engine.canvas.style.height), s: Engine.scale })));
  let r = await size();
  assert.deepEqual([r.w, r.h, r.s], [1152, 648, 3], 'okno 3x: skala całkowita');
  await g.page.setViewportSize({ width: 1000, height: 600 });
  r = await size();
  assert.ok(r.s > 2.5 && r.s < 2.7, 'skala ułamkowa zamiast 2x: ' + r.s);
  assert.ok(Math.abs(r.w - 384 * r.s) < 1 && Math.abs(r.h - 216 * r.s) < 1, 'proporcje 16:9 zachowane');
  assert.ok(r.w <= 1000 && r.h <= 600 && (r.w > 990 || r.h > 590), 'wypełnia okno');
  await g.page.setViewportSize({ width: 800, height: 380 });
  r = await size();
  assert.ok(Math.abs(r.h - 380) < 1 && r.w < 800, 'telefon w poziomie: dopasowanie do wysokości');
  assert.equal(await g.page.evaluate(() => getComputedStyle(Engine.canvas).imageRendering), 'pixelated');
  await g.page.setViewportSize({ width: 800, height: 450 });
  r = await size();
  assert.equal(r.s, 2, '800x450: 2x mieści się z zapasem > 85%');
  assert.deepEqual(g.errors, []);
});

test('wirtualne przyciski: virtualPress porusza gracza i działa jak klawisz', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.wait(200);
  const x0 = (await g.state()).players[0].x;
  await g.page.evaluate(() => Engine.virtualPress('KeyD'));
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'right')), true);
  await g.wait(400);
  await g.page.evaluate(() => Engine.virtualRelease('KeyD'));
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'right')), false);
  assert.ok((await g.state()).players[0].x > x0 + 10, 'gracz idzie w prawo');
  await g.page.evaluate(() => Engine.virtualPress('ShiftLeft'));
  await g.wait(100);
  assert.equal(await g.page.evaluate(() => Game.boomerangs.length), 1, 'virtualPress daje hit (bumerang)');
  await g.page.evaluate(() => Engine.virtualRelease('ShiftLeft'));
  assert.deepEqual(g.errors, []);
});

test('Engine: licznik klatek, step i generator z ziarnem', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const f0 = await g.page.evaluate(() => { const f = Engine.frame; Engine.step(10); return Engine.frame - f; });
  assert.ok(f0 >= 10, 'step(10) dodaje co najmniej 10 klatek: ' + f0);
  const r = await g.page.evaluate(() => {
    Engine.seed(42); const a = [Engine.rand(), Engine.rand(), Engine.rand()];
    Engine.seed(42); const b = [Engine.rand(), Engine.rand(), Engine.rand()];
    Engine.seed(43); const c = Engine.rand();
    let min = 1, max = 0;
    for (let i = 0; i < 1000; i++) { const x = Engine.rand(); min = Math.min(min, x); max = Math.max(max, x); }
    return { same: JSON.stringify(a) === JSON.stringify(b), diff: c !== a[0], min, max };
  });
  assert.equal(r.same, true, 'to samo ziarno daje ten sam ciąg');
  assert.equal(r.diff, true);
  assert.ok(r.min >= 0 && r.max < 1);
  await g.tap('Digit1');
  const d = await g.page.evaluate(() => {
    const run = () => { Engine.seed(7); Game.fx = []; Game.spawnFx('conf', 0, 0); return JSON.stringify(Game.fx.map(f => [f.vx, f.vy])); };
    return run() === run();
  });
  assert.equal(d, true, 'efekty są deterministyczne po Engine.seed');
  assert.deepEqual(g.errors, []);
});
