// All sound is synthesised: engine, horn, train rumble, birds and breeze by day, crickets by night.
export function makeAudio() {
  let ac, master, engA, engB, engGain, engLP, rumbleGain, breezeGain, cricketGain, noiseBuf;
  let birdAt = 0, muted = false, volume = 0.8, menu = false;
  const level = () => (muted ? 0 : 0.7 * volume * (menu ? 0.45 : 1));
  const apply = () => { if (master) master.gain.value = level(); };
  const osc = (type, freq, dest) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = freq; o.connect(dest); o.start(); return o; };
  const gain = (v, dest) => { const g = ac.createGain(); g.gain.value = v; g.connect(dest); return g; };
  const filter = (type, freq, dest, q = 0.7) => { const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.connect(dest); return f; };
  const noise = (dest) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(dest); s.start(); return s; };

  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    ac = new AudioContext();
    master = gain(level(), ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3 + (Math.random() - 0.5) * 0.15; }
    engGain = gain(0, master); engLP = filter('lowpass', 320, engGain);
    engA = osc('sawtooth', 48, engLP); engB = osc('triangle', 72, engLP);
    rumbleGain = gain(0, master); noise(filter('lowpass', 150, rumbleGain));
    breezeGain = gain(0, master); noise(filter('bandpass', 520, breezeGain, 0.4));
    cricketGain = gain(0, master);
    const am = gain(0, cricketGain); osc('sine', 4300, am);
    const lfo = gain(0.5, am.gain); osc('square', 17, lfo);
    const slow = gain(0.35, am.gain); osc('square', 2.6, slow);
  }
  function chirp() {
    const t = ac.currentTime, f = 2200 + Math.random() * 1800;
    for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) {
      const g = gain(0, master), o = ac.createOscillator(), s = t + i * 0.11;
      o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * 1.45, s + 0.07); o.connect(g);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.035, s + 0.015); g.gain.exponentialRampToValueAtTime(0.0004, s + 0.09);
      o.start(s); o.stop(s + 0.1);
    }
  }
  function horn() {
    if (!ac) return;
    const t = ac.currentTime, g = gain(0, master), lp = filter('lowpass', 1900, g);
    for (const f of [392, 494]) { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(lp); o.start(t); o.stop(t + 0.5); }
    g.gain.setValueAtTime(0, t);
    for (const [a, b] of [[0, 0.13], [0.18, 0.46]]) { g.gain.linearRampToValueAtTime(0.14, t + a + 0.015); g.gain.setValueAtTime(0.14, t + b - 0.03); g.gain.linearRampToValueAtTime(0, t + b); }
  }
  function thud(force) {
    if (!ac) return;
    const t = ac.currentTime, g = gain(0, master), lp = filter('lowpass', 420, g), s = ac.createBufferSource();
    s.buffer = noiseBuf; s.connect(lp);
    g.gain.setValueAtTime(Math.min(0.9, force * 0.07), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    s.start(t, Math.random() * 2); s.stop(t + 0.3);
  }
  function update({ speed, throttle, trainDist, night }) {
    if (!ac) return;
    const t = ac.currentTime, to = (p, v) => p.setTargetAtTime(v, t, 0.08);
    const k = Math.min(1, Math.abs(speed) / 16);
    to(engA.frequency, 46 + k * 92); to(engB.frequency, 69.5 + k * 139); to(engLP.frequency, 260 + k * 620 + throttle * 160);
    to(engGain.gain, 0.09 + k * 0.08 + throttle * 0.03);
    to(rumbleGain.gain, Math.max(0, 1 - trainDist / 75) ** 2 * 0.75);
    to(breezeGain.gain, 0.05 * (1 - night) + 0.02);
    to(cricketGain.gain, 0.028 * night);
    if (night < 0.35 && t > birdAt) { chirp(); birdAt = t + 1.2 + Math.random() * 3.5; }
  }
  // short wooden tick for menu buttons
  function blip() {
    if (!ac) return;
    const t = ac.currentTime, g = gain(0, master), o = ac.createOscillator();
    o.type = 'triangle'; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.05); o.connect(g);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.start(t); o.stop(t + 0.1);
  }
  return {
    start, horn, thud, blip, update,
    toggle() { muted = !muted; apply(); return muted; },
    setVolume(v) { volume = v; apply(); },
    setMenu(on) { menu = on; apply(); },
  };
}
