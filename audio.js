/**
 * Lightweight Web Audio API sound effects + "Happy Birthday" music box.
 * Zero external audio files needed — works completely offline.
 */
window.BirthdayAudio = (function () {
  let ctx = null;
  let soundEnabled = true;
  let musicPlaying = false;
  let musicTimer = null;
  let noteIndex = 0;

  // Classic "Happy Birthday" melody (frequency Hz, duration in beats)
  const melody = [
    [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [349.23, 1], [329.63, 2],
    [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [392.00, 1], [349.23, 2],
    [261.63, 0.75], [261.63, 0.25], [523.25, 1], [440.00, 1], [349.23, 1], [329.63, 1], [293.66, 2],
    [466.16, 0.75], [466.16, 0.25], [440.00, 1], [349.23, 1], [392.00, 1], [349.23, 2.5]
  ];

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function isEnabled() {
    return soundEnabled;
  }

  function setEnabled(val) {
    soundEnabled = Boolean(val);
    if (!soundEnabled && musicPlaying) {
      stopMusic();
    }
  }

  function playBowRelease() {
    if (!soundEnabled) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.14);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  function playPop(isGolden = false) {
    if (!soundEnabled) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // Short filtered noise burst for a realistic rubber balloon pop
    const bufferSize = Math.floor(ac.sampleRate * 0.09);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
    }

    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(isGolden ? 1400 : 1000, now);
    filter.Q.value = 1.4;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    noise.start(now);

    // Sweet sparkle chime right after pop
    const chime = ac.createOscillator();
    const chimeGain = ac.createGain();
    chime.type = "sine";
    const baseFreq = isGolden ? 1046.5 : 660 + Math.random() * 280;
    chime.frequency.setValueAtTime(baseFreq, now + 0.015);
    chime.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.18);

    chimeGain.gain.setValueAtTime(0.001, now);
    chimeGain.gain.linearRampToValueAtTime(0.11, now + 0.025);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    chime.connect(chimeGain);
    chimeGain.connect(ac.destination);
    chime.start(now + 0.015);
    chime.stop(now + 0.3);
  }

  function playBlow() {
    if (!soundEnabled) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const bufferSize = Math.floor(ac.sampleRate * 0.26);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.25);

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    noise.start(now);
  }

  function playFlip() {
    if (!soundEnabled) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);

    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playFanfare() {
    if (!soundEnabled) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];

    chord.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  function playMusicBoxNote(freq, durationSec) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // Warm music-box tone: sine fundamental + soft octave overtone
    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ac.createGain();
    overtoneGain.gain.value = 0.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(durationSec * 1.4, 0.55));

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ac.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec * 1.5 + 0.2);
    osc2.stop(now + durationSec * 1.5 + 0.2);
  }

  function scheduleNextNote() {
    if (!musicPlaying) return;
    const [freq, beats] = melody[noteIndex];
    const beatMs = 460;
    const durMs = beats * beatMs;
    playMusicBoxNote(freq, durMs / 1000);
    noteIndex = (noteIndex + 1) % melody.length;
    musicTimer = window.setTimeout(scheduleNextNote, durMs);
  }

  function startMusic() {
    if (musicPlaying) return;
    soundEnabled = true;
    ensureContext();
    musicPlaying = true;
    noteIndex = 0;
    scheduleNextNote();
  }

  function stopMusic() {
    musicPlaying = false;
    if (musicTimer) {
      window.clearTimeout(musicTimer);
      musicTimer = null;
    }
  }

  function toggleMusic() {
    if (musicPlaying) {
      stopMusic();
      return false;
    }
    startMusic();
    return true;
  }

  return {
    isEnabled,
    setEnabled,
    playBowRelease,
    playPop,
    playBlow,
    playFlip,
    playFanfare,
    toggleMusic,
    stopMusic
  };
})();
