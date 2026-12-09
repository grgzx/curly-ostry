// Renders the install icons from the in-game Curly sprite: node tools/icons.js
const { launch } = require('../tests/helper');
const fs = require('fs');
const path = require('path');

(async () => {
  const g = await launch();
  const out = await g.page.evaluate(() => {
    const draw = (size, pad) => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const bg = x.createLinearGradient(0, 0, 0, size);
      bg.addColorStop(0, '#4f86f5'); bg.addColorStop(0.72, '#2f63c9'); bg.addColorStop(1, '#14081e');
      x.fillStyle = bg; x.fillRect(0, 0, size, size);
      x.fillStyle = '#2f9a3a'; x.fillRect(0, Math.round(size * 0.78), size, size);
      x.fillStyle = '#c9951c'; x.fillRect(0, Math.round(size * 0.78), size, Math.max(2, Math.round(size * 0.02)));
      const s = Sprites.curly.standR, k = Math.floor(size * (1 - 2 * pad) / s.height);
      x.drawImage(s, Math.round((size - s.width * k) / 2), Math.round(size * 0.78 - s.height * k + size * 0.03), s.width * k, s.height * k);
      return c.toDataURL('image/png').split(',')[1];
    };
    return { 'icon-192.png': draw(192, 0.12), 'icon-512.png': draw(512, 0.12), 'icon-maskable-512.png': draw(512, 0.22), 'apple-touch-icon.png': draw(180, 0.12) };
  });
  for (const [name, b64] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(b64, 'base64'));
  console.log(Object.keys(out).join(' '));
  await g.close();
})();
