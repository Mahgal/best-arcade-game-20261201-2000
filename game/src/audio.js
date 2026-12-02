// Small original sound effects, synthesised live with WebAudio:
// short blips for shots, pops for kills, a low thud for a lost life.
// No audio files, nothing loaded. Sound starts on the first input,
// as browsers require, and M mutes it.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freqFrom, freqTo, seconds, type, gainPeak) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), now + seconds);
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(880, 420, 0.07, 'square', 0.05);
    },
    kill(combo) {
      tone(520 + combo * 60, 140, 0.12, 'triangle', 0.12);
    },
    graze() {
      tone(1250, 1700, 0.06, 'sine', 0.07);
    },
    pickup() {
      tone(660, 990, 0.1, 'sine', 0.1);
    },
    hurt() {
      tone(220, 55, 0.3, 'sawtooth', 0.16);
    },
    waveClear() {
      tone(523, 784, 0.16, 'triangle', 0.12);
      setTimeout(() => tone(784, 1046, 0.18, 'triangle', 0.12), 90);
    },
    gameOver() {
      tone(392, 98, 0.7, 'triangle', 0.16);
    },
  };
}
