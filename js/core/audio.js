const Audio_ = (() => {
  let ac = null;
  let muted = !!Save.read().mute;

  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const a = ctx();
    if (!a) return;
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur);
  }

  const sfx = {
    jump: () => tone(300, 0.15, 'square', 0.06, 700),
    throw: () => tone(500, 0.12, 'triangle', 0.07, 900),
    catch: () => tone(900, 0.08, 'triangle', 0.06, 600),
    shield: () => { tone(1760, 0.14, 'sine', 0.08, 1320); tone(2640, 0.09, 'triangle', 0.035); },
    stomp: () => { tone(200, 0.12, 'square', 0.09, 80); tone(600, 0.1, 'triangle', 0.05, 1200, 0.05); },
    hurt: () => tone(400, 0.3, 'sawtooth', 0.08, 80),
    banana: () => tone(880, 0.07, 'square', 0.05, 1320),
    heart: () => { tone(660, 0.08, 'square', 0.06); tone(990, 0.12, 'square', 0.06, null, 0.08); },
    grapple: () => tone(220, 0.1, 'sawtooth', 0.05, 440),
    dash: () => tone(150, 0.15, 'sawtooth', 0.06, 500),
    checkpoint: () => { tone(523, 0.1, 'square', 0.06); tone(784, 0.15, 'square', 0.06, null, 0.1); },
    candle: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.07, null, i * 0.12)); },
    coin: () => { tone(988, 0.06, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, null, 0.05); },
    coinbonus: () => { tone(1319, 0.08, 'square', 0.05); tone(1760, 0.1, 'square', 0.05, null, 0.07); tone(2349, 0.22, 'triangle', 0.06, null, 0.14); },
    gift: () => { tone(784, 0.1, 'triangle', 0.07); tone(1175, 0.2, 'triangle', 0.07, null, 0.1); },
    spin: () => { for (let i = 0; i < 6; i++) tone(300 + i * 90, 0.05, 'square', 0.04, null, i * 0.05); },
    slotstop: () => tone(180, 0.08, 'square', 0.07, 120),
    laugh: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 520 : 400, 0.08, 'square', 0.06, null, i * 0.09); },
    boom: () => { tone(120, 0.25, 'sawtooth', 0.05, 40); tone(1500, 0.2, 'square', 0.025, 300, 0.02); },
    puff: () => tone(900, 0.18, 'triangle', 0.06, 200),
    respawn: () => tone(300, 0.25, 'triangle', 0.07, 900),
    cheer: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i > 5 ? 0.35 : 0.11, 'square', 0.06, null, i * 0.09)); tone(262, 0.5, 'triangle', 0.08); },
    bells: () => { [2093, 2637, 3136, 2637].forEach((f, i) => { tone(f, 0.22, 'sine', 0.04, null, i * 0.07); tone(f * 2, 0.1, 'triangle', 0.012, null, i * 0.07); }); },
    ding: () => { tone(1568, 0.12, 'triangle', 0.07); tone(2352, 0.18, 'sine', 0.05, null, 0.04); },
  };

  const LOOKAHEAD = 0.3;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const LEAD = [
    [76, 0, 79, 76, 0, 72, 0, 76, 79, 0, 81, 79, 76, 0, 74, 0],
    [72, 0, 76, 72, 0, 69, 0, 72, 76, 0, 81, 76, 72, 0, 69, 0],
    [77, 0, 81, 77, 0, 72, 0, 77, 81, 0, 84, 81, 77, 0, 74, 0],
    [74, 0, 79, 74, 0, 71, 0, 74, 79, 0, 83, 79, 74, 76, 79, 83],
  ];
  const ROOTS = [48, 45, 41, 43];
  const ARP = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]];
  const WORLDS = {
    jungle: { bpm: 148, shift: 0, wave: 'square', arp: ARP },
    beach: { bpm: 132, shift: 2, wave: 'triangle', arp: ARP },
    city: { bpm: 156, shift: -2, wave: 'square', arp: ARP.map(a => a.slice().reverse()) },
    cave: { bpm: 120, shift: -5, wave: 'square', arp: [[0, 7, 12], [0, 7, 12], [0, 7, 12], [0, 7, 12]] },
    tower: { bpm: 140, shift: 3, wave: 'square', arp: [[0, 7, 12], [0, 7, 12], [0, 7, 12], [0, 7, 12]] },
    // December event: traditional "Jingle Bells" refrain (public domain) with its own lead line and chord roots.
    xmas: {
      bpm: 132, shift: 0, wave: 'square', arp: ARP.map(() => [0, 4, 7]), roots: [48, 43, 48, 48], arpOff: [0, -5, 0, 0],
      lead: [
        [76, 0, 0, 0, 76, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0, 0],
        [76, 0, 0, 0, 76, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0, 0],
        [76, 0, 0, 0, 79, 0, 0, 0, 72, 0, 0, 0, 74, 0, 0, 0],
        [76, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ],
    },
  };
  // i = krok w takcie (0..15); wartość [półtony od pierwiastka akordu, długość w krokach]
  const MOTIFS = {
    dachshund: { wave: 'sawtooth', vol: 0.026, notes: { 0: [-12, 7], 8: [-7, 7] } },
    frog: { wave: 'square', vol: 0.022, notes: { 2: [12, 0.5], 4: [16, 0.5], 6: [19, 0.5], 8: [24, 0.5], 10: [19, 0.5], 12: [24, 0.5], 14: [28, 0.5] } },
    parrot: { wave: 'sine', vol: 0.03, notes: { 2: [36, 0.8], 3: [43, 0.8], 8: [36, 0.8], 9: [43, 0.8], 10: [36, 0.8], 11: [43, 0.8], 12: [36, 0.8], 13: [43, 0.8], 14: [36, 0.8], 15: [43, 0.8] } },
    hedgehog: { wave: 'sawtooth', vol: 0.02, notes: { 1: [18, 0.4], 3: [13, 0.4], 7: [25, 0.4], 8: [15, 0.4], 12: [18, 0.4], 14: [13, 0.4] } },
    jrt: { wave: 'square', vol: 0.018, notes: { 0: [19, 0.5], 1: [19, 0.5], 2: [19, 0.5], 4: [19, 0.5], 5: [19, 0.5], 6: [19, 0.5], 8: [19, 0.5], 9: [19, 0.5], 10: [19, 0.5], 12: [19, 0.5], 13: [19, 0.5], 14: [19, 0.5] } },
  };
  const NEAR_FAR = 200, NEAR_CLOSE = 80, MOTIF_RANGE = 150, BATTLE_K = 0.8, MAX_TEMPO = 0.25;
  const clamp01 = v => Math.max(0, Math.min(1, v));

  const worldOf = tileset => WORLDS[tileset] ? tileset : 'jungle';
  const densityOf = k => (k <= 0 ? 0 : k < 0.5 ? 1 : k < 1 ? 2 : 3);
  const tempoMul = k => 1 + MAX_TEMPO * clamp01(k);
  const ease = (cur, target) => (target > cur ? Math.min(target, cur + 0.02) : Math.max(target, cur - 0.01));
  const motifNote = (type, i) => (MOTIFS[type] && MOTIFS[type].notes[i]) || null;

  // Czyste: z danych o sytuacji liczy docelowe parametry muzyki.
  // in: { world: tileset, enemies: [{ type, d }], boss, mini }
  function musicParams(inp) {
    const world = worldOf(inp.world), w = WORLDS[world];
    const list = (inp.enemies || []).filter(e => e.d < NEAR_FAR).sort((a, b) => a.d - b.d);
    const dist = list.length ? list[0].d : Infinity;
    let k = list.length ? clamp01((NEAR_FAR - dist) / (NEAR_FAR - NEAR_CLOSE)) : 0;
    const battle = !!(inp.boss || inp.mini);
    if (battle) k = BATTLE_K;
    const motifs = [];
    for (const e of list) {
      if (e.d < MOTIF_RANGE && MOTIFS[e.type] && !motifs.includes(e.type) && motifs.length < 2) motifs.push(e.type);
    }
    return { world, k, density: densityOf(k), mul: tempoMul(k), bpm: w.bpm * tempoMul(k), battle, motifs };
  }

  let musicOn = false, timer = null, nextT = 0, step = 0, master = null, noiseBuf = null;
  const scene = { world: 'jungle', k: 0, motifs: [] };
  let stepS = 60 / WORLDS.jungle.bpm / 4;

  function voice(freq, t0, dur, type, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(t0, dur, vol, hp) {
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0); s.stop(t0 + dur + 0.02);
  }

  function playStep(n, t0) {
    const bar = Math.floor(n / 16) % 4, i = n % 16;
    const w = WORLDS[scene.world], sh = w.shift, dens = densityOf(scene.k);
    const roots = w.roots || ROOTS, off = (w.arpOff || [0, -3, -7, -5])[bar];
    const lead = (w.lead || LEAD)[bar][i];
    if (lead) voice(hz(lead + sh), t0, stepS * (w.lead ? 3.2 : 1.7), w.wave, 0.05);
    if (i % 2 === 0) voice(hz(roots[bar] + sh + (i % 4 === 2 ? 12 : 0)), t0, stepS * 1.6, 'triangle', 0.16);
    if (i % 2 === 1) voice(hz(60 + sh + w.arp[bar][((i - 1) / 2) % 3] + off), t0, stepS * 0.9, 'square', 0.018);
    if (i % 8 === 0 || i === 6 || i === 14) {
      const k = ac.createOscillator(), g = ac.createGain();
      k.frequency.setValueAtTime(160, t0); k.frequency.exponentialRampToValueAtTime(40, t0 + 0.1);
      g.gain.setValueAtTime(0.22, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      k.connect(g); g.connect(master); k.start(t0); k.stop(t0 + 0.14);
    }
    if (i === 4 || i === 12) noise(t0, 0.1, 0.12, 1200);
    else if (i % 2 === 0) noise(t0, 0.03, 0.04, 7000);
    if (dens >= 1 && i % 2 === 1) noise(t0, 0.025, 0.025, 8000);
    if (dens >= 2 && i % 2 === 0) voice(hz(72 + sh + w.arp[bar][(i / 2) % 3] + off), t0, stepS * 0.7, 'square', 0.012);
    if (dens >= 3) {
      if (i === 10) noise(t0, 0.07, 0.06, 2000);
      if (i % 4 === 3) voice(hz(roots[bar] + sh - 12), t0, stepS * 0.8, 'triangle', 0.05);
    }
    for (const type of scene.motifs) {
      const m = motifNote(type, i);
      if (m) voice(hz(roots[bar] + sh + m[0]), t0, stepS * m[1], MOTIFS[type].wave, MOTIFS[type].vol);
    }
  }

  function tick() {
    if (!ac) return;
    while (nextT < ac.currentTime + LOOKAHEAD) {
      if (!muted && nextT > ac.currentTime - 0.05) playStep(step, nextT);
      stepS = 60 / (WORLDS[scene.world].bpm * tempoMul(scene.k)) / 4;
      nextT += stepS; step = (step + 1) % 64;
    }
  }

  // Wołane co klatkę z gry: płynnie dopasowuje tempo i warstwy do sytuacji.
  function adapt(inp) {
    if (muted) return;
    const p = musicParams(inp);
    if (p.world !== scene.world) { scene.world = p.world; scene.k = p.k; }
    else scene.k = ease(scene.k, p.k);
    scene.motifs = p.motifs;
  }

  function music(on) {
    if (on === musicOn) return;
    musicOn = on;
    if (!on) { clearInterval(timer); timer = null; return; }
    const a = ctx();
    if (!a) { musicOn = false; return; }
    if (!master) {
      master = a.createGain(); master.gain.value = 0.6; master.connect(a.destination);
      noiseBuf = a.createBuffer(1, a.sampleRate * 0.2, a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    nextT = a.currentTime + 0.05;
    timer = setInterval(tick, 50);
  }

  function note(m, dur, chord) {
    tone(hz(m), dur, 'square', 0.07);
    tone(hz(m + 12), dur, 'triangle', 0.03);
    if (chord) { tone(hz(chord[0]), dur * 2, 'triangle', 0.09); tone(hz(chord[1]), dur * 2, 'square', 0.02); }
  }

  let hitBuf = null;
  function hit(kind, vol) {
    if (muted) return;
    const a = ctx();
    if (!a) return;
    if (kind === 'kick') { tone(150, 0.13, 'sine', 0.24 * (vol || 1), 40); return; }
    if (!hitBuf) {
      hitBuf = a.createBuffer(1, a.sampleRate * 0.6, a.sampleRate);
      const d = hitBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const cfg = { snare: [0.11, 0.13, 1500], hat: [0.04, 0.05, 7000], crash: [0.55, 0.1, 4000] }[kind];
    if (!cfg) return;
    const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    const t0 = a.currentTime;
    s.buffer = hitBuf; f.type = 'highpass'; f.frequency.value = cfg[2];
    g.gain.setValueAtTime(cfg[1] * (vol || 1), t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + cfg[0]);
    s.connect(f); f.connect(g); g.connect(a.destination);
    s.start(t0); s.stop(t0 + cfg[0] + 0.02);
  }
  function bass(m, dur) { tone(hz(m), dur, 'triangle', 0.17); tone(hz(m + 12), dur, 'square', 0.012); }
  function stab(chord, dur) { chord.forEach(m => tone(hz(m), dur, 'square', 0.022)); }
  function pad(chord, dur) { chord.forEach(m => tone(hz(m), dur, 'triangle', 0.035)); }

  // Mobile browsers start audio only from a gesture: create/resume the context on the first touch release or key press,
  // and again when the tab comes back (Android suspends it in the background).
  function unlock() {
    if (ac && ac.state === 'running') return;
    const a = ctx();
    if (!a) return;
    try {
      const s = a.createBufferSource();
      s.buffer = a.createBuffer(1, 1, 22050);
      s.connect(a.destination);
      s.start(0);
    } catch (e) { /* ignore */ }
  }
  if (typeof window.addEventListener === 'function') {
    for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock, true);
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume().catch(() => {}); });

  function play(name) { if (sfx[name]) sfx[name](); }
  function toggleMute() { muted = !muted; Save.update(s => { s.mute = muted; }); return muted; }
  function isMuted() { return muted; }

  return { play, unlock, get state() { return ac ? ac.state : 'none'; }, note, hit, bass, stab, pad, toggleMute, isMuted, music, adapt, musicParams, motifNote, ease, scene, get musicOn() { return musicOn; }, get musicStep() { return step; } };
})();
