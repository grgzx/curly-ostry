const ROWS = 14;

class Level {
  constructor(def) {
    this.id = def.id;
    this.name = def.name;
    this.tileset = def.tileset;
    this.w = def.w;
    this.h = def.h || ROWS;
    this.boss = !!def.boss;
    this.bg = def.bg || def.tileset;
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

const LEVEL_ORDER = ['jungle-1', 'jungle-2', 'jungle-3', 'beach-1', 'beach-2', 'city-1', 'city-2', 'cave-1', 'cave-2', 'tower-1', 'boss'];
const LEVEL_DEFS = {};
const LEVELS = [];

function defineLevel(def) {
  if (!def.id || LEVEL_DEFS[def.id]) throw new Error('Poziom bez id albo z powtórzonym id: ' + def.id);
  LEVEL_DEFS[def.id] = def;
}

function finalizeLevels() {
  for (const id of Object.keys(LEVEL_DEFS)) if (!LEVEL_ORDER.includes(id)) throw new Error('Poziom spoza LEVEL_ORDER: ' + id);
  LEVELS.length = 0;
  for (const id of LEVEL_ORDER) if (LEVEL_DEFS[id]) LEVELS.push(LEVEL_DEFS[id]);
}

defineLevel({
  id: 'jungle-1',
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

defineLevel({
  id: 'jungle-2',
  name: 'Dżungla: Ogonowe Huśtawki',
  tileset: 'jungle',
  w: 240,
  h: 32,
  build(L) {
    L.ground(0, 27, 28);
    L.ground(35, 50, 26);
    L.ground(71, 95, 14);
    L.ground(104, 125, 12);
    L.ground(147, 170, 24);
    L.ground(181, 195, 22);
    L.ground(221, 239, 8);
    L.start = { x: 2, y: 26 };

    [[51, 24], [55, 22], [59, 20], [63, 18], [67, 16]].forEach(([x, y]) => L.log(x, y, 3));
    [[127, 14], [131, 16], [135, 18], [139, 20], [143, 22]].forEach(([x, y]) => L.log(x, y, 3));
    [[197, 20], [201, 18], [205, 16], [209, 14], [213, 12], [217, 10]].forEach(([x, y]) => L.log(x, y, 3));
    L.waterfall(130, 130, 10, 23);
    L.waterfall(138, 138, 16, 23);

    L.spikes(41, 42, 25);
    L.spikes(76, 77, 13);
    L.spikes(111, 112, 11);
    L.spikes(120, 121, 11);
    L.spikes(153, 154, 23);
    L.spikes(163, 164, 23);
    L.spikes(202, 202, 17);
    L.spikes(206, 206, 15);
    L.spikes(214, 214, 11);
    L.spikes(228, 229, 7);

    L.add('vine', 29, 21, { len: 40 });
    L.add('vine', 33, 21, { len: 40 });
    L.add('vine', 158, 16, { len: 40 });
    L.add('vine', 173, 17, { len: 40 });
    L.add('vine', 177, 17, { len: 40 });
    L.add('vine', 180, 17, { len: 40 });
    L.add('mplat', 96, 14, { w: 3, axis: 'x', range: 4, speed: 0.6 });

    for (const x of [12, 20]) L.add('dachshund', x, 27);
    for (const x of [38, 45, 48]) L.add('dachshund', x, 25);
    for (const x of [75, 79, 93]) L.add('dachshund', x, 13);
    for (const x of [108, 114, 118, 123]) L.add('dachshund', x, 11);
    for (const x of [150, 156, 160, 167]) L.add('dachshund', x, 23);
    for (const x of [185, 190]) L.add('dachshund', x, 21);
    for (const x of [225, 231, 236]) L.add('dachshund', x, 7);

    L.add('slot1', 84, 12);
    L.add('slot2', 89, 12);

    L.add('gift', 31, 17);
    L.add('gift', 65, 16);
    L.add('gift', 91, 12);
    L.add('gift', 159, 18);
    L.add('gift', 178, 14);
    L.add('heart', 47, 25);
    L.add('heart', 79, 13);
    L.add('heart', 116, 11);
    L.add('heart', 157, 23);
    L.add('heart', 188, 21);
    L.add('heart', 232, 7);
    L.add('checkpoint', 36, 24, { n: 1 });
    L.add('checkpoint', 73, 12, { n: 2 });
    L.add('checkpoint', 106, 10, { n: 3 });
    L.add('checkpoint', 148, 22, { n: 4 });
    L.add('checkpoint', 183, 20, { n: 5 });
    L.add('checkpoint', 222, 6, { n: 6 });
    L.add('candle', 237, 6);
  },
});

function loadLevel(i) {
  return new Level(LEVELS[i]);
}
