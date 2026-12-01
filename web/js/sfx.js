/* ASSET BOOK · tiny WebAudio SFX bank
   Every effect names a "sfx" type in meta.json; the site synthesises it.
   Nothing is loaded from disk, so the library stays dependency-free. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;
  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var muted = false;

  function ensure() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.3;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function noise() {
    if (!ctx) return null;
    if (!noiseBuf) {
      var len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    return src;
  }

  function burst(dur, type, f0, f1, gain, attack) {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var src = noise();
    if (!src) return;
    var filter = ctx.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.setValueAtTime(f0, t);
    filter.Q.value = 1.1;
    if (f1) filter.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + (attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  function tone(freq, dur, type, gain, f1, delay) {
    if (!ensure()) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  var bank = {
    slash: function () {
      burst(0.22, 'bandpass', 2600, 700, 0.22);
      tone(520, 0.16, 'triangle', 0.08, 190);
    },
    impact: function () {
      tone(140, 0.22, 'sine', 0.32, 45);
      burst(0.12, 'lowpass', 1200, 260, 0.26);
      tone(60, 0.3, 'sine', 0.18, 40);
    },
    weapon: function () {
      tone(1650, 0.18, 'square', 0.06, 1500);
      tone(2210, 0.14, 'triangle', 0.05, 2000);
      burst(0.14, 'highpass', 3200, 1800, 0.18);
    },
    fire: function () {
      burst(0.42, 'lowpass', 1600, 240, 0.26, 0.01);
      tone(70, 0.4, 'sine', 0.16, 42);
    },
    ice: function () {
      tone(2400, 0.14, 'triangle', 0.08, 1800);
      tone(3200, 0.1, 'sine', 0.05, 2600, 0.02);
      burst(0.26, 'highpass', 3800, 1400, 0.14);
    },
    thunder: function () {
      burst(0.09, 'highpass', 2600, 900, 0.3, 0.002);
      tone(58, 0.55, 'sine', 0.24, 34, 0.03);
      burst(0.5, 'lowpass', 900, 160, 0.12, 0.02);
    },
    holy: function () {
      [523, 659, 784].forEach(function (f, i) {
        tone(f, 0.42, 'sine', 0.09, f * 1.01, i * 0.05);
        tone(f * 2, 0.3, 'triangle', 0.02, f * 2, i * 0.05);
      });
    },
    dark: function () {
      tone(110, 0.5, 'sawtooth', 0.10, 66);
      tone(82, 0.6, 'sine', 0.12, 48);
      burst(0.45, 'lowpass', 500, 180, 0.10);
    },
    nature: function () {
      burst(0.3, 'bandpass', 700, 1400, 0.12);
      tone(660, 0.18, 'sine', 0.05, 990, 0.04);
    },
    utility: function () {
      tone(880, 0.12, 'triangle', 0.10, 1320);
      tone(1320, 0.18, 'sine', 0.06, 1760, 0.05);
    },
    ambient: function () {
      burst(0.9, 'lowpass', 700, 320, 0.08, 0.2);
    }
  };

  function play(type) {
    if (muted) return;
    var fn = bank[type] || bank.impact;
    try { fn(); } catch (err) { /* audio can fail on some browsers */ }
  }

  global.EffectLabSFX = {
    play: play,
    unlock: function () { ensure(); },
    setMuted: function (v) { muted = !!v; },
    isMuted: function () { return muted; },
    types: Object.keys(bank)
  };
})(typeof window !== 'undefined' ? window : this);
