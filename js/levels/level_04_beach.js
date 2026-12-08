defineLevel({
  id: 'beach-1',
  name: 'Plaża: Bananowa Zatoka',
  tileset: 'beach',
  bg: 'beach',
  w: 276,
  h: 32,
  build(L) {
    L.ground(0, 33, 27);
    L.ground(39, 70, 26);
    L.ground(83, 104, 25);
    L.ground(109, 130, 21);
    L.ground(134, 162, 26);
    L.ground(171, 196, 25);
    L.ground(201, 222, 21);
    L.ground(226, 275, 27);
    L.wall(275, 0, 26);
    // zatoki z wodą (spadnięcie kosztuje kawałek tortu)
    L.water_(34, 38, 28);
    L.water_(71, 82, 28);
    L.water_(105, 108, 28);
    L.water_(131, 133, 28);
    L.water_(163, 170, 28);
    L.water_(197, 200, 28);
    L.water_(223, 225, 28);
    L.start = { x: 2, y: 25 };

    // pomosty i tratwy nad wodą
    L.log(35, 25, 3);
    L.add('mplat', 72, 24, { w: 3, axis: 'x', range: 4, speed: 0.55 });
    L.add('balloon', 74, 23);
    L.log(80, 24, 3);
    L.add('vine', 106, 17, { len: 44 });
    L.add('vine', 108, 17, { len: 44 });
    L.log(164, 25, 3);
    L.log(168, 24, 3);
    L.add('vine', 198, 19, { len: 44 });
    L.add('vine', 200, 19, { len: 44 });

    // platformy nad plażą
    L.log(89, 23, 3);
    L.log(126, 19, 3);
    L.log(178, 23, 3);
    L.log(211, 19, 3);

    L.spikes(31, 32, 26);
    L.spikes(68, 69, 25);
    L.spikes(101, 102, 24);
    L.spikes(121, 122, 20);
    L.spikes(143, 144, 25);
    L.spikes(185, 186, 24);
    L.spikes(218, 219, 20);
    L.spikes(233, 234, 26);

    for (const [x, y] of [[16, 26], [88, 24], [98, 24], [124, 20], [137, 25], [182, 24], [214, 20], [236, 26]]) L.add('dachshund', x, y);
    for (const [x, y] of [[28, 26], [66, 25], [92, 24], [118, 20], [139, 25], [141, 25], [175, 24], [188, 24], [208, 20], [240, 26]]) L.add('frog', x, y);

    // pokój „Zrzut na płytę” (x 43..63): schodki 1 i 2, półka (x 47..50) ze skrzynią na krawędzi, płyta u stóp półki,
    // schodki 1 i 2 po prawej (powrót na półkę po przeskoczeniu skrzyni) i krata (x 58) w murze do nieba
    L.wall(45, 25, 25);
    L.wall(46, 24, 25);
    for (let x = 47; x <= 50; x++) L.wall(x, 23, 25);
    L.wall(52, 25, 25);
    L.wall(53, 24, 25);
    L.wall(58, 0, 22);
    L.add('puzzle', 43, 16, { id: 'zrzut', w: 21, h: 11, goal: { x: 59, y: 22, w: 5, h: 4 }, main: true });
    L.add('crate', 50, 22);
    L.add('plate', 51, 25, { color: 'a' });
    L.add('gate', 58, 23, { h: 3, color: 'a' });

    L.add('pattern', 154, 24, { gy: 26 }); // tablica z ciągiem na płaskim odcinku 148–160
    L.add('heart', 8, 26);
    L.add('heart', 61, 25);
    L.add('heart', 95, 24);
    L.add('heart', 116, 20);
    L.add('heart', 158, 25);
    L.add('heart', 192, 24);
    L.add('heart', 205, 20);
    L.add('gift', 90, 22);
    L.add('gift', 127, 18);
    L.add('gift', 167, 23);
    L.add('gift', 212, 18);
    L.add('gift', 223, 17);
    L.add('checkpoint', 41, 24, { n: 1 });
    L.add('checkpoint', 84, 23, { n: 2 });
    L.add('checkpoint', 123, 19, { n: 3 });
    L.add('checkpoint', 158, 24, { n: 4 });
    L.add('checkpoint', 194, 23, { n: 5 });
    L.add('checkpoint', 232, 25, { n: 6 });
    L.add('checkpoint', 248, 25, { n: 7 });
    L.add('arena', 252, 26, { boss: 'krab' });
    L.add('candle', 273, 26);
  },
  coins(L) {
    [
      [24, 26], [25, 25], [26, 26], [31, 24], [32, 25], [35, 23], [36, 23], [67, 24],
      [68, 23], [69, 24], [110, 20], [111, 19], [112, 20], [140, 25], [141, 25], [142, 25],
      [164, 23], [179, 21], [180, 22], [181, 24], [182, 24], [183, 24], [184, 23], [185, 22],
      [215, 20], [216, 19], [217, 20],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
