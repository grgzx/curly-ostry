// Składa PNG kartki w PDF-y do druku. Użycie: node promo/pdf.js (najpierw node promo/render.js)
//   kartka-6na-A4.pdf: A4 poziomo, 3×2 kartki, strona 1 = awersy, strona 2 = rewersy (druk dwustronny; układ jest
//                      symetryczny, więc działa przy odwracaniu po długiej i po krótkiej krawędzi), znaczniki cięcia
//   kartka-A5.pdf:     jedna kartka A5 na stronę (awers, rewers)
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const caches = path.join(require('os').homedir(), 'Library/Caches/ms-playwright');
const dir = fs.readdirSync(caches).filter(d => d.startsWith('chromium_headless_shell-')).sort().pop();
const exe = process.env.CHROME_PATH || path.join(caches, dir, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell');
const img = n => 'file://' + path.join(__dirname, n);

const COLS = 3, ROWS = 2, CH = 99, CW = CH * 1748 / 2480, PW = 297, PH = 210;
const GX = (PW - COLS * CW) / 2, GY = (PH - ROWS * CH) / 2, TICK = 3;

function sheet(png) {
  let h = '<section class="s">';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    h += `<img src="${img(png)}" style="left:${GX + c * CW}mm;top:${GY + r * CH}mm;width:${CW}mm;height:${CH}mm">`;
  }
  const line = (x, y, w, hh) => `<i style="left:${x}mm;top:${y}mm;width:${w}mm;height:${hh}mm"></i>`;
  for (let c = 0; c <= COLS; c++) {
    h += line(GX + c * CW - 0.1, 0, 0.2, Math.min(GY, TICK + 1)) + line(GX + c * CW - 0.1, PH - Math.min(GY, TICK + 1), 0.2, Math.min(GY, TICK + 1));
  }
  for (let r = 0; r <= ROWS; r++) {
    h += line(GX - 8, GY + r * CH - 0.1, 8 - 1, 0.2) + line(GX + COLS * CW + 1, GY + r * CH - 0.1, 8 - 1, 0.2);
  }
  return h + '</section>';
}

const doc = (css, body) => `<!doctype html><meta charset="utf-8"><style>${css}</style>${body}`;
const BASE = '*{margin:0;padding:0}html,body{background:#fff}.s{position:relative;page-break-after:always;overflow:hidden}.s:last-child{page-break-after:auto}img{position:absolute;display:block}i{position:absolute;background:#000}';

(async () => {
  const browser = await chromium.launch({ executablePath: exe });
  const page = await browser.newPage();
  const make = async (html, file) => {
    const f = path.join(__dirname, '_tmp.html');
    fs.writeFileSync(f, html);
    await page.goto('file://' + f);
    await page.waitForTimeout(300);
    await page.pdf({ path: path.join(__dirname, file), preferCSSPageSize: true, printBackground: true });
    fs.unlinkSync(f);
    console.log('zapisano', file);
  };
  await make(doc(BASE + `@page{size:${PW}mm ${PH}mm;margin:0}.s{width:${PW}mm;height:${PH}mm}`, sheet('kartka-awers.png') + sheet('kartka-rewers.png')), 'kartka-6na-A4.pdf');
  const a5 = n => `<section class="s"><img src="${img(n)}" style="left:0;top:0;width:148mm;height:210mm"></section>`;
  await make(doc(BASE + '@page{size:148mm 210mm;margin:0}.s{width:148mm;height:210mm}', a5('kartka-awers.png') + a5('kartka-rewers.png')), 'kartka-A5.pdf');
  await browser.close();
})();
