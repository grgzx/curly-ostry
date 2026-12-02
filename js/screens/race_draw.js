const RaceDraw = (() => {
  // Rysowanie podgry „Wyścig rowerowy”: widok z góry, wszystko w kodzie. Tło toru powstaje raz w osobnym canvasie.
  let bg = null;

  function strokeTrack(g, track, width, color) {
    g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath();
    track.pts.forEach((p, i) => { if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
    g.closePath(); g.stroke();
  }

  function dashTrack(g, track, color) {
    g.strokeStyle = color; g.lineWidth = 1; g.setLineDash([5, 7]);
    g.beginPath();
    track.pts.forEach((p, i) => { if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
    g.closePath(); g.stroke(); g.setLineDash([]);
  }

  function palm(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x + 3, y + 3, 9, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6b4423'; g.fillRect(x - 2, y - 2, 4, 4);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + 0.3;
      g.strokeStyle = i % 2 ? '#2f8f3a' : '#3fa34d'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); g.stroke();
    }
    g.fillStyle = '#8d5c18'; g.fillRect(x - 1, y - 1, 3, 3);
  }

  function dune(g, d) {
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(d.x + 4, d.y + 5, d.r, d.r * 0.85, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e3c97f'; g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 0.85, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f2dfa0'; g.beginPath(); g.ellipse(d.x - d.r * 0.2, d.y - d.r * 0.2, d.r * 0.6, d.r * 0.45, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7fae4a';
    for (let i = 0; i < 5; i++) g.fillRect(Math.round(d.x - d.r * 0.5 + i * d.r * 0.25), Math.round(d.y + d.r * 0.2 + (i % 2) * 3), 2, 4);
  }

  function build(v) {
    bg = document.createElement('canvas'); bg.width = W; bg.height = H;
    const g = bg.getContext('2d');
    g.fillStyle = '#f0dc9a'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 150; i++) { g.fillStyle = i % 3 ? '#e6cd85' : '#fff1bd'; g.fillRect((i * 97 + 11) % W, (i * 53 + 7) % H, 2, 1); }
    g.fillStyle = '#2a7fd0'; g.fillRect(0, 0, W, 0);
    strokeTrack(g, v.track, v.halfW * 2 + 6, '#c9ae72');
    strokeTrack(g, v.track, v.halfW * 2, '#7d7f86');
    strokeTrack(g, v.track, v.halfW * 2 - 4, '#8e9097');
    dashTrack(g, v.track, '#e8e8ee');
    v.data.dunes.forEach(d => dune(g, d));
    for (const r of v.world.ramps) {
      g.save(); g.translate(r.x, r.y); g.rotate(r.a);
      g.fillStyle = '#7a4a26'; g.fillRect(-9, -10, 18, 20);
      g.fillStyle = '#b8763c'; g.fillRect(-9, -10, 6, 20); g.fillStyle = '#d99a5a'; g.fillRect(-3, -10, 6, 20);
      g.fillStyle = '#ffd23f'; g.fillRect(4, -10, 3, 20);
      g.restore();
    }
    for (const p of v.world.puddles) {
      g.fillStyle = '#4d9fe0'; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 0.7, p.a, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9fd4ff'; g.beginPath(); g.ellipse(p.x - 2, p.y - 1, p.r * 0.45, p.r * 0.25, p.a, 0, Math.PI * 2); g.fill();
    }
    const f = v.track.pts[0], nx = -f.ty, ny = f.tx;
    g.save(); g.translate(f.x, f.y); g.rotate(Math.atan2(f.ty, f.tx));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(-4 + j * 4, -v.halfW + i * (v.halfW * 2 / 6), 4, v.halfW * 2 / 6); }
    g.restore();
    g.fillStyle = '#e0392b'; g.fillRect(f.x + nx * (v.halfW + 5) - 2, f.y + ny * (v.halfW + 5) - 2, 4, 4);
    g.fillStyle = '#e0392b'; g.fillRect(f.x - nx * (v.halfW + 5) - 2, f.y - ny * (v.halfW + 5) - 2, 4, 4);
  }

  function umbrella(ctx, u) {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.arc(u.x + 2, u.y + 2, 7, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fff4d6' : '#e94b89';
      ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.arc(u.x, u.y, 7, i / 6 * Math.PI * 2, (i + 1) / 6 * Math.PI * 2); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#6b4423'; ctx.fillRect(u.x - 1, u.y - 1, 2, 2);
  }

  function skin(ctx, s) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
    ctx.strokeStyle = '#8d5c18'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 4, 0.3, 2.6); ctx.stroke();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  }

  function bike(ctx, b, v) {
    const air = b.air > 0, lift = air ? Math.sin(b.air / 26 * Math.PI) * 9 : 0;
    const jump = v.finished && v.winner === b ? Math.abs(Math.sin(v.finishT / 7)) * 9 : 0;
    const wag = v.finished && v.winner !== b ? Math.sin(v.finishT / 4) * 0.6 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.x + 1, b.y + 2, 8, 4, b.a, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y - lift - jump));
    ctx.rotate(b.a);
    ctx.fillStyle = '#222'; ctx.fillRect(-9, -2, 5, 4); ctx.fillRect(5, -2, 5, 4);
    ctx.fillStyle = '#9aa3ad'; ctx.fillRect(-7, -1, 14, 2);
    ctx.fillRect(4, -4, 2, 8);
    ctx.fillStyle = b.color; ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#e5a16b'; ctx.beginPath(); ctx.arc(3, 0, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#130d22'; ctx.fillRect(4, -2, 1, 1); ctx.fillRect(4, 1, 1, 1);
    ctx.fillStyle = b.color; ctx.fillRect(1, -6, 3, 2); ctx.fillRect(1, 4, 3, 2);
    ctx.strokeStyle = b.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-9, 4 + wag * 5, -12, 1 + wag * 6); ctx.stroke();
    ctx.restore();
    if (v.finished && v.winner === b) drawText(ctx, 'HURA!', Math.round(b.x), Math.round(b.y - 24 - jump), 8, '#ffd23f', 'center');
  }

  function hud(ctx, v) {
    const [a, c] = v.bikes, two = !c.bot;
    const names = ['P1', two ? 'P2' : 'BOT'];
    ctx.fillStyle = 'rgba(19,13,34,.78)'; ctx.fillRect(0, 0, W, 17);
    drawText(ctx, 'Okr. ' + Math.min(v.laps, a.lap || 1) + '/' + v.laps, 6, 4, 8, '#fff4d6');
    const total = v.laps * v.track.len;
    ctx.fillStyle = '#130d22'; ctx.fillRect(100, 3, 184, 11);
    [[a, '#ffd23f'], [c, '#7fd6ff']].forEach(([b, col], i) => {
      ctx.fillStyle = '#2b2142'; ctx.fillRect(102, 5 + i * 4, 180, 3);
      ctx.fillStyle = col; ctx.fillRect(102, 5 + i * 4, Math.round(180 * Math.max(0, Math.min(1, b.prog / total))), 3);
    });
    drawText(ctx, names[0] + ' ' + (a.prog >= c.prog ? '1.' : '2.'), 296, 4, 8, '#ffd23f');
    drawText(ctx, names[1] + ' ' + (c.prog > a.prog ? '1.' : '2.'), 340, 4, 8, '#7fd6ff', 'left');
    [a, c].forEach((b, i) => {
      if (b.bot) return;
      for (let n = 0; n < v.SKIN_MAX; n++) { ctx.globalAlpha = n < b.stock ? 1 : 0.25; ctx.fillStyle = i ? '#7fd6ff' : '#ffd23f'; ctx.fillRect(6 + i * (W - 40) + n * 8, H - 12, 6, 3); ctx.fillRect(8 + i * (W - 40) + n * 8, H - 14, 2, 2); }
      ctx.globalAlpha = 1;
    });
  }

  function cards(ctx, v) {
    const two = !v.bikes[1].bot;
    if (v.ready) {
      const n = Math.ceil(v.ready / 80);
      ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(40, 44, W - 80, 124);
      drawText(ctx, 'WYŚCIG ROWEROWY', W / 2, 52, 16, '#ffd23f', 'center');
      drawText(ctx, '2 okrążenia. Kto pierwszy, ten wygrywa!', W / 2, 76, 8, '#fff', 'center');
      drawText(ctx, two ? 'P1: A D skręt, W gaz, S hamulec, C skórka' : 'A D skręt, W gaz, S hamulec, C skórka od banana', W / 2, 92, 8, '#ffd23f', 'center');
      if (two) drawText(ctx, 'P2: strzałki, ↑ gaz, ↓ hamulec, . skórka', W / 2, 104, 8, '#7fd6ff', 'center');
      drawText(ctx, 'Piasek i kałuże zwalniają. Rampa daje przyspieszenie.', W / 2, two ? 120 : 112, 8, '#9fd4ff', 'center');
      drawText(ctx, String(n), W / 2, 148, 16, '#ff6ba8', 'center');
    } else if (v.goT > 0) drawText(ctx, 'START!', W / 2, 90, 16, '#7fff9a', 'center');
    for (const p of v.pops) drawText(ctx, p.text, W / 2, 30 + (90 - p.life) / 8, 8, '#fff', 'center');
    if (v.hintT > 0 && !v.finished) {
      ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(40, 188, W - 80, 24);
      drawText(ctx, 'Podpowiedź: zwolnij przed zakrętem (S) i trzymaj się szarej drogi.', W / 2, 194, 8, '#ffd23f', 'center');
    }
    if (v.finished && v.finishT > 25) {
      const won = v.end > 0;
      ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(48, 70, W - 96, 76);
      if (won) {
        const who = two ? (v.winner.id === 'p1' ? 'Curly' : 'Prosty') + ' wygrywa!' : 'WYGRANA!';
        drawText(ctx, who, W / 2, 78, 16, '#7fff9a', 'center');
        drawText(ctx, v.firstPrize ? '+5 PREZENTÓW!' : 'Prezenty już odebrane', W / 2, 104, 8, '#ffd23f', 'center');
        if (two) drawText(ctx, 'Prezenty trafiają do wspólnej puli.', W / 2, 118, 8, '#ccc', 'center');
      } else {
        drawText(ctx, 'SPRÓBUJ JESZCZE RAZ!', W / 2, 76, 12, '#ff9f9f', 'center');
        drawText(ctx, v.endWhy === 'time' ? 'Nikt nie dojechał do mety.' : 'Bot był szybszy.', W / 2, 96, 8, '#fff', 'center');
        drawText(ctx, 'Banan: jeszcze raz', W / 2, 112, 8, '#ffd23f', 'center');
        drawText(ctx, 'Za ' + Math.ceil(v.retry / 60) + ' s wrócisz na plażę', W / 2, 126, 8, '#ccc', 'center');
      }
    }
  }

  function draw(ctx, v) {
    if (!bg) build(v);
    ctx.drawImage(bg, 0, 0);
    v.skins.forEach(s => skin(ctx, s));
    const order = v.bikes.slice().sort((p, q) => p.y - q.y);
    order.forEach(b => bike(ctx, b, v));
    v.world.umbrellas.forEach(u => umbrella(ctx, u));
    v.data.palms.forEach(p => palm(ctx, p.x, p.y));
    for (const c of v.conf) { ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x), Math.round(c.y), 3, 3); }
    hud(ctx, v);
    cards(ctx, v);
  }

  return { draw };
})();
