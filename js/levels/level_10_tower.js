// ATRAPA do podmiany: pełny poziom ma zastąpić całą zawartość tego pliku.
defineLevel({
  id: 'tower-1',
  name: 'Wieża: Schody Torteśki',
  tileset: 'tower',
  bg: 'tower',
  w: 40,
  h: 32,
  build(L) {
    L.ground(0, 39, 28);
    L.start = { x: 2, y: 27 };
    L.add('candle', 36, 27);
  },
});
