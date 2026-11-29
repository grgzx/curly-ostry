// Kartka między poziomami: zwierzak z ukończonego poziomu i jedno żartobliwe zdanie.
// DATA ma po jednym wpisie na poziom (kolejność LEVEL_ORDER), każde zdanie to dwie linie po najwyżej 36 znaków.
const Card = (() => {
  const LOCK = 60;
  const DATA = [
    { sprite: 'dachshund', lines: ['Kong zwerbował mnie na ochroniarza.', 'Płaci kością. Kości nie widać.'] },
    { sprite: 'parrot', lines: ['Kong płaci mi za wołanie „TORT!”.', 'Nie wiem czemu, ale płaci. TORT!'] },
    { sprite: 'dachshund', lines: ['W ogłoszeniu było „duży i długi”.', 'Zgłosiłem się. Jestem bardzo długi.'] },
    { sprite: 'frog', lines: ['Kong spytał, kto umie skakać.', 'Zgłosiłem się. Nie spytał dokąd.'] },
    { sprite: 'dachshund2', lines: ['Kong kazał mi biegać szybciej.', 'Więc się turlam. Wychodzi szybciej.'] },
    { sprite: 'jrt', lines: ['Kong obiecał mi watę cukrową.', 'Od tego czasu nie umiem usiedzieć.'] },
    { sprite: 'hedgehog', lines: ['Kong kazał mi pilnować neonów.', 'Dotknąłem jednego. Teraz błyszczę.'] },
    { sprite: 'dachshund', lines: ['Kong chciał kogoś do wąskich nor.', 'Jamnik pasuje. Ogon trochę mniej.'] },
    { sprite: 'frog', lines: ['Kong obiecał mi wielki staw.', 'Jest kałuża. Ale za to głęboka.'] },
    { sprite: 'parrot', lines: ['Kong kazał mi wołać „Stój, tort!”.', 'Sam nigdy nie stoi. Ucieka z nim.'] },
    { sprite: 'kong', lines: ['Banany? Poproszę. Tort oddam,', 'ale dopiero po jeszcze jednym.'] },
  ];


  let index = 0, t = 0, onClose = null, pending = false, active = false;

  function text(i) { return DATA[i].lines.join(' '); }

  function show(game, i, cb) {
    index = i; t = 0; onClose = cb; pending = false; active = true;
    game.state = 'card';
  }

  function close() {
    active = false;
    const cb = onClose; onClose = null;
    if (cb) cb();
  }

  function update() {
    if (!active) return;
    t++;
    const tap = pending; pending = false;
    if (Engine.keyHit('Escape')) return close();
    if (t >= LOCK && (tap || Engine.anyKeyHit())) close();
  }

  function ink(ctx, str, x, y, color) {
    ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  }

  function sprite(name) {
    if (name === 'kong') return { img: Intro.kongSprite(), k: 1 };
    if (name === 'dachshund' || name === 'dachshund2') return { img: Sprites[Math.floor(t / 20) % 2 ? 'dachshund2' : 'dachshund'], k: 4 };
    return { img: Sprites[name], k: 4 };
  }

  function draw(ctx) {
    const d = DATA[index];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2a1a5a'); g.addColorStop(1, '#5a2a7a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 12; i++) ctx.fillRect(10 + i * 32, 6 + (i % 2) * 6, 3, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(48, 22, 296, 168);
    ctx.fillStyle = '#5a3410'; ctx.fillRect(44, 18, 296, 168);
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(46, 20, 292, 164);
    ctx.fillStyle = '#e0392b'; ctx.fillRect(189, 12, 7, 7);
    ctx.fillStyle = '#ff9f9f'; ctx.fillRect(190, 13, 2, 2);

    ink(ctx, 'Kartka z poziomu ' + (index + 1), W / 2, 28, '#7a3a5a');
    ink(ctx, LEVELS[index] ? LEVELS[index].name : '', W / 2, 40, '#5a3410');

    const s = sprite(d.sprite);
    s.k = Math.max(1, Math.min(s.k, Math.floor(58 / s.img.height)));
    const w = s.img.width * s.k, h = s.img.height * s.k;
    const bob = Math.round(Math.abs(Math.sin(t * 0.12)) * 3);
    ctx.fillStyle = '#e8d4a8'; ctx.fillRect(W / 2 - w / 2 - 4, 112, w + 8, 4);
    ctx.drawImage(s.img, Math.round(W / 2 - w / 2), 112 - h - bob + footPad(s.img) * s.k, w, h);

    ctx.fillStyle = '#5a3410'; ctx.fillRect(62, 126, 260, 40);
    ctx.fillStyle = '#fff'; ctx.fillRect(64, 128, 256, 36);
    ctx.fillStyle = '#5a3410'; ctx.fillRect(184, 122, 16, 4);
    ctx.fillStyle = '#fff'; ctx.fillRect(186, 124, 12, 4);
    d.lines.forEach((line, i) => ink(ctx, line, W / 2, 135 + i * 13, '#2a1a3a'));

    if (t >= LOCK && Math.floor(Date.now() / 400) % 2) drawText(ctx, 'Spacja - dalej   Esc - pomiń', W / 2, H - 20, 8, '#ffd23f', 'center');
  }

  Engine.canvas.addEventListener('pointerdown', () => { if (active) pending = true; });

  return { DATA, show, update, draw, text, LOCK, get active() { return active; }, get t() { return t; }, get index() { return index; } };
})();
