const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// gtag is absent locally, so the test installs a recorder to read what would be sent.
async function record(g) {
  await g.page.evaluate(() => { window.__ga = []; window.gtag = (...a) => window.__ga.push(a); });
}
const calls = g => g.page.evaluate(() => window.__ga);

test('analityka: każde zdarzenie niesie tryb gry i urządzenie wejścia', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.reset());
  await record(g);
  await g.page.evaluate(() => Game.begin(false, false));
  let ev = (await calls(g)).find(c => c[0] === 'event' && c[1] === 'game_begin');
  assert.ok(ev, 'game_begin wysłane');
  assert.equal(ev[2].game_mode, 'normal');
  assert.equal(ev[2].input, 'keyboard');
  assert.equal(ev[2].players, 1);

  await g.page.evaluate(() => Save.update(s => { s.hard = true; }));
  await record(g);
  await g.page.evaluate(() => Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false));
  ev = (await calls(g)).find(c => c[1] === 'level_start');
  assert.equal(ev[2].game_mode, 'hard');
  assert.equal(ev[2].input, 'keyboard');
  assert.deepEqual(g.errors, []);
});

test('analityka: przełączenie trybu i pierwszy dotyk wysyłają zdarzenia i właściwości użytkownika', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.reset(); Game.state = 'title'; });
  await record(g);
  await g.tap('KeyH');
  let all = await calls(g);
  const change = all.find(c => c[1] === 'mode_change');
  assert.equal(change[2].to_mode, 'hard');
  assert.equal(all.filter(c => c[0] === 'set').pop()[1], 'user_properties');
  assert.equal(all.filter(c => c[0] === 'set').pop()[2].game_mode, 'hard');
  assert.equal(all.filter(c => c[0] === 'set').pop()[2].input, 'keyboard');

  await record(g);
  await g.page.evaluate(() => {
    Engine.canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
  });
  all = await calls(g);
  const touch = all.find(c => c[1] === 'input_touch');
  assert.ok(touch, 'input_touch wysłane');
  assert.equal(touch[2].input, 'touch');
  assert.equal(all.filter(c => c[0] === 'set').pop()[2].input, 'touch');

  await record(g);
  await g.page.evaluate(() => Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false));
  const ev = (await calls(g)).find(c => c[1] === 'level_start');
  assert.equal(ev[2].input, 'touch');
  assert.equal(ev[2].game_mode, 'hard');
  assert.deepEqual(g.errors, []);
});

test('analityka: bez gtag nic nie rzuca', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { delete window.gtag; Track.event('x'); Track.syncUser(); });
  assert.deepEqual(g.errors, []);
});
