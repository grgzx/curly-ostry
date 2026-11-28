const ROWS = 14;

class Level {
  constructor(def) {
    const { build, things, grid, ...flags } = def;
    Object.assign(this, flags);
    this.h = def.h || ROWS;
    this.boss = !!def.boss;
    this.bg = def.bg || def.tileset;
    this.grid = [];
    for (let y = 0; y < this.h; y++) this.grid.push(new Array(this.w).fill('.'));
    this.things = [];
    this.start = def.start || { x: 2, y: 8 };
    this.checkpoint = def.checkpoint || null;
    build(this);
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

function loadLevel(i) {
  return new Level(LEVELS[i]);
}
