defineLevel({
  id: 'cave-2',
  name: 'Jaskinia: Niska Woda',
  tileset: 'cave',
  bg: 'cubist',
  w: 285,
  h: 32,
  build(L) {
    // zbocze: kolejne odcinki [od, do, górny rząd], grunt wypełniony w dół
    const hill = runs => runs.forEach(([a, b, top]) => L.ground(a, b, top));
    // odłamek: pływająca płyta bez wypełnienia pod spodem
    const shard = (x0, x1, top, thick) => {
      L.plat(x0, top, x1 - x0 + 1, 'G');
      for (let i = 1; i < (thick || 2); i++) L.plat(x0, top + i, x1 - x0 + 1, '#');
    };
    // sufit równoległy do zbocza, zostawia 7 rzędów wolnej przestrzeni
    const ceiling = runs => runs.forEach(([a, b, top]) => L.cliff(a, b, top - 8));

    // A: wejście, kolce, kałuża, kamienna półka
    hill([[0, 19, 27], [22, 39, 27]]);
    hill([[26, 27, 25]]);
    shard(30, 33, 23, 1);

    // B: skośne zbocze pod opadającym stropem
    const slope = [[41, 44, 26], [45, 47, 25], [48, 52, 24], [53, 55, 22], [56, 60, 21], [61, 63, 20], [64, 67, 19], [68, 70, 17]];
    hill(slope);
    ceiling(slope);
    hill([[71, 78, 17]]);
    L.cliff(71, 78, 9);

    // C: rozbite płaszczyzny nad piwnicą
    shard(81, 83, 18);
    shard(86, 86, 17); shard(87, 88, 16); shard(89, 89, 15);
    shard(92, 94, 16);
    shard(97, 97, 15); shard(98, 99, 14); shard(100, 100, 13);
    shard(103, 105, 13);
    hill([[79, 105, 28]]);
    L.ground(106, 108, 29);
    shard(79, 83, 23);
    L.wall(79, 25, 27);

    // D: płaskowyż z „okiem”, potem osypisko w dół
    hill([[109, 111, 14], [112, 114, 13], [115, 118, 12], [119, 121, 13], [122, 123, 14], [124, 128, 15], [129, 131, 14], [132, 135, 13]]);
    hill([[136, 137, 14], [138, 138, 16], [139, 140, 17], [141, 141, 19], [142, 148, 20], [149, 150, 22], [151, 152, 24], [153, 154, 26], [155, 160, 28]]);

    // E: basen z kłodami
    L.log(162, 27, 3);
    L.log(174, 26, 5);

    // F: filary (do zbocza prowadzą dwie liany nad wodą)
    hill([[184, 191, 24]]);
    hill([[195, 207, 14]]);
    hill([[216, 225, 13]]);
    L.log(212, 14, 2);

    // G: komora pod stropem i końcowe odłamki
    hill([[226, 238, 24], [241, 246, 24]]);
    L.cliff(230, 247, 17);
    shard(249, 251, 22);
    shard(254, 255, 20);
    L.ground(256, 284, 20);
    L.wall(283, 0, 19);

    // niska woda na dnie każdej dziury
    for (let x = 0; x < L.w; x++) if (L.get(x, 29) === '.') L.water_(x, x, 29);
    L.start = { x: 2, y: 26 };

    L.add('mplat', 106, 28, { w: 3, axis: 'y', range: 14, speed: 0.8 });
    L.add('mplat', 166, 27, { w: 3, axis: 'x', range: 4, speed: 0.6 });
    L.add('mplat', 192, 24, { w: 3, axis: 'y', range: 10, speed: 0.55 });
    L.add('vine', 179, 21, { len: 56 });
    L.add('vine', 182, 21, { len: 56 });
    L.add('vine', 210, 9, { len: 56 });
    L.add('vine', 214, 9, { len: 56 });

    L.spikes(10, 11, 26);
    L.spikes(50, 50, 23);
    L.spikes(58, 58, 20);
    L.spikes(90, 91, 27);
    L.spikes(99, 99, 27);
    L.spikes(129, 129, 13);
    L.spikes(145, 145, 19);
    L.spikes(200, 200, 13);
    L.spikes(204, 204, 13);
    L.spikes(235, 236, 23);

    for (const [x, y] of [[16, 26], [28, 26], [65, 18], [87, 27], [134, 12], [150, 21], [197, 13], [224, 12], [231, 23]]) L.add('frog', x, y);
    for (const [x, y] of [[95, 27], [126, 14]]) L.add('hedgehog', x, y);

    L.add('heart', 36, 26);
    L.add('heart', 74, 16);
    L.add('heart', 85, 26);
    L.add('heart', 113, 12);
    L.add('heart', 156, 27);
    L.add('heart', 186, 23);
    L.add('heart', 206, 13);
    L.add('heart', 227, 23);
    L.add('heart', 245, 23);
    L.add('gift', 32, 22);
    L.add('gift', 59, 18);
    L.add('gift', 99, 11);
    L.add('gift', 117, 7);
    L.add('gift', 175, 22);
    L.add('gift', 212, 11);
    L.add('gift', 250, 19);
    L.add('cake', 80, 27);
    L.add('balloon', 117, 11);

    L.add('checkpoint', 38, 26, { n: 1 });
    L.add('checkpoint', 73, 16, { n: 2 });
    L.add('checkpoint', 111, 13, { n: 3 });
    L.add('checkpoint', 158, 27, { n: 4 });
    L.add('worldmap', 146, 19);
    L.add('checkpoint', 189, 23, { n: 5 });
    L.add('checkpoint', 218, 12, { n: 6 });
    L.add('checkpoint', 243, 23, { n: 7 });
    L.add('checkpoint', 257, 19, { n: 8 });
    L.add('arena', 260, 19, { boss: 'rekin' });
    L.add('candle', 281, 19);
  },
});
