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

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* przejdź do ciasteczka */ }
    return readCookie() || {};
  }

  function write(data) {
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
