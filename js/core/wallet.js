// Portfel i garderoba: monety, kupione stroje i stroje założone. Dane w zapisie (Save), bez stanu w pamięci.
// Monety z poziomu trafiają do portfela dopiero po jego ukończeniu (Wallet.settle), jak prezenty.
const Wallet = (() => {
  // Cztery stroje, wspólne dla obu małp (kupiony strój odblokowuje się dla Curly'ego i Prostego).
  const SKINS = [
    { id: 'classic', name: 'Klasyczny', price: 0 },
    { id: 'pirate', name: 'Pirat', price: 100 },
    { id: 'cowboy', name: 'Kowboj', price: 150 },
    { id: 'astro', name: 'Kosmonauta', price: 200 },
    { id: 'santa', name: 'Mikołaj', price: 250 },
  ];
  const KINDS = ['curly', 'prosty'];
  const LEVEL_BONUS_PER_HP = 5;

  const find = id => SKINS.find(s => s.id === id);

  // Tester mode: every outfit counts as owned (in memory only, never saved).
  let unlockAll = typeof location !== 'undefined' && /[?&]skiny(&|=|$)/.test(location.search || '');
  function setUnlockAll(v) { unlockAll = !!v; }

  function balance() { return Math.max(0, Math.floor(Save.read().coins || 0)); }

  function owned() {
    if (unlockAll) return SKINS.map(s => s.id);
    const list = Save.read().skins;
    const set = new Set(Array.isArray(list) ? list.filter(find) : []);
    set.add('classic');
    return SKINS.map(s => s.id).filter(id => set.has(id));
  }

  function has(id) { return owned().includes(id); }

  function equipped(kind) {
    const look = Save.read().look || {};
    const id = look[kind];
    return find(id) && has(id) ? id : 'classic';
  }

  function equip(kind, id) {
    if (!KINDS.includes(kind) || !has(id)) return false;
    Save.update(s => { s.look = Object.assign({}, s.look, { [kind]: id }); });
    return true;
  }

  // Kupuje strój (zawsze dla obu małp). Zwraca true tylko przy udanym zakupie.
  function buy(id) {
    const skin = find(id);
    if (!skin || has(id) || balance() < skin.price) return false;
    Save.update(s => {
      s.coins = Math.max(0, Math.floor(s.coins || 0)) - skin.price;
      s.skins = owned().concat(id);
    });
    return true;
  }

  function add(n) {
    const v = Math.max(0, Math.floor(n) || 0);
    if (v) Save.update(s => { s.coins = Math.max(0, Math.floor(s.coins || 0)) + v; s.coinsEarned = (s.coinsEarned || 0) + v; });
    return v;
  }

  // Bonus za ukończony poziom: LEVEL_BONUS_PER_HP za każdy kawałek tortu najsłabszego gracza,
  // tylko gdy nikt nie wrócił do checkpointu (respawns === 0).
  function levelBonus(minHp, respawns) {
    return respawns > 0 ? 0 : Math.max(0, Math.floor(minHp)) * LEVEL_BONUS_PER_HP;
  }

  // Rozlicza poziom: do portfela idzie tylko to, co ponad dotychczasowy rekord poziomu (brak farmienia przez powtórki).
  // Zwraca { earned, total } (total = zebrane + bonus z tego przejścia).
  function settle(levelId, collected, bonus) {
    const total = Math.max(0, Math.floor(collected) || 0) + Math.max(0, Math.floor(bonus) || 0);
    let earned = 0;
    Save.update(s => {
      const lv = s.lv = s.lv || {};
      const e = lv[levelId] = lv[levelId] || {};
      earned = Math.max(0, total - (e.coinsBest || 0));
      e.coinsBest = Math.max(e.coinsBest || 0, total);
      s.coins = Math.max(0, Math.floor(s.coins || 0)) + earned;
      s.coinsEarned = (s.coinsEarned || 0) + earned;
    });
    return { earned, total };
  }

  return { get unlockAll() { return unlockAll; }, setUnlockAll, SKINS, KINDS, LEVEL_BONUS_PER_HP, find, balance, owned, has, equipped, equip, buy, add, levelBonus, settle };
})();
