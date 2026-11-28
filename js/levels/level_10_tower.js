defineLevel({
  id: 'tower-1',
  name: 'Wieża: Schody Torciakowe',
  tileset: 'tower',
  bg: 'tower',
  w: 76,
  h: 120,
  build(L) {
    // półka z lukru: wierzch to trawa, pod spodem rząd skały
    const shelf = (y, x0, x1) => {
      for (let x = x0; x <= x1; x++) { L.set(x, y, 'G'); L.set(x, y + 1, '#'); }
    };
    // schody z bitej śmietany: stopnie co dwa rzędy w górę, kolumny z listy
    const stairs = (y0, xs, len) => xs.forEach((x, i) => L.plat(x, y0 - 2 * (i + 1), len || 3));
    // winda równo z wierzchem półki, jedzie osiem kafli w górę
    const lift = (x, y) => L.add('mplat', x, y, { w: 3, axis: 'y', range: 8, speed: 0.7 });
    const block = (x, y) => L.set(x, y, 'B');

    L.ground(0, 75, 116);
    // lewa ściana na całej wysokości; komnata na szczycie jest szersza od wieży,
    // więc prawa ściana jest tylko na wysokości komnaty, a pod nią lita skała
    for (let y = 0; y < 116; y++) for (const x of [0, 1]) L.set(x, y, '#');
    for (let y = 0; y < 10; y++) for (const x of [74, 75]) L.set(x, y, '#');
    for (let y = 10; y < 116; y++) for (let x = 46; x <= 75; x++) L.set(x, y, '#');
    L.start = { x: 4, y: 114 };

    // piętro 1: zygzak schodów przy prawej ścianie
    stairs(116, [40, 36, 32, 36, 40, 36, 32, 28]);
    // piętro 2: półka 98 w poprzek, winda z lewej, schody w prawo
    shelf(98, 11, 27);
    lift(8, 98);
    for (const [x, y] of [[11, 88], [14, 86], [17, 84], [20, 82]]) L.plat(x, y, 3);
    // piętro 3: półka 80, schody zygzakiem nad nią
    shelf(80, 23, 45);
    stairs(80, [37, 33, 37, 33, 37, 33, 37, 32]);
    // piętro 4: półka 62 i winda z lewej
    shelf(62, 7, 31);
    lift(4, 62);
    for (const [x, y] of [[7, 52], [10, 50], [13, 48], [16, 46]]) L.plat(x, y, 3);
    // piętro 5: półka 44, winda z prawej, schody w lewo
    shelf(44, 19, 41);
    lift(42, 44);
    for (const [x, y] of [[39, 34], [36, 32], [33, 30], [29, 28]]) L.plat(x, y, 3);
    // piętro 6: półka 26, schody nad nią, szczyt
    shelf(26, 2, 27);
    stairs(26, [15, 20, 15, 20, 15, 20, 15, 20]);
    shelf(8, 23, 73);

    // przegrody: wrogowie patrolują tylko swoją część półki
    block(13, 97); block(21, 97); block(30, 79); block(9, 61); block(22, 61); block(24, 43); block(14, 25); block(25, 7);

    // lukrowe kolce
    L.spikes(24, 25, 115);
    L.spikes(18, 19, 97);
    L.spikes(11, 12, 61);
    L.spikes(38, 39, 43);
    L.spikes(38, 39, 7);

    // wrogowie
    L.add('dachshund', 12, 115);
    L.add('jrt', 22, 115);
    L.add('hedgehog', 16, 97);
    L.add('parrot', 28, 86);
    L.add('frog', 33, 79);
    L.add('dachshund', 40, 79);
    L.add('parrot', 24, 72);
    L.add('hedgehog', 14, 61);
    L.add('dachshund', 19, 61);
    L.add('parrot', 26, 50);
    L.add('frog', 28, 43);
    L.add('hedgehog', 33, 43);
    L.add('dachshund', 6, 25);
    L.add('jrt', 11, 25);
    L.add('parrot', 30, 18);
    L.add('parrot', 30, 12);
    L.add('frog', 28, 7);
    L.add('hedgehog', 33, 7);
    L.add('parrot', 30, 3);

    // serca
    for (const [x, y] of [[20, 115], [23, 97], [27, 79], [25, 61], [22, 43], [23, 25], [26, 7]]) L.add('heart', x, y);
    // prezenty
    for (const [x, y] of [[44, 115], [38, 109], [18, 82], [43, 77], [8, 49], [40, 42], [4, 24], [35, 5]]) L.add('gift', x, y);
    // sekret: półeczka za schodami piętra 1
    L.plat(44, 104, 2);
    L.add('cake', 44, 102);

    L.add('checkpoint', 25, 96, { n: 1 });
    L.add('checkpoint', 25, 78, { n: 2 });
    L.add('checkpoint', 27, 60, { n: 3 });
    L.add('checkpoint', 21, 42, { n: 4 });
    L.add('checkpoint', 25, 24, { n: 5 });
    L.add('caketable', 18, 24);
    L.add('checkpoint', 24, 6, { n: 6 });
    L.add('checkpoint', 47, 6, { n: 7 });
    L.add('arena', 51, 7, { boss: 'cukiernik' });
    L.add('candle', 72, 7);
  },
});
