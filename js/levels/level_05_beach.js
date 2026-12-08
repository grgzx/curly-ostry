defineLevel({
  id: 'beach-2',
  name: 'Plaża: Fala za Falą',
  tileset: 'beach',
  bg: 'beach',
  w: 265,
  h: 32,
  build(L) {
    L.ground(0, 27, 28);
    L.ground(31, 44, 28);
    L.ground(45, 58, 26);
    L.ground(62, 84, 26);
    L.ground(95, 116, 25);
    L.ground(121, 142, 21);
    L.ground(147, 168, 26);
    L.ground(177, 198, 24);
    L.ground(203, 224, 21);
    L.ground(228, 264, 27);
    L.wall(263, 0, 26);
    // fale: przerwy wypełnione wodą
    L.water_(28, 30, 29);
    L.water_(59, 61, 29);
    L.water_(85, 94, 28);
    L.water_(117, 120, 28);
    L.water_(143, 146, 28);
    L.water_(169, 176, 28);
    L.water_(199, 202, 28);
    L.water_(225, 227, 28);
    L.start = { x: 2, y: 26 };

    // wielka fala: tratwa, niski pomost z prezentem i ucieczka lianą
    L.add('mplat', 87, 24, { w: 3, axis: 'x', range: 3, speed: 0.6 });
    L.log(89, 28, 3);
    L.log(92, 24, 3);
    L.add('vine', 94, 23, { len: 40 });
    L.add('vine', 118, 17, { len: 44 });
    L.add('vine', 120, 17, { len: 44 });
    L.log(170, 24, 3);
    L.log(174, 23, 3);
    L.add('vine', 200, 17, { len: 44 });
    L.add('vine', 202, 17, { len: 44 });

    L.log(81, 24, 3);
    L.log(139, 19, 3);
    L.log(195, 22, 3);

    // obowiązkowy pokój „Piętrowy mur” (151–166): jedyna droga dalej prowadzi przez mur 160–161 (bez mostu i bez kłód nad pokojem).
    // Półka (153–158) ma sufit tuż nad głową, więc sama nie daje dostępu do muru 160–161 (4 kafle); skrzynia spod półki
    // idzie pod mur (kol. 159), druga spada na nią z krawędzi półki: stos 2 skrzyń, z którego da się wskoczyć na mur.
    L.set(151, 25, '#'); // stopień przed półką
    L.plat(153, 23, 6, '#'); // półka 153–158
    L.plat(153, 20, 6, '#'); // sufit nad półką
    for (let x = 160; x <= 161; x++) L.wall(x, 22, 25); // mur
    L.set(162, 25, '#'); L.wall(163, 24, 25); // schodki w komorze: powrót na mur
    L.add('puzzle', 151, 20, { id: 'pietrowy', w: 16, h: 6, goal: { x: 162, y: 21, w: 4, h: 5 }, main: true });
    L.add('crate', 155, 25);
    L.add('crate', 156, 22);
    L.add('gift', 165, 25);

    L.spikes(24, 25, 27);
    L.spikes(37, 38, 27);
    L.spikes(74, 75, 25);
    L.spikes(107, 108, 24);
    L.spikes(133, 134, 20);
    L.spikes(189, 190, 23);
    L.spikes(215, 216, 20);

    for (const [x, y] of [[10, 27], [33, 27], [113, 24]]) L.add('dachshund', x, y);
    for (const [x, y] of [[70, 25], [104, 24], [130, 20], [52, 25], [186, 23], [212, 20]]) L.add('rolldog', x, y);
    for (const [x, y] of [[18, 27], [42, 27], [78, 25], [110, 24], [136, 20], [97, 24], [180, 23], [192, 23], [218, 20]]) L.add('frog', x, y);

    L.add('bikeshop', 124, 19); // wypożyczalnia rowerów (podgra: wyścig), płaski odcinek 121–142
    L.add('heart', 6, 27);
    L.add('heart', 48, 25);
    L.add('heart', 64, 25);
    L.add('heart', 101, 24);
    L.add('heart', 127, 20);
    L.add('heart', 149, 25);
    L.add('heart', 183, 23);
    L.add('heart', 209, 20);
    L.add('gift', 82, 23);
    L.add('gift', 90, 27);
    L.add('gift', 140, 18);
    L.add('gift', 144, 17);
    L.add('gift', 196, 21);
    L.add('checkpoint', 40, 26, { n: 1 });
    L.add('checkpoint', 78, 24, { n: 2 });
    L.add('checkpoint', 114, 23, { n: 3 });
    L.add('checkpoint', 147, 24, { n: 4 });
    L.add('checkpoint', 187, 22, { n: 5 });
    L.add('checkpoint', 230, 25, { n: 6 });
    L.add('checkpoint', 236, 25, { n: 7 });
    L.add('arena', 240, 26, { boss: 'zabi' });
    L.add('candle', 261, 26);
  },
  coins(L) {
    [
      [17, 27], [18, 26], [19, 27], [24, 25], [25, 26], [68, 25], [69, 25], [70, 25],
      [104, 24], [105, 23], [106, 24], [130, 20], [131, 20], [132, 19], [133, 18], [134, 19],
      [170, 23], [171, 22], [172, 23], [178, 23], [179, 23], [180, 23], [214, 19], [215, 18],
      [220, 20], [221, 19], [222, 20],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
