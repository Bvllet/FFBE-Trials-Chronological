// Saltlantern - sound made in the browser. The music is improvised as you play: a slow bass,
// soft chords and a wandering tune on a different scale for each region.
const Sound = (() => {
  let ac, out, on = true, zone = 0, step = 0, next = 0, timer, tune = 4;
  const SCALE = [[0, 2, 3, 5, 7, 9, 10], [0, 1, 3, 5, 7, 8, 10], [0, 2, 3, 6, 7, 8, 11]], ROOT = [50, 48, 45], BEAT = [.27, .31, .23], PROG = [[0, 3, 5, 4], [0, 5, 1, 0], [0, 4, 5, 1]];
  const hz = (z, d, o = 0) => 440 * 2 ** ((ROOT[z] + SCALE[z][((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + o) - 69) / 12);
  function note(f, t, len, vol, type = 'triangle', to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  function noise(t, len, vol, freq, to = freq) {
    const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.value = vol; n.buffer = b; n.connect(f).connect(g).connect(out); n.start(t);
  }
  function play() {
    if (ac.currentTime > next + 1) next = ac.currentTime + .05; // tab was asleep
    while (next < ac.currentTime + .4) {
      const z = zone, bar = Math.floor(step / 8), ch = PROG[z][Math.floor(bar / 2) % 4], s = step % 8, L = BEAT[z];
      if (s === 0 || (s === 5 && bar % 2)) note(hz(z, ch, -1), next, L * 4, .16);
      if (s === 0 && bar % 2 === 0) [0, 2, 4].forEach((d, i) => note(hz(z, ch + d), next + i * .03, L * 14, .028, 'sawtooth'));
      if (bar % 8 > 1 && Math.random() < [.62, .2, .4, .3][s % 4]) { tune = Math.max(0, Math.min(11, tune + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); if (s === 0) tune = ch + [0, 2, 4, 7][Math.floor(Math.random() * 4)]; note(hz(z, tune, 1), next, L * 2.4, .05, z === 1 ? 'sine' : 'square'); }
      if (z === 2 && s % 2 === 0) noise(next, .05, .06, 5200);
      step++; next += L;
    }
  }
  const FX = {
    tap: t => note(520, t, .06, .07, 'square'), steel: t => { noise(t, .12, .7, 3200, 900); note(190, t, .1, .16, 'square', 70); }, flame: t => noise(t, .32, .9, 500, 1900), tide: t => { noise(t, .35, .8, 1400, 300); note(300, t, .25, .08, 'sine', 110); }, storm: t => { noise(t, .08, .9, 6000); note(1500, t, .16, .07, 'sawtooth', 90); },
    hurt: t => { note(150, t, .18, .25, 'square', 55); noise(t, .1, .4, 700); }, block: t => note(880, t, .08, .1, 'triangle', 500), miss: t => noise(t, .12, .3, 2400, 5000), gain: t => [0, 2, 4].forEach((d, i) => note(hz(zone, d, 1), t + i * .06, .2, .08)), brk: t => { note(660, t, .3, .14, 'square', 110); noise(t, .3, .7, 2500, 400); },
    die: t => note(320, t, .4, .12, 'sawtooth', 40), win: t => [0, 2, 4, 7, 9].forEach((d, i) => note(hz(zone, d, 1), t + i * .1, .4, .1)), lose: t => [7, 5, 3, 0].forEach((d, i) => note(hz(zone, d), t + i * .24, .7, .13)), coin: t => { note(990, t, .07, .07, 'square'); note(1320, t + .07, .16, .07, 'square'); },
  };
  return {
    wake() { if (!on) return; if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; } out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination); next = ac.currentTime + .1; timer = setInterval(play, 120); } ac.resume?.().catch?.(() => {}); },
    fx(k) { if (on && ac && FX[k]) FX[k](ac.currentTime); }, zone(z) { zone = z; },
    get on() { return on; }, set on(v) { on = v; if (v) this.wake(); else ac?.suspend(); },
  };
})();
