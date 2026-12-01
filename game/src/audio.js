// Emberlight — every sound is synthesized with WebAudio: no audio files,
// no network, just oscillators and filtered noise. The synth stays silent
// until the player first interacts (browsers demand a gesture), and a
// missing or muted AudioContext never breaks the game.
export function createSound() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!context || muted) return;
    try {
      const osc = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // A sound that cannot play is skipped, never fatal.
    }
  }

  function noise(dur, vol, filterFreq) {
    if (!context || muted) return;
    try {
      const length = Math.max(1, Math.floor(context.sampleRate * dur));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = context.createGain();
      gain.gain.value = vol;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
    } catch {
      // Skipped, never fatal.
    }
  }

  // A slow two-note lantern motif that drifts under the play, so the game
  // has music without a single audio file.
  const MOTIF = [392, 523.25, 659.25, 523.25, 440, 587.33];
  let motifIndex = 0;
  function startMusic() {
    if (musicTimer !== null || !ensure()) return;
    musicTimer = window.setInterval(() => {
      if (muted || !context) return;
      tone(MOTIF[motifIndex % MOTIF.length], 0.9, 'sine', 0.05);
      tone(MOTIF[(motifIndex + 2) % MOTIF.length], 0.9, 'triangle', 0.03);
      motifIndex += 1;
    }, 620);
  }

  return {
    // Call on the first gesture; unlocks audio and starts the motif.
    unlock() {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume().catch(() => {});
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    flash() {
      noise(0.12, 0.25, 2400);
      tone(880, 0.14, 'square', 0.08, 220);
    },
    dissolve(count) {
      tone(520 + count * 40, 0.12, 'sine', 0.14, 940);
      if (count >= 3) tone(1040, 0.2, 'sine', 0.1, 1560);
    },
    firefly() {
      tone(1320, 0.1, 'sine', 0.12);
      window.setTimeout(() => tone(1760, 0.16, 'sine', 0.1), 70);
    },
    crack() {
      noise(0.08, 0.2, 900);
      tone(180, 0.1, 'sawtooth', 0.1, 90);
    },
    breach() {
      tone(140, 0.5, 'sine', 0.28, 55);
      noise(0.3, 0.2, 320);
    },
    waveClear() {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        window.setTimeout(() => tone(freq, 0.18, 'triangle', 0.12), i * 90);
      });
    },
    gameOver() {
      [392, 329.63, 261.63, 196].forEach((freq, i) => {
        window.setTimeout(() => tone(freq, 0.35, 'triangle', 0.14), i * 160);
      });
    },
  };
}
