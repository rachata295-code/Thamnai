(function (global) {
  'use strict';

  var STORAGE_KEY = 'white_christmas_story_muted_v1';

  var ctx = null;
  var masterGain = null;
  var compressor = null;
  var whiteNoiseBuffer = null;
  var pinkNoiseBuffer = null;
  var unlocked = false;
  var muted = false;

  // Safely restore persisted mute preference
  try {
    var saved = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
    if (saved === '1' || saved === 'true') {
      muted = true;
    }
  } catch (_) {
    muted = false;
  }

  function saveMutePreference(value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
      }
    } catch (_) {
      // Ignore storage errors (e.g. private browsing / file:// restrictions)
    }
  }

  function getAudioContextCtor() {
    return global.AudioContext || global.webkitAudioContext || null;
  }

  function buildNoiseBuffers(audioCtx) {
    var sampleRate = audioCtx.sampleRate || 44100;
    var length = Math.floor(sampleRate * 1.5);

    // White noise buffer
    var wBuf = audioCtx.createBuffer(1, length, sampleRate);
    var wData = wBuf.getChannelData(0);
    for (var i = 0; i < length; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    whiteNoiseBuffer = wBuf;

    // Pink-ish noise buffer (Paul Kellet approximation) for warm paper/pencil grain
    var pBuf = audioCtx.createBuffer(1, length, sampleRate);
    var pData = pBuf.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (var j = 0; j < length; j++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      var pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      pData[j] = Math.max(-1, Math.min(1, pink * 0.11));
    }
    pinkNoiseBuffer = pBuf;
  }

  function initContext() {
    if (ctx) return ctx;
    var Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(muted ? 0.0001 : 0.88, ctx.currentTime);

      if (typeof ctx.createDynamicsCompressor === 'function') {
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, ctx.currentTime);
        compressor.release.setValueAtTime(0.14, ctx.currentTime);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
      } else {
        masterGain.connect(ctx.destination);
      }

      buildNoiseBuffers(ctx);
      return ctx;
    } catch (_) {
      ctx = null;
      return null;
    }
  }

  function getReadyContext() {
    if (muted) return null;
    if (!ctx) {
      if (!unlocked) return null;
      initContext();
    }
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      if (unlocked) {
        try {
          ctx.resume().catch(function () {});
        } catch (_) {}
      } else {
        return null;
      }
    }
    if (ctx.state === 'closed') return null;
    return ctx;
  }

  function unlock() {
    if (muted) return false;
    unlocked = true;
    var audioCtx = initContext();
    if (!audioCtx) return false;
    if (audioCtx.state === 'running') return true;
    try {
      if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') {
        var p = audioCtx.resume();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {});
        }
      }
      // Wake iOS / Safari Web Audio silently with a 1-sample silent buffer
      var silent = audioCtx.createBuffer(1, 1, audioCtx.sampleRate || 44100);
      var src = audioCtx.createBufferSource();
      src.buffer = silent;
      src.connect(audioCtx.destination);
      src.start(0);
    } catch (_) {
      // Ignore autoplay policy restrictions silently
    }
    return true;
  }

  function createNoiseSource(audioCtx, usePink, loop) {
    var src = audioCtx.createBufferSource();
    src.buffer = usePink && pinkNoiseBuffer ? pinkNoiseBuffer : whiteNoiseBuffer;
    src.loop = !!loop;
    return src;
  }

  // Helper: schedule a delicate winter celesta / music-box note
  function playCelestaNote(audioCtx, freq, startTime, durationSec, peakGain) {
    try {
      var g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(peakGain, startTime + 0.009);
      g.gain.exponentialRampToValueAtTime(peakGain * 0.35, startTime + durationSec * 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);
      g.connect(masterGain);

      var osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc1.connect(g);
      osc1.start(startTime);
      osc1.stop(startTime + durationSec + 0.03);

      // Soft glassy 2x overtone for bell-like sparkle
      var g2 = audioCtx.createGain();
      g2.gain.setValueAtTime(0.0001, startTime);
      g2.gain.linearRampToValueAtTime(peakGain * 0.22, startTime + 0.006);
      g2.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec * 0.45);
      g2.connect(masterGain);

      var osc2 = audioCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      osc2.connect(g2);
      osc2.start(startTime);
      osc2.stop(startTime + durationSec * 0.5 + 0.02);
    } catch (_) {}
  }

  // Thai combining marks / vowels / tone marks get a lighter rhythmic "แต้ก"
  var THAI_COMBINING_RE = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
  var PUNCT_BELL_RE = /[\n.!?\u2026\u2727\u2744]/;
  var SPACE_RE = /^[\s\u00A0]$/;

  /**
   * Mechanical storybook typewriter "ต้อกแต้ก" tick
   */
  function playTypeTick(char) {
    var audioCtx = getReadyContext();
    if (!audioCtx || !whiteNoiseBuffer) return;

    try {
      var ch = char == null ? '' : String(char);
      var now = audioCtx.currentTime;
      var pitchJitter = 0.90 + Math.random() * 0.22;
      var gainJitter = 0.78 + Math.random() * 0.34;

      // 1. Spacebar: softer lower thumb thud (~140Hz)
      if (SPACE_RE.test(ch) && ch !== '\n') {
        var sOsc = audioCtx.createOscillator();
        var sGain = audioCtx.createGain();
        sOsc.type = 'triangle';
        sOsc.frequency.setValueAtTime(144 * pitchJitter, now);
        sOsc.frequency.exponentialRampToValueAtTime(68, now + 0.028);

        sGain.gain.setValueAtTime(0.0001, now);
        sGain.gain.linearRampToValueAtTime(0.11 * gainJitter, now + 0.003);
        sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

        sOsc.connect(sGain);
        sGain.connect(masterGain);
        sOsc.start(now);
        sOsc.stop(now + 0.038);

        // Soft muffled key cushion
        var sNoise = createNoiseSource(audioCtx, true, false);
        var sFilter = audioCtx.createBiquadFilter();
        sFilter.type = 'lowpass';
        sFilter.frequency.setValueAtTime(920, now);
        var sNGain = audioCtx.createGain();
        sNGain.gain.setValueAtTime(0.0001, now);
        sNGain.gain.linearRampToValueAtTime(0.05 * gainJitter, now + 0.002);
        sNGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

        sNoise.connect(sFilter);
        sFilter.connect(sNGain);
        sNGain.connect(masterGain);
        sNoise.start(now, Math.random() * 0.8, 0.024);
        return;
      }

      // 2. Punctuation / newline: subtle antique bell/return tick + soft strike
      if (PUNCT_BELL_RE.test(ch)) {
        var isStrongBell = (ch === '\n' || ch === '!' || ch === '\u2727');
        var bellFreq = isStrongBell ? 1760 : 1396.91;
        var bellDur = isStrongBell ? 0.16 : 0.095;
        playCelestaNote(audioCtx, bellFreq * (0.98 + Math.random() * 0.04), now + 0.004, bellDur, isStrongBell ? 0.042 : 0.028);
      }

      // 3. Regular Thai / English / Digit key strike (with lighter touch for Thai combining marks)
      var isCombining = THAI_COMBINING_RE.test(ch);
      var weight = isCombining ? 0.66 : 1.0;
      var brightShift = isCombining ? 1.14 : 1.0;

      // Component A: Crisp bandpass noise click (12-18ms, 2400-3600Hz)
      var clickDur = (0.012 + Math.random() * 0.006);
      var nSrc = createNoiseSource(audioCtx, false, false);
      var bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      var centerFreq = (2550 + Math.random() * 950) * pitchJitter * brightShift;
      bp.frequency.setValueAtTime(Math.min(4600, centerFreq), now);
      bp.Q.setValueAtTime(2.1 + Math.random() * 0.6, now);

      var nGain = audioCtx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.20 * gainJitter * weight, now + 0.0015);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + clickDur);

      nSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(masterGain);
      nSrc.start(now, Math.random() * 1.1, clickDur + 0.008);

      // Component B: Woody mechanical body click (~180Hz -> 90Hz, 22ms)
      var wOsc = audioCtx.createOscillator();
      var wGain = audioCtx.createGain();
      wOsc.type = isCombining ? 'sine' : 'triangle';
      wOsc.frequency.setValueAtTime(184 * pitchJitter * brightShift, now);
      wOsc.frequency.exponentialRampToValueAtTime(86 * pitchJitter, now + 0.022);

      wGain.gain.setValueAtTime(0.0001, now);
      wGain.gain.linearRampToValueAtTime(0.155 * gainJitter * weight, now + 0.002);
      wGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

      wOsc.connect(wGain);
      wGain.connect(masterGain);
      wOsc.start(now);
      wOsc.stop(now + 0.028);
    } catch (_) {}
  }

  /**
   * Soft colored-pencil-on-textured-paper scribble sound
   */
  function playPencilScratch(durationMs) {
    var audioCtx = getReadyContext();
    if (!audioCtx || !pinkNoiseBuffer) return;

    try {
      var ms = Number(durationMs);
      if (!isFinite(ms) || ms <= 0) ms = 320;
      ms = Math.max(80, Math.min(2400, ms));
      var dur = ms / 1000;
      var now = audioCtx.currentTime;

      var src = createNoiseSource(audioCtx, true, true);
      var bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      var startFreq = 1850 + Math.random() * 350;
      var peakFreq = 2650 + Math.random() * 500;
      bp.frequency.setValueAtTime(startFreq, now);
      bp.frequency.linearRampToValueAtTime(peakFreq, now + dur * 0.45);
      bp.frequency.linearRampToValueAtTime(1950 + Math.random() * 300, now + dur);
      bp.Q.setValueAtTime(1.5, now);

      // Gentle highpass to keep paper grain crisp and airy (no muddy rumble)
      var hp = audioCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1100, now);

      // Envelope gain
      var envGain = audioCtx.createGain();
      var attack = Math.min(0.032, dur * 0.18);
      var release = Math.min(0.065, dur * 0.25);
      envGain.gain.setValueAtTime(0.0001, now);
      envGain.gain.linearRampToValueAtTime(0.16, now + attack);
      envGain.gain.setValueAtTime(0.145, Math.max(now + attack, now + dur - release));
      envGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      // Subtle amplitude LFO wobble simulating textured paper tooth
      var lfoNode = audioCtx.createGain();
      lfoNode.gain.setValueAtTime(0.82, now);
      var lfo = audioCtx.createOscillator();
      var lfoDepth = audioCtx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(15 + Math.random() * 7, now);
      lfoDepth.gain.setValueAtTime(0.24, now);
      lfo.connect(lfoDepth);
      lfoDepth.connect(lfoNode.gain);

      src.connect(hp);
      hp.connect(bp);
      bp.connect(lfoNode);
      lfoNode.connect(envGain);
      envGain.connect(masterGain);

      src.start(now, Math.random() * 0.6, dur + 0.04);
      lfo.start(now);
      lfo.stop(now + dur + 0.04);
    } catch (_) {}
  }

  /**
   * Magical storybook page-whoosh + gentle winter celesta pentatonic arpeggio
   */
  function playBloomWhoosh() {
    var audioCtx = getReadyContext();
    if (!audioCtx || !pinkNoiseBuffer) return;

    try {
      var now = audioCtx.currentTime;

      // 1. Soft lowpass noise sweep (storybook page / snow gust whoosh)
      var nSrc = createNoiseSource(audioCtx, true, true);
      var lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.setValueAtTime(1.6, now);
      lp.frequency.setValueAtTime(260, now);
      lp.frequency.exponentialRampToValueAtTime(2150, now + 0.36);
      lp.frequency.exponentialRampToValueAtTime(340, now + 0.92);

      var wGain = audioCtx.createGain();
      wGain.gain.setValueAtTime(0.0001, now);
      wGain.gain.linearRampToValueAtTime(0.16, now + 0.28);
      wGain.gain.exponentialRampToValueAtTime(0.06, now + 0.64);
      wGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);

      nSrc.connect(lp);
      lp.connect(wGain);
      wGain.connect(masterGain);
      nSrc.start(now, Math.random() * 0.4, 1.05);

      // 2. Pentatonic winter celesta chime arpeggio: C6, D6, E6, G6, B6 (+ soft shimmer C7)
      var notes = [1046.50, 1174.66, 1318.51, 1567.98, 1975.53, 2093.00];
      var gains = [0.075, 0.072, 0.076, 0.082, 0.072, 0.045];
      var durs  = [0.58, 0.56, 0.60, 0.68, 0.78, 0.85];
      for (var i = 0; i < notes.length; i++) {
        playCelestaNote(audioCtx, notes[i], now + 0.06 + i * 0.078, durs[i], gains[i]);
      }
    } catch (_) {}
  }

  /**
   * 3-4 playful quick hollow cardboard/wood gift-box rattle taps
   */
  function playBoxShake() {
    var audioCtx = getReadyContext();
    if (!audioCtx || !whiteNoiseBuffer) return;

    try {
      var now = audioCtx.currentTime;
      var taps = [
        { offset: 0.00, pitch: 285, drop: 138, gain: 0.20 },
        { offset: 0.11, pitch: 335, drop: 162, gain: 0.18 },
        { offset: 0.22, pitch: 270, drop: 130, gain: 0.22 },
        { offset: 0.34, pitch: 350, drop: 170, gain: 0.16 }
      ];

      for (var i = 0; i < taps.length; i++) {
        var tap = taps[i];
        var t = now + tap.offset + (Math.random() * 0.012);

        // Hollow cardboard/wood resonant thump
        var osc = audioCtx.createOscillator();
        var oGain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(tap.pitch, t);
        osc.frequency.exponentialRampToValueAtTime(tap.drop, t + 0.046);

        oGain.gain.setValueAtTime(0.0001, t);
        oGain.gain.linearRampToValueAtTime(tap.gain, t + 0.004);
        oGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.056);

        osc.connect(oGain);
        oGain.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.062);

        // Box rattle noise knock
        var nSrc = createNoiseSource(audioCtx, false, false);
        var bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(760 + i * 70 + Math.random() * 90, t);
        bp.Q.setValueAtTime(4.2, t);

        var nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.0001, t);
        nGain.gain.linearRampToValueAtTime(tap.gain * 0.85, t + 0.003);
        nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);

        nSrc.connect(bp);
        bp.connect(nGain);
        nGain.connect(masterGain);
        nSrc.start(t, Math.random() * 0.9, 0.05);
      }
    } catch (_) {}
  }

  /**
   * Crisp ribbon-untie swish + lid pop + warm sparkling reveal chord
   */
  function playBoxOpen() {
    var audioCtx = getReadyContext();
    if (!audioCtx || !whiteNoiseBuffer) return;

    try {
      var now = audioCtx.currentTime;

      // 1. Silk ribbon-untie swish
      var rSrc = createNoiseSource(audioCtx, true, false);
      var rBp = audioCtx.createBiquadFilter();
      rBp.type = 'bandpass';
      rBp.Q.setValueAtTime(1.8, now);
      rBp.frequency.setValueAtTime(1600, now);
      rBp.frequency.exponentialRampToValueAtTime(4200, now + 0.16);

      var rGain = audioCtx.createGain();
      rGain.gain.setValueAtTime(0.0001, now);
      rGain.gain.linearRampToValueAtTime(0.15, now + 0.04);
      rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

      rSrc.connect(rBp);
      rBp.connect(rGain);
      rGain.connect(masterGain);
      rSrc.start(now, Math.random() * 0.5, 0.22);

      // 2. Soft hollow box-lid pop
      var pOsc = audioCtx.createOscillator();
      var pGain = audioCtx.createGain();
      pOsc.type = 'sine';
      pOsc.frequency.setValueAtTime(210, now + 0.06);
      pOsc.frequency.exponentialRampToValueAtTime(460, now + 0.11);
      pGain.gain.setValueAtTime(0.0001, now + 0.06);
      pGain.gain.linearRampToValueAtTime(0.14, now + 0.068);
      pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.135);
      pOsc.connect(pGain);
      pGain.connect(masterGain);
      pOsc.start(now + 0.06);
      pOsc.stop(now + 0.145);

      // 3. Warm sparkling reveal chord (Cmaj9 celesta roll)
      var chord = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
      for (var i = 0; i < chord.length; i++) {
        playCelestaNote(audioCtx, chord[i], now + 0.10 + i * 0.036, 0.85 - i * 0.04, 0.075);
      }
    } catch (_) {}
  }

  /**
   * Gentle tactile paper-tap click for buttons
   */
  function playSoftClick() {
    var audioCtx = getReadyContext();
    if (!audioCtx || !whiteNoiseBuffer) return;

    try {
      var now = audioCtx.currentTime;

      var osc = audioCtx.createOscillator();
      var oGain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(195, now + 0.022);

      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.linearRampToValueAtTime(0.11, now + 0.002);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

      osc.connect(oGain);
      oGain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.03);

      var nSrc = createNoiseSource(audioCtx, true, false);
      var bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1550, now);
      bp.Q.setValueAtTime(1.8, now);

      var nGain = audioCtx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.065, now + 0.002);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

      nSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(masterGain);
      nSrc.start(now, Math.random() * 0.8, 0.025);
    } catch (_) {}
  }

  function setMuted(nextMuted) {
    muted = !!nextMuted;
    saveMutePreference(muted);
    if (ctx && masterGain) {
      try {
        masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.88, ctx.currentTime, 0.015);
      } catch (_) {
        try {
          masterGain.gain.value = muted ? 0.0001 : 0.88;
        } catch (__) {}
      }
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    var next = !muted;
    setMuted(next);
    if (!next) {
      unlock();
      playSoftClick();
    }
    return muted;
  }

  global.StoryAudio = {
    unlock: unlock,
    playTypeTick: playTypeTick,
    playPencilScratch: playPencilScratch,
    playBloomWhoosh: playBloomWhoosh,
    playBoxShake: playBoxShake,
    playBoxOpen: playBoxOpen,
    playSoftClick: playSoftClick,
    setMuted: setMuted,
    isMuted: isMuted,
    toggleMute: toggleMute
  };
})(window);
