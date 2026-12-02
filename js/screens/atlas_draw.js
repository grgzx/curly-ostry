// Rysowanie podgry „Który to kontynent” (poziom 9): mapa świata w stylu kubizmu, bąble, małpy, flagi i ikony.
const AtlasDraw = (() => {
  const OUT = '#141c2c';

  const OCEAN_FACETS = [
    { pts: [[12, 54], [28, 50], [24, 64]], c: '#2a3b5c' },
    { pts: [[214, 58], [236, 52], [228, 70]], c: '#2a3b5c' },
    { pts: [[130, 112], [152, 106], [146, 122]], c: '#2a3b5c' },
    { pts: [[330, 120], [352, 114], [348, 130]], c: '#2a3b5c' },
    { pts: [[240, 124], [266, 118], [262, 131]], c: '#2a3b5c' },
  ];

  const poly = (ctx, pts, ox, oy, fill, edge) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(ox + p[0], oy + p[1]) : ctx.moveTo(ox + p[0], oy + p[1])));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); }
  };

  function drawFlagStripes(ctx, x, y, w, h, colors, dir) {
    const n = colors.length;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colors[i];
      if (dir === 'v') ctx.fillRect(x + w * i / n, y, w / n + 0.5, h);
      else ctx.fillRect(x, y + h * i / n, w, h / n + 0.5);
    }
  }

  // flagi obsługiwane przez drawFlag (pytania z geo_data.js muszą trzymać się tej listy)
  const FLAG_KEYS = ['polska', 'francja', 'wlochy', 'hiszpania', 'niemcy', 'brytania', 'portugalia', 'rosja', 'japonia', 'chiny', 'indie', 'usa', 'kanada', 'brazylia', 'australia', 'egipt'];

  function drawFlag(ctx, key, x, y) {
    const w = 26, h = 17, fx = x, fy = y + 1;
    ctx.fillStyle = '#120e18'; ctx.fillRect(fx - 1, fy - 1, w + 2, h + 2);
    if (key === 'hiszpania') {
      drawFlagStripes(ctx, fx, fy, w, h / 4, ['#ce1126'], 'h');
      drawFlagStripes(ctx, fx, fy + h / 4, w, h / 2, ['#f0c020'], 'h');
      drawFlagStripes(ctx, fx, fy + 3 * h / 4, w, h / 4, ['#ce1126'], 'h');
    } else if (key === 'japonia') {
      ctx.fillStyle = '#f4f4f4'; ctx.fillRect(fx, fy, w, h);
      ctx.fillStyle = '#ce1126'; ctx.beginPath(); ctx.arc(fx + w / 2, fy + h / 2, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (key === 'chiny') {
      ctx.fillStyle = '#de2910'; ctx.fillRect(fx, fy, w, h);
      ctx.fillStyle = '#ffde00';
      poly(ctx, [[4, 3], [5.4, 6.4], [8.8, 6.5], [6.1, 8.6], [7.1, 11.9], [4, 9.9], [0.9, 11.9], [1.9, 8.6], [-0.8, 6.5], [2.6, 6.4]].map(p => [p[0] + 4, p[1] + 3]), fx, fy, '#ffde00', null);
    } else if (key === 'usa') {
      for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#f4f4f4' : '#b22234'; ctx.fillRect(fx, fy + h * i / 7, w, h / 7 + 0.5); }
      ctx.fillStyle = '#3c3b6e'; ctx.fillRect(fx, fy, w * 0.42, h * 4 / 7);
      ctx.fillStyle = '#fff';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ctx.fillRect(fx + 3 + c * 3, fy + 2 + r * 3, 1, 1);
    } else if (key === 'brytania') {
      ctx.fillStyle = '#012169'; ctx.fillRect(fx, fy, w, h);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + w, fy + h); ctx.moveTo(fx + w, fy); ctx.lineTo(fx, fy + h); ctx.stroke();
      ctx.strokeStyle = '#ce1126'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + w, fy + h); ctx.moveTo(fx + w, fy); ctx.lineTo(fx, fy + h); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(fx + w / 2, fy); ctx.lineTo(fx + w / 2, fy + h); ctx.moveTo(fx, fy + h / 2); ctx.lineTo(fx + w, fy + h / 2); ctx.stroke();
      ctx.strokeStyle = '#ce1126'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(fx + w / 2, fy); ctx.lineTo(fx + w / 2, fy + h); ctx.moveTo(fx, fy + h / 2); ctx.lineTo(fx + w, fy + h / 2); ctx.stroke();
    } else if (key === 'kanada') {
      drawFlagStripes(ctx, fx, fy, w / 4, h, ['#d52b1e'], 'v');
      drawFlagStripes(ctx, fx + w * 3 / 4, fy, w / 4, h, ['#d52b1e'], 'v');
      ctx.fillStyle = '#f4f4f4'; ctx.fillRect(fx + w / 4, fy, w / 2, h);
      poly(ctx, [[13, 2], [15, 6], [17, 7], [15.5, 9], [16.5, 13], [13, 11], [9.5, 13], [10.5, 9], [9, 7], [11, 6]], fx, fy, '#d52b1e', null);
    } else if (key === 'brazylia') {
      ctx.fillStyle = '#009c3b'; ctx.fillRect(fx, fy, w, h);
      poly(ctx, [[13, 1], [24, 8.5], [13, 16], [2, 8.5]], fx, fy, '#ffdf00', null);
      ctx.fillStyle = '#002776'; ctx.beginPath(); ctx.arc(fx + 13, fy + 8.5, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(fx + 10, fy + 7, 6, 1);
    } else if (key === 'australia') {
      ctx.fillStyle = '#012169'; ctx.fillRect(fx, fy, w, h);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 10, fy + 7); ctx.moveTo(fx + 10, fy); ctx.lineTo(fx, fy + 7); ctx.stroke();
      ctx.strokeStyle = '#ce1126'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 10, fy + 7); ctx.moveTo(fx + 10, fy); ctx.lineTo(fx, fy + 7); ctx.moveTo(fx + 5, fy); ctx.lineTo(fx + 5, fy + 7); ctx.moveTo(fx, fy + 3.5); ctx.lineTo(fx + 10, fy + 3.5); ctx.stroke();
      ctx.fillStyle = '#fff';
      [[15, 4], [20, 7], [16, 11], [21, 12], [23, 4]].forEach(p => ctx.fillRect(fx + p[0], fy + p[1], 1.5, 1.5));
    } else if (key === 'portugalia') {
      drawFlagStripes(ctx, fx, fy, w * 0.4, h, ['#006600'], 'v');
      drawFlagStripes(ctx, fx + w * 0.4, fy, w * 0.6, h, ['#d4213d'], 'v');
      ctx.fillStyle = '#ffdf00'; ctx.beginPath(); ctx.arc(fx + w * 0.4, fy + h / 2, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d4213d'; ctx.fillRect(fx + w * 0.4 - 1, fy + h / 2 - 1, 2, 2);
    } else if (key === 'indie') {
      drawFlagStripes(ctx, fx, fy, w, h / 3, ['#ff9933'], 'h');
      drawFlagStripes(ctx, fx, fy + h / 3, w, h / 3, ['#f4f4f4'], 'h');
      drawFlagStripes(ctx, fx, fy + 2 * h / 3, w, h / 3, ['#138808'], 'h');
      ctx.strokeStyle = '#000080'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(fx + w / 2, fy + h / 2, 2.5, 0, Math.PI * 2); ctx.stroke();
    } else {
      const simple = {
        polska: ['#f4f4f4', '#d4213d'], niemcy: ['#1a1a1a', '#d4213d', '#f0c020'], rosja: ['#f4f4f4', '#0039a6', '#d52b1e'],
        egipt: ['#ce1126', '#f4f4f4', '#1a1a1a'], francja: ['#0055A4', '#f4f4f4', '#EF4135'], wlochy: ['#009246', '#f4f4f4', '#CE2B37'],
      }[key] || ['#8aa4c8', '#fff4d6'];
      drawFlagStripes(ctx, fx, fy, w, h, simple, key === 'francja' || key === 'wlochy' ? 'v' : 'h');
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.strokeRect(fx, fy, w, h);
  }

  const ICONS = {
    kangur(ctx, x, y) {
      poly(ctx, [[6, 13], [10, 6], [15, 7], [17, 11], [14, 18], [8, 18]], x, y, '#c9913f', OUT);
      poly(ctx, [[10, 6], [15, 7], [13, 2], [10, 3]], x, y, '#c9913f', OUT);
      ctx.strokeStyle = '#a8723e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 6, y + 13); ctx.quadraticCurveTo(x + 1, y + 12, x, y + 17); ctx.stroke();
      ctx.fillStyle = '#1c1c28'; ctx.fillRect(x + 13, y + 4, 1.5, 1.5);
    },
    koala(ctx, x, y) {
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath(); ctx.arc(x + 7, y + 6, 3.2, 0, Math.PI * 2); ctx.arc(x + 19, y + 6, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 13, y + 10, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#1c1c28'; ctx.fillRect(x + 10, y + 8, 1.8, 1.8); ctx.fillRect(x + 15, y + 8, 1.8, 1.8);
      ctx.fillRect(x + 12, y + 11, 2.5, 3);
    },
    panda(ctx, x, y) {
      ctx.fillStyle = '#f0f0f0';
      ctx.beginPath(); ctx.arc(x + 13, y + 10, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#1c1c28';
      ctx.beginPath(); ctx.arc(x + 7, y + 4, 2.6, 0, Math.PI * 2); ctx.arc(x + 19, y + 4, 2.6, 0, Math.PI * 2); ctx.fill();
      poly(ctx, [[8, 8], [12, 8], [11, 12]], x, y, '#1c1c28', null);
      poly(ctx, [[14, 8], [18, 8], [15, 12]], x, y, '#1c1c28', null);
      ctx.fillRect(x + 12, y + 12, 2.5, 2);
    },
    lew(ctx, x, y) {
      ctx.fillStyle = '#a8642c';
      ctx.beginPath(); ctx.arc(x + 13, y + 10, 7, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        poly(ctx, [[13 + Math.cos(a) * 8, 10 + Math.sin(a) * 8], [13 + Math.cos(a + 0.3) * 7, 10 + Math.sin(a + 0.3) * 7], [13 + Math.cos(a - 0.2) * 7, 10 + Math.sin(a - 0.2) * 7]], x, y, '#a8642c', null);
      }
      ctx.fillStyle = '#d9a85f';
      ctx.beginPath(); ctx.arc(x + 13, y + 10, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1c28'; ctx.fillRect(x + 11, y + 9, 1.5, 1.5); ctx.fillRect(x + 14, y + 9, 1.5, 1.5);
      ctx.fillRect(x + 12, y + 12, 2.5, 1.5);
    },
    zebra(ctx, x, y) {
      poly(ctx, [[5, 8], [12, 4], [19, 6], [21, 12], [16, 17], [8, 17], [4, 13]], x, y, '#f0f0f0', OUT);
      ctx.strokeStyle = '#1c1c28'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 9 + i * 4, y + 5); ctx.lineTo(x + 8 + i * 4, y + 16); ctx.stroke(); }
      poly(ctx, [[19, 6], [24, 3], [23, 8]], x, y, '#f0f0f0', OUT);
    },
    pingwin(ctx, x, y) {
      poly(ctx, [[8, 4], [18, 4], [19, 13], [13, 18], [7, 13]], x, y, '#1c1c28', OUT);
      poly(ctx, [[10, 8], [16, 8], [15, 14], [13, 16], [11, 14]], x, y, '#f0f0f0', null);
      poly(ctx, [[12, 5], [14, 5], [13, 7]], x, y, '#ff9f1c', null);
      ctx.fillStyle = '#ff9f1c'; ctx.fillRect(x + 10, y + 17, 2, 2); ctx.fillRect(x + 14, y + 17, 2, 2);
    },
    lama(ctx, x, y) {
      poly(ctx, [[6, 10], [15, 10], [17, 17], [13, 17], [13, 12], [9, 12], [9, 17], [5, 17]], x, y, '#d9c9a8', OUT);
      poly(ctx, [[15, 10], [19, 3], [22, 3], [23, 6], [20, 8], [19, 12], [16, 12]], x, y, '#d9c9a8', OUT);
      ctx.fillStyle = '#1c1c28'; ctx.fillRect(x + 21, y + 4, 1.5, 1.5);
      ctx.fillStyle = '#a8723e'; ctx.fillRect(x + 8, y + 10, 8, 1.5);
    },
    wyspa(ctx, x, y) {
      poly(ctx, [[4, 14], [22, 14], [19, 17], [7, 17]], x, y, '#e8d9a8', OUT);
      poly(ctx, [[7, 14], [19, 14], [17, 11], [9, 11]], x, y, '#4cd23c', OUT);
      ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 13, y + 11); ctx.lineTo(x + 13, y + 4); ctx.stroke();
      ctx.fillStyle = '#4cd23c';
      poly(ctx, [[13, 2], [17, 5], [13, 5]], x, y, '#4cd23c', null);
      poly(ctx, [[13, 2], [9, 5], [13, 5]], x, y, '#4cd23c', null);
    },
    grenlandia(ctx, x, y) {
      ctx.fillStyle = '#223250'; ctx.fillRect(x + 2, y + 2, 22, 16);
      poly(ctx, [[6, 6], [18, 4], [20, 10], [14, 15], [7, 12]], x, y, '#e8eef4', OUT);
      ctx.fillStyle = '#b8c4d0'; ctx.fillRect(x + 10, y + 8, 3, 2); ctx.fillRect(x + 15, y + 6, 2, 2);
    },
    pustynia(ctx, x, y) {
      ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(x + 21, y + 5, 3, 0, Math.PI * 2); ctx.fill();
      poly(ctx, [[3, 14], [12, 8], [21, 14]], x, y, '#e8b06a', OUT);
      poly(ctx, [[8, 18], [16, 12], [23, 18]], x, y, '#d9a85f', OUT);
    },
    las(ctx, x, y) {
      [[6, 0], [13, -2], [20, 0]].forEach((p, i) => poly(ctx, [[p[0], p[1] + 6], [p[0] + 4, p[1] + 14], [p[0] - 4, p[1] + 14]], x, y, i === 1 ? '#4cd23c' : '#2e9a3a', OUT));
      ctx.fillStyle = '#8a5a2a';
      ctx.fillRect(x + 5, y + 14, 2, 4); ctx.fillRect(x + 12, y + 12, 2, 6); ctx.fillRect(x + 19, y + 14, 2, 4);
    },
    gora(ctx, x, y) {
      poly(ctx, [[2, 17], [13, 1], [24, 17]], x, y, '#8a8aa0', OUT);
      poly(ctx, [[13, 1], [17, 8], [13, 7], [9, 8]], x, y, '#f0f4f8', null);
    },
    rafa(ctx, x, y) {
      ctx.fillStyle = '#2a6b8a'; ctx.fillRect(x + 2, y + 2, 22, 16);
      ctx.strokeStyle = '#ff6ba8'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 17); ctx.lineTo(x + 6, y + 10); ctx.moveTo(x + 6, y + 12); ctx.lineTo(x + 3, y + 9);
      ctx.moveTo(x + 13, y + 17); ctx.lineTo(x + 13, y + 7); ctx.moveTo(x + 13, y + 10); ctx.lineTo(x + 17, y + 6); ctx.moveTo(x + 13, y + 12); ctx.lineTo(x + 9, y + 9);
      ctx.moveTo(x + 20, y + 17); ctx.lineTo(x + 20, y + 11);
      ctx.stroke();
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 19, y + 8, 2, 2);
    },
    wieza(ctx, x, y) {
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 13, y + 1); ctx.lineTo(x + 20, y + 18); ctx.moveTo(x + 13, y + 1); ctx.lineTo(x + 6, y + 18); ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + 8, y + 12); ctx.lineTo(x + 18, y + 12); ctx.moveTo(x + 10, y + 7); ctx.lineTo(x + 16, y + 7); ctx.moveTo(x + 11, y + 15); ctx.lineTo(x + 15, y + 15); ctx.stroke();
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x + 5, y + 17, 16, 2);
    },
    biegun(ctx, x, y) {
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f4f4f4' : '#d4213d'; ctx.fillRect(x + 11, y + 2 + i * 2.7, 3, 2.7); }
      poly(ctx, [[14, 2], [22, 5], [14, 8]], x, y, '#32c8d0', OUT);
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x + 9, y + 17, 7, 2);
    },
  };

  function drawMap(ctx, v) {
    const MAP = v.MAP;
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(MAP.x - 4, MAP.y - 4, MAP.w + 8, MAP.h + 8);
    ctx.fillStyle = '#2a1c10'; ctx.fillRect(MAP.x - 1, MAP.y - 1, MAP.w + 2, MAP.h + 2);
    ctx.fillStyle = '#223250'; ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
    for (const f of OCEAN_FACETS) poly(ctx, f.pts, MAP.x, MAP.y, f.c, null);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(MAP.x + MAP.w * i / 4, MAP.y); ctx.lineTo(MAP.x + MAP.w * i / 4, MAP.y + MAP.h); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(MAP.x, MAP.y + MAP.h / 2); ctx.lineTo(MAP.x + MAP.w, MAP.y + MAP.h / 2); ctx.stroke();

    const pulse = 0.5 + 0.5 * Math.sin(v.t / 5);
    for (const c of v.continents) {
      const isAns = v.q && !v.q.opts && c.id === v.q.a && v.revealed;
      const fl = v.flash && v.flash.id === c.id ? v.flash : null;
      const lit = fl && fl.kind === 'ok';
      for (const s of c.shapes) {
        poly(ctx, s.pts, MAP.x, MAP.y, s.c, OUT);
        if (lit) { ctx.globalAlpha = 0.45; poly(ctx, s.pts, MAP.x, MAP.y, '#7fff9a', null); ctx.globalAlpha = 1; }
        else if (fl) { ctx.globalAlpha = 0.4; poly(ctx, s.pts, MAP.x, MAP.y, '#e0392b', null); ctx.globalAlpha = 1; }
        else if (isAns) {
          ctx.globalAlpha = 0.25 + 0.35 * pulse; poly(ctx, s.pts, MAP.x, MAP.y, '#ffd23f', null); ctx.globalAlpha = 1;
          ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.stroke();
        }
      }
      if (lit) drawText(ctx, c.name, MAP.x + c.center[0], MAP.y + c.center[1] - 4, 8, '#7fff9a', 'center');
      else if (fl) drawText(ctx, c.name, MAP.x + c.center[0], MAP.y + c.center[1] - 4, 8, '#ff9f9f', 'center');
      else if (isAns) drawText(ctx, c.name, MAP.x + c.center[0], MAP.y + c.center[1] - 4, 8, '#ffd23f', 'center');
    }
    ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 2; ctx.strokeRect(MAP.x - 1, MAP.y - 1, MAP.w + 2, MAP.h + 2);
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(MAP.x - 3, MAP.y - 3, 3, 3); ctx.fillRect(MAP.x + MAP.w, MAP.y - 3, 3, 3);
    ctx.fillRect(MAP.x - 3, MAP.y + MAP.h, 3, 3); ctx.fillRect(MAP.x + MAP.w, MAP.y + MAP.h, 3, 3);
  }

  function drawBubbles(ctx, v) {
    const MAP = v.MAP;
    for (const b of v.bubbles) {
      const bob = Math.sin((v.t + b.bob) / 45) * 2;
      const x = MAP.x + b.slot[0], y = MAP.y + b.slot[1] + bob;
      const w = b.name.length * 5 + 16;
      if (b.popped) {
        ctx.strokeStyle = '#6a6a80'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x, y + 8, w / 2.6, 4, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e0392b';
        ctx.beginPath(); ctx.moveTo(x - 4, y + 4); ctx.lineTo(x + 4, y + 12); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x - 4, y + 12); ctx.stroke();
        continue;
      }
      const isHint = v.revealed && b.ok;
      const pulse = 0.5 + 0.5 * Math.sin(v.t / 5);
      ctx.fillStyle = isHint ? '#ffe9a8' : '#e8ecf4';
      ctx.beginPath(); ctx.ellipse(x, y, w / 2, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isHint ? '#ffd23f' : '#8aa4c8'; ctx.lineWidth = isHint ? 1 + pulse : 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x - w / 4, y - 8, 4, 2);
      drawText(ctx, b.name, x, y - 4, 8, isHint ? '#5a3a1a' : '#1c2a44', 'center');
    }
  }

  function drawMonkey(ctx, th, ledgeY) {
    const x = th.x, y = ledgeY;
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath(); ctx.arc(x - 8, y - 4, 2.2, Math.PI * 0.4, Math.PI * 1.4); ctx.fill();
    poly(ctx, [[-6, -16], [6, -16], [7, -3], [-7, -3]], x, y, '#7a4a26', OUT);
    poly(ctx, [[-4, -14], [4, -14], [4, -6], [-4, -6]], x, y, '#a8723e', null);
    const hx = Math.cos(th.a), hy = -Math.sin(th.a);
    ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + hx * 9, y - 12 + hy * 9); ctx.stroke();
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath(); ctx.arc(x - 5, y - 19, 2.5, 0, Math.PI * 2); ctx.arc(x + 5, y - 19, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 20, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c99a';
    ctx.beginPath(); ctx.arc(x, y - 19, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1c28'; ctx.fillRect(x - 2, y - 21, 1.5, 1.5); ctx.fillRect(x + 1, y - 21, 1.5, 1.5);
    if (th.kind === 'curly') {
      ctx.fillStyle = th.color;
      ctx.fillRect(x - 4, y - 26, 3, 3); ctx.fillRect(x + 1, y - 26, 3, 3); ctx.fillRect(x - 1.5, y - 25.5, 3, 2);
    } else {
      poly(ctx, [[-5, -25], [5, -25], [4, -28], [-3, -28]], x, y, th.color, OUT);
    }
    for (let i = 0; i < 5; i++) {
      const r = 16 + i * 11;
      ctx.globalAlpha = 0.7 - i * 0.12;
      ctx.fillStyle = th.color;
      ctx.fillRect(x + hx * r - 1, y - 14 + hy * r - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanana(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 4.5, -1.1, 1.1); ctx.stroke();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 4.5, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(4, -1, 2, 2);
    ctx.restore();
  }

  function drawQuestion(ctx, q) {
    if (!q) return;
    if (q.flag) drawFlag(ctx, q.flag, 8, 13);
    else if (q.icon && ICONS[q.icon]) {
      ctx.fillStyle = '#120e18'; ctx.fillRect(7, 12, 28, 22);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.strokeRect(7.5, 12.5, 27, 21);
      ICONS[q.icon](ctx, 8, 13);
    }
    const tx = q.flag || (q.icon && ICONS[q.icon]) ? 42 : 8;
    drawText(ctx, q.q, (tx + W) / 2, 18, 9, '#fff4d6', 'center');
  }

  function drawHUD(ctx, v) {
    drawText(ctx, 'MAPA ' + Math.min(v.idx + 1, v.ROUNDS) + '/' + v.ROUNDS, 6, 3, 8, '#ffd23f');
    drawText(ctx, 'dobrze: ' + v.right + ' (trzeba ' + v.WIN + ')', W - 6, 3, 8, '#fff4d6', 'right');
    const bw = 13, bx = Math.round(W / 2 - v.ROUNDS * bw / 2);
    for (let i = 0; i < v.ROUNDS; i++) {
      ctx.fillStyle = '#130d22'; ctx.fillRect(bx + i * bw, 4, bw - 2, 6);
      ctx.fillStyle = v.marks[i] === 'ok' ? '#7fff9a' : v.marks[i] === 'miss' ? '#ff7f7f' : i === v.idx && v.phase !== 'end' ? '#fff4d6' : '#3b3158';
      ctx.fillRect(bx + i * bw + 1, 5, bw - 4, 4);
    }
    if (v.hintOn && v.phase !== 'end') {
      ctx.fillStyle = 'rgba(19,13,34,0.85)'; ctx.fillRect(16, 167, W - 32, 13);
      if (v.revealed) drawText(ctx, v.msg, W / 2, 169, 8, '#ffd23f', 'center');
      else drawText(ctx, 'Podpowiedź: ' + v.q.hint, W / 2, 169, 8, '#ffd23f', 'center');
    }
    if (v.phase === 'ask' && v.askT < 6 * 60) drawText(ctx, 'czas: ' + Math.ceil(v.askT / 60), W - 6, 13, 8, '#ff9f9f', 'right');
    if (v.t < 600 && !v.ready && v.phase !== 'end') {
      const two = v.throwers.length > 1;
      drawText(ctx, two ? 'P1: A D celują, C rzuca    P2: strzałki celują, kropka rzuca' : 'A D celują, C rzuca bananem', W / 2, 202, 7, '#9a9ab0', 'center');
    }
  }

  function drawLedge(ctx) {
    poly(ctx, [[0, 194], [W, 194], [W, 216], [0, 216]], 0, 0, '#1a1410', null);
    ctx.fillStyle = '#3a2c22'; ctx.fillRect(0, 194, W, 3);
    ctx.fillStyle = '#8a6a3a'; ctx.fillRect(0, 194, W, 1);
    poly(ctx, [[40, 197], [120, 197], [96, 207], [52, 207]], 0, 0, '#241a14', null);
    poly(ctx, [[230, 197], [330, 197], [300, 205], [250, 206]], 0, 0, '#241a14', null);
    poly(ctx, [[150, 197], [190, 197], [176, 203], [158, 203]], 0, 0, '#2a2030', null);
  }

  function readyCard(ctx, v) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(40, 46, W - 80, 122);
    drawText(ctx, 'MAPA ŚWIATA', W / 2, 54, 16, '#ffd23f', 'center');
    drawText(ctx, 'Odpowiadaj bananem: traf we właściwy', W / 2, 78, 8, '#fff', 'center');
    drawText(ctx, 'kontynent albo w bąbel z nazwą!', W / 2, 90, 8, '#fff', 'center');
    drawText(ctx, v.ROUNDS + ' pytań, ' + v.WIN + ' dobre = 5 prezentów', W / 2, 106, 8, '#7fff9a', 'center');
    drawText(ctx, 'P1: A D celują, C rzuca', W / 2, 124, 8, '#ffd23f', 'center');
    if (v.throwers.length > 1) drawText(ctx, 'P2: strzałki celują, kropka rzuca', W / 2, 136, 8, '#7fd6ff', 'center');
    drawText(ctx, 'Błąd nie kosztuje tortu. Masz dwie próby na pytanie.', W / 2, 154, 8, '#ccc', 'center');
  }

  function endCard(ctx, v) {
    const won = v.end > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(48, 60, W - 96, 98);
    if (won) {
      drawText(ctx, 'WYGRANA!', W / 2, 70, 16, '#7fff9a', 'center');
      drawText(ctx, 'Dobrze: ' + v.right + ' z ' + v.ROUNDS, W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, v.firstPrize ? '+5 PREZENTÓW!' : 'Prezenty już odebrane', W / 2, 112, 8, '#ffd23f', 'center');
      if (v.end < 90) drawText(ctx, 'Za chwilę wrócisz do jaskini...', W / 2, 136, 8, '#ccc', 'center');
    } else {
      drawText(ctx, 'Spróbuj jeszcze raz!', W / 2, 70, 14, '#ff9f9f', 'center');
      drawText(ctx, 'Dobrze: ' + v.right + ' z ' + v.ROUNDS + ' (trzeba ' + v.WIN + ')', W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, 'Rzuć bananem - nowa mapa', W / 2, 116, 8, '#ffd23f', 'center');
      drawText(ctx, 'Albo za chwilę wrócisz do jaskini', W / 2, 130, 8, '#ccc', 'center');
      drawText(ctx, String(Math.ceil(-v.end / 60)), W / 2, 144, 8, '#8a8aa0', 'center');
    }
  }

  function draw(ctx, v) {
    ctx.save();
    if (v.shake > 0) ctx.translate(Math.round(Math.sin(v.t * 1.9) * v.shake / 2), 0);
    ctx.fillStyle = '#120e18'; ctx.fillRect(-8, -8, W + 16, H + 16);
    poly(ctx, [[0, 0], [70, 0], [30, 60], [0, 40]], 0, 0, '#1a1420', null);
    poly(ctx, [[W, 0], [W - 80, 0], [W - 40, 70], [W, 30]], 0, 0, '#1a1420', null);
    poly(ctx, [[0, H], [60, H], [20, H - 50]], 0, 0, '#171221', null);
    poly(ctx, [[W, H], [W - 70, H], [W - 30, H - 46]], 0, 0, '#171221', null);
    drawMap(ctx, v);
    drawBubbles(ctx, v);
    drawLedge(ctx);
    v.throwers.forEach(th => drawMonkey(ctx, th, v.LEDGE_Y));
    v.bananas.forEach(b => drawBanana(ctx, b));
    for (const p of v.pops) { ctx.globalAlpha = Math.min(1, p.life / 20); ctx.fillStyle = p.c; ctx.fillRect(p.x - 1, p.y - 1, 2.5, 2.5); }
    ctx.globalAlpha = 1;
    drawQuestion(ctx, v.q);
    drawHUD(ctx, v);
    if (v.ready) readyCard(ctx, v);
    if (v.phase === 'end') endCard(ctx, v);
    ctx.restore();
  }

  return { draw, iconKeys: Object.keys(ICONS), flagList: FLAG_KEYS };
})();
