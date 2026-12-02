// Ostry w walkach z bossami: staje na brzegu areny, podpowiada dymkiem, raz na fazę rzuca kawałek tortu
// (gdy komuś brakuje) i raz na fazę odciąga uwagę bossa (przerwa przed następnym atakiem dłuższa o 1 s).
// Nie ma ciała w grze: bez kolizji, nie jest wrogiem ani pomocnikiem bossa, nie rani i nie zadaje obrażeń.
// Bossowi nigdy nie zdejmuje życia. Boss tworzy go przy starcie walki, więc po powrocie do checkpointu
// walka zaczyna się z nowym Ostrym. Interfejs bossa: id, phase, over, state, timer, warnT (MiniBoss i Boss).
const OSTRY_HINTS = {
  jamnik: 'Banan, gdy uderzy w ścianę!',
  papuga: 'Banan ze skoku, gdy leci nisko!',
  krab: 'Zajdź go od tyłu!',
  rekin: 'Banan, gdy woda opada!',
  klaun: 'Celuj w balony!',
  zabi: 'Banan w szczycie skoku!',
  goryl: 'Banan, gdy się potknie!',
  nietoperz: 'Banan, gdy świeci!',
  cukiernik: 'Zbij torty bananem!',
  kocur: 'Banan w prawdziwego kota!',
  boss: 'Banan, gdy Kong odpoczywa!',
};

// U tych bossów rytm ataków jest związany z oknem trafienia (skok żaby, pisk nietoperza), więc nie odciągamy ich uwagi.
const OSTRY_NO_DISTRACT = ['zabi', 'nietoperz'];

class OstryHelper {
  constructor(x, gy, lo, hi, id) {
    this.x = x; this.y = gy - 24; this.gy = gy; this.lo = lo; this.hi = hi; this.id = id;
    this.t = 0; this.phase = 1; this.phaseT = 0; this.began = false; this.cheered = false;
    this.say = ''; this.sayT = 0; this.sayMax = 1; this.sayAge = 0; this.kind = ''; this.queue = [];
    this.wasOpen = false; this.nowCool = 0;
    this.act = ''; this.actT = 0;
    this.given = {}; this.shouted = {}; this.turn = 0;
    this.drop = null; this.flight = null;
    this.hpSum = -1; this.sayCool = 0; this.hurtSeen = false;
    this.dark = id === 'nietoperz';
  }

  get hint() { return OSTRY_HINTS[this.id] || 'Uważaj na bossa!'; }

  // kind: 'hint' (zasada bossa), 'now' (okno trafienia otwarte), 'cake' (tort), '' (zwykłe słowa)
  speak(text, frames, kind) {
    this.say = text; this.sayT = this.sayMax = frames; this.sayAge = 0; this.kind = kind || '';
  }

  talk(text, frames, kind = 'hint') {
    if (this.say === text && this.sayT > 0) return;
    if (this.queue.some(q => q.text === text)) return;
    this.queue.push({ text, frames, kind });
    if (this.queue.length > 2) this.queue.shift();
  }

  // Iskry bez losowania: Ostry nie może zmieniać ciągu Engine.rand(), z którego korzysta boss.
  sparks(game, x, y, n) {
    const cols = ['#ff7fb0', '#ffd23f', '#7fd6ff', '#3fa34d', '#ffffff'];
    for (let i = 0; i < n; i++) game.fx.push({ x, y, vx: Math.cos(i * 2.4) * 1.8, vy: -1 - (i % 3) * 0.8, life: 35, c: cols[i % 5], g: 0.12 });
  }

  doing(name, frames) { this.act = name; this.actT = frames; }

  fighting(boss) { return 'mode' in boss ? boss.mode === 'fight' : boss.state !== 'done'; }

  update(game, boss) {
    this.t++;
    if (this.sayT > 0) { this.sayT--; this.sayAge++; }
    if (this.actT > 0) this.actT--;
    if (this.sayCool > 0) this.sayCool--;
    if (this.nowCool > 0) this.nowCool--;
    if (this.sayT <= 0 && this.queue.length) { const q = this.queue.shift(); this.speak(q.text, q.frames, q.kind); }
    if (this.t === 1) {
      this.sparks(game, this.x + 8, this.y + 12, 6);
      Audio_.play('puff');
      this.speak('Ostry!', 70);
      this.doing('hello', 50);
    }
    this.fly();
    if (boss.over) { this.cheer(game); return; }
    if (!this.fighting(boss)) return;

    if (!this.began) { this.began = true; this.talk(this.hint, 300); }
    const ph = boss.phase;
    if (ph !== this.phase) { this.phase = ph; this.phaseT = 0; this.talk(this.hint, 260); }
    this.phaseT++;
    if (this.phaseT % 540 === 420) this.talk(this.hint, 240);
    this.callNow(boss);

    const alive = game.players.filter(p => !p.dead);
    const hpSum = alive.reduce((n, p) => n + p.hp, 0);
    if (this.hpSum >= 0 && hpSum < this.hpSum) {
      this.hurtSeen = true;
      if (this.sayCool <= 0) { this.talk(this.hint, 220); this.sayCool = 240; }
    }
    this.hpSum = hpSum;

    this.distract(boss);
    this.cake(game, boss, alive);
  }

  // Gdy okno trafienia właśnie się otworzyło, Ostry woła „TERAZ!” zamiast zwykłej podpowiedzi
  callNow(boss) {
    const open = boss.window > 0;
    if (open && !this.wasOpen && this.nowCool <= 0 && boss.state !== 'hurt' && boss.state !== 'laugh') {
      this.queue = [];
      this.speak('TERAZ! Rzuć banan!', 80, 'now');
      this.doing('point', 50);
      this.nowCool = 200;
    }
    this.wasOpen = open;
  }

  distract(boss) {
    const waiting = 'mode' in boss ? boss.state === 'idle' : boss.state === 'walk';
    if (!waiting || OSTRY_NO_DISTRACT.includes(this.id) || this.shouted[this.phase] || this.phaseT < 90) return;
    if (typeof boss.timer !== 'number' || boss.timer < 20) return;
    this.shouted[this.phase] = true;
    boss.timer += 60;
    this.speak('Hej, ty! Tu jestem!', 80, 'shout');
    this.doing('shout', 60);
    Audio_.play('catch');
  }

  cake(game, boss, alive) {
    if (!this.hurtSeen || this.given[this.phase] || this.flight || this.phaseT < 60) return;
    if (this.drop && !this.drop.taken) return;
    if (boss.state === 'hurt' || boss.state === 'laugh') return;
    const needy = alive.filter(p => p.hp < game.maxHp);
    if (!needy.length) return;
    const low = Math.min(...needy.map(p => p.hp));
    const pool = needy.filter(p => p.hp === low);
    const p = pool[this.turn++ % pool.length];
    const tx = this.spot(game, Math.round((p.cx + this.x) / 2) - 6);
    const thing = { type: 'heart', x: this.x + 2, y: this.y + 4, ostryDrop: true, taken: false };
    game.level.things.push(thing);
    this.drop = thing;
    this.flight = { thing, f: 0, x0: thing.x, y0: thing.y, x1: tx, y1: this.gy - 14 };
    this.given[this.phase] = true; this.hurtSeen = false;
    this.speak('Tort! Łap!', 90, 'cake');
    this.doing('cake', 40);
    Audio_.play('throw');
  }

  spot(game, want) {
    const L = game.level;
    const free = x => [x - 4, x + 2, x + 6, x + 10, x + 16].every(c => ![8, 24, 40].some(h => L.solid(Math.floor(c / TS), Math.floor((this.gy - h) / TS))));
    const at = Math.max(this.lo + 8, Math.min(this.hi - 28, want));
    for (let d = 0; d < 160; d += 8) {
      for (const s of [-1, 1]) {
        const x = at + s * d;
        if (x >= this.lo + 8 && x <= this.hi - 28 && free(x)) return x;
      }
    }
    return at;
  }

  fly() {
    const f = this.flight;
    if (!f) return;
    f.f++;
    const u = Math.min(1, f.f / 42);
    f.thing.x = f.x0 + (f.x1 - f.x0) * u;
    f.thing.y = f.y0 + (f.y1 - f.y0) * u - 34 * Math.sin(Math.PI * u);
    if (u >= 1) this.flight = null;
  }

  cheer(game) {
    if (this.cheered) return;
    this.cheered = true;
    this.speak('Brawo!', 200, 'cheer'); this.queue = [];
    this.sparks(game, this.x + 8, this.y, 12);
    Audio_.play('cheer');
  }

  pose(boss) {
    if (boss.over) return ['happy', Math.floor(this.t / 14) % 2 ? 'up' : 'stand'];
    if (this.actT > 0) {
      if (this.act === 'shout') return ['angry', 'fist'];
      return ['happy', 'up'];
    }
    if (boss.state === 'hurt' || boss.state === 'laugh') return ['happy', 'stand'];
    if (boss.warnT > 0) return ['normal', 'up'];
    return ['normal', 'stand'];
  }

  draw(ctx, boss, late) {
    if (this.t < 1 || this.dark !== !!late) return;
    const [face, body] = this.pose(boss);
    const hop = boss.over ? Math.round(Math.abs(Math.sin(this.t * 0.22)) * 4) : 0;
    ctx.drawImage(Intro.ostryPose(face, body), Math.round(this.x - Camera.x), Math.round(this.y - hop - Camera.y));
  }

  // Dymek: biało-kremowe tło, ciemny tekst bez cienia (cień na jasnym tle rozmywał litery), kolorowa ramka
  // i plakietka z ikoną (banan przy podpowiedziach, tort przy leczeniu); „TERAZ!” miga na zielono.
  drawBubble(ctx) {
    if (this.sayT <= 0 || !this.say) return;
    const k = this.kind, now = k === 'now';
    const accent = now ? '#2fb24a' : k === 'shout' ? '#e0392b' : k === 'cake' ? '#ff6ba8' : k === 'cheer' ? '#ffd23f' : k === 'hint' ? '#f2a31b' : '#7fd6ff';
    const banana = now || (k === 'hint' && /banan/i.test(this.say));
    const icon = banana ? Sprites.banana : k === 'cake' ? Sprites.slice : null;
    const mark = !icon && (k === 'hint' || k === 'shout');
    ctx.font = 'bold 8px monospace';
    const iw = icon || mark ? 14 : 0;
    const w = Math.ceil(ctx.measureText(this.say).width) + 12 + iw, h = 15;
    const hx = Math.round(this.x + 8 - Camera.x);
    const pop = this.sayAge < 8 ? Math.round(Math.sin(this.sayAge / 8 * Math.PI) * 3) : 0;
    const x = Math.max(3, Math.min(W - 3 - w, hx - 12)), y = Math.max(28, Math.round(this.y - 26 - Camera.y)) - pop;
    const tx = Math.max(x + 4, Math.min(x + w - 10, hx - 2));
    const fade = this.sayT < 20 ? this.sayT / 20 : 1;
    const blink = now && Math.floor(this.sayAge / 6) % 2;
    ctx.globalAlpha = fade;
    ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = blink ? '#fff' : accent; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = now ? '#e9ffee' : '#fffaf0'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#000'; ctx.fillRect(tx - 1, y + h + 2, 7, 1); ctx.fillRect(tx, y + h + 3, 5, 1); ctx.fillRect(tx + 1, y + h + 4, 3, 1); ctx.fillRect(tx + 2, y + h + 5, 1, 1);
    ctx.fillStyle = blink ? '#fff' : accent; ctx.fillRect(tx, y + h + 1, 5, 1); ctx.fillRect(tx + 1, y + h + 2, 3, 1); ctx.fillRect(tx + 2, y + h + 3, 1, 1);
    ctx.fillStyle = now ? '#e9ffee' : '#fffaf0'; ctx.fillRect(tx + 1, y + h, 3, 1);
    if (icon || mark) {
      ctx.fillStyle = accent; ctx.fillRect(x, y, iw - 2, h);
      if (icon) ctx.drawImage(icon, x + 1, y + 4 + (now ? Math.round(Math.sin(this.sayAge / 3)) : 0));
      else { ctx.fillStyle = '#fff'; ctx.fillRect(x + 5, y + 3, 2, 6); ctx.fillRect(x + 5, y + 10, 2, 2); }
    }
    ctx.font = 'bold 8px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = now ? '#0b4a1c' : '#241338';
    ctx.fillText(this.say, x + 6 + iw, y + 3);
    ctx.globalAlpha = 1;
  }
}
