// Game audio: looping soundtrack + zombie / combat sounds.
// Uses files from assets/audio/ when listed in assets/audio/audio-manifest.js
// (written by tools/cut-sounds.js); otherwise synthesises everything with Web Audio.
'use strict';
const Sound = (() => {
  const manifest = Object.assign({ soundtrack: null, loop: null, zombie: [], punch: [], skeleton: [], sheep: [] }, window.AUDIO_MANIFEST);
  let ac = null, master, musicBus, sfxBus, started = false, muted = false;
  const buffers = { soundtrack: null, zombie: [], punch: [], skeleton: [], sheep: [] };

  async function load(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(url);
    return ac.decodeAudioData(await res.arrayBuffer());
  }

  // Call from a user gesture (browsers block audio until then).
  async function start() {
    if (started) { if (ac.state === 'suspended') ac.resume(); return; }
    started = true;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0.85; musicBus.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);

    const jobs = [];
    if (manifest.soundtrack) jobs.push(load(manifest.soundtrack).then(b => buffers.soundtrack = b).catch(() => {}));
    for (const kind of ['zombie', 'punch', 'skeleton', 'sheep'])
      for (const url of manifest[kind]) jobs.push(load(url).then(b => buffers[kind].push(b)).catch(() => {}));
    await Promise.all(jobs);

    if (buffers.soundtrack) {
      const src = ac.createBufferSource();
      src.buffer = buffers.soundtrack; src.loop = true; src.connect(musicBus);
      if (manifest.loop) { // exact loop points: the file has padding either side of the loop
        src.loopStart = manifest.loop.start; src.loopEnd = manifest.loop.end;
        src.start(0, manifest.loop.start);
      } else src.start();
    } else startSynthMusic();
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.05);
    return muted;
  }

  // ---------------------------------------------------------------- helpers
  let noiseBuf = null;
  function noise() {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s;
  }
  function env(g, t, a, peak, r) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
  }
  function panner(pan) {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    if (p.pan) p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(sfxBus); return p;
  }
  let shaperCurve = null;
  function shaper() {
    if (!shaperCurve) {
      shaperCurve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; shaperCurve[i] = Math.tanh(x * 4); }
    }
    const s = ac.createWaveShaper(); s.curve = shaperCurve; return s;
  }

  // ---------------------------------------------------------------- synth zombie voices
  // kinds: groan (long, low), snarl (short, raspy), gurgle (wet tremolo), shriek (rising, for wall bursts)
  const VOICES = {
    groan:  { f: [70, 110],  dur: [1.1, 1.6], bend: -0.35, rasp: 0.25, trem: 0,  formants: [450, 900] },
    snarl:  { f: [120, 170], dur: [0.45, 0.7], bend: -0.15, rasp: 0.7, trem: 0,  formants: [800, 1600] },
    gurgle: { f: [80, 120],  dur: [0.8, 1.2], bend: -0.2, rasp: 0.35, trem: 22, formants: [350, 750] },
    shriek: { f: [180, 240], dur: [0.6, 0.9], bend: 0.5,  rasp: 0.5, trem: 0,  formants: [1000, 2200] },
  };
  function synthZombie(kind, pan, vol) {
    const V = VOICES[kind], t = ac.currentTime + 0.01;
    const f0 = V.f[0] + Math.random() * (V.f[1] - V.f[0]);
    const dur = V.dur[0] + Math.random() * (V.dur[1] - V.dur[0]);
    const out = ac.createGain(); env(out, t, 0.08, vol, dur); out.connect(panner(pan));
    const dist = shaper();
    const formantSum = ac.createGain(); formantSum.gain.value = 1.6; formantSum.connect(out);
    for (const fq of V.formants) {
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fq * (0.9 + Math.random() * 0.2); bp.Q.value = 4;
      dist.connect(bp); bp.connect(formantSum);
    }
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; dist.connect(lp); lp.connect(out);

    const voice = ac.createGain(); voice.gain.value = 0.5; voice.connect(dist);
    for (const det of [-9, 7]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.detune.value = det;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f0 * (1 + V.bend * 0.3), t + dur * 0.3);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, f0 * (1 + V.bend)), t + dur);
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = 5 + Math.random() * 3; lg.gain.value = f0 * 0.04; lfo.connect(lg); lg.connect(o.frequency);
      o.connect(voice); o.start(t); o.stop(t + dur + 0.2); lfo.start(t); lfo.stop(t + dur + 0.2);
    }
    if (V.trem) { // wet gurgle: amplitude wobble
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = V.trem; lg.gain.value = 0.35; lfo.connect(lg); lg.connect(voice.gain);
      lfo.start(t); lfo.stop(t + dur + 0.2);
    }
    const n = noise(), nf = ac.createBiquadFilter(), ng = ac.createGain();
    nf.type = 'bandpass'; nf.frequency.value = 1400; nf.Q.value = 1.2; ng.gain.value = V.rasp;
    n.connect(nf); nf.connect(ng); ng.connect(dist); n.start(t); n.stop(t + dur + 0.2);
  }

  function playBuffer(buf, pan, vol, rate) {
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g); g.connect(panner(pan)); s.start();
  }

  // ---------------------------------------------------------------- public SFX
  // pan: -1 (left of screen) .. 1 (right)
  // Bone rattle: a burst of dry clicks with hollow knocks (synth fallback for skeletons)
  function rattle(pan, vol, n = 10) {
    const t0 = ac.currentTime;
    for (let i = 0; i < n; i++) {
      const t = t0 + i * (0.025 + Math.random() * 0.035);
      const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 2500; f.Q.value = 6;
      env(g, t, 0.001, vol * (0.5 + Math.random() * 0.5), 0.025); s.connect(f); f.connect(g); g.connect(panner(pan)); s.start(t); s.stop(t + 0.05);
      if (i % 3 === 0) {
        const o = ac.createOscillator(), og = ac.createGain();
        o.frequency.setValueAtTime(500 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(250, t + 0.05);
        env(og, t, 0.001, vol * 0.6, 0.05); o.connect(og); og.connect(panner(pan)); o.start(t); o.stop(t + 0.08);
      }
    }
  }
  function zombieSpawn(pan, mode, sheet = 'zombie') {
    if (!ac) return;
    const fromWall = mode === 'wall';
    if (sheet.startsWith('sheep')) { baa(pan, 0.5); return; }
    if (sheet.startsWith('shark')) { splash(pan); return; }
    if (sheet.startsWith('skeleton')) {
      if (buffers.skeleton.length) playBuffer(buffers.skeleton[Math.floor(Math.random() * buffers.skeleton.length)], pan, 0.45, 0.9 + Math.random() * 0.2);
      else rattle(pan, 0.5);
      return;
    }
    if (buffers.zombie.length) {
      const b = buffers.zombie[Math.floor(Math.random() * buffers.zombie.length)];
      playBuffer(b, pan, 0.32, 0.9 + Math.random() * 0.2);
    } else {
      const kinds = fromWall ? ['shriek', 'snarl', 'groan'] : ['groan', 'gurgle', 'snarl'];
      synthZombie(kinds[Math.floor(Math.random() * kinds.length)], pan, 0.25);
    }
  }
  function zombieDie(pan, sheet = 'zombie') {
    if (!ac) return;
    if (sheet.startsWith('sheep')) { baa(pan, 0.4, 1.35); return; } // squeaky defeated baa
    if (sheet.startsWith('shark')) { land(pan); return; }               // flop
    if (sheet.startsWith('skeleton')) { // bones clatter to the floor
      if (buffers.skeleton.length) playBuffer(buffers.skeleton[Math.floor(Math.random() * buffers.skeleton.length)], pan, 0.4, 0.75);
      else rattle(pan, 0.45, 16);
      return;
    }
    if (buffers.zombie.length) {
      playBuffer(buffers.zombie[Math.floor(Math.random() * buffers.zombie.length)], pan, 0.22, 0.65);
    } else synthZombie('gurgle', pan, 0.18);
  }
  function hit(pan) {
    if (!ac) return;
    if (buffers.punch.length) {
      playBuffer(buffers.punch[Math.floor(Math.random() * buffers.punch.length)], pan, 0.55, 0.94 + Math.random() * 0.12);
      return;
    }
    const t = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    env(g, t, 0.003, 0.9, 0.14); o.connect(g); g.connect(panner(pan)); o.start(t); o.stop(t + 0.2);
    const n = noise(), f = ac.createBiquadFilter(), ng = ac.createGain();
    f.type = 'lowpass'; f.frequency.value = 2200; env(ng, t, 0.002, 0.5, 0.07);
    n.connect(f); f.connect(ng); ng.connect(panner(pan)); n.start(t); n.stop(t + 0.1);
  }
  function whoosh(pan) {
    if (!ac) return;
    const t = ac.currentTime, n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.1);
    env(g, t, 0.02, 0.12, 0.08); n.connect(f); f.connect(g); g.connect(panner(pan)); n.start(t); n.stop(t + 0.15);
  }
  function hurt(pan) {
    if (!ac) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.18);
    env(g, t, 0.005, 0.25, 0.2); o.connect(g); g.connect(panner(pan)); o.start(t); o.stop(t + 0.25);
    hit(pan);
  }
  function splash(pan) {
    if (!ac) return;
    const t = ac.currentTime, n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.4);
    env(g, t, 0.01, 0.5, 0.4); n.connect(f); f.connect(g); g.connect(panner(pan)); n.start(t); n.stop(t + 0.5);
    for (let i = 0; i < 5; i++) { // gloopy bubbles
      const o = ac.createOscillator(), og = ac.createGain(), bt = t + 0.08 + i * 0.07 + Math.random() * 0.04;
      o.type = 'sine'; o.frequency.setValueAtTime(300 + Math.random() * 300, bt); o.frequency.exponentialRampToValueAtTime(900, bt + 0.05);
      env(og, bt, 0.005, 0.18, 0.05); o.connect(og); og.connect(panner(pan)); o.start(bt); o.stop(bt + 0.08);
    }
  }
  // Sheep: a recorded baa if we have them, otherwise a wobbly synthesised one
  function baa(pan, vol = 0.3, rate) {
    if (!ac) return;
    if (buffers.sheep.length) {
      playBuffer(buffers.sheep[Math.floor(Math.random() * buffers.sheep.length)], pan, vol, rate || 0.92 + Math.random() * 0.25);
      return;
    }
    const t = ac.currentTime, dur = 0.6, f0 = 330 * (rate || 1) * (0.9 + Math.random() * 0.2);
    const out = ac.createGain(); env(out, t, 0.04, vol, dur); out.connect(panner(pan));
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 0.85, t + dur);
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 9; lg.gain.value = f0 * 0.06;
    lfo.connect(lg); lg.connect(o.frequency);
    for (const fq of [800, 1250]) { const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fq; bp.Q.value = 5; o.connect(bp); bp.connect(out); }
    o.start(t); o.stop(t + dur + 0.1); lfo.start(t); lfo.stop(t + dur + 0.1);
  }
  function moo(pan) {
    if (!ac) return;
    const t = ac.currentTime, dur = 1.1;
    const out = ac.createGain(); env(out, t, 0.12, 0.35, dur); out.connect(panner(pan));
    const o = ac.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(128, t + 0.3); o.frequency.linearRampToValueAtTime(96, t + dur);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(900, t + 0.4); lp.frequency.linearRampToValueAtTime(350, t + dur);
    o.connect(lp); lp.connect(out); o.start(t); o.stop(t + dur + 0.1);
  }
  function chomp(pan) { // two quick jaw snaps
    if (!ac) return;
    const t0 = ac.currentTime;
    for (const dt of [0, 0.11]) {
      const t = t0 + dt, n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3; env(g, t, 0.002, 0.6, 0.06);
      n.connect(f); f.connect(g); g.connect(panner(pan)); n.start(t); n.stop(t + 0.1);
      const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.08);
      env(og, t, 0.002, 0.4, 0.08); o.connect(og); og.connect(panner(pan)); o.start(t); o.stop(t + 0.12);
    }
  }
  function gull(pan) { // seagull squawk: a few falling squeals
    if (!ac) return;
    const t0 = ac.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = t0 + i * 0.16, o = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.12);
      bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 2;
      env(g, t, 0.01, 0.08, 0.12); o.connect(bp); bp.connect(g); g.connect(panner(pan)); o.start(t); o.stop(t + 0.15);
    }
  }
  function seal(pan) { // seal bark: short gruff "ork ork"
    if (!ac) return;
    const t0 = ac.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = t0 + i * 0.22, o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(260, t); o.frequency.linearRampToValueAtTime(190, t + 0.14);
      lp.type = 'lowpass'; lp.frequency.value = 1100; env(g, t, 0.01, 0.16, 0.14);
      o.connect(lp); lp.connect(g); g.connect(panner(pan)); o.start(t); o.stop(t + 0.18);
    }
  }
  function land(pan) { // skeleton hits the floor
    if (!ac) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.1);
    env(g, t, 0.002, 0.5, 0.12); o.connect(g); g.connect(panner(pan)); o.start(t); o.stop(t + 0.15);
    rattle(pan, 0.3, 5);
  }
  function metal(pan, freqs, vol, len) {
    const t = ac.currentTime;
    for (const f of freqs) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f * (0.97 + Math.random() * 0.06);
      env(g, t, 0.002, vol, len); o.connect(g); g.connect(panner(pan)); o.start(t); o.stop(t + len + 0.05);
    }
  }
  function clang(pan) { if (ac) { metal(pan, [820, 1290, 1910], 0.15, 0.35); hit(pan); } }
  function crash(pan) {
    if (!ac) return;
    metal(pan, [430, 690, 1120, 1580, 2230], 0.12, 0.6);
    const t = ac.currentTime, n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'highpass'; f.frequency.value = 2500; env(g, t, 0.003, 0.4, 0.35);
    n.connect(f); f.connect(g); g.connect(panner(pan)); n.start(t); n.stop(t + 0.4);
  }
  function revive() {
    if (!ac) return;
    const t = ac.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f; env(g, t + i * 0.07, 0.01, 0.25, 0.25);
      o.connect(g); g.connect(sfxBus); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.35);
    });
  }

  // ---------------------------------------------------------------- synth soundtrack (original)
  // 4-bar minor loop: Am – F – Dm – E, 100 bpm, kick/snare/hats, saw bass, square arpeggio.
  function startSynthMusic() {
    const bpm = 100, step = 60 / bpm / 4;
    const chords = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]]; // MIDI notes
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    const delay = ac.createDelay(); delay.delayTime.value = step * 3;
    const fb = ac.createGain(); fb.gain.value = 0.3; delay.connect(fb); fb.connect(delay);
    const wet = ac.createGain(); wet.gain.value = 0.35; delay.connect(wet); wet.connect(musicBus);
    let next = ac.currentTime + 0.1, i = 0;

    function note(type, freq, t, len, vol, dest, cutoff) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      let node = o;
      if (cutoff) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 6; o.connect(f); node = f; }
      env(g, t, 0.005, vol, len); node.connect(g); g.connect(dest);
      o.start(t); o.stop(t + len + 0.05);
      return g;
    }
    function drum(kind, t) {
      if (kind === 'kick') {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
        env(g, t, 0.003, 0.9, 0.2); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.25);
      } else {
        const n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
        f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800;
        env(g, t, 0.002, kind === 'hat' ? 0.12 : 0.45, kind === 'hat' ? 0.04 : 0.14);
        n.connect(f); f.connect(g); g.connect(musicBus); n.start(t); n.stop(t + 0.2);
      }
    }
    function schedule() {
      while (next < ac.currentTime + 0.15) {
        const s = i % 16, bar = Math.floor(i / 16) % 4, chord = chords[bar];
        if (s === 0 || s === 8 || s === 11) drum('kick', next);
        if (s === 4 || s === 12) drum('snare', next);
        if (s % 2 === 1) drum('hat', next);
        if (s % 2 === 0) note('sawtooth', mtof(chord[0] - 24), next, step * 1.6, 0.35, musicBus, 500 + (s % 4 === 0 ? 400 : 0));
        const arp = [0, 1, 2, 1][s % 4] + (s >= 8 ? 0 : 0);
        const g = note('square', mtof(chord[arp] + 12), next, step * 0.8, 0.07, musicBus, 2600);
        if (s % 4 === 0) g.connect(delay);
        if (s === 0) chord.forEach(m => note('triangle', mtof(m), next, step * 15, 0.05, musicBus)); // pad
        next += step; i++;
      }
    }
    setInterval(schedule, 25);
    schedule();
  }

  return { start, toggleMute, zombieSpawn, zombieDie, hit, whoosh, hurt, revive, splash, land, clang, crash, baa, moo, chomp, gull, seal, get muted() { return muted; } };
})();
