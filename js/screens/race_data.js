// Dane toru wyścigu rowerowego (podgra 1). Punkty to oś toru: zamknięta pętla (spline), jazda zgodnie z ruchem wskazówek zegara.
// Przeszkody na torze podaje się jako ułamek obwodu `f` i odsunięcie od osi `lat` (dodatnie = prawa strona jazdy).
const RACE_DATA = {
  laps: 2,
  halfW: 16,
  sub: 12,
  points: [
    [80, 40], [160, 34], [225, 62], [290, 36], [342, 58], [356, 108], [326, 142], [340, 176],
    [286, 196], [226, 160], [170, 176], [120, 196], [56, 190], [28, 140], [56, 96], [30, 64],
  ],
  startBack: [{ back: 22, lat: -7 }, { back: 38, lat: 7 }],
  umbrellas: [{ f: 0.05, lat: 10 }, { f: 0.24, lat: -10 }, { f: 0.62, lat: 10 }, { f: 0.72, lat: -10 }],
  puddles: [{ f: 0.34, lat: 5, r: 8 }, { f: 0.5, lat: -5, r: 8 }, { f: 0.78, lat: 5, r: 8 }],
  ramps: [{ f: 0.08, lat: 0, r: 9 }, { f: 0.72, lat: 0, r: 9 }],
  dunes: [{ x: 128, y: 108, r: 19 }, { x: 205, y: 104, r: 22 }, { x: 256, y: 112, r: 16 }],
  palms: [
    { x: 158, y: 136 }, { x: 232, y: 134 }, { x: 98, y: 76 }, { x: 188, y: 82 }, { x: 14, y: 22 },
    { x: 366, y: 24 }, { x: 368, y: 204 }, { x: 14, y: 204 }, { x: 178, y: 204 }, { x: 250, y: 206 },
  ],
};
