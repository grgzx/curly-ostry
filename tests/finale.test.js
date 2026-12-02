const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

const INFO = {
  0: { levels: 0, minis: [], total: 0 },
  33: { levels: 18, minis: ['race', 'spelling', 'range'], total: 33 },
  48: { levels: 33, minis: ['race', 'spelling', 'english'], total: 48 },
  150: { levels: 135, minis: ['race', 'math', 'range'], total: 150 },
};

// Startuje finał i dmucha świeczki; zwraca po wejściu w etap `gifts`.
async function toGifts(g, key) {
  await g.page.evaluate(info => {
    window.__ended = 0;
    Engine.seed(7);
    Game.state = 'finale';
    Finale.start(info.total, () => { window.__ended++; Game.state = 'title'; }, info);
    for (let i = 0; i < 4000 && Finale.stage !== 'blow'; i++) Engine.step(1);
    for (let i = 0; i < 11; i++) { Engine.virtualPress('Space'); Engine.step(1); Engine.virtualRelease('Space'); }
  }, INFO[key]);
  assert.equal(await g.page.evaluate(() => Finale.stage), 'gifts');
}

const toStage = (g, name) => g.page.evaluate(n => { let k = 0; while (Finale.stage !== n && k++ < 6000) Engine.step(1); return Finale.stage; }, name);

test('lista zespołu: dokładnie cztery pary w ustalonej kolejności', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const d = await g.page.evaluate(() => ({ title: Finale.TEAM_TITLE, team: Finale.TEAM, end: Finale.TEAM_END, thanks: Finale.THANKS }));
  assert.equal(d.title, 'Zespół');
  assert.deepEqual(d.team, [
    ['Główny tester', 'Mati'],
    ['Junior tester', 'Gabi'],
    ['Główny developer', 'Agent GenAI'],
    ['Developerzy pomocniczy', 'Subagenci'],
  ]);
  assert.equal(d.end, 'Dziękujemy za grę!');
  assert.equal(d.thanks, 'Specjalne podziękowania dla szefa produkcji: Matiego');
  assert.deepEqual(g.errors, []);
});

for (const key of [0, 33, 48, 150]) {
  test('finał z ' + key + ' prezentami: wysyp, fajerwerki i plansza końcowa bez błędów', async (t) => {
    const g = await launch();
    t.after(() => g.close());
    await toGifts(g, key);
    await g.wait(150);
    const total = INFO[key].total;
    const mid = await g.page.evaluate(() => { Engine.step(120); return Finale.scene; });
    assert.ok(mid.spawned <= total);
    assert.equal(await toStage(g, 'fire'), 'fire');
    const sc = await g.page.evaluate(() => Finale.scene);
    assert.equal(sc.expected, total);
    assert.equal(sc.spawned, total, 'wszystkie prezenty spadły');
    assert.equal(sc.bodies + sc.buried, total, 'paczki na scenie = suma prezentów');
    assert.ok(sc.bodies <= 120, 'limit fizyki ok. 120 paczek');
    assert.equal(sc.gold, INFO[key].minis.length * 5, 'złote paczki z podgier');
    if (key === 33) { await g.page.evaluate(() => Engine.step(10)); await g.wait(100); await g.shot('14-finale-stos-prezentow'); }
    if (key === 48) { await g.page.evaluate(() => Engine.step(110)); await g.wait(100); await g.shot('15-finale-bukiet'); }
    assert.equal(await toStage(g, 'end'), 'end');
    assert.equal(await g.page.evaluate(() => Finale.kidCount), 8);
    await g.wait(300);
    if (key === 48) {
      await g.page.evaluate(() => Engine.step(70));
      await g.shot('16-finale-plansza-1');
      await g.page.evaluate(() => Engine.step(200));
      await g.shot('17-finale-plansza-2');
    }
    assert.deepEqual(g.errors, []);
  });
}

test('plansza końcowa czeka 20 s, lista zapętla się, klawisz po blokadzie ją zamyka', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await toGifts(g, 33);
  await toStage(g, 'end');
  const r = await g.page.evaluate(() => {
    const out = {};
    Engine.step(5);
    Engine.virtualPress('KeyX'); Engine.step(1); Engine.virtualRelease('KeyX');
    out.early = [window.__ended, Finale.stage, Finale.ready];
    Engine.step(80);
    out.ready = Finale.ready;
    out.loop = [];
    Engine.step(1200);
    out.after20 = [window.__ended, Finale.stage];
    out.credits = Finale.credits;
    out.cycle = Finale.CRED.cycle;
    Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    out.esc = [window.__ended, Finale.stage];
    Engine.virtualPress('ShiftLeft'); Engine.step(1); Engine.virtualRelease('ShiftLeft');
    out.shift = [window.__ended, Game.state];
    return out;
  });
  assert.deepEqual(r.early, [0, 'end', false], 'klawisz w trakcie blokady jest ignorowany');
  assert.equal(r.ready, true);
  assert.deepEqual(r.after20, [0, 'end'], 'po 20 s bez klawisza plansza nadal czeka');
  assert.ok(r.credits > r.cycle, 'lista przeszła pełny obieg i zapętliła się');
  assert.deepEqual(r.esc, [0, 'end'], 'Esc nie zamyka planszy');
  assert.deepEqual(r.shift, [1, 'title'], 'dowolny inny klawisz zamyka planszę');
  assert.deepEqual(g.errors, []);
});

test('klawisz przytrzymany od fajerwerków nie zamyka planszy, dopiero świeże naciśnięcie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await toGifts(g, 0);
  await toStage(g, 'end');
  const r = await g.page.evaluate(() => {
    Engine.virtualPress('KeyQ');
    Engine.step(120);
    const held = [window.__ended, Finale.stage];
    Engine.virtualPress('KeyQ');
    Engine.step(1);
    const repeat = window.__ended;
    Engine.virtualRelease('KeyQ');
    Engine.virtualPress('KeyQ'); Engine.step(1);
    return { held, repeat, fresh: window.__ended };
  });
  assert.deepEqual(r.held, [0, 'end']);
  assert.equal(r.repeat, 0);
  assert.equal(r.fresh, 1);
  assert.deepEqual(g.errors, []);
});

test('Esc w trakcie wysypu przewija go do fajerwerków, ale nie kończy planszy', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await toGifts(g, 48);
  const r = await g.page.evaluate(() => {
    Engine.step(30);
    Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    let k = 0; while (Finale.stage === 'gifts' && k++ < 400) Engine.step(1);
    return { k, stage: Finale.stage, ended: window.__ended, scene: Finale.scene };
  });
  assert.ok(r.k < 200, 'wysyp przewinięty szybciej: ' + r.k);
  assert.equal(r.stage, 'fire');
  assert.equal(r.ended, 0);
  assert.equal(r.scene.spawned, 48);
  assert.deepEqual(g.errors, []);
});
