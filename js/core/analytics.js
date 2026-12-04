// Thin wrapper over gtag. Never throws and never shows anything: analytics must stay invisible.
// window.gtag exists only on a real http(s) host (see index.html), so this is a no-op locally, offline or when blocked.
const Track = {
  event(name, params) {
    try {
      if (typeof window.gtag !== 'function') return;
      window.gtag('event', name, typeof params === 'function' ? params() : params);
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
