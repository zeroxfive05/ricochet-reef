// Original synthesized sounds: every effect is a small WebAudio patch, no
// audio files. The bounce ping climbs a semitone per bounce, so a banked shot
// sounds like it is worth more — because it is.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 0.25);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), ac.currentTime + dur);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish: a failed beep never breaks the game.
    }
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac || !noiseBuffer) return;
    try {
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
      src.stop(ac.currentTime + dur + 0.02);
    } catch {
      // See above.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(660, 0.07, 'square', 0.08, 440);
    },
    bounce(count) {
      // One semitone up per bounce: 440 * 2^(count/12).
      tone(440 * Math.pow(2, count / 12), 0.09, 'sine', 0.12);
    },
    kill(bounces) {
      noise(0.18, 0.22, 2400);
      tone(220 + bounces * 60, 0.16, 'triangle', 0.16, 90);
    },
    spark() {
      tone(180, 0.05, 'sawtooth', 0.07, 120);
    },
    hit() {
      noise(0.3, 0.3, 900);
      tone(160, 0.35, 'sawtooth', 0.2, 55);
    },
    powerup() {
      tone(523, 0.09, 'sine', 0.14);
      setTimeout(() => tone(659, 0.09, 'sine', 0.14), 70);
      setTimeout(() => tone(784, 0.14, 'sine', 0.14), 140);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.14), i * 80));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.16), i * 160));
    },
  };
}
