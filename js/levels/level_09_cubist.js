// ATRAPA do podmiany: pełny poziom ma zastąpić całą zawartość tego pliku.
defineLevel({
  id: 'cave-2',
  name: 'Jaskinia: Niska Woda',
  tileset: 'cave',
  bg: 'cubist',
  w: 40,
  h: 32,
  build(L) {
    L.ground(0, 39, 28);
    L.start = { x: 2, y: 27 };
    L.add('candle', 36, 27);
  },
});
