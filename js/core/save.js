const Save = (() => {
  const KEY = 'curly-ostry-save';
  const MAX_AGE = 60 * 60 * 24 * 365;
  const BASE = (typeof location !== 'undefined' && location.pathname)
    ? location.pathname.replace(/[^/]*$/, '') || '/'
    : '/';

  function readCookie() {
    try {
      const m = document.cookie.split('; ').find(c => c.startsWith(KEY + '='));
      return m ? JSON.parse(decodeURIComponent(m.slice(KEY.length + 1))) : null;
    } catch (e) { return null; }
  }

  function writeCookie(data) {
    try {
      document.cookie = KEY + '=' + encodeURIComponent(JSON.stringify(data)) +
        '; max-age=' + MAX_AGE + '; path=' + BASE + '; SameSite=Lax';
    } catch (e) { /* ciasteczka niedostępne */ }
  }

  const VERSION = 2;
  const OLD_LEVELS = ['jungle-1', 'jungle-2', 'boss'];

  function migrate(data) {
    if (!data || typeof data !== 'object' || data.v === VERSION) return data || {};
    const legacy = Object.keys(data).filter(k => /^l\d+$/.test(k));
    if (!legacy.length) return data;
    const lv = data.lv || {};
    for (const k of legacy) {
      const id = OLD_LEVELS[Number(k.slice(1))];
      if (id && !lv[id]) lv[id] = data[k];
      delete data[k];
    }
    data.lv = lv;
    data.v = VERSION;
    return data;
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return migrate(JSON.parse(raw));
    } catch (e) { /* przejdź do ciasteczka */ }
    return migrate(readCookie() || {});
  }

  function write(data) {
    data.v = VERSION;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* tylko ciasteczko */ }
    writeCookie(data);
  }

  function update(fn) {
    const data = read();
    fn(data);
    write(data);
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignoruj */ }
    try { document.cookie = KEY + '=; max-age=0; path=' + BASE; } catch (e) { /* ignoruj */ }
  }

  return { read, write, update, reset };
})();
