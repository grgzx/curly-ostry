// Stroje małp: nakładki rysowane na gotowych klatkach z Sprites.curly / Sprites.prosty (ten sam rozmiar 20×24, ten sam hitbox).
// Współrzędne dotyczą klatki zwróconej w prawo (R); wersja L to jej odbicie.
const SKIN_FRAMES = ['stand', 'run1', 'run2', 'run3', 'jump'];
const SKIN_SWING = { stand: 0, run1: 1, run2: 0, run3: -1, jump: 0 };

function skinSleeves(r, frame, col, cuff) {
  if (frame === 'jump') {
    r(col, 3, 9, 2, 3); r(cuff, 3, 12, 2, 1);
    r(col, 15, 9, 2, 3); r(cuff, 15, 12, 2, 1);
    return;
  }
  const sw = SKIN_SWING[frame];
  r(col, 4 + sw, 12, 2, 4); r(cuff, 4 + sw, 16, 2, 1);
  r(col, 14 - sw, 12, 2, 4); r(cuff, 14 - sw, 16, 2, 1);
}

function skinTorsoShade(r) { r('rgba(0,0,0,0.22)', 12, 12, 2, 7); }

const SKIN_ART = {
  pirate(r, frame) {
    for (let y = 12; y <= 17; y++) r(y % 2 ? '#2b3f8f' : '#f4f1e8', 6, y, 8, 1);
    r('#b3121c', 6, 16, 8, 2); r('#ffd23f', 9, 16, 2, 2);
    skinTorsoShade(r);
    r('#23232b', 6, 0, 8, 1); r('#23232b', 4, 1, 12, 1); r('#23232b', 2, 2, 16, 1);
    r('#ffd23f', 3, 2, 14, 1); r('#23232b', 2, 3, 2, 1); r('#23232b', 16, 3, 2, 1);
    r('#f4f1e8', 9, 1, 2, 1);
    r('#15151a', 10, 5, 4, 4); r('#15151a', 5, 4, 5, 1);
    r('#ffd23f', 3, 8, 1, 2);
  },
  cowboy(r, frame) {
    r('#8b5a2b', 6, 11, 8, 8); r('#f0e6c8', 8, 12, 4, 6);
    r('#2f6fd0', 5, 11, 10, 1); r('#2f6fd0', 6, 12, 8, 1); r('#2f6fd0', 8, 13, 4, 1); r('#2f6fd0', 9, 14, 2, 1);
    r('#ffffff', 7, 12, 1, 1); r('#ffffff', 11, 12, 1, 1);
    r('#3a2410', 6, 17, 8, 1); r('#ffd23f', 9, 17, 2, 1); r('#ffd23f', 7, 14, 1, 1);
    skinTorsoShade(r);
    r('#8b5a2b', 7, 0, 6, 1); r('#8b5a2b', 6, 1, 8, 2); r('#5a3a1a', 6, 2, 8, 1);
    r('#8b5a2b', 1, 3, 18, 1); r('#8b5a2b', 1, 2, 2, 1); r('#8b5a2b', 17, 2, 2, 1);
    r('#5a3a1a', 1, 3, 2, 1); r('#5a3a1a', 17, 3, 2, 1);
  },
  astro(r, frame) {
    r('#e6ecf3', 6, 11, 8, 8);
    r('#d6202b', 7, 13, 2, 2); r('#3b6fe0', 10, 13, 2, 1); r('#3b6fe0', 10, 15, 2, 1);
    r('#9aa6b5', 6, 17, 8, 1);
    skinTorsoShade(r);
    skinSleeves(r, frame, '#e6ecf3', '#9aa6b5');
    r('rgba(150,210,255,0.22)', 5, 1, 10, 10);
    r('#dfe6ee', 5, 0, 10, 1); r('#dfe6ee', 3, 1, 2, 1); r('#dfe6ee', 15, 1, 2, 1);
    r('#dfe6ee', 2, 2, 1, 8); r('#dfe6ee', 17, 2, 1, 8);
    r('#dfe6ee', 3, 10, 2, 1); r('#dfe6ee', 15, 10, 2, 1);
    r('#9aa6b5', 17, 4, 1, 6); r('#9aa6b5', 15, 10, 2, 1);
    r('#aeb8c6', 5, 11, 10, 1); r('#7a8696', 12, 11, 3, 1);
    r('#ffffff', 6, 2, 2, 1); r('#ffffff', 6, 3, 1, 1); r('#ffffff', 13, 8, 1, 1);
  },
  santa(r, frame) {
    r('#b3121c', 6, 11, 8, 8); r('#ffffff', 9, 12, 2, 6);
    r('#1a1a1a', 6, 15, 8, 1); r('#ffd23f', 9, 15, 2, 1);
    skinTorsoShade(r);
    skinSleeves(r, frame, '#b3121c', '#ffffff');
    r('#ffffff', 7, 9, 7, 1); r('#ffffff', 7, 10, 8, 1); r('#ffffff', 7, 11, 7, 1); r('#ffffff', 8, 12, 5, 1);
    r('#dfe6ee', 13, 11, 1, 1);
    r('#c0141f', 7, 0, 6, 1); r('#c0141f', 5, 1, 10, 1); r('#c0141f', 4, 2, 12, 1); r('#c0141f', 3, 1, 3, 2);
    r('#ffffff', 4, 3, 12, 1); r('#ffffff', 1, 2, 3, 3);
  },
};

function skinOutline(c) {
  const g = c.getContext('2d');
  const img = g.getImageData(0, 0, 20, 24);
  const px = img.data, out = new Uint8ClampedArray(px);
  const solid = (x, y) => x >= 0 && y >= 0 && x < 20 && y < 24 && px[(y * 20 + x) * 4 + 3] > 0;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 20; x++) {
    if (solid(x, y)) continue;
    if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
      const i = (y * 20 + x) * 4;
      out[i] = 26; out[i + 1] = 15; out[i + 2] = 31; out[i + 3] = 255;
    }
  }
  g.putImageData(new ImageData(out, 20, 24), 0, 0);
}

function buildSkinFrame(id, kind, frame) {
  const c = document.createElement('canvas');
  c.width = 20; c.height = 24;
  const g = c.getContext('2d');
  g.drawImage(Sprites[kind][frame + 'R'], 0, 0);
  const r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  SKIN_ART[id](r, frame);
  skinOutline(c);
  return c;
}

// Zestaw klatek stroju dla małpy: { standR, standL, run1R, ... }, budowany przy pierwszym użyciu.
function skinSet(id, kind) {
  if (!Sprites.skin) Sprites.skin = {};
  const all = Sprites.skin[id] || (Sprites.skin[id] = {});
  if (!all[kind]) {
    if (id === 'classic' || !SKIN_ART[id]) { all[kind] = Sprites[kind]; return all[kind]; }
    const set = {};
    for (const f of SKIN_FRAMES) {
      set[f + 'R'] = buildSkinFrame(id, kind, f);
      set[f + 'L'] = flipSprite(set[f + 'R']);
    }
    all[kind] = set;
  }
  return all[kind];
}

const skinLook = {};

// Zapamiętane stroje założone (odświeżane przez refreshSkins), żeby nie czytać zapisu co klatkę.
function refreshSkins() {
  for (const k of ['curly', 'prosty']) skinLook[k] = Wallet.equipped(k);
}

function skinSprites(kind) {
  if (!skinLook[kind]) refreshSkins();
  return skinSet(skinLook[kind], kind);
}
