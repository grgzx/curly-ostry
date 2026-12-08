const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { start } = require('./serve');

function findHeadlessShell() {
  const root = path.join(require('os').homedir(), 'Library/Caches/ms-playwright');
  try {
    const dir = fs.readdirSync(root).filter(d => d.startsWith('chromium_headless_shell-')).sort().pop();
    if (!dir) return null;
    const exe = path.join(root, dir, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell');
    return fs.existsSync(exe) ? exe : null;
  } catch (e) { return null; }
}
const CHROME = process.env.CHROME_PATH || findHeadlessShell() || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = path.join(__dirname, 'out');

async function launch(opts = {}) {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await start(0);
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: CHROME, headless: opts.headless !== false, args: ['--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 1152, height: 648 }, serviceWorkers: opts.serviceWorkers || 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', r => errors.push('request failed: ' + r.url()));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(url);
  await page.waitForFunction(() => typeof Game !== 'undefined');
  if (opts.xmas !== true) await page.evaluate(() => { Xmas.forceMonth = 0; });
  if (opts.skipIntro !== false) await page.evaluate(() => {
    Save.update(s => { s.introSeen = true; });
    const begin = Game.begin.bind(Game);
    Game.begin = (two) => begin(two, false);
  });
  return {
    page, context, errors, url,
    async close() { await browser.close(); server.close(); },
    async shot(name) { await page.screenshot({ path: path.join(OUT, name + '.png') }); },
    state: () => page.evaluate(() => {
      const p = Game.players[0];
      return {
        state: Game.state, paused: Game.paused, level: Game.levelIndex, gifts: Game.gifts, maxHp: Game.maxHp,
        players: Game.players.map(q => ({ x: q.x, y: q.y, hp: q.hp, dead: q.dead, onGround: q.onGround, hook: !!q.hook, dashT: q.dashT })),
        enemies: Game.enemies.filter(e => !e.dead).length,
        p1: p ? { x: p.x, y: p.y } : null,
      };
    }),
    hold: (code) => page.keyboard.down(code),
    release: (code) => page.keyboard.up(code),
    async tap(code, ms = 60) { await page.keyboard.down(code); await page.waitForTimeout(ms); await page.keyboard.up(code); },
    wait: ms => page.waitForTimeout(ms),
    step: n => page.evaluate(n => Engine.step(n), n),
  };
}

module.exports = { launch, OUT };
