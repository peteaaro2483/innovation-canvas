(function (root) {
  "use strict";

  const BS = (root.BandStudio = root.BandStudio || {});

  /**
   * YIN Pitch Detection (Cumulative Mean Normalized Difference Function)
   * Works reliably from Tuba Bb1 (58.27 Hz) with 8192 buffer up to Flute Bb5 (932.33 Hz).
   */
  function detectPitchYIN(buffer, sampleRate, options) {
    const opts = options || {};
    const rmsThreshold = opts.rmsThreshold != null ? opts.rmsThreshold : 0.012;
    const yinThreshold = opts.yinThreshold != null ? opts.yinThreshold : 0.15;
    const minFreq = opts.minFreq != null ? opts.minFreq : 45;
    const maxFreq = opts.maxFreq != null ? opts.maxFreq : 1200;

    const size = buffer.length;
    let rms = 0;
    for (let i = 0; i < size; i++) {
      const v = buffer[i];
      rms += v * v;
    }
    rms = Math.sqrt(rms / size);
    if (rms < rmsThreshold) return -1;

    const half = Math.floor(size / 2);
    const tauMin = Math.max(2, Math.floor(sampleRate / maxFreq));
    const tauMax = Math.min(half - 2, Math.ceil(sampleRate / minFreq));
    if (tauMax <= tauMin) return -1;

    const diff = new Float32Array(tauMax + 2);
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let sum = 0;
      for (let i = 0; i < half; i++) {
        const delta = buffer[i] - buffer[i + tau];
        sum += delta * delta;
      }
      diff[tau] = sum;
    }

    const cmndf = new Float32Array(tauMax + 2);
    cmndf[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      runningSum += diff[tau];
      cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
    }

    let tauEstimate = -1;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (cmndf[tau] < yinThreshold) {
        while (tau + 1 <= tauMax && cmndf[tau + 1] < cmndf[tau]) {
          tau++;
        }
        tauEstimate = tau;
        break;
      }
    }

    // Fallback to global minimum if clear pitch exists slightly above strict threshold
    if (tauEstimate === -1) {
      let minVal = 1;
      let minIdx = -1;
      for (let tau = tauMin; tau <= tauMax; tau++) {
        if (cmndf[tau] < minVal) {
          minVal = cmndf[tau];
          minIdx = tau;
        }
      }
      if (minVal < 0.26) {
        tauEstimate = minIdx;
      } else {
        return -1;
      }
    }

    // Parabolic interpolation around tauEstimate
    let betterTau = tauEstimate;
    if (tauEstimate > 1 && tauEstimate < tauMax) {
      const s0 = cmndf[tauEstimate - 1];
      const s1 = cmndf[tauEstimate];
      const s2 = cmndf[tauEstimate + 1];
      const denom = 2 * s1 - s2 - s0;
      if (Math.abs(denom) > 1e-9) {
        betterTau = tauEstimate + (s2 - s0) / (2 * denom);
      }
    }

    const freq = sampleRate / betterTau;
    if (!isFinite(freq) || freq < minFreq || freq > maxFreq) return -1;
    return freq;
  }

  /**
   * Computes cents deviation from targetHz.
   * When allowOctave is true, also accepts strong 2nd harmonic (octave above) within tolerance.
   */
  function getCentsOff(detectedHz, targetHz, allowOctave) {
    if (!detectedHz || detectedHz <= 0 || !targetHz || targetHz <= 0) return null;
    const directCents = 1200 * Math.log2(detectedHz / targetHz);
    if (allowOctave && Math.abs(directCents) > 600) {
      const octUpCents = 1200 * Math.log2(detectedHz / (targetHz * 2));
      if (Math.abs(octUpCents) <= 50) return octUpCents;
    }
    return directCents;
  }

  // --- Shared Web Audio Synth Context ---
  let synthCtx = null;
  function getSynthContext() {
    if (!synthCtx) {
      const Ctx = root.AudioContext || root.webkitAudioContext;
      if (!Ctx) return null;
      synthCtx = new Ctx();
    }
    if (synthCtx.state === "suspended") {
      synthCtx.resume();
    }
    return synthCtx;
  }

  function playNote(freq, durationSec) {
    const ctx = getSynthContext();
    if (!ctx || !freq) return;
    const dur = durationSec || 0.9;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const g2 = ctx.createGain();

    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(2400, Math.max(700, freq * 4)), now);

    g2.gain.setValueAtTime(0.16, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.04);
    gain.gain.setValueAtTime(0.21, now + Math.max(0.08, dur - 0.14));
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  function playClick(accent) {
    const ctx = getSynthContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(accent ? 1200 : 880, now);
    gain.gain.setValueAtTime(accent ? 0.16 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  // --- Microphone Controller ---
  function MicController() {
    this.audioContext = null;
    this.analyser = null;
    this.stream = null;
    this.buffer = null;
    this.rafId = null;
    this.isListening = false;
  }

  MicController.prototype.start = async function (options, onPitch) {
    if (this.isListening) return;
    const opts = options || {};
    const fftSize = opts.fftSize || 2048;

    const Ctx = root.AudioContext || root.webkitAudioContext;
    this.audioContext = new Ctx();
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = fftSize;
    this.buffer = new Float32Array(fftSize);

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    });

    const source = this.audioContext.createMediaStreamSource(this.stream);
    source.connect(this.analyser);
    this.isListening = true;

    const self = this;
    const loop = function () {
      if (!self.isListening) return;
      self.analyser.getFloatTimeDomainData(self.buffer);
      const pitch = detectPitchYIN(self.buffer, self.audioContext.sampleRate, {
        minFreq: opts.minFreq || 45,
        maxFreq: opts.maxFreq || 1200,
        rmsThreshold: opts.rmsThreshold || 0.012
      });
      onPitch(pitch);
      self.rafId = root.requestAnimationFrame(loop);
    };
    this.rafId = root.requestAnimationFrame(loop);
  };

  MicController.prototype.stop = function () {
    this.isListening = false;
    if (this.rafId) {
      root.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(function (t) { t.stop(); });
      this.stream = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(function () {});
      this.audioContext = null;
    }
    this.analyser = null;
  };

  // --- Song Preview Player ---
  function SongPlayer() {
    this.timers = [];
    this.isPlaying = false;
  }

  SongPlayer.prototype.start = function (items, bpm, useMetronome, onStep, onDone) {
    this.stop();
    this.isPlaying = true;
    const beatMs = (60 / bpm) * 1000;
    const durBeats = { q: 1, h: 2, w: 4 };
    let cursorMs = 0;
    const self = this;

    // Optional 4-beat count-in if metronome is on
    if (useMetronome) {
      for (let b = 0; b < 4; b++) {
        const accent = b === 0;
        const tid = setTimeout(function () {
          if (self.isPlaying) playClick(accent);
        }, b * beatMs);
        this.timers.push(tid);
      }
      cursorMs = 4 * beatMs;
    }

    items.forEach(function (item, idx) {
      if (item.isBar) return;
      const beats = durBeats[item.duration] || 1;
      const noteMs = beats * beatMs;
      const startAt = cursorMs;

      const tid = setTimeout(function () {
        if (!self.isPlaying) return;
        if (onStep) onStep(idx, item);
        playNote(item.frequency, (noteMs / 1000) * 0.88);
        if (useMetronome) {
          for (let b = 0; b < beats; b++) {
            const cTid = setTimeout(function () {
              if (self.isPlaying) playClick(false);
            }, b * beatMs);
            self.timers.push(cTid);
          }
        }
      }, startAt);
      self.timers.push(tid);

      cursorMs += noteMs;
    });

    const endTid = setTimeout(function () {
      self.isPlaying = false;
      if (onDone) onDone();
    }, cursorMs + 120);
    this.timers.push(endTid);
  };

  SongPlayer.prototype.stop = function () {
    this.isPlaying = false;
    this.timers.forEach(function (id) { clearTimeout(id); });
    this.timers = [];
  };

  BS.AudioEngine = {
    detectPitchYIN: detectPitchYIN,
    getCentsOff: getCentsOff,
    playNote: playNote,
    playClick: playClick,
    MicController: MicController,
    SongPlayer: SongPlayer
  };
})(typeof window !== "undefined" ? window : globalThis);
