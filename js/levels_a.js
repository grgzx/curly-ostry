// Poziomy 3-6. Ładują się po level.js (poziomy 1-2) i przed levels_b_boss.js.

defineLevel({
  id: 'jungle-3',
  name: 'Dżungla: Skrzeczy i Kolce',
  tileset: 'jungle',
  w: 248,
  h: 32,
  build(L) {
    L.ground(0, 33, 28);
    L.ground(34, 66, 26);
    L.ground(67, 70, 30); // dno jamy z ukrytym tortem
    L.waterfall(67, 67, 26, 29);
    L.ground(71, 96, 26);
    L.ground(100, 118, 28);
    L.ground(119, 150, 26);
    L.ground(151, 178, 16);
    L.waterfall(179, 179, 16, 21);
    L.ground(182, 205, 22);
    L.ground(214, 247, 28);
    L.waterfall(206, 206, 22);
    L.start = { x: 2, y: 26 };

    // wyjście z jamy (kłoda + liana) i przejście górą przez wodospad
    L.log(68, 28, 3);
    L.add('vine', 68, 20, { len: 46 });
    L.add('vine', 70, 20, { len: 46 });
    L.add('vine', 70, 22, { len: 40 });

    L.log(50, 24, 3);
    L.log(88, 24, 3);
    L.log(114, 26, 3);
    // schody z kłód na górne piętro
    L.log(138, 24, 3);
    L.log(141, 22, 3);
    L.log(144, 20, 3);
    L.log(147, 18, 3);

    L.spikes(30, 31, 27);
    L.spikes(47, 48, 25);
    L.spikes(82, 83, 25);
    L.spikes(93, 94, 25);
    L.spikes(106, 107, 27);
    L.spikes(130, 131, 25);
    L.spikes(172, 173, 15);
    L.spikes(195, 196, 21);
    L.spikes(228, 229, 27);

    L.add('mplat', 207, 21, { w: 3, axis: 'x', range: 3, speed: 0.6 });
    L.add('vine', 209, 15, { len: 44 });
    L.add('vine', 212, 15, { len: 44 });

    for (const [x, y] of [[14, 27], [62, 25], [78, 25], [90, 25], [126, 25], [170, 15], [190, 21], [224, 27]]) L.add('dachshund', x, y);
    for (const [x, y] of [[24, 27], [44, 25], [115, 27], [133, 25], [158, 15], [200, 21], [232, 27]]) L.add('hedgehog', x, y);
    L.add('parrot', 55, 21);
    L.add('parrot', 105, 23);
    L.add('parrot', 163, 11);
    L.add('parrot', 188, 18);

    L.add('heart', 8, 27);
    L.add('heart', 60, 25);
    L.add('heart', 89, 23);
    L.add('heart', 108, 27);
    L.add('heart', 148, 17);
    L.add('heart', 156, 15);
    L.add('heart', 198, 21);
    L.add('heart', 226, 27);
    L.add('gift', 51, 23);
    L.add('gift', 69, 22);
    L.add('gift', 115, 25);
    L.add('gift', 176, 14);
    L.add('gift', 210, 20);
    L.add('cake', 67, 29); // ukryty za wodospadem, na dnie jamy
    L.add('checkpoint', 38, 24, { n: 1 });
    L.add('checkpoint', 76, 24, { n: 2 });
    L.add('checkpoint', 112, 26, { n: 3 });
    L.add('checkpoint', 148, 24, { n: 4 });
    L.add('checkpoint', 184, 20, { n: 5 });
    L.add('checkpoint', 220, 26, { n: 6 });
    L.add('candle', 244, 26);
  },
});

defineLevel({
  id: 'beach-1',
  name: 'Plaża: Bananowa Zatoka',
  tileset: 'beach',
  bg: 'beach',
  w: 248,
  h: 32,
  build(L) {
    L.ground(0, 33, 27);
    L.ground(39, 70, 26);
    L.ground(83, 104, 25);
    L.ground(109, 130, 21);
    L.ground(134, 162, 26);
    L.ground(171, 196, 25);
    L.ground(201, 222, 21);
    L.ground(226, 247, 27);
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
    L.log(54, 24, 3);
    L.log(89, 23, 3);
    L.log(126, 19, 3);
    L.log(148, 24, 3);
    L.log(178, 23, 3);
    L.log(211, 19, 3);

    L.spikes(31, 32, 26);
    L.spikes(60, 61, 25);
    L.spikes(68, 69, 25);
    L.spikes(101, 102, 24);
    L.spikes(121, 122, 20);
    L.spikes(143, 144, 25);
    L.spikes(185, 186, 24);
    L.spikes(218, 219, 20);
    L.spikes(233, 234, 26);

    for (const [x, y] of [[16, 26], [56, 25], [98, 24], [124, 20], [150, 25], [182, 24], [214, 20], [236, 26]]) L.add('dachshund', x, y);
    for (const [x, y] of [[28, 26], [48, 25], [64, 25], [92, 24], [118, 20], [146, 25], [154, 25], [175, 24], [188, 24], [208, 20], [240, 26]]) L.add('frog', x, y);

    L.add('heart', 8, 26);
    L.add('heart', 52, 25);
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
    L.add('candle', 245, 25);
  },
});

defineLevel({
  id: 'beach-2',
  name: 'Plaża: Fala za Falą',
  tileset: 'beach',
  bg: 'beach',
  w: 240,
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
    L.ground(228, 239, 27);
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

    L.spikes(24, 25, 27);
    L.spikes(37, 38, 27);
    L.spikes(74, 75, 25);
    L.spikes(107, 108, 24);
    L.spikes(133, 134, 20);
    L.spikes(159, 160, 25);
    L.spikes(189, 190, 23);
    L.spikes(215, 216, 20);

    for (const [x, y] of [[10, 27], [33, 27], [113, 24]]) L.add('dachshund', x, y);
    for (const [x, y] of [[70, 25], [104, 24], [130, 20], [156, 25], [186, 23], [212, 20], [234, 26]]) L.add('rolldog', x, y);
    for (const [x, y] of [[18, 27], [42, 27], [78, 25], [110, 24], [136, 20], [162, 25], [180, 23], [192, 23], [218, 20]]) L.add('frog', x, y);

    L.add('heart', 6, 27);
    L.add('heart', 48, 25);
    L.add('heart', 64, 25);
    L.add('heart', 101, 24);
    L.add('heart', 127, 20);
    L.add('heart', 153, 25);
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
    L.add('checkpoint', 152, 24, { n: 4 });
    L.add('checkpoint', 187, 22, { n: 5 });
    L.add('checkpoint', 230, 25, { n: 6 });
    L.add('candle', 236, 25);
  },
});

defineLevel({
  id: 'city-1',
  name: 'Miasto: Dachy',
  tileset: 'city',
  bg: 'starry',
  w: 256,
  h: 32,
  build(L) {
    L.ground(0, 25, 26);
    L.ground(29, 52, 26);
    L.ground(59, 82, 26);
    L.ground(87, 108, 22);
    L.ground(110, 114, 29); // tajemniczy balkon nad ulicą
    L.ground(117, 138, 24);
    L.ground(143, 166, 27);
    L.ground(177, 196, 19);
    L.ground(201, 228, 21);
    L.ground(242, 255, 13);
    L.start = { x: 2, y: 24 };

    // przejścia między dachami: ruchome platformy i schody z belek
    L.add('mplat', 54, 24, { w: 3, axis: 'x', range: 3, speed: 0.55 });
    L.add('mplat', 84, 24, { w: 3, axis: 'y', range: 4, speed: 0.5 });
    L.add('mplat', 110, 20, { w: 3, axis: 'x', range: 4, speed: 0.6 });
    L.add('mplat', 113, 27, { w: 3, axis: 'y', range: 4, speed: 0.5 });
    L.add('mplat', 198, 17, { w: 3, axis: 'x', range: 3, speed: 0.6 });
    L.plat(168, 25, 3);
    L.plat(171, 23, 3);
    L.plat(174, 21, 3);
    L.plat(230, 19, 3);
    L.plat(234, 17, 3);
    L.plat(238, 15, 3);
    L.plat(66, 24, 2);
    L.plat(69, 22, 2);

    // belki i balkony na dachach
    L.log(41, 24, 3);
    L.log(77, 24, 3);
    L.log(135, 22, 3);
    L.log(193, 17, 3);

    L.spikes(22, 23, 25);
    L.spikes(48, 49, 25);
    L.spikes(71, 72, 25);
    L.spikes(99, 100, 21);
    L.spikes(129, 130, 23);
    L.spikes(155, 156, 26);
    L.spikes(188, 189, 18);
    L.spikes(213, 214, 20);

    for (const [x, y] of [[16, 25], [38, 25], [68, 25], [96, 21], [126, 23], [152, 26], [186, 18], [210, 20], [248, 12]]) L.add('jrt', x, y);
    for (const [x, y] of [[44, 25], [74, 25], [102, 21], [132, 23], [158, 26], [191, 18], [216, 20], [246, 12]]) L.add('hedgehog', x, y);

    L.add('heart', 8, 25);
    L.add('heart', 35, 25);
    L.add('heart', 65, 25);
    L.add('heart', 93, 21);
    L.add('heart', 123, 23);
    L.add('heart', 149, 26);
    L.add('heart', 183, 18);
    L.add('heart', 207, 20);
    L.add('gift', 42, 23);
    L.add('gift', 69, 21);
    L.add('gift', 78, 23);
    L.add('gift', 136, 21);
    L.add('gift', 194, 16);
    L.add('cake', 112, 28); // ukryty na balkonie pod trasą ruchomej platformy
    L.add('balloon', 94, 21);
    L.add('checkpoint', 40, 24, { n: 1 });
    L.add('checkpoint', 81, 24, { n: 2 });
    L.add('checkpoint', 118, 22, { n: 3 });
    L.add('checkpoint', 160, 25, { n: 4 });
    L.add('checkpoint', 204, 19, { n: 5 });
    L.add('checkpoint', 244, 11, { n: 6 });
    L.add('candle', 252, 11);
  },
});
