const assert = require('node:assert/strict');

// Analiza poziomu w przeglądarce: struktura, granice, wmurowania
// i wykonalność trasy (BFS po miejscach do stania, skoki i liany
// według limitów fizyki: 3 kafle w dal, 2 kafle w górę, liana w zasięgu 6).
const ANALYZE = () => {
  const L = Game.level;
  const errors = [];
  const counts = {};
  for (const t of L.things) counts[t.type] = (counts[t.type] || 0) + 1;

  const bridgeCells = new Set();
  for (const b of L.things) if (b.type === 'bridge') for (let i = 0; i < (b.w || 6); i++) bridgeCells.add((Math.round(b.x / TS) + i) + ',' + Math.round(b.y / TS));
  const standOn = (x, y) => bridgeCells.has(x + ',' + y) || ('G#B=Li'.includes(L.get(x, y)) && L.get(x, y) !== '.');
  const nodes = [];
  const byKey = new Map();
  const addNode = (x, y) => {
    const k = x + ',' + y;
    if (byKey.has(k) || x < 0 || x >= L.w || y < 1 || y >= L.h) return;
    const n = { x, y };
    byKey.set(k, n);
    nodes.push(n);
  };
  for (let x = 0; x < L.w; x++) for (let y = 1; y < L.h; y++) {
    if ('#GB^~W'.includes(L.get(x, y))) continue;
    if ('#GB'.includes(L.get(x, y - 1))) continue;
    if (!standOn(x, y + 1)) continue;
    addNode(x, y);
  }
  // ruchome platformy: pasy kolumn, po których jeżdżą
  for (const m of L.things.filter(t => t.type === 'mplat')) {
    const w = m.w || 3, range = m.range || 2;
    if ((m.axis || 'x') === 'y') {
      const x0 = Math.round(m.x / TS), x1 = Math.round((m.x + w * TS) / TS) - 1;
      const yLow = Math.round(m.y / TS) - 1, yHigh = Math.round((m.y - range * TS) / TS) - 1;
      for (let x = x0; x <= x1; x++) for (let y = yHigh; y <= yLow; y++) addNode(x, y);
    } else {
      const x0 = Math.round(m.x / TS), x1 = Math.round((m.x + (w + range) * TS) / TS);
      const y = Math.round(m.y / TS) - 1;
      for (let x = x0; x <= x1; x++) addNode(x, y);
    }
  }

  const adj = new Map(nodes.map(n => [n.x + ',' + n.y, []]));
  const edges = [];
  const link = (a, b) => {
    adj.get(a.x + ',' + a.y).push(b);
    adj.get(b.x + ',' + b.y).push(a);
    edges.push([a, b]);
  };
  for (const n of nodes) {
    for (let dx = -5; dx <= 5; dx++) for (let dy = -2; dy <= 12; dy++) {
      if (dx === 0 && dy === 0) continue;
      const m = byKey.get((n.x + dx) + ',' + (n.y + dy));
      if (!m) continue;
      const adx = Math.abs(dx);
      let ok = false;
      if (dy === 0) ok = adx <= 4;
      else if (dy === -1 || dy === -2) ok = adx <= 3;
      else if (dy === 1 || dy === 2) ok = adx <= 4;
      else ok = adx <= 5;
      if (ok) link(n, m);
    }
  }
  // liany: z węzła w zasięgu 96 px można się przełapać na węzeł w zasięgu liny
  for (const v of L.things.filter(t => t.type === 'vine')) {
    const ax = v.x + 4, ay = v.y + 4, len = v.len || 40;
    const near = nodes.filter(n => {
      const px = n.x * TS + 8, py = (n.y + 1) * TS - 10;
      return Math.hypot(ax - px, ay - py) < 96 && ay <= py + 4;
    });
    for (const a of near) for (const b of nodes) {
      const bx = b.x * TS + 8, by = (b.y + 1) * TS - 10;
      if (Math.hypot(ax - bx, ay - by) <= len + 80 && by >= ay - 50) link(a, b);
    }
  }

  const startNode = byKey.get(L.start.x + ',' + L.start.y) ||
    nodes.find(n => Math.abs(n.x - L.start.x) <= 2 && Math.abs(n.y - L.start.y) <= 2);
  if (!startNode) errors.push('brak węzła startu');
  const seen = new Set(startNode ? [startNode] : []);
  const queue = startNode ? [startNode] : [];
  while (queue.length) {
    const n = queue.shift();
    for (const m of adj.get(n.x + ',' + n.y)) if (!seen.has(m)) { seen.add(m); queue.push(m); }
  }

  // rzeczy: w granicach, nie wmurowane, osiągalne (stojąc albo w locie)
  const reach = {};
  const giftIdx = new Map();
  const coinIdx = new Map();
  for (const t of L.things) {
    const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
    if (t.x < 0 || t.y < 0 || t.x >= L.w * TS - 12 || t.y >= L.h * TS - 14) {
      errors.push('poza granicami: ' + t.type + ' @' + tx + ',' + ty);
      continue;
    }
    if (ENEMY_DEFS[t.type]) {
      if (L.solid(tx, ty)) errors.push('wróg w skale: ' + t.type + ' @' + tx + ',' + ty);
      if (!ENEMY_DEFS[t.type].fly) {
        const wide = ENEMY_DEFS[t.type].w > 16 ? 1 : 0;
        let ground = false;
        for (let c = tx; c <= tx + wide; c++) {
          if (standOn(c, ty + 1) || standOn(c, ty + 2)) ground = true;
        }
        if (!ground) errors.push('wróg bez gruntu: ' + t.type + ' @' + tx + ',' + ty);
      }
      continue;
    }
    if (t.type === 'mplat' || t.type === 'vine' || t.type === 'gate' || t.type === 'puzzle' || t.type === 'crack' || t.type === 'dirt' || t.type === 'bridge' || t.type === 'ice' || t.type === 'cannon' || t.type === 'nutgate' || t.type === 'lock' || t.type === 'magnet') continue; // krata stoi w murze, pokój to prostokąt
    if (L.solid(tx, ty)) errors.push('wmurowany: ' + t.type + ' @' + tx + ',' + ty);
    let hit = false;
    for (const n of seen) {
      const px = n.x * TS + 3, py = (n.y + 1) * TS - 20;
      if (px < t.x + 12 && px + 10 > t.x && py < t.y + 14 && py + 20 > t.y) { hit = true; break; }
    }
    if (!hit) {
      for (const [a, b] of edges) {
        if (!seen.has(a) && !seen.has(b)) continue;
        if (a.y === b.y && Math.abs(a.x - b.x) <= 1) continue; // krok pieszo nie ma łuku
        const lox = Math.min(a.x, b.x) - 1, hix = Math.max(a.x, b.x) + 1;
        const loy = Math.min(a.y, b.y) - 4, hiy = Math.max(a.y, b.y) + 1;
        if (tx >= lox && tx <= hix && ty >= loy && ty <= hiy) { hit = true; break; }
      }
    }
    let key = t.type;
    if (t.type === 'checkpoint') key += t.n;
    if (t.type === 'gift') { giftIdx.set(t, giftIdx.size); key += giftIdx.get(t); }
    if (t.type === 'coin') { coinIdx.set(t, coinIdx.size); key += coinIdx.get(t); }
    reach[key] = hit;
  }

  const sx = Math.floor(L.start.x), sy = Math.floor(L.start.y);
  return {
    name: L.name, w: L.w, h: L.h, counts, errors, reach,
    startSolid: [1, 2, 3].some(d => L.solid(sx, sy + d) || L.oneWay(sx, sy + d)),
    startFree: !L.solid(sx, sy),
    nodeCount: nodes.length,
  };
};

// Wspólny zestaw sprawdzeń jednego poziomu (do użycia w osobnym pliku testu poziomu).
// opts: { minW, minH, minCheckpoints, minGifts, minHearts, minNodes, tag }
async function checkLevel(t, g, id, opts = {}) {
  const o = Object.assign({ minW: 220, minH: 32, minCheckpoints: 5, minGifts: 5, minHearts: 6, minNodes: 200, tag: id }, opts);
  const e0 = g.errors.length;
  const idx = await g.page.evaluate(id => LEVELS.findIndex(l => l.id === id), id);
  assert.ok(idx >= 0, 'poziom ' + id + ' jest zarejestrowany');
  await g.page.evaluate(i => Game.start(i, false), idx);
  await g.wait(500);
  assert.equal((await g.state()).state, 'play');
  const info = await g.page.evaluate(ANALYZE);
  assert.equal(info.counts.candle, 1, 'jedna świeczka');
  assert.ok(info.startSolid, 'start na solidnym gruncie');
  assert.ok(info.startFree, 'start nie jest w skale');
  assert.ok(info.counts.checkpoint >= o.minCheckpoints, 'checkpointy: ' + info.counts.checkpoint);
  assert.ok(info.counts.gift >= o.minGifts, 'prezenty: ' + info.counts.gift);
  assert.ok(info.counts.heart >= o.minHearts, 'serca: ' + info.counts.heart);
  assert.ok(info.w >= o.minW, 'szerokość: ' + info.w);
  assert.ok(info.h >= o.minH, 'wysokość: ' + info.h);
  assert.ok(info.nodeCount > o.minNodes, 'miejsc do stania: ' + info.nodeCount);
  assert.deepEqual(info.errors, [], 'struktura poziomu');
  assert.ok(info.reach.candle, 'świeczka osiągalna');
  for (let c = 1; c <= info.counts.checkpoint; c++) assert.ok(info.reach['checkpoint' + c], 'checkpoint ' + c + ' osiągalny');
  for (let gi = 0; gi < info.counts.gift; gi++) assert.ok(info.reach['gift' + gi], 'prezent ' + gi + ' osiągalny');
  for (const k of Object.keys(info.reach)) assert.ok(info.reach[k], k + ' osiągalny');
  assert.deepEqual(g.errors.slice(e0), [], 'brak błędów konsoli');
  const spots = await g.page.evaluate(() => {
    const l = Game.level;
    const cps = l.things.filter(t => t.type === 'checkpoint');
    const candle = l.things.find(t => t.type === 'candle');
    return [l.start, cps[Math.floor(cps.length / 2)], candle].map(p => ({ x: p.x, y: p.y }));
  });
  for (let s = 0; s < spots.length; s++) {
    await g.page.evaluate(p => {
      const pl = Game.players[0];
      pl.invuln = 1e9; pl.x = p.x; pl.y = p.y - 20; pl.vx = 0; pl.vy = 0;
      Camera.x = Math.max(0, Math.min(Game.level.w * TS - W, p.x - W / 2));
    }, spots[s]);
    await g.wait(700);
    await g.shot(o.tag + '-' + 'abc'[s]);
  }
  await g.page.evaluate(() => { Game.players[0].invuln = 0; });
  assert.deepEqual(g.errors.slice(e0), [], 'brak błędów po zrzutach');
  return info;
}

module.exports = { ANALYZE, checkLevel };
