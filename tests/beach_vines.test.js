const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Symulacja huśtawki: z każdej liany plaży (poziomy 4–5) da się puścić linę tak,
// by wylądować na stałym gruncie (nie w wodzie ani na kolcach) po obu stronach zaczepu.
test('plaża: z każdej liany da się zeskoczyć na trasę po obu stronach', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    const out = [];
    const inp = { dir: 0, jump: false, hit: false, special: false };
    const held = Engine.held, hit = Engine.hit;
    Engine.held = (id, a) => a === 'left' ? inp.dir < 0 : a === 'right' ? inp.dir > 0 : a === 'jump' ? inp.jump : a === 'special' ? inp.special : false;
    Engine.hit = (id, a) => a === 'jump' ? inp.hit : false;
    for (const id of ['beach-1', 'beach-2']) {
      Game.start(LEVELS.findIndex(l => l.id === id), false);
      const L = Game.level, p = Game.players[0], fake = { spawnFx() {} };
      Game.enemies.length = 0;
      const safeFloor = () => {
        const tx0 = Math.floor(p.x / TS), tx1 = Math.floor((p.x + 9.99) / TS), ty = Math.floor((p.y + 20) / TS);
        const cols = [tx0, tx1];
        return cols.some(tx => L.solid(tx, ty) || L.oneWay(tx, ty)) && !cols.some(tx => L.hazard(tx, ty - 1) || L.water(tx, ty - 1) || L.water(tx, ty));
      };
      for (const v of L.things.filter(x => x.type === 'vine')) {
        const hx = v.x + 4, hy = v.y + 4;
        let left = 0, right = 0;
        for (const dx of [-40, 0, 40]) for (const dy of [14, 44]) for (const w of [-0.05, 0.05]) {
          for (let rel = 10; rel <= 140; rel += 10) for (const dir of [-1, 0, 1]) {
            p.dead = false; p.invuln = 1e9; p.onGround = false; p.vx = 0; p.vy = 0; p.hook = null; p.jumpCut = false;
            p.x = hx + dx - 5; p.y = hy + dy - 10;
            if (p.bodyInSolid(L)) continue;
            p.attach({ x: hx, y: hy, d: Math.hypot(dx, dy), ref: v });
            p.omega = w;
            inp.special = true; inp.dir = dir; inp.hit = false; inp.jump = false;
            for (let f = 0; f < rel && p.hook; f++) p.update(L, fake);
            inp.special = false;
            if (p.hook) { inp.hit = true; p.update(L, fake); inp.hit = false; }
            for (let k = 0; k < 150 && p.y < L.h * TS; k++) {
              p.update(L, fake);
              if (p.onGround) {
                if (safeFloor()) { if (p.x + 5 < hx - 8) left++; else if (p.x + 5 > hx + 8) right++; }
                break;
              }
            }
          }
        }
        out.push({ id, vine: Math.round(v.x / TS) + ',' + Math.round(v.y / TS), left, right });
      }
    }
    Engine.held = held; Engine.hit = hit;
    return out;
  });
  assert.equal(r.length, 9, 'plaża ma 9 lian: ' + r.length);
  for (const v of r) {
    assert.ok(v.left > 0, v.id + ' liana ' + v.vine + ': brak lądowiska po lewej');
    assert.ok(v.right > 0, v.id + ' liana ' + v.vine + ': brak lądowiska po prawej');
  }
  assert.deepEqual(g.errors, []);
});
