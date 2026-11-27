const ROWS = 14;

class Level {
  constructor(def) {
    this.name = def.name;
    this.tileset = def.tileset;
    this.w = def.w;
    this.h = ROWS;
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
  oneWay(x, y) { return this.get(x, y) === '='; }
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
  spikes(x0, x1, y) { for (let x = x0; x <= x1; x++) this.set(x, y, '^'); }
  add(type, x, y, extra) { this.things.push(Object.assign({ type, x: x * TS, y: y * TS }, extra || {})); }
  row(type, x0, n, y, step) { for (let i = 0; i < n; i++) this.add(type, x0 + i * (step || 1), y); }
}

const LEVELS = [];

LEVELS.push({
  name: 'Dżungla: Prosta Ścieżka',
  tileset: 'jungle',
  w: 150,
  build(L) {
    L.ground(0, 30, 11);
    L.ground(34, 60, 11);
    L.ground(34, 44, 10);
    L.ground(64, 90, 11);
    L.ground(94, 120, 10);
    L.ground(124, 149, 11);
    L.start = { x: 2, y: 9 };
    L.plat(18, 8, 4);
    L.plat(48, 8, 5);
    L.plat(76, 8, 4);
    L.plat(104, 7, 5);
    L.add('heart', 49, 6);
    L.add('heart', 106, 5);
    L.add('dachshund', 14, 10);
    L.add('dachshund', 40, 9);
    L.add('dachshund', 70, 10);
    L.add('dachshund', 100, 9);
    L.add('dachshund', 130, 10);
    L.add('checkpoint', 66, 9);
    L.add('gift', 52, 6);
    L.add('gift', 79, 7);
    L.add('gift', 109, 6);
    L.add('candle', 145, 9);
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

    L.add('hook', 27, 6);
    L.add('hook', 54, 6);
    L.add('hook', 58, 6);
    L.add('hook', 85, 6);
    L.add('hook', 119, 6);
    L.add('hook', 123, 6);
    L.add('hook', 154, 5);
    L.add('hook', 158, 5);
    L.add('hook', 190, 6);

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
    L.add('slot', 108, 3);
    L.add('checkpoint', 92, 9);
    L.add('checkpoint', 165, 8);
    L.add('candle', 228, 9);
  },
});

function loadLevel(i) {
  return new Level(LEVELS[i]);
}
