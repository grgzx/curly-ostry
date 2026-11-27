const ROWS = 14;

class Level {
  constructor(def) {
    this.name = def.name;
    this.tileset = def.tileset;
    this.w = def.w;
    this.h = def.h || ROWS;
    this.grid = [];
    for (let y = 0; y < this.h; y++) this.grid.push(new Array(this.w).fill('.'));
    this.things = [];
    this.start = { x: 2, y: 8 };
    this.checkpoint = null;
    def.build(this);
  }
  set(x, y, ch) { if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.grid[y][x] = ch; }
  get(x, y) {
    if (x < 0 || x >= this.w) return '#';
    if (y < 0) return '.';
    if (y >= this.h) return '.';
    return this.grid[y][x];
  }
  solid(x, y) { const c = this.get(x, y); return c === '#' || c === 'G' || c === 'B'; }
  oneWay(x, y) { const c = this.get(x, y); return c === '=' || c === 'L'; }
  hazard(x, y) { return this.get(x, y) === '^'; }
  water(x, y) { return this.get(x, y) === '~'; }

  ground(x0, x1, top) {
    for (let x = x0; x <= x1; x++) {
      this.set(x, top, 'G');
      for (let y = top + 1; y < this.h; y++) this.set(x, y, '#');
    }
  }
  pit(x0, x1) { for (let x = x0; x <= x1; x++) for (let y = 0; y < this.h; y++) this.set(x, y, '.'); }
  plat(x, y, len, ch) { for (let i = 0; i < len; i++) this.set(x + i, y, ch || '='); }
  wall(x, y0, y1) { for (let y = y0; y <= y1; y++) this.set(x, y, '#'); }
  water_(x0, x1, top) { for (let x = x0; x <= x1; x++) for (let y = top; y < this.h; y++) this.set(x, y, '~'); }
  log(x, y, len) { this.plat(x, y, len, 'L'); }
  cliff(x0, x1, y1) { for (let x = x0; x <= x1; x++) for (let y = 0; y <= y1; y++) this.set(x, y, '#'); }
  waterfall(x0, x1, top, bottom) { for (let x = x0; x <= x1; x++) for (let y = top; y <= (bottom === undefined ? this.h - 1 : bottom); y++) this.set(x, y, 'W'); }
  spikes(x0, x1, y) { for (let x = x0; x <= x1; x++) this.set(x, y, '^'); }
  add(type, x, y, extra) { this.things.push(Object.assign({ type, x: x * TS, y: y * TS }, extra || {})); }
  row(type, x0, n, y, step) { for (let i = 0; i < n; i++) this.add(type, x0 + i * (step || 1), y); }
}

const LEVELS = [];

LEVELS.push({
  name: 'Dżungla: Prosta Ścieżka',
  tileset: 'jungle',
  w: 260,
  h: 32,
  build(L) {
    L.ground(0, 39, 28);
    L.ground(40, 80, 12);
    L.ground(81, 99, 20);
    L.ground(105, 125, 20);
    L.ground(126, 165, 8);
    L.ground(173, 200, 8);
    L.ground(201, 227, 28);
    L.ground(233, 259, 12);
    L.waterfall(81, 81, 12, 19);
    L.waterfall(166, 166, 8);
    L.waterfall(201, 201, 8, 27);
    L.start = { x: 2, y: 26 };

    [[26, 'R'], [24, 'L'], [22, 'R'], [20, 'L'], [18, 'R'], [16, 'L'], [14, 'R']].forEach(([r, s]) => L.log(s === 'R' ? 36 : 30, r, 4));
    [[18, 'R'], [16, 'L'], [14, 'R'], [12, 'L'], [10, 'R']].forEach(([r, s]) => L.log(s === 'R' ? 122 : 115, r, 4));

    L.log(55, 10, 3);
    L.log(68, 10, 3);
    L.log(135, 5, 4);
    L.log(146, 5, 3);
    L.log(180, 5, 3);
    L.log(190, 5, 3);
    L.log(212, 25, 4);
    L.log(245, 9, 3);

    L.spikes(62, 63, 11);
    L.spikes(74, 75, 11);
    L.spikes(88, 89, 19);
    L.spikes(110, 111, 19);
    L.spikes(150, 151, 7);
    L.spikes(158, 158, 7);
    L.spikes(186, 187, 7);
    L.spikes(208, 209, 27);
    L.spikes(218, 219, 27);
    L.spikes(246, 247, 11);

    L.add('mplat', 100, 20, { w: 3, axis: 'x', range: 2, speed: 0.55 });
    L.add('mplat', 229, 28, { w: 3, axis: 'y', range: 16, speed: 0.6 });
    L.add('vine', 164, 3, { len: 56 });
    L.add('vine', 168, 3, { len: 56 });
    L.add('vine', 171, 3, { len: 56 });

    for (const x of [14, 24]) L.add('dachshund', x, 27);
    for (const x of [46, 52, 60, 66, 72, 78]) L.add('dachshund', x, 11);
    for (const x of [85, 92, 96]) L.add('dachshund', x, 19);
    for (const x of [108, 113, 118]) L.add('dachshund', x, 19);
    for (const x of [130, 138, 142, 148, 154, 160]) L.add('dachshund', x, 7);
    for (const x of [176, 183, 193, 197]) L.add('dachshund', x, 7);
    for (const x of [205, 214, 222]) L.add('dachshund', x, 27);
    for (const x of [238, 243, 250, 254]) L.add('dachshund', x, 11);

    L.add('gift', 31, 19);
    L.add('gift', 56, 8);
    L.add('gift', 116, 11);
    L.add('gift', 136, 3);
    L.add('gift', 213, 24);
    L.add('heart', 32, 15);
    L.add('heart', 69, 9);
    L.add('heart', 90, 18);
    L.add('heart', 117, 15);
    L.add('heart', 156, 6);
    L.add('heart', 196, 6);
    L.add('heart', 224, 26);
    L.add('checkpoint', 42, 10, { n: 1 });
    L.add('checkpoint', 84, 18, { n: 2 });
    L.add('checkpoint', 128, 6, { n: 3 });
    L.add('checkpoint', 175, 6, { n: 4 });
    L.add('checkpoint', 203, 26, { n: 5 });
    L.add('checkpoint', 235, 10, { n: 6 });
    L.add('candle', 256, 10);
  },
});

LEVELS.push({
  name: 'Dżungla: Ogonowe Huśtawki',
  tileset: 'jungle',
  w: 232,
  build(L) {
    L.ground(0, 22, 11);
    L.ground(31, 50, 11);
    L.ground(61, 80, 10);
    L.ground(89, 115, 11);
    L.ground(126, 150, 11);
    L.ground(161, 185, 10);
    L.ground(194, 231, 11);
    L.start = { x: 2, y: 9 };

    L.add('vine', 27, 6, { len: 40 });
    L.add('vine', 54, 6, { len: 40 });
    L.add('vine', 58, 6, { len: 40 });
    L.add('vine', 85, 6, { len: 40 });
    L.add('vine', 119, 6, { len: 40 });
    L.add('vine', 123, 6, { len: 40 });
    L.add('vine', 154, 5, { len: 40 });
    L.add('vine', 158, 5, { len: 40 });
    L.add('vine', 190, 6, { len: 40 });

    L.plat(36, 8, 4);
    L.plat(70, 7, 3);
    L.plat(94, 9, 3);
    L.plat(99, 7, 3);
    L.plat(104, 5, 9);
    L.plat(140, 8, 4);
    L.plat(178, 7, 4);
    L.spikes(44, 45, 10);
    L.spikes(135, 136, 10);
    L.spikes(172, 173, 9);

    L.add('dachshund', 14, 10);
    L.add('dachshund', 40, 10);
    L.add('dachshund', 47, 10);
    L.add('dachshund', 66, 9);
    L.add('dachshund', 74, 9);
    L.add('dachshund', 96, 10);
    L.add('dachshund', 108, 10);
    L.add('dachshund', 130, 10);
    L.add('dachshund', 144, 10);
    L.add('dachshund', 148, 10);
    L.add('dachshund', 165, 9);
    L.add('dachshund', 170, 9);
    L.add('dachshund', 181, 9);
    L.add('dachshund', 200, 10);
    L.add('dachshund', 207, 10);
    L.add('dachshund', 214, 10);
    L.add('dachshund', 222, 10);

    L.add('gift', 37, 7);
    L.add('gift', 100, 6);
    L.add('gift', 141, 7);
    L.add('gift', 180, 6);
    L.add('heart', 72, 6);
    L.add('heart', 142, 7);
    L.add('slot1', 105, 3);
    L.add('slot2', 110, 3);
    L.add('checkpoint', 92, 9);
    L.add('checkpoint', 165, 8);
    L.add('candle', 228, 9);
  },
});

function loadLevel(i) {
  return new Level(LEVELS[i]);
}
