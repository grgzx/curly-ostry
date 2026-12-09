// Thin wrapper over gtag. Never throws and never shows anything: analytics must stay invisible.
// window.gtag exists only on a real http(s) host (see index.html), so this is a no-op locally, offline or when blocked.
const Track = {
  // Mode and input device are attached to every event, so any report can be split by them.
  context() {
    return {
      game_mode: Save.read().hard ? 'hard' : 'normal',
      input: typeof TouchUI !== 'undefined' && TouchUI.active ? 'touch' : 'keyboard',
    };
  },

  event(name, params) {
    try {
      if (typeof window.gtag !== 'function') return;
      window.gtag('event', name, Object.assign(this.context(), typeof params === 'function' ? params() : params));
    } catch (e) { /* ignore */ }
  },

  // User properties describe the player, not a single event; refreshed when the mode or the input device changes.
  syncUser() {
    try {
      if (typeof window.gtag !== 'function') return;
      const c = this.context();
      window.gtag('set', 'user_properties', { game_mode: c.game_mode, input: c.input });
    } catch (e) { /* ignore */ }
  },

  level(name, game, extra) {
    this.event(name, () => {
      const id = game.level.id;
      const base = { level_id: id, level_no: LEVEL_ORDER.indexOf(id) + 1, players: game.twoPlayers ? 2 : 1 };
      return Object.assign(base, typeof extra === 'function' ? extra() : extra);
    });
  },
};
