// Rejestr stanów gry: STATES[nazwa] = { update(game), draw(game, ctx) }.
// Nowy stan (np. podgra) to jeden wpis; Game.state przechowuje jego nazwę.
// Pauza jest częścią stanu play (Game.paused).

const STATES = {
  title: { update: g => g.updateTitle(), draw: (g, ctx) => g.drawTitle(ctx) },
  intro: { update: () => Intro.update(), draw: (g, ctx) => Intro.draw(ctx) },
  cakemap: { update: () => CakeMap.update(), draw: (g, ctx) => CakeMap.draw(ctx) },
  shop: { update: g => Shop.update(g), draw: (g, ctx) => Shop.draw(ctx) },
  card: { update: () => Card.update(), draw: (g, ctx) => Card.draw(ctx) },
  play: {
    update: g => g.updatePlay(),
    draw: (g, ctx) => g.drawScene(ctx),
  },
  slots: { update: () => Slots.update(), draw: (g, ctx) => Slots.draw(ctx) },
  coder: { update: g => Coder.update(g), draw: (g, ctx) => Coder.draw(ctx) },
  range: { update: g => Range.update(g), draw: (g, ctx) => Range.draw(ctx) },
  race: { update: g => Race.update(g), draw: (g, ctx) => Race.draw(ctx) },
  invaders: { update: g => Invaders.update(g), draw: (g, ctx) => Invaders.draw(ctx) },
  atlas: { update: g => Atlas.update(g), draw: (g, ctx) => Atlas.draw(ctx) },
  fractions: { update: g => Fractions.update(g), draw: (g, ctx) => Fractions.draw(ctx) },
  dictation: { update: g => Dictation.update(g), draw: (g, ctx) => { g.drawScene(ctx); Dictation.drawOverlay(ctx); } },
  pattern: { update: g => Patterns.update(g), draw: (g, ctx) => { g.drawScene(ctx); Patterns.drawOverlay(ctx); } },
  finale: { update: () => Finale.update(), draw: (g, ctx) => Finale.draw(ctx) },
  done: {
    update: g => g.updateDone(),
    draw: (g, ctx) => { g.drawScene(ctx); g.drawDone(ctx); },
  },
  gameover: {
    update: g => g.updateGameOver(),
    draw: (g, ctx) => { g.drawScene(ctx); g.drawGameOver(ctx); },
  },
};
