(() => {
  const colors = ['#f45cba', '#57dfec', '#f7d66b'];
  const decorations = {
    ferris(ctx, time) {
      ctx.strokeStyle = '#466279'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(0, -78); ctx.lineTo(28, 0); ctx.stroke();
      ctx.strokeStyle = '#57a4b6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -78, 62, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const a = time / 540 + i * Math.PI / 5, x = Math.cos(a) * 62, y = -78 + Math.sin(a) * 62;
        ctx.strokeStyle = '#36516b'; ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = colors[i % 3]; ctx.fillRect(x - 8, y + 3, 16, 9);
        ctx.fillStyle = '#13243d'; ctx.fillRect(x - 6, y + 4, 12, 4);
        ctx.fillStyle = '#fff4b8'; ctx.fillRect(x - 2, y - 2, 3, 3);
      }
    },
    carousel(ctx, time) {
      ctx.fillStyle = '#26334b'; ctx.fillRect(-40, -58, 80, 58);
      ctx.fillStyle = '#57a4b6'; ctx.fillRect(-42, -5, 84, 5);
      for (let i = 0; i < 5; i++) {
        const x = Math.sin(time / 100 + i * Math.PI * 2 / 5) * 32;
        const y = -22 + Math.cos(time / 45 + i) * 3;
        ctx.fillStyle = '#ad9862'; ctx.fillRect(x, -55, 2, 49);
        ctx.fillStyle = colors[i % 3]; ctx.fillRect(x - 8, y, 16, 6); ctx.fillRect(x + 4, y - 7, 5, 8);
        ctx.fillRect(x - 6, y + 5, 2, 7); ctx.fillRect(x + 4, y + 5, 2, 7);
      }
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? '#a73c78' : '#e9cb82'; ctx.fillRect(-44 + i * 11, -64, 11, 10);
      }
      ctx.fillStyle = '#f7d66b'; ctx.beginPath(); ctx.moveTo(-44, -64); ctx.lineTo(0, -82); ctx.lineTo(44, -64); ctx.fill();
    },
    coaster(ctx, time) {
      ctx.strokeStyle = '#3f526c'; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = -70; x <= 130; x += 4) {
        const y = -30 - Math.sin((x + 70) / 44) * 24;
        if (x === -70) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        if (x % 20 === 10) { ctx.moveTo(x, 8); ctx.lineTo(x, y); }
      }
      ctx.stroke();
      const x = (time / 3) % 190 - 65, y = -36 - Math.sin((x + 70) / 44) * 24;
      ctx.fillStyle = '#be5987'; ctx.fillRect(x, y, 18, 6); ctx.fillStyle = '#f7d66b'; ctx.fillRect(x + 3, y - 3, 3, 3);
    },
    lanterns(ctx, time) {
      ctx.strokeStyle = '#506780'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-80, -90); ctx.quadraticCurveTo(0, -62, 80, -90); ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const x = -80 + i * 20, y = -86 + Math.sin(i * Math.PI / 8) * 12;
        ctx.fillStyle = colors[(i + Math.floor(time / 60)) % 3]; ctx.fillRect(x - 3, y, 7, 9);
        ctx.fillStyle = '#fff4b8'; ctx.fillRect(x - 1, y + 2, 2, 4);
      }
    },
    organ(ctx, time) {
      const beat = Math.floor(time / 10) % 4;
      for (let i = 0; i < 9; i++) {
        const h = 12 + Math.round(Math.abs(Math.sin(i * 1.3 + 0.4)) * 14) + (i === 4 ? 4 : 0), x = -21 + i * 5;
        ctx.fillStyle = '#6b5a2a'; ctx.fillRect(x, -34 - h, 4, h);
        ctx.fillStyle = '#e9cb82'; ctx.fillRect(x, -34 - h, 3, h);
        ctx.fillStyle = '#fff4b8'; ctx.fillRect(x, -34 - h, 1, h);
        ctx.fillStyle = '#090e24'; ctx.fillRect(x + 1, -34 - h + 3, 2, 3);
      }
      ctx.fillStyle = '#090e24'; ctx.fillRect(-25, -35, 50, 35);
      ctx.fillStyle = '#3a2447'; ctx.fillRect(-23, -33, 46, 33);
      ctx.fillStyle = '#7a3a5a'; ctx.fillRect(-23, -33, 46, 3); ctx.fillRect(-23, -4, 46, 4);
      ctx.fillStyle = '#090e24'; ctx.fillRect(-9, -26, 18, 22);
      ctx.fillStyle = '#251a39'; ctx.fillRect(-8, -25, 16, 21);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i === beat ? '#fff4b8' : colors[i % 3]; ctx.fillRect(-6 + (i % 2) * 7, -22 + (i >> 1) * 8, 5, 5);
      }
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = Math.floor(time / 14 + i) % 3 === 0 ? '#fff4b8' : colors[i % 3];
        ctx.fillRect(-22 + i * 5, -32, 2, 2); ctx.fillRect(-22 + i * 5, -3, 2, 2);
      }
      for (const sx of [-20, 17]) { ctx.fillStyle = '#e9cb82'; ctx.fillRect(sx, -27, 3, 20); ctx.fillStyle = colors[sx > 0 ? 2 : 1]; ctx.fillRect(sx, -24 + (beat % 2) * 8, 3, 3); }
    },
    tickets(ctx) { stall(ctx, 'KASA', false); },
    cottoncandy(ctx) { stall(ctx, 'WATA', true); },
  };

  function stall(ctx, label, candy) {
    ctx.fillStyle = '#172338'; ctx.fillRect(-18, -37, 36, 37);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = colors[i % 3]; ctx.fillRect(-21 + i * 7, -39, 7, 7); }
    ctx.fillStyle = '#090e24'; ctx.fillRect(-19, -28, 38, 13);
    drawText(ctx, label, 0, -26, 8, '#fff4d6', 'center');
    ctx.fillStyle = '#52657a'; ctx.fillRect(-13, -12, 26, 8);
    if (candy) {
      ctx.fillStyle = '#e0c897'; ctx.fillRect(22, -25, 2, 25);
      ctx.fillStyle = '#f4a8d5'; ctx.beginPath(); ctx.ellipse(23, -31, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  for (const type of Object.keys(decorations)) THINGS[type] = {};

  Backgrounds.funfair = {
    draw(ctx, level) {
      const zone = level.funfair;
      if (Camera.x + W < zone.from * TS || Camera.x > zone.to * TS) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(zone.from * TS - Camera.x, 0, (zone.to - zone.from) * TS, H); ctx.clip();
      for (const t of level.things) {
        const draw = decorations[t.type];
        if (!draw) continue;
        const par = t.type === 'coaster' ? 0.72 : t.type === 'ferris' ? 0.86 : 0.95;
        const x = W / 2 + (t.x - Camera.x - W / 2) * par;
        const y = t.y + TS - Camera.y * 0.94;
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); draw(ctx, Engine.frame); ctx.restore();
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 ? '#49304f' : '#254451';
          ctx.fillRect(x - 16 + i * 3, y + 3 + i * 3, 25 - i * 4, 1);
        }
      }
      for (let i = 0; i < 4; i++) {
        const x = (232 + i * 2) * TS - Camera.x, y = 18 * TS - Camera.y + Math.sin(Engine.frame / 50 + i) * 3;
        ctx.strokeStyle = '#7c849b'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 26); ctx.stroke();
        ctx.fillStyle = colors[i % 3]; ctx.beginPath(); ctx.ellipse(x, y - 5, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },
  };
})();
