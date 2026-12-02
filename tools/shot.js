// Zrzut ekranu gry w zadanym stanie do tests/out/v-<nazwa>.png (czytać osobnym krokiem po zakończeniu skryptu).
// node tools/shot.js <poziom: id lub numer> <nazwa> [--two] [--tile=X] [--room=ID] [--step=N] [--arena] [--eval="kod"]
//   --tile=X   stawia graczy na ziemi w kolumnie X (kafel)
//   --room=ID  stawia graczy na ziemi tuż przed pokojem łamigłówki o danym id (lub pierwszym w poziomie, gdy --room)
//   --arena    stawia graczy w arenie mini bossa (m.lo + 110) i ustawia kamerę
//   --step=N   przesuwa grę o N klatek przed zrzutem (domyślnie 8)
//   --eval     dowolny kod w grze przed krokami
// Gracze mają tu zwykłą nietykalność (bez migotania z invuln = 1e9) i 9 hp.
const { args, open, OUT, path } = require('./lib');

(async () => {
  const { opt, rest } = args();
  if (rest.length < 2) { console.log('Użycie: node tools/shot.js <poziom> <nazwa> [--two] [--tile=X] [--room=ID] [--arena] [--step=N] [--eval="kod"]'); process.exit(1); }
  const g = await open(rest[0], { two: !!opt.two });
  await g.page.evaluate(([tile, room, arena, step, code]) => {
    const L = Game.level, m = Game.miniboss;
    Game.players.forEach((p, i) => { p.hp = 9; p.vx = p.vy = 0; p.invuln = 0; });
    if (room) {
      const r = Game.puz.rooms.find(x => room === true || x.id === room);
      if (!r) throw new Error('Nieznany pokój: ' + room);
      const tx = r.x + 1;
      let ty = r.y; while (ty < r.y + r.h && !L.solid(tx, ty)) ty++;
      Game.players.forEach((p, i) => { p.x = (tx + i) * 16; p.y = ty * 16 - p.h; });
      Camera.x = Math.max(0, r.x * 16 - 32); Camera.y = Math.max(0, r.y * 16 - 32);
    }
    if (tile !== null) {
      let ty = 0; while (ty < L.h && !L.solid(tile, ty)) ty++;
      Game.players.forEach((p, i) => { p.x = tile * 16 + i * 16; p.y = ty * 16 - p.h; });
      Camera.x = tile * 16 - 150; Camera.y = ty * 16 - 150;
    }
    if (arena && m) {
      Game.players.forEach((p, i) => { p.x = m.lo + 110 + i * 26; p.y = m.gy - p.h; });
      Camera.x = m.lo - 100; Camera.y = m.gy - 176;
    }
    if (code) new Function(code)();
    Engine.step(step);
  }, [opt.tile === undefined ? null : Number(opt.tile), opt.room || null, !!opt.arena, Number(opt.step || 8), opt.eval || '']);
  const file = path.join(OUT, 'v-' + rest[1] + '.png');
  await g.page.screenshot({ path: file });
  console.log(file);
  if (g.errors.length) console.log('BŁĘDY W KONSOLI: ' + g.errors.join(' | '));
  await g.close();
})();
