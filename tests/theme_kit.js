// Skróty obrazu elementów trasy dżungli. Referencje zdjęto z wersji sprzed motywów
// i muszą się nie zmienić; po zmianie układu poziomów 1-2 odśwież hashe kadrów.
const JUNGLE_HASHES = () => {
  const realNow = Date.now;
  Date.now = () => 1234567;
  try {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const hash = () => {
      const px = ctx.getImageData(0, 0, W, H).data;
      let h = 2166136261;
      for (let k = 0; k < px.length; k++) { h ^= px[k]; h = Math.imul(h, 16777619) >>> 0; }
      return h.toString(16);
    };
    const out = {};
    for (const id of ['jungle-1', 'jungle-2']) {
      Game.start(LEVELS.findIndex(l => l.id === id), false);
      const L = Game.level;
      let wx = null, wy = null;
      for (let y = 0; y < L.h && wx === null; y++) for (let x = 0; x < L.w; x++) if (L.get(x, y) === 'W') { wx = x; wy = y; break; }
      let lx = null, ly = null;
      for (let y = 0; y < L.h && lx === null; y++) for (let x = 0; x < L.w; x++) if (L.get(x, y) === 'L') { lx = x; ly = y; break; }
      const focus = {
        vine: L.things.find(t => t.type === 'vine'),
        mplat: L.things.find(t => t.type === 'mplat'),
        log: { x: lx * TS, y: ly * TS },
        fall: { x: wx * TS, y: wy * TS },
      };
      for (const k of Object.keys(focus)) {
        Camera.x = Math.max(0, focus[k].x - W / 2); Camera.y = Math.max(0, focus[k].y - H / 2);
        ctx.clearRect(0, 0, W, H);
        drawBackground(ctx, L);
        drawTiles(ctx, L);
        for (const m of Game.platforms) m.draw(ctx);
        for (const t of L.things) { const d = THINGS[t.type]; if (t.type !== 'coin' && d && d.draw) d.draw(ctx, t, Game); }
        out[id + ':' + k] = hash();
      }
    }

    Game.start(LEVELS.findIndex(l => l.id === 'jungle-1'), false);
    Camera.x = 0; Camera.y = 0;
    ctx.clearRect(0, 0, W, H);
    const tiles = buildTiles('jungle');
    Object.values(tiles).forEach((img, i) => ctx.drawImage(img, i * 20, 4));
    drawVine(ctx, { x: 60, y: 30, len: 90 }, [], 100);
    drawVine(ctx, { x: 100, y: 30, len: 50 }, [], 300);
    drawLogTile(ctx, 130, 40, true, false); drawLogTile(ctx, 146, 40, false, false); drawLogTile(ctx, 162, 40, false, true);
    const mp = new MovingPlatform({ x: 200, y: 60, w: 3, range: 2 });
    mp.draw(ctx);
    new MovingPlatform({ x: 200, y: 90, w: 5, range: 2 }).draw(ctx);
    for (let f = 0; f < 4; f++) drawWaterfallTile(ctx, 260 + f * 16, 100, f);
    out.sheet = hash();
    return out;
  } finally {
    Date.now = realNow;
  }
};

module.exports = { JUNGLE_HASHES };
