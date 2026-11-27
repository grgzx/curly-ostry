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
    stomp: () => { tone(200, 0.12, 'square', 0.09, 80); tone(600, 0.1, 'triangle', 0.05, 1200, 0.05); },
    hurt: () => tone(400, 0.3, 'sawtooth', 0.08, 80),
    banana: () => tone(880, 0.07, 'square', 0.05, 1320),
    heart: () => { tone(660, 0.08, 'square', 0.06); tone(990, 0.12, 'square', 0.06, null, 0.08); },
    grapple: () => tone(220, 0.1, 'sawtooth', 0.05, 440),
    dash: () => tone(150, 0.15, 'sawtooth', 0.06, 500),
    checkpoint: () => { tone(523, 0.1, 'square', 0.06); tone(784, 0.15, 'square', 0.06, null, 0.1); },
    candle: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.07, null, i * 0.12)); },
    gift: () => { tone(784, 0.1, 'triangle', 0.07); tone(1175, 0.2, 'triangle', 0.07, null, 0.1); },
    respawn: () => tone(300, 0.25, 'triangle', 0.07, 900),
  };

  function play(name) { if (sfx[name]) sfx[name](); }
  function toggleMute() { muted = !muted; Save.update(s => { s.mute = muted; }); return muted; }
  function isMuted() { return muted; }

  return { play, toggleMute, isMuted };
})();
