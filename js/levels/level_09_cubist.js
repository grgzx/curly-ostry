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
        L.spikes(129, 129, 13);
    L.spikes(144, 145, 19);
    L.spikes(200, 200, 13);
    L.spikes(204, 204, 13);
    L.spikes(220, 220, 12);

    for (const [x, y] of [[16, 26], [28, 26], [65, 18], [82, 27], [134, 12], [150, 21], [197, 13], [224, 12], [222, 12]]) L.add('frog', x, y);
    for (const [x, y] of [[120, 12], [126, 14]]) L.add('hedgehog', x, y);

    L.add('heart', 36, 26);
    L.add('heart', 74, 16);
    L.add('heart', 83, 26);
    L.add('heart', 113, 12);
    L.add('heart', 156, 27);
    L.add('heart', 186, 23);
    L.add('heart', 206, 13);
    L.add('heart', 227, 23);
    L.add('heart', 249, 21);
    L.add('gift', 32, 22);
    L.add('gift', 59, 18);
    L.add('gift', 99, 11);
    L.add('gift', 117, 7);
    L.add('gift', 175, 22);
    L.add('gift', 212, 11);
    L.add('gift', 250, 19);
    L.add('cake', 80, 27);
    L.add('balloon', 117, 11);

    L.add('checkpoint', 6, 26, { n: 1 });
    L.add('checkpoint', 38, 26, { n: 2 });
    L.add('checkpoint', 73, 16, { n: 3 });
    L.add('checkpoint', 111, 13, { n: 4 });
    L.add('checkpoint', 158, 27, { n: 5 });
    L.add('worldmap', 146, 19);
    L.add('checkpoint', 189, 23, { n: 6 });
    L.add('checkpoint', 218, 12, { n: 7 });
    L.add('checkpoint', 228, 23, { n: 8 });
    L.add('checkpoint', 257, 19, { n: 9 });
    L.add('arena', 260, 19, { boss: 'rekin' });

    // Main-route room "Tratwa" (x 84-104): the cellar floor, the only way on (the wall 105 reaches the sky, so the shards above the cellar are a dead end; the ceiling row 21 covers the water and the far bank). Water 90-96 (7 wide) is level with the floor; crate 88 is pushed in
    // (floats at 90), bananas move it to 94, then crate 86 is pushed to 91; the two stones are 3 tiles apart. From the far bank 97-104 the way leads through the opening 105 (rows 25-27) onto the mplat 106 (lift to the plateau 109).
    L.water_(90, 96, 28);
    for (let x = 90; x <= 105; x++) L.set(x, 21, '#');
    L.wall(105, 0, 24);
    L.add('crate', 88, 27); L.add('crate', 86, 27);
    // The far bank is closed by a tough crack plug (103, under the ceiling): barrel 99 is pushed to 102, the player steps back to 99 and throws a banana.
    L.wall(103, 22, 24);
    L.add('crack', 103, 25, { w: 1, h: 3, tough: true });
    L.add('barrel', 99, 27);
    L.add('gift', 104, 27);
    L.add('puzzle', 84, 22, { id: 'tratwa', w: 21, h: 7, goal: { x: 104, y: 22, w: 1, h: 6 }, main: true });

    // Main-route room "Slizg do plyty" (x 229-249): a rock curtain with a tough crack plug (232, rows 22-23) closes the chamber; barrel 229 is pushed to 231 and blown up from 228.
    // Then the floor 233-244 is ice: the crates (235, 237, 240) slide right until they hit something. Three gates (245-247) are closed by plates 244 (gate 245), 243 (gate 246), 242 (gate 247):
    // the far crate goes first (slides to 244), then the next (243), then the last (242). The wrong order jams the crates (R restarts).
    L.ground(239, 240, 24);
    L.ground(247, 248, 24);
    L.wall(232, 18, 21);
    L.add('crack', 232, 22, { w: 1, h: 2, tough: true });
    L.add('barrel', 229, 23);
    L.add('ice', 233, 24, { w: 12, h: 1 });
    for (const x of [235, 237, 240]) L.add('crate', x, 23);
    L.add('plate', 244, 23, { color: 'c' });
    L.add('plate', 243, 23, { color: 'b' });
    L.add('plate', 242, 23, { color: 'a' });
    L.add('gate', 245, 18, { h: 6, color: 'c' });
    L.add('gate', 246, 18, { h: 6, color: 'b' });
    L.add('gate', 247, 18, { h: 6, color: 'a' });
    L.add('puzzle', 229, 18, { id: 'slizg', w: 21, h: 6, goal: { x: 248, y: 18, w: 1, h: 6 }, main: true });
    L.add('candle', 281, 19);

    // Main-route room "Magnes" (x 9-32): a floating island (floor row 19, x 9-32) above the start area, reached by one-way steps at x 4-8; the wall 26 (rows 0-15, gate 16-18, island 19, wall 20-24, hill 25-27) closes the whole start area, so the only way on is through the gates.
    // 1) barrel 10 is pushed to 12 and blown up from 9: the plug 13 (rows 16-18, wall above) breaks. 2) Iron crate (15) lies behind spikes 16-19, plate a 20, magnet block (21,18) in the wall 21 (rows 13-17):
    // climb over the wall by the platforms (15-16 row 17, 17-18 row 15, 19-20 row 13), drop into the pocket 22-25, throw a banana left at the magnet: the crate flies onto plate a (gate 26). 3) crate 23 onto plate b (24) opens gate b (27).
    // 4) barrel 28 is pushed to 29 and blown up from 26: the plug 30 breaks, the gift waits on 31.
    L.plat(4, 25, 2); L.plat(6, 23, 2); L.plat(7, 21, 2);
    L.plat(9, 19, 24, 'G');
    L.plat(15, 17, 2); L.plat(17, 15, 2); L.plat(19, 13, 2);
    L.wall(13, 0, 15);
    L.add('crack', 13, 16, { w: 1, h: 3, tough: true });
    L.wall(21, 13, 17);
    L.wall(26, 0, 15);
    L.wall(26, 20, 24);
    L.wall(27, 0, 15);
    L.wall(30, 0, 15);
    L.add('crack', 30, 16, { w: 1, h: 3, tough: true });
    L.spikes(16, 19, 18);
    L.add('barrel', 10, 18);
    L.add('magnet', 21, 18, { dir: 'left', range: 8, on: false });
    L.add('crate', 15, 18, { iron: true });
    L.add('plate', 20, 18, { color: 'a' });
    L.add('crate', 23, 18);
    L.add('plate', 24, 18, { color: 'b' });
    L.add('gate', 26, 16, { h: 3, color: 'a' });
    L.add('gate', 27, 16, { h: 3, color: 'b' });
    L.add('barrel', 28, 18);
    L.add('gift', 31, 18);
    L.add('puzzle', 9, 10, { id: 'magnes', w: 24, h: 12, goal: { x: 31, y: 16, w: 2, h: 3 }, main: true });
  },
  coins(L) {
    [
      [9, 25], [10, 24], [11, 25], [13, 26], [14, 25], [15, 26], [65, 18], [66, 18],
      [67, 18], [81, 17], [82, 16], [83, 17], [124, 14], [125, 14], [126, 14], [128, 12],
      [129, 11], [130, 12], [162, 25], [163, 25], [195, 13], [196, 13], [197, 13], [199, 12],
      [200, 11], [201, 12],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
