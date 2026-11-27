// Szybki jamnik „na przewrotkach” (poziom 5): ten sam sprite i chód co jamnik,
// ale dwukrotnie szybszy. Enemy.update rozpoznaje chód po polu type, dlatego
// na czas aktualizacji rolldog udaje jamnika.

ENEMY_DEFS.rolldog = Object.assign({}, ENEMY_DEFS.dachshund, { speed: 1.0 });

const rolldogUpdate = Enemy.prototype.update;
Enemy.prototype.update = function (level, game) {
  const swap = this.type === 'rolldog';
  if (swap) this.type = 'dachshund';
  rolldogUpdate.call(this, level, game);
  if (swap) this.type = 'rolldog';
};
