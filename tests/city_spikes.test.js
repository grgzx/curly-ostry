const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('kolce w mieście to gwiazdki, w pozostałych światach bez zmian, hitbox ten sam', async t => {
  const g = await launch(); t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    const url = c => c.toDataURL();
    const classic = url(Sprites.spike);
    const out = { tilesets: {}, size: null };
    for (const name of Object.keys(TILESETS)) {
      const spike = buildTiles(name).spike;
      out.tilesets[name] = spike ? url(spike) !== classic : 'klasyczne';
    }
    const stars = buildTiles('city').spike;
    out.size = [stars.width, stars.height];
    const px = stars.getContext('2d').getImageData(0, 0, 16, 9).data;
    out.opaque = 0; out.red = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { out.opaque++; if (px[i] > 180 && px[i + 1] < 90) out.red++; }
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false);
    const L = Game.level;
    const spikes = [];
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.hazard(x, y)) spikes.push([x, y]);
    out.spikes = spikes.length;
    const [sx, sy] = spikes[0];
    const p = Game.players[0];
    p.x = sx * TS + 3; p.y = (sy + 1) * TS - p.h - 1; p.invuln = 0; p.vy = 0;
    const hp = p.hp; Game.checkHazards(p);
    out.hurt = p.hp < hp;
    p.hp = hp; p.invuln = 0; p.y = sy * TS - p.h - 8; Game.checkHazards(p);
    out.safeAbove = p.hp === hp;
    Camera.x = Math.max(0, sx * TS - W / 2); Camera.y = Math.max(0, sy * TS - H * 0.6);
    return out;
  });
  assert.deepEqual(r.tilesets, { jungle: 'klasyczne', beach: 'klasyczne', city: true, cave: 'klasyczne', tower: 'klasyczne' });
  assert.deepEqual(r.size, [16, 9]);
  assert.ok(r.opaque > 40);
  assert.equal(r.red, 0, 'gwiazdki bez czerwonej podstawy');
  assert.equal(r.spikes, 10);
  assert.ok(r.hurt, 'kolec nadal rani');
  assert.ok(r.safeAbove, 'tuż nad kolcem bezpiecznie');
  await g.step(2);
  await g.shot('city-star-spikes');
  assert.deepEqual(g.errors, []);
});
