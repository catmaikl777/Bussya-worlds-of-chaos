(function () {
  'use strict';
  const BWC = window.BWC = window.BWC || {};
  const A = BWC.Audio = {};
  let ctx = null, master = null, musicBus = null, sfxBus = null, delaySend = null, noiseBuf = null;
  let muted = false;
  const seq = { name: null, track: null, step: 0, next: 0, timer: null, intensity: 0, bar: 0 };

  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10]
  };
  function deg(root, scale, d) { const n = scale.length, oct = Math.floor(d / n), idx = ((d % n) + n) % n; return root + scale[idx] + 12 * oct; }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function tok(s) { return s.replace(/\|/g, ' ').trim().split(/\s+/); }

  function parseTrack(t) {
    const o = Object.assign({}, t);
    o.scaleArr = SCALES[t.scale] || SCALES.minor;
    o.leadA = t.lead ? tok(t.lead) : null;
    o.arpA = t.arp ? tok(t.arp) : null;
    o.bassA = t.bass ? tok(t.bass) : null;
    o.dr = t.drums ? { k: tok(t.drums.k || ''), s: tok(t.drums.s || ''), h: tok(t.drums.h || '') } : null;
    return o;
  }

  // ============ ТРЕКИ ============
  const RAW = {
    forest: { bpm: 104, root: 60, scale: 'major', prog: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
      lead: '4 . 6 . 7 . - . 6 . 4 . 5 . - . | 5 . 7 . 8 . - . 7 . 5 . 4 . - . | 3 . 5 . 6 . - . 8 . 6 . 5 . - . | 4 . 6 . 5 . 2 . 4 . - . - . . .',
      arp: '0 2 4 2 0 2 4 2 0 2 4 2 0 2 4 2 | 0 2 4 2 0 2 4 2 0 2 4 2 0 2 4 2 | 0 2 4 2 0 2 4 2 0 2 4 2 0 2 4 2 | 0 2 4 2 0 2 4 2 0 2 4 2 0 2 4 2',
      bass: '0 . 0 . . . 0 . 0 . . . 4 . 0 . | 0 . 0 . . . 0 . 0 . . . 4 . 0 . | 0 . 0 . . . 0 . 0 . . . 4 . 0 . | 0 . 0 . . . 0 . 0 . . . 4 . 0 .',
      drums: { k: 'x.......x.x.....|x.......x.x.....|x.......x.x.....|x.......x.x.....', s: '....x.......x...|....x.......x...|....x.......x...|....x.......x...', h: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.' },
      waves: { lead: 'triangle', arp: 'square', bass: 'triangle', pad: 'sawtooth' }, leadGain: .13, arpGain: .035, bassGain: .2, pad: true, padGain: .03, leadOct: 12, bassOct: -12 },
    canyon: { bpm: 118, root: 62, scale: 'minor', prog: [[0, 2, 4], [5, 7, 9], [2, 4, 6], [6, 8, 10]],
      lead: '7 . - . 6 . 4 . 5 . - . 4 . 2 . | 5 . 7 . 9 . - . 8 . 7 . 5 . 4 . | 2 . 4 . 5 . 7 . 6 . 5 . 4 . - . | 4 . 5 . 6 . 7 . 9 . - . 7 . - .',
      arp: '0 1 2 1 0 1 2 1 0 1 2 1 0 1 2 1 | 0 1 2 1 0 1 2 1 0 1 2 1 0 1 2 1 | 0 1 2 1 0 1 2 1 0 1 2 1 0 1 2 1 | 0 1 2 1 0 1 2 1 0 1 2 1 0 1 2 1',
      bass: '0 . 0 0 . . 0 . 0 . 0 0 . . 7 . | 0 . 0 0 . . 0 . 0 . 0 0 . . 7 . | 0 . 0 0 . . 0 . 0 . 0 0 . . 7 . | 0 . 0 0 . . 0 . 0 . 0 0 . . 7 .',
      drums: { k: 'x..x..x.x..x..x.|x..x..x.x..x..x.|x..x..x.x..x..x.|x..x..x.x..x..x.', s: '....x.......x...|....x.......x...|....x.......x...|....x.......x..x', h: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.' },
      waves: { lead: 'square', arp: 'sawtooth', bass: 'sawtooth', pad: 'sawtooth' }, leadGain: .085, arpGain: .022, bassGain: .17, pad: false, leadOct: 12, bassOct: -12 },
    temple: { bpm: 88, root: 64, scale: 'dorian', prog: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [2, 4, 6]],
      lead: '4 . . . 5 . 4 . 2 . . . 4 . - . | 5 . . . 7 . 5 . 4 . . . 2 . - . | 7 . - . 9 . 7 . 5 . 7 . 9 . - . | 6 . 5 . 4 . 2 . 4 . - . - . . .',
      arp: '0 . 1 . 2 . 1 . 0 . 1 . 2 . 3 . | 0 . 1 . 2 . 1 . 0 . 1 . 2 . 3 . | 0 . 1 . 2 . 1 . 0 . 1 . 2 . 3 . | 0 . 1 . 2 . 1 . 0 . 1 . 2 . 1 .',
      bass: '0 . . . . . 0 . . . 4 . . . 0 . | 0 . . . . . 0 . . . 4 . . . 0 . | 0 . . . . . 0 . . . 4 . . . 0 . | 0 . . . . . 0 . . . 4 . . . 0 .',
      drums: { k: 'x.......x.......|x.......x.......|x.......x.......|x.......x.......', s: '', h: '..x...x...x...x.|..x...x...x...x.|..x...x...x...x.|..x...x...x...x.' },
      waves: { lead: 'sine', arp: 'triangle', bass: 'triangle', pad: 'sawtooth' }, leadGain: .15, arpGain: .05, bassGain: .18, pad: true, padGain: .04, leadOct: 12, bassOct: -12 },
    crystal: { bpm: 96, root: 65, scale: 'minor', prog: [[0, 2, 4], [5, 7, 9], [2, 4, 6], [3, 5, 7]],
      lead: '7 . - . 9 . - . 8 . 7 . 5 . - . | 8 . - . 9 . - . 10 . 9 . 8 . 7 . | 5 . 7 . 8 . - . 9 . 8 . 7 . 5 . | 4 . 5 . 7 . 5 . 4 . - . 2 . - .',
      arp: '0 2 4 2 1 3 5 3 0 2 4 2 1 3 5 3 | 0 2 4 2 1 3 5 3 0 2 4 2 1 3 5 3 | 0 2 4 2 1 3 5 3 0 2 4 2 1 3 5 3 | 0 2 4 2 1 3 5 3 0 2 4 2 1 3 5 3',
      bass: '0 . . 0 . . 0 . 0 . . 0 . 4 . . | 0 . . 0 . . 0 . 0 . . 0 . 4 . . | 0 . . 0 . . 0 . 0 . . 0 . 4 . . | 0 . . 0 . . 0 . 0 . . 0 . 4 . .',
      drums: { k: 'x...x...x...x...|x...x...x...x...|x...x...x...x...|x...x...x...x..x', s: '....x.......x...|....x.......x...|....x.......x...|....x.......x...', h: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.' },
      waves: { lead: 'triangle', arp: 'square', bass: 'triangle', pad: 'sawtooth' }, leadGain: .14, arpGain: .035, bassGain: .18, pad: true, padGain: .035, leadOct: 12, bassOct: -12 },
    night: { bpm: 92, root: 57, scale: 'minor', prog: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
      lead: '4 . 5 . 7 . - . 5 . 4 . 2 . - . | 7 . 8 . 9 . - . 8 . 7 . 5 . - . | 5 . 7 . 8 . - . 7 . 5 . 4 . 7 . | 4 . 6 . 5 . 4 . 2 . - . - . . .',
      arp: '0 . 2 . 1 . 2 . 0 . 2 . 1 . 2 . | 0 . 2 . 1 . 2 . 0 . 2 . 1 . 2 . | 0 . 2 . 1 . 2 . 0 . 2 . 1 . 2 . | 0 . 2 . 1 . 2 . 0 . 2 . 1 . 2 .',
      bass: '0 . . . . . 0 . . . . . 4 . . . | 0 . . . . . 0 . . . . . 4 . . . | 0 . . . . . 0 . . . . . 4 . . . | 0 . . . . . 0 . . . . . 4 . . .',
      drums: { k: 'x.........x.....|x.........x.....|x.........x.....|x.........x.....', s: '', h: '..x.....x.......|..x.....x.......|..x.....x.......|..x.....x.......' },
      waves: { lead: 'sine', arp: 'triangle', bass: 'triangle', pad: 'sawtooth' }, leadGain: .15, arpGain: .05, bassGain: .18, pad: true, padGain: .045, leadOct: 12, bassOct: -12 },
    valley: { bpm: 84, root: 61, scale: 'dorian', prog: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [2, 4, 6]],
      lead: '7 . - . 9 . - . 8 . 7 . 5 . - . | 5 . 7 . 6 . 5 . 4 . 5 . 7 . - . | 9 . - . 10 . 9 . 8 . 7 . 5 . 7 . | 6 . 5 . 4 . 5 . 4 . - . - . . .',
      arp: '0 . 1 . 2 . 3 . 2 . 1 . 2 . 0 . | 0 . 1 . 2 . 3 . 2 . 1 . 2 . 0 . | 0 . 1 . 2 . 3 . 2 . 1 . 2 . 0 . | 0 . 1 . 2 . 3 . 2 . 1 . 2 . 3 .',
      bass: '0 . . . 0 . . . 4 . . . 0 . . . | 0 . . . 0 . . . 4 . . . 0 . . . | 0 . . . 0 . . . 4 . . . 0 . . . | 0 . . . 0 . . . 4 . . . 0 . . .',
      drums: { k: 'x.......x.......|x.......x.......|x.......x.......|x.......x.......', s: '', h: '....x.......x...|....x.......x...|....x.......x...|....x.......x...' },
      waves: { lead: 'sine', arp: 'triangle', bass: 'triangle', pad: 'sawtooth' }, leadGain: .15, arpGain: .045, bassGain: .18, pad: true, padGain: .05, leadOct: 12, bassOct: -12 },
    tech: { bpm: 132, root: 64, scale: 'minor', prog: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [6, 8, 10]],
      lead: '7 7 . 9 7 . 6 . 7 . 4 . 6 . 7 . | 9 9 . 10 9 . 8 . 9 . 7 . 5 . 7 . | 8 8 . 9 8 . 7 . 8 . 5 . 7 . 8 . | 10 . 9 . 8 . 7 . 6 . 7 . 9 . - .',
      arp: '0 1 2 3 2 1 0 1 2 3 2 1 0 1 2 3 | 0 1 2 3 2 1 0 1 2 3 2 1 0 1 2 3 | 0 1 2 3 2 1 0 1 2 3 2 1 0 1 2 3 | 0 1 2 3 2 1 0 1 2 3 2 1 0 1 2 3',
      bass: '0 . 0 0 . 0 0 . 0 . 0 0 . 0 0 7 | 0 . 0 0 . 0 0 . 0 . 0 0 . 0 0 7 | 0 . 0 0 . 0 0 . 0 . 0 0 . 0 0 7 | 0 . 0 0 . 0 0 . 0 . 0 0 . 0 0 7',
      drums: { k: 'x..x..x.x..x..x.|x..x..x.x..x..x.|x..x..x.x..x..x.|x..x..x.x..x..x.', s: '....x.......x...|....x.......x...|....x.......x...|....x.......x...', h: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.' },
      waves: { lead: 'square', arp: 'sawtooth', bass: 'sawtooth', pad: 'sawtooth' }, leadGain: .075, arpGain: .022, bassGain: .17, pad: true, padGain: .025, leadOct: 12, bassOct: -12 },
    void: { bpm: 76, root: 60, scale: 'minor', prog: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
      lead: '7 . - . - . 9 . 8 . 7 . - . - . | 8 . - . - . 10 . 9 . 8 . 7 . - . | 9 . - . 10 . 9 . 8 . 7 . 5 . - . | 7 . 8 . 9 . - . 10 . 9 . - . - .',
      arp: '0 2 4 2 0 2 4 2 0 2 4 2 0 2 4 2 | 0 2 4 2 0 2 4 2 0 2 4 2 0 2 4 2 | 0 2 4 2 0 2 4 2 0 2 4 2 0 2 4 2 | 0 2 4 2 0 2 4 2 0 2 4 2 0 2 4 2',
      bass: '0 . 0 . . 0 . 0 . 0 . . 0 . 0 . | 0 . 0 . . 0 . 0 . 0 . . 0 . 0 . | 0 . 0 . . 0 . 0 . 0 . . 0 . 0 . | 0 . 0 . . 0 . 0 . 0 . . 0 . 0 .',
      drums: { k: 'x.....x...x.....|x.....x...x.....|x.....x...x.....|x.....x...x..x..', s: '....x.......x...|....x.......x...|....x.......x...|....x.......x.x.', h: 'x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.' },
      waves: { lead: 'sawtooth', arp: 'square', bass: 'sawtooth', pad: 'sawtooth' }, leadGain: .085, arpGain: .028, bassGain: .2, pad: true, padGain: .05, leadOct: 12, bassOct: -12 }
  };
  const TRACKS = {}; for (const k in RAW) TRACKS[k] = parseTrack(RAW[k]);

  // ============ БАЗОВЫЕ СИНТЕЗАТОРЫ ============
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.5; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
    const d = ctx.createDelay(1.0); d.delayTime.value = 0.27; const fb = ctx.createGain(); fb.gain.value = 0.22; d.connect(fb); fb.connect(d);
    delaySend = ctx.createGain(); delaySend.gain.value = 0.3; d.connect(delaySend); delaySend.connect(musicBus);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  A.unlock = function () { init(); if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { } } };
  A.toggleMute = function () { A.setMuted(!muted); return muted; };
  A.setMuted = function (m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.85; };
  A.isMuted = function () { return muted; };

  function tone(dest, t, freq, dur, o) {
    o = o || {};
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'square'; osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibAmt || 6; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + (o.rel || 0.06) + 0.02); }
    const gn = o.gain === undefined ? 0.12 : o.gain, at = o.at || 0.005, rel = o.rel || 0.06;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gn, t + at);
    if (o.decay) g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gn * (o.sus === undefined ? 0.1 : o.sus)), t + at + o.decay); else g.gain.setValueAtTime(gn, t + Math.max(at, dur - 0.01));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + rel);
    let node = osc;
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lpTo) f.frequency.exponentialRampToValueAtTime(o.lpTo, t + dur); node.connect(f); node = f; }
    node.connect(g); g.connect(dest); if (o.send && delaySend) g.connect(delaySend);
    osc.start(t); osc.stop(t + dur + rel + 0.03);
  }
  function noise(dest, t, dur, o) {
    o = o || {};
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.fTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.fTo), t + dur); f.Q.value = o.q || 0.8;
    const g = ctx.createGain(); const gn = o.gain === undefined ? 0.15 : o.gain;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gn, t + (o.at || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.03);
  }
  function sfxTone(freq, dur, o) { if (!ctx) return; o = o || {}; tone(sfxBus, ctx.currentTime + (o.wait || 0), freq, dur, o); }
  function sfxNoise(dur, o) { if (!ctx) return; o = o || {}; noise(sfxBus, ctx.currentTime + (o.wait || 0), dur, o); }

  // ============ СЕКВЕНСОР ============
  const BARS = 4, STEPS = 64;
  function scheduleStep(st) {
    const tr = seq.track, t = seq.next, spb = 15 / tr.bpm, bar = Math.floor(st / 16), i = st % 16, chord = tr.prog[bar % tr.prog.length];
    const act = seq.intensity > 0;
    // БАС
    if (tr.bassA) {
      const tk = tr.bassA[st];
      if (tk && tk !== '.' && tk !== '-') {
        let len = 1; for (let k = 1; k < 8 && tr.bassA[(st + k) % STEPS] === '-'; k++) len++;
        const d = parseInt(tk, 10) || 0; const m = deg(tr.root + (tr.bassOct || 0), tr.scaleArr, chord[0] + d) + (act && (bar % 2) ? 12 : 0);
        tone(musicBus, t, hz(m), spb * len * 0.92, { type: tr.waves.bass, gain: tr.bassGain, lp: 520, lpTo: 300, rel: 0.05, decay: spb * len, sus: 0.55 });
      }
    }
    // АРПЕДЖИО
    if (tr.arpA && tr.arpA[st] && tr.arpA[st] !== '.' && tr.arpA[st] !== '-') {
      const idx = parseInt(tr.arpA[st], 10) || 0; const m = deg(tr.root + 12, tr.scaleArr, chord[idx % 3] + 12 * Math.floor(idx / 3));
      tone(musicBus, t, hz(m), spb * 0.85, { type: tr.waves.arp, gain: tr.arpGain * (act ? 1.35 : 1), decay: spb * 0.8, sus: 0.25, rel: 0.04, send: true, lp: 4200 });
    }
    // ВЕДУЩАЯ МЕЛОДИЯ
    if (tr.leadA) {
      const tk = tr.leadA[st];
      if (tk && tk !== '.' && tk !== '-') {
        let len = 1; for (let k = 1; k < 12 && tr.leadA[(st + k) % STEPS] === '-'; k++) len++;
        const d = parseInt(tk, 10) || 0; const m = deg(tr.root + (tr.leadOct || 0), tr.scaleArr, d) + (act && seq.intensity > 1 ? 12 : 0);
        tone(musicBus, t, hz(m), spb * len * 0.9, { type: tr.waves.lead, gain: tr.leadGain, at: 0.012, rel: 0.09, send: true, lp: 5200, vib: tr.waves.lead === 'sine' ? 5.2 : 0, vibAmt: 3 });
      }
    }
    // ПЭД
    if (tr.pad && i === 0 && bar % 2 === 0) {
      const len = bar === 0 ? 32 : 32;
      for (let k = 0; k < 3; k++) {
        const m = deg(tr.root, tr.scaleArr, tr.prog[Math.floor(((st + 32) % STEPS) / 16)][0] + (k === 2 ? 7 : 0));
        tone(musicBus, t, hz(m + (k === 0 ? -12 : 0)), spb * len, { type: tr.waves.pad, gain: tr.padGain, at: 0.35, rel: 0.5, lp: 760, lpTo: 980 });
      }
    }
    // УДАРНЫЕ
    if (tr.dr) {
      const k = tr.dr.k[st], s = tr.dr.s[st], h = tr.dr.h[st];
      if (k === 'x') { tone(musicBus, t, 150, 0.11, { type: 'sine', gain: 0.5, to: 44, decay: 0.1, sus: 0.12, rel: 0.04 }); noise(musicBus, t, 0.03, { f: 260, gain: 0.1 }); if (act && i % 8 === 6) tone(musicBus, t + spb, 140, 0.09, { type: 'sine', gain: 0.34, to: 46, decay: 0.08, sus: 0.1 }); }
      if (s === 'x') { noise(musicBus, t, 0.14, { f: 1700, ft: 'highpass', gain: 0.17 }); tone(musicBus, t, 190, 0.08, { type: 'triangle', gain: 0.1, to: 110, decay: 0.07, sus: 0.1 }); }
      if (h === 'x') { noise(musicBus, t, 0.035, { f: 7200, ft: 'highpass', gain: act ? 0.075 : 0.06 }); }
      if (act && (i % 2 === 1) && seq.intensity > 1) noise(musicBus, t, 0.03, { f: 6400, ft: 'highpass', gain: 0.05 });
      if (act && st === 0) noise(musicBus, t, 0.5, { f: 5200, ft: 'highpass', gain: 0.13 });
    }
  }
  function tick() {
    if (!ctx || !seq.track) return;
    if (ctx.state === 'suspended') return;
    const spb = 15 / seq.track.bpm;
    let guard = 0;
    while (seq.next < ctx.currentTime + 0.14 && guard++ < 12) {
      try { scheduleStep(seq.step); } catch (e) { /* защита от сбоев планировщика */ }
      seq.step = (seq.step + 1) % STEPS; seq.next += spb;
    }
  }
  A.playMusic = function (name, intensity) {
    init(); if (!ctx) return;
    seq.intensity = intensity || 0;
    if (seq.name === name && seq.timer) return;
    seq.name = name; seq.track = TRACKS[name] || TRACKS.forest; seq.step = 0; seq.next = ctx.currentTime + 0.1;
    if (seq.timer) clearInterval(seq.timer);
    seq.timer = setInterval(tick, 30); tick();
  };
  A.setIntensity = function (n) { seq.intensity = n || 0; };
  A.stopMusic = function () { if (seq.timer) clearInterval(seq.timer); seq.timer = null; seq.name = null; seq.track = null; };

  // ============ SFX ============
  const SFX = {
    jump() { sfxTone(330, 0.11, { type: 'square', to: 660, gain: 0.11 }); },
    djump() { sfxTone(520, 0.13, { type: 'square', to: 1040, gain: 0.1 }); sfxTone(780, 0.1, { type: 'triangle', to: 1300, gain: 0.07 }); },
    walljump() { sfxTone(420, 0.1, { type: 'square', to: 760, gain: 0.1 }); sfxNoise(0.05, { f: 900, gain: 0.08 }); },
    land() { sfxNoise(0.07, { f: 380, gain: 0.16 }); },
    dash() { sfxNoise(0.15, { f: 1600, fTo: 500, ft: 'bandpass', gain: 0.18, q: 1.2 }); sfxTone(470, 0.13, { type: 'sawtooth', to: 130, gain: 0.09, lp: 1400 }); },
    edash() { sfxNoise(0.2, { f: 2400, fTo: 600, ft: 'bandpass', gain: 0.2, q: 1.5 }); sfxTone(720, 0.18, { type: 'sawtooth', to: 180, gain: 0.11, lp: 2200 }); sfxTone(880, 0.14, { type: 'triangle', to: 1500, gain: 0.07 }); },
    attack() { sfxNoise(0.07, { f: 2400, ft: 'highpass', gain: 0.15 }); sfxTone(700, 0.06, { type: 'square', to: 240, gain: 0.07 }); },
    hit() { sfxTone(210, 0.07, { type: 'square', to: 80, gain: 0.16, lp: 1500 }); sfxNoise(0.05, { f: 1500, ft: 'highpass', gain: 0.11 }); },
    bossHit() { sfxTone(150, 0.11, { type: 'sawtooth', to: 55, gain: 0.2, lp: 900 }); sfxNoise(0.08, { f: 900, gain: 0.16 }); },
    hurt() { sfxTone(430, 0.26, { type: 'sawtooth', to: 110, gain: 0.18, lp: 1800 }); sfxTone(300, 0.2, { type: 'square', to: 90, gain: 0.08, wait: 0.03 }); },
    pickup() { [660, 880, 1100].forEach((f, i) => sfxTone(f, 0.07, { type: 'triangle', gain: 0.11, wait: i * 0.05 })); },
    mana() { sfxTone(880, 0.09, { type: 'sine', to: 1320, gain: 0.1 }); sfxTone(1320, 0.1, { type: 'triangle', gain: 0.06, wait: 0.06 }); },
    emerald() { [659, 784, 988, 1175, 1319, 1568].forEach((f, i) => { sfxTone(f, 0.16, { type: 'triangle', gain: 0.13, wait: i * 0.07 }); sfxTone(f * 2, 0.12, { type: 'sine', gain: 0.05, wait: i * 0.07 + 0.02 }); }); sfxNoise(0.5, { f: 6000, ft: 'highpass', gain: 0.05, wait: 0.2 }); },
    checkpoint() { [523, 659, 784, 1046].forEach((f, i) => sfxTone(f, 0.3, { type: 'triangle', gain: 0.09, wait: i * 0.05 })); sfxNoise(0.3, { f: 5000, ft: 'highpass', gain: 0.04, wait: 0.1 }); },
    flash() { sfxNoise(0.42, { f: 1600, fTo: 200, gain: 0.3 }); sfxTone(520, 0.36, { type: 'sawtooth', to: 70, gain: 0.18, lp: 1300 }); sfxTone(90, 0.3, { type: 'sine', to: 40, gain: 0.3 }); sfxTone(1320, 0.2, { type: 'triangle', to: 2200, gain: 0.07 }); },
    gaze() { sfxTone(640, 0.14, { type: 'sine', to: 1400, gain: 0.12 }); sfxTone(1400, 0.12, { type: 'sine', to: 900, gain: 0.08, wait: 0.1 }); sfxNoise(0.1, { f: 4000, ft: 'highpass', gain: 0.05 }); },
    ray() { sfxTone(1300, 0.16, { type: 'sawtooth', to: 320, gain: 0.12, lp: 3000 }); sfxNoise(0.14, { f: 2600, ft: 'highpass', gain: 0.1 }); },
    seal() { sfxNoise(0.22, { f: 2800, ft: 'highpass', gain: 0.17 }); sfxTone(940, 0.2, { type: 'triangle', to: 280, gain: 0.12 }); sfxTone(1400, 0.15, { type: 'sine', to: 600, gain: 0.07, wait: 0.04 }); },
    hack() { [980, 1320, 1760, 1320].forEach((f, i) => sfxTone(f, 0.05, { type: 'square', gain: 0.07, wait: i * 0.055 })); },
    door() { sfxNoise(0.5, { f: 400, fTo: 2400, ft: 'bandpass', gain: 0.12, q: 1 }); [392, 523, 659, 784].forEach((f, i) => sfxTone(f, 0.5, { type: 'triangle', gain: 0.07, wait: i * 0.07 })); },
    nomana() { sfxTone(140, 0.1, { type: 'square', gain: 0.1 }); sfxTone(120, 0.12, { type: 'square', gain: 0.09, wait: 0.11 }); },
    roar() { sfxTone(96, 0.75, { type: 'sawtooth', to: 52, gain: 0.24, lp: 560, lpTo: 240 }); sfxNoise(0.65, { f: 480, fTo: 160, gain: 0.2 }); },
    death() { [620, 520, 400, 280, 150].forEach((f, i) => sfxTone(f, 0.2, { type: 'sawtooth', to: f * 0.5, gain: 0.13, lp: 1500, wait: i * 0.1 })); },
    menu() { sfxTone(660, 0.05, { type: 'square', gain: 0.07 }); },
    select() { sfxTone(660, 0.07, { type: 'triangle', gain: 0.1 }); sfxTone(990, 0.1, { type: 'triangle', gain: 0.1, wait: 0.06 }); },
    text() { sfxTone(880, 0.018, { type: 'sine', gain: 0.025 }); },
    swap() { sfxTone(520, 0.08, { type: 'triangle', to: 780, gain: 0.1 }); sfxTone(780, 0.08, { type: 'triangle', to: 1040, gain: 0.08, wait: 0.06 }); },
    hug() { [392, 523, 659, 784].forEach((f, i) => sfxTone(f, 0.8, { type: 'sine', gain: 0.09, at: 0.1, wait: i * 0.05 })); sfxNoise(0.8, { f: 1200, fTo: 3200, ft: 'bandpass', gain: 0.04, at: 0.2 }); },
    unlock() { [523, 659, 784, 1046, 1318].forEach((f, i) => sfxTone(f, 0.25, { type: 'triangle', gain: 0.1, wait: i * 0.07 })); },
    bossDown() { sfxNoise(1.1, { f: 1400, fTo: 120, gain: 0.32 }); sfxTone(420, 1.0, { type: 'sawtooth', to: 45, gain: 0.2, lp: 1200 }); sfxTone(70, 0.9, { type: 'sine', to: 30, gain: 0.35 }); },
    whisper() { sfxNoise(0.7, { f: 900, fTo: 500, ft: 'bandpass', gain: 0.09, q: 3, at: 0.2 }); },
    shoot() { sfxTone(520, 0.09, { type: 'square', to: 240, gain: 0.08 }); },
    shock() { sfxNoise(0.25, { f: 500, fTo: 150, gain: 0.24 }); sfxTone(120, 0.25, { type: 'sine', to: 50, gain: 0.22 }); },
    teleport() { sfxTone(300, 0.18, { type: 'sine', to: 1200, gain: 0.09 }); sfxNoise(0.18, { f: 2000, fTo: 5000, ft: 'bandpass', gain: 0.07 }); },
    fail() { sfxTone(300, 0.15, { type: 'square', to: 160, gain: 0.09 }); sfxTone(200, 0.2, { type: 'square', to: 110, gain: 0.08, wait: 0.12 }); },
    sting() { sfxTone(70, 1.1, { type: 'sawtooth', to: 32, gain: 0.3, lp: 420, lpTo: 160, at: 0.02 }); sfxTone(110, 0.9, { type: 'triangle', to: 55, gain: 0.16 }); sfxNoise(0.7, { f: 900, fTo: 180, gain: 0.22, at: 0.03 }); sfxTone(660, 0.55, { type: 'sawtooth', to: 330, gain: 0.07, lp: 2400, wait: 0.05 }); },
    phase() { sfxTone(140, 0.5, { type: 'sawtooth', to: 520, gain: 0.13, lp: 1600 }); sfxNoise(0.55, { f: 300, fTo: 3600, ft: 'bandpass', gain: 0.16, q: 1.4 }); sfxTone(60, 0.6, { type: 'sine', to: 34, gain: 0.3, wait: 0.42 }); },
    thunder() { sfxNoise(1.6, { f: 460, fTo: 70, gain: 0.2, at: 0.02 }); sfxNoise(0.25, { f: 1800, fTo: 500, ft: 'bandpass', gain: 0.12 }); sfxTone(52, 1.2, { type: 'sine', to: 30, gain: 0.18, wait: 0.05 }); },
    heartbeat() { sfxTone(58, 0.11, { type: 'sine', to: 40, gain: 0.22 }); sfxTone(52, 0.12, { type: 'sine', to: 36, gain: 0.16, wait: 0.16 }); },
    perfect() { sfxTone(880, 0.16, { type: 'triangle', to: 1320, gain: 0.12 }); sfxTone(1320, 0.22, { type: 'sine', to: 1760, gain: 0.08, wait: 0.05 }); sfxNoise(0.25, { f: 4000, fTo: 9000, ft: 'highpass', gain: 0.06 }); },
    deflect() { sfxTone(620, 0.1, { type: 'square', to: 980, gain: 0.08 }); sfxNoise(0.14, { f: 1200, fTo: 3400, ft: 'bandpass', gain: 0.09 }); },
    win() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => { sfxTone(f, 0.3, { type: 'triangle', gain: 0.12, wait: i * 0.09 }); sfxTone(f / 2, 0.34, { type: 'sine', gain: 0.1, wait: i * 0.09 }); }); sfxNoise(0.8, { f: 5000, ft: 'highpass', gain: 0.06, wait: 0.35 }); }
  };
  A.sfx = function (name) { if (!ctx || muted) return; const f = SFX[name]; if (f) { try { f(); } catch (e) { } } };
})();
