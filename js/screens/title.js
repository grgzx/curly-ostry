// Ekran tytułowy, menu wyboru graczy, ukryty start (L + poziom + 1/2), przymierzalnia strojów (K), pauza oraz ekrany końca poziomu i game over.
// Dołączany do obiektu Game przez Object.assign w js/game.js (metody używają this jako Game).
const TitleScreen = {
  updateTitle() {
    const m = this.menu;
    if (this.confirmReset) {
      if (Engine.keyHit('KeyT') || Engine.keyHit('KeyY') || Engine.keyHit('Enter') || Engine.keyHit('Space')) {
        this.resetProgress();
        m.step = 'players'; m.sel = 0; m.newGame = true; m.moved = true;
      } else if (Engine.keyHit('KeyN') || Engine.keyHit('Escape')) this.confirmReset = false;
      return;
    }
    if (Engine.keyHit('KeyH')) { this.toggleHard(); return; }
    const can = this.hasProgress();
    if (m.step === 'main' && !m.moved) m.sel = can ? 0 : 1;
    const up = Engine.keyHit('ArrowUp') || Engine.keyHit('KeyW');
    const down = Engine.keyHit('ArrowDown') || Engine.keyHit('KeyS');
    if (up || down) {
      m.sel = 1 - m.sel; m.moved = true;
      if (m.step === 'main' && m.sel === 0 && !can) m.sel = 1;
      Audio_.play('checkpoint');
    }
    if (this.hiddenStart(m)) return;
    const ok = Engine.keyHit('Enter') || Engine.keyHit('Space');
    if (Engine.keyHit('Digit1') || Engine.keyHit('Digit2')) { this.begin(Engine.keyHit('Digit2'), !can); return; }
    if (m.step === 'main') {
      if (!ok) return;
      if (m.sel === 0) { m.newGame = false; m.step = 'players'; m.sel = 0; m.moved = true; }
      else if (can) this.confirmReset = true;
      else { m.newGame = true; m.step = 'players'; m.sel = 0; m.moved = true; }
    } else {
      if (Engine.keyHit('Escape')) { m.step = 'main'; m.sel = can ? 0 : 1; m.moved = false; return; }
      if (ok) this.begin(m.sel === 1, !can || !!m.newGame);
    }
  },

  toggleHard() {
    Save.update(s => { if (s.hard) delete s.hard; else s.hard = true; });
    Track.event('mode_change', { to_mode: Save.read().hard ? 'hard' : 'normal' });
    Track.syncUser();
    Audio_.play('checkpoint');
  },

  // Ukryty start od wybranego poziomu: L, potem 1…9 / 0 (poziom 10) / - (poziom 11), potem 1 lub 2 graczy. Pomija intro; działa też z klawiatury numerycznej.
  hiddenStart(m) {
    if (m.hidden === undefined) m.hidden = null;
    const keys = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus'];
    const alt = ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7', 'Numpad8', 'Numpad9', 'Numpad0', 'NumpadSubtract'];
    const hit = i => Engine.keyHit(keys[i]) || Engine.keyHit(alt[i]);
    if (m.hidden === null) {
      if (Engine.keyHit('KeyL')) { m.hidden = 'level'; Audio_.play('checkpoint'); return true; }
      if (Engine.keyHit('KeyK')) { Wallet.setUnlockAll(true); Audio_.play('checkpoint'); Shop.open(this, () => { this.state = 'title'; }); return true; }
      return false;
    }
    if (Engine.keyHit('Escape')) { m.hidden = null; return true; }
    if (m.hidden === 'level') {
      const i = keys.findIndex((k, n) => hit(n));
      if (i >= 0 && i < LEVELS.length) { m.hidden = i; Audio_.play('ding'); }
      return true;
    }
    if (hit(0) || hit(1)) {
      const two = hit(1), i = m.hidden;
      m.hidden = null;
      this.start(i, two);
    }
    return true;
  },

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, 'PAUZA', W / 2, H / 2 - 6, 16, '#fff', 'center');
    drawText(ctx, 'Esc - wróć do gry', W / 2, H / 2 + 14, 8, '#ccc', 'center');
    drawText(ctx, 'Q - wyjdź do menu (postęp poziomu przepada)', W / 2, H / 2 + 28, 8, '#ff7fb0', 'center');
    if (!(typeof TouchUI !== 'undefined' && TouchUI.active)) drawText(ctx, 'M - dźwięk', W / 2, H / 2 + 42, 8, '#ccc', 'center');
  },

  drawGameOver(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, 'GAME OVER', W / 2, 70, 24, '#ff5a5a', 'center');
    drawText(ctx, 'Czas: ' + this.fmtTime(Math.round(this.time * 1000 / 60)), W / 2, 104, 8, '#fff', 'center');
    if (this.overT <= 0) {
      drawText(ctx, this.hard ? 'Tryb trudny: Spacja - poziom od początku' : this.checkpointX !== null ? 'Spacja - od ostatniego checkpointu' : 'Spacja - jeszcze raz', W / 2, 128, 8, '#ffd23f', 'center');
      drawText(ctx, 'Esc - menu', W / 2, 142, 8, '#ccc', 'center');
    }
  },

  drawDone(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, 'Świeczka odzyskana!', W / 2, 40, 16, '#ffd23f', 'center');
    const r = this.result;
    if (r) {
      drawText(ctx, 'Czas: ' + this.fmtTime(r.ms) + (r.ms === r.best ? '  NOWY REKORD!' : ''), W / 2, 74, 8, r.ms === r.best ? '#7fff9a' : '#fff', 'center');
      drawText(ctx, 'Rekord: ' + this.fmtTime(r.best) + '   Prezenty: ' + (this.gifts + this.miniGifts(this.level.id)), W / 2, 90, 8, '#fff', 'center');
      const c = this.coinResult;
      if (c) {
        drawText(ctx, 'Monety: ' + c.collected + ' + bonus ' + c.bonus + ' = ' + c.total, W / 2, 102, 8, '#ffd23f', 'center');
        drawText(ctx, 'Razem w portfelu: ' + c.balance, W / 2, 114, 8, '#fff', 'center');
      }
      const hy = c ? 130 : 110;
      drawText(ctx, 'Ostatnie wyniki:', W / 2, hy, 8, '#aaa', 'center');
      r.history.slice().reverse().forEach((ms, i) => drawText(ctx, (i + 1) + '. ' + this.fmtTime(ms), W / 2, hy + 14 + i * 10, 8, i === 0 ? '#fff' : '#aaa', 'center'));
    }
    if (this.doneT <= 0) {
      const more = this.levelIndex + 1 < LEVELS.length;
      drawText(ctx, more ? 'Spacja - dalej   Esc - mapa' : 'Spacja - wróć do menu', W / 2, H - 14, 8, '#ccc', 'center');
    }
  },

  updateDone() {
    if (--this.doneT > 0) return;
    if (Engine.keyHit('Space') || Engine.keyHit('Enter')) {
      if (this.levelIndex + 1 < LEVELS.length) Card.show(this, this.levelIndex, () => Shop.open(this, () => CakeMap.open(this, this.levelIndex + 1)));
      else this.state = 'title';
    } else if (Engine.keyHit('Escape')) CakeMap.open(this, this.levelIndex);
  },

  updateGameOver() {
    if (--this.overT > 0) return;
    if (Engine.keyHit('Space') || Engine.keyHit('Enter')) this.retry();
    else if (Engine.keyHit('Escape')) this.state = 'title';
  },

  drawTitle(ctx) {
    const now = Date.now();
    if (!this.bgCache.jungle) this.bgCache.jungle = buildBackground('jungle');
    Camera.x = now / 35; Camera.y = 0;
    drawJungleBackground(ctx, this.bgCache.jungle);
    drawTitleTrunk(ctx, -6, 34);
    drawTitleTrunk(ctx, W - 28, 34);
    drawTitleWater(ctx, now);
    drawTitleLogo(ctx, now);
    const t = now / 300;
    ctx.drawImage(Sprites.curly[(Math.floor(t) % 2 ? 'run1' : 'run2') + 'R'], 46, 28, 20, 24);
    ctx.drawImage(Sprites.prosty.standL, W - 66, 28, 20, 24);
    const m = this.menu, can = this.hasProgress();
    const rows = m.step === 'main'
      ? [{ t: 'Kontynuuj grę', off: !can }, { t: 'Nowa gra' }]
      : [{ t: 'Jeden gracz' }, { t: 'Dwóch graczy' }];
    const touch = typeof TouchUI !== 'undefined' && TouchUI.active;
    const noKeys = touch || (typeof TouchUI !== 'undefined' && TouchUI.coarse);
    if (!this.confirmReset && !touch) rows.forEach((r, i) => {
      const y = 132 + i * 14, sel = i === m.sel && !r.off;
      const col = r.off ? '#777' : sel ? '#ffd23f' : '#fff';
      if (sel) {
        const bob = Math.floor(now / 250) % 2;
        drawText(ctx, '>', W / 2 - 62 + bob, y, 8, col, 'center');
        drawText(ctx, '<', W / 2 + 62 - bob, y, 8, col, 'center');
      }
      drawText(ctx, r.t, W / 2, y, 8, col, 'center');
    });
    const save = Save.read();
    if (!this.confirmReset && !touch) drawText(ctx, 'Tryb' + (noKeys ? ': ' : ' (H): ') + (save.hard ? 'TRUDNY - bez checkpointu po game over' : 'normalny'), W / 2, 118, 8, save.hard ? '#ffb0b0' : '#9fe0ff', 'center');
    const done = Object.values(save.lv || {}).filter(v => v.done).length;
    let info = noKeys ? '' : 'Esc - wstecz';
    if (m.step === 'main') {
      info = can ? 'Postęp: poziomy ' + done + '/' + LEVEL_ORDER.length + ', tort ' + (save.maxHp || 3) + '/5' : 'Brak zapisu - zacznij nową grę';
    }
    if (!this.confirmReset) drawText(ctx, info, W / 2, touch ? 183 : 164, 8, '#ffd23f', 'center');
    if (!this.confirmReset && !noKeys) drawText(ctx, 'W S / strzałki - wybór, Enter - zatwierdź', W / 2, 176, 8, '#ff7fb0', 'center');
    if (!noKeys) {
      drawText(ctx, 'P1: A D W S, C - banan, V - huśtawka', W / 2, H - 24, 8, '#fff', 'center');
      drawText(ctx, 'P2: strzałki, . - banan, , - huśtawka', W / 2, H - 12, 8, '#fff', 'center');
    }
    drawText(ctx, 'v' + GAME_VERSION, W - 4, H - 10, 7, '#c9c0e0', 'right');
    if (this.confirmReset) {
      ctx.fillStyle = 'rgba(0,0,0,0.92)'; ctx.fillRect(40, 70, W - 80, touch ? 102 : 76);
      drawText(ctx, 'Skasować cały postęp?', W / 2, 84, 16, '#fff', 'center');
      drawText(ctx, touch ? 'Ukończone poziomy przepadną' : 'T / Enter - tak, zacznij nową grę', W / 2, 112, 8, '#ff7fb0', 'center');
      if (!touch) drawText(ctx, 'N / Esc - nie, wróć', W / 2, 126, 8, '#ccc', 'center');
    }
  },
};
