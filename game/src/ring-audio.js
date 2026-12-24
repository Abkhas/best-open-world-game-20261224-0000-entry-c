/* RINGWARDEN — ring-audio.js
   Original procedural WebAudio: festival bell, crank ratchet, tram bell,
   lantern chime, toll bell. No samples, no network; starts on first input. */
'use strict';
RW.Audio = (function makeRingAudio() {
  let ctx = null, master = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    return true;
  }
  function tone(freq, dur, type, gain, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noiseBurst(dur, gain, filterFreq) {
    if (!ensure()) return;
    const t = ctx.currentTime, len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = filterFreq || 900;
    const g = ctx.createGain(); g.gain.value = gain || 0.15;
    src.connect(filt); filt.connect(g); g.connect(master); src.start(t);
  }
  return {
    unlock: ensure,
    bell: function festivalBell(big) { /* inharmonic partials, like a cast bell */
      tone(big ? 196 : 262, 2.6, 'sine', 0.34); tone(big ? 294 : 392, 1.9, 'sine', 0.16);
      tone(big ? 490 : 654, 1.1, 'sine', 0.08); noiseBurst(0.08, 0.05, 2400);
    },
    tollBell: function tollBell() { tone(156, 1.6, 'triangle', 0.3); tone(233, 1.0, 'sine', 0.12); },
    tramBell: function tramBell() { tone(1175, 0.35, 'sine', 0.16); setTimeout(function () { tone(1175, 0.4, 'sine', 0.14); }, 160); },
    ratchet: function crankRatchet() { noiseBurst(0.05, 0.12, 1600); },
    rumble: function ringRumble() { noiseBurst(1.4, 0.2, 140); tone(49, 1.4, 'sine', 0.22, 38); },
    chime: function lanternChime() { tone(880, 0.5, 'sine', 0.14); setTimeout(function () { tone(1318, 0.7, 'sine', 0.12); }, 130); },
    coin: function coalCoin() { tone(1568, 0.18, 'square', 0.05); },
    step: function footStep() { noiseBurst(0.06, 0.035, 500); },
    splash: function canalSplash() { noiseBurst(0.3, 0.08, 700); },
  };
})();
