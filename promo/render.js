// Renderuje awers i rewers kartki reklamowej do PNG (A5, 300 dpi). Użycie: node promo/render.js
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const caches = path.join(require('os').homedir(), 'Library/Caches/ms-playwright');
const dir = fs.readdirSync(caches).filter(d => d.startsWith('chromium_headless_shell-')).sort().pop();
const exe = process.env.CHROME_PATH || path.join(caches, dir, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell');

(async () => {
  const browser = await chromium.launch({ executablePath: exe });
  const page = await browser.newPage({ viewport: { width: 1748, height: 2480 } });
  for (const [html, png] of [['front.html', 'kartka-awers.png'], ['back.html', 'kartka-rewers.png']]) {
    await page.goto('file://' + path.join(__dirname, html));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(__dirname, png) });
    console.log('zapisano', png);
  }
  await browser.close();
})();
