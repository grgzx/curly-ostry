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
    // piętro 3: półka 80; schody zaczynają się dopiero wysoko (rząd 72), na wyjściu tunelu nad działem
    shelf(80, 23, 45);
    L.plat(40, 72, 6);
    stairs(72, [37, 33, 37, 32]);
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
    block(13, 97); block(21, 97); block(30, 79); block(14, 25); block(25, 7);

    // lukrowe kolce
    L.spikes(31, 32, 115);
    L.spikes(18, 19, 97);
    L.spikes(38, 39, 7);

    // wrogowie
    L.add('dachshund', 36, 115);
    L.add('jrt', 43, 115);
    L.add('hedgehog', 16, 97);
    L.add('parrot', 28, 86);
    L.add('frog', 33, 79);
    L.add('dachshund', 40, 79);
    L.add('parrot', 24, 72);
    L.add('parrot', 26, 50);
    L.add('dachshund', 6, 25);
    L.add('jrt', 11, 25);
    L.add('parrot', 30, 18);
    L.add('parrot', 30, 12);
    L.add('frog', 28, 7);
    L.add('hedgehog', 33, 7);
    L.add('parrot', 30, 3);

    // serca
    for (const [x, y] of [[29, 115], [23, 97], [27, 79], [33, 63], [18, 45], [23, 25], [26, 7]]) L.add('heart', x, y);
    // prezenty
    for (const [x, y] of [[44, 115], [38, 109], [18, 82], [43, 77], [8, 49], [40, 42], [4, 24], [35, 5]]) L.add('gift', x, y);
    // sekret: półeczka za schodami piętra 1
    L.plat(44, 104, 2);
    L.add('cake', 44, 102);

    L.add('checkpoint', 25, 96, { n: 1 });
    L.add('checkpoint', 44, 78, { n: 2 });
    L.add('checkpoint', 31, 60, { n: 3 });
    L.add('checkpoint', 19, 43, { n: 4 });
    L.add('checkpoint', 25, 24, { n: 5 });
    L.add('checkpoint', 24, 6, { n: 6 });
    L.add('checkpoint', 47, 6, { n: 7 });

    // pokój 12 "Teleporty" (trasa główna): mur sięga spodu półki 98, więc tylko portal go omija.
    // Dwie skrzynie z lewej wpychamy w portal po kolei: pierwsza ślizga się na płytę b (22), druga zostaje na płycie a (21);
    // dwie kraty (23, 24) zamykają wyjście aż do dwóch płyt naraz. Odwrotna kolejność zakleszcza skrzynie na portalu.
    L.wall(16, 99, 115);
    L.add('warp', 10, 115, { pair: 'blue' });
    L.add('warp', 20, 115, { pair: 'blue' });
    L.add('crate', 9, 115);
    L.add('crate', 6, 115);
    L.add('plate', 21, 115, { color: 'a' });
    L.add('plate', 22, 115, { color: 'b' });
    L.add('gate', 24, 111, { h: 5, color: 'a' });
    L.add('gate', 25, 111, { h: 5, color: 'b' });
    L.add('puzzle', 4, 107, { id: 'portal', w: 24, h: 9, goal: { x: 26, y: 112, w: 2, h: 4 }, main: true });
    // pokój 14 "Działo z kremem" (obowiązkowy): korytarz w skale na prawo od półki 80; z celu schodki z lukru
    // prowadzą szybem w górę do tunelu (wiersze 69-71, podłoga 72), który wraca do wieży na kładkę nad półką
    for (let x = 46; x <= 63; x++) for (let y = 75; y <= 79; y++) L.set(x, y, '.');
    for (let x = 46; x <= 62; x++) for (let y = 69; y <= 71; y++) L.set(x, y, '.');
    for (let x = 61; x <= 62; x++) for (let y = 73; y <= 74; y++) L.set(x, y, '.');
    for (const y of [78, 76, 74, 72]) L.plat(61, y, 2);
    // dwa mury (52-53 i 57-58) dzielą korytarz na całą wysokość: skrzynia i małpa przechodzą tylko dwoma portalami,
    // a za drugim skrzynia jest tarczą przed działem
    L.wall(52, 75, 79); L.wall(53, 75, 79); L.wall(57, 75, 79); L.wall(58, 75, 79);
    L.add('warp', 51, 79, { pair: 'red' });
    L.add('warp', 54, 79, { pair: 'red' });
    L.add('warp', 56, 79, { pair: 'yellow' });
    L.add('warp', 60, 79, { pair: 'yellow' });
    L.add('crate', 48, 79);
    L.add('cannon', 63, 79, { dir: -1, period: 120 });
    L.add('gift', 61, 79);
    L.add('puzzle', 46, 75, { id: 'dzialo', w: 18, h: 5, goal: { x: 61, y: 76, w: 2, h: 4 }, main: true });
    // pokój 13 "Klucze w kolejności" (obowiązkowy): korytarz na półce 44 pod dachem z lity; każdy klucz trzeba zdobyć:
    // 1) żółty leży w kieszeni dachu (22-23) tuż przy zamku, schodkiem jest skrzynia z lewej, którą zatrzymuje zamek; 2) czerwony stoi za twardą zatyczką (29), którą wysadza beczka;
    // 3) drugi żółty leży w kieszeni (34-35), schodkiem jest skrzynia, która staje na płycie (blok 36 nie pozwala jej zjechać) i otwiera kratę (37) przed zamkiem 3
    for (let x = 19; x <= 41; x++) for (let y = 37; y <= 40; y++) L.set(x, y, '#');
    for (const x of [22, 23, 34, 35]) for (let y = 38; y <= 40; y++) L.set(x, y, '.');
    L.add('crate', 20, 43);
    L.add('key', 23, 38, { color: 'a' });
    L.add('lock', 24, 41, { color: 'a', h: 3, id: 'l1' });
    L.add('barrel', 26, 43);
    L.add('crack', 29, 41, { w: 1, h: 3, tough: true });
    L.add('key', 30, 43, { color: 'b', after: 'l1' });
    L.add('lock', 32, 41, { color: 'b', h: 3, id: 'l2', after: 'l1' });
    L.add('crate', 33, 43);
    L.add('plate', 35, 43, { color: 'a' });
    block(36, 43);
    L.add('gate', 37, 41, { h: 3, color: 'a' });
    L.add('key', 35, 38, { color: 'a', after: 'l2' });
    L.add('lock', 39, 41, { color: 'a', h: 3, id: 'l3', after: 'l2' });
    L.add('puzzle', 20, 38, { id: 'klucze', w: 22, h: 6, goal: { x: 40, y: 41, w: 2, h: 3 }, main: true, keyRoom: true });
    // pokój 15 "Pokój Torcika" (obowiązkowy): tunel na półce 62, wejście z prawej (x31), wyjście do windy z lewej; dach z lity
    for (let x = 9; x <= 30; x++) L.set(x, 54, '#');
    L.wall(24, 59, 61); L.wall(25, 59, 61); L.wall(26, 59, 61);
    // skrzynia-schodek (28) na blok, orzech i żółty klucz na bloku, skrzynia na płytę (krata 16), klucz otwiera zamek (13) między orzechami,
    // a krem z działa pilnuje ostatniego odcinka
    L.add('crate', 28, 61);
    L.add('nut', 25, 58);
    L.add('key', 24, 58, { color: 'a' });
    L.add('crate', 20, 61);
    L.add('plate', 18, 61, { color: 'a' });
    L.add('gate', 16, 59, { h: 3, color: 'a' });
    L.add('nut', 14, 61);
    L.add('lock', 13, 59, { color: 'a', h: 3 });
    L.add('nut', 12, 61);
    L.add('cannon', 10, 61, { dir: 1, period: 120 });
    L.add('nutgate', 9, 55, { h: 7, need: 3 });
    L.add('gift', 8, 60);
    L.add('puzzle', 7, 55, { id: 'torcik', w: 24, h: 7, goal: { x: 7, y: 58, w: 2, h: 4 }, main: true });
    L.add('caketable', 42, 6);
    L.add('arena', 51, 7, { boss: 'cukiernik' });
    L.add('candle', 72, 7);
  },
  coins(L) {
    [
      [13, 47], [14, 46], [14, 85], [15, 10], [15, 25], [15, 47], [15, 84], [15, 97],
      [16, 25], [16, 85], [16, 97], [17, 25], [17, 96], [17, 97], [19, 96], [20, 9],
      [21, 8], [21, 16], [22, 9], [33, 67], [33, 108], [33, 115], [34, 67], [34, 114],
      [35, 67], [35, 115], [43, 70],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
