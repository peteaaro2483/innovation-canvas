(function (root) {
  "use strict";

  const BS = (root.BandStudio = root.BandStudio || {});

  function computeRMS(buffer) {
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) {
      const v = buffer[i];
      sum += v * v;
    }
    return Math.sqrt(sum / buffer.length);
  }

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
    const rms = computeRMS(buffer);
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
      const rms = computeRMS(self.buffer);
      const pitch = detectPitchYIN(self.buffer, self.audioContext.sampleRate, {
        minFreq: opts.minFreq || 45,
        maxFreq: opts.maxFreq || 1200,
        rmsThreshold: opts.rmsThreshold || 0.012
      });
      onPitch(pitch, rms);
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

  // --- Repeated-Note Articulation Gate (prevents held notes from skipping repeats) ---
  function RepeatedNoteGate(options) {
    const o = options || {};
    this.silenceThreshold = o.silenceThreshold != null ? o.silenceThreshold : 0.012;
    this.dipRatio = o.dipRatio != null ? o.dipRatio : 0.62;
    this.reboundRatio = o.reboundRatio != null ? o.reboundRatio : 1.32;
    this.spikeRatio = o.spikeRatio != null ? o.spikeRatio : 1.48;
    this.minGapMs = o.minGapMs != null ? o.minGapMs : 220;
    this.dipFramesRequired = o.dipFramesRequired != null ? o.dipFramesRequired : 2;
    this.settleMs = o.settleMs != null ? o.settleMs : 120;
    this.reset();
  }

  RepeatedNoteGate.prototype.reset = function () {
    this.mode = "ready";
    this.refRms = 0.03;
    this.troughRms = 0;
    this.prevRms = 0;
    this.silentFrames = 0;
    this.enteredAtMs = 0;
  };

  RepeatedNoteGate.prototype.onNoteAdvanced = function (info) {
    const cfg = info || {};
    const now = cfg.nowMs != null ? cfg.nowMs : 0;
    const lastRms = cfg.lastRms != null ? cfg.lastRms : 0.03;
    this.enteredAtMs = now;
    this.silentFrames = 0;
    this.prevRms = lastRms;

    if (cfg.samePitch) {
      this.mode = "need_dip";
      this.refRms = Math.max(lastRms, 0.025);
      this.troughRms = this.refRms;
    } else {
      this.mode = "settling";
    }
  };

  RepeatedNoteGate.prototype.update = function (frame) {
    const pitch = frame.pitch;
    const rms = frame.rms != null ? frame.rms : 0;
    const isTargetPitch = !!frame.isTargetPitch;
    const now = frame.nowMs != null ? frame.nowMs : 0;
    const elapsed = now - this.enteredAtMs;

    if (this.mode === "ready") {
      this.prevRms = rms;
      return { canScore: true, status: "ready" };
    }

    if (this.mode === "settling") {
      this.prevRms = rms;
      if (elapsed >= this.settleMs) {
        this.mode = "ready";
        return { canScore: true, status: "ready" };
      }
      return { canScore: false, status: "settling" };
    }

    if (this.mode === "need_dip") {
      const isSilent = rms < this.silenceThreshold || pitch === -1;
      if (isSilent) {
        this.silentFrames++;
        if (this.silentFrames >= this.dipFramesRequired && elapsed >= 80) {
          this.mode = "armed";
          this.troughRms = rms;
        }
      } else {
        this.silentFrames = 0;
        if (elapsed >= 80 && rms < this.refRms * this.dipRatio) {
          // Clear tonguing / breath / decay dip detected
          this.mode = "armed";
          this.troughRms = rms;
        } else if (
          elapsed >= this.minGapMs &&
          this.prevRms > 0.008 &&
          rms > this.prevRms * this.spikeRatio &&
          rms >= Math.max(0.02, this.refRms * 0.78) &&
          isTargetPitch
        ) {
          // Sharp percussive onset spike (e.g. piano re-strike or accented legato tongue)
          this.mode = "ready";
        } else if (rms > this.refRms) {
          this.refRms = this.refRms * 0.8 + rms * 0.2;
        }
      }
      this.prevRms = rms;
      return {
        canScore: this.mode === "ready",
        status: this.mode === "ready" ? "ready" : (this.mode === "armed" ? "armed" : "need_reattack")
      };
    }

    // mode === "armed": waiting for the musician's new attack on the target pitch
    if (rms < this.troughRms) {
      this.troughRms = rms;
    }
    const reboundFloor = Math.max(this.silenceThreshold * 1.35, this.troughRms * this.reboundRatio);
    if (elapsed >= this.minGapMs && isTargetPitch && rms >= reboundFloor) {
      this.mode = "ready";
      this.prevRms = rms;
      return { canScore: true, status: "ready" };
    }

    this.prevRms = rms;
    return { canScore: false, status: "armed" };
  };

  BS.AudioEngine = {
    computeRMS: computeRMS,
    detectPitchYIN: detectPitchYIN,
    getCentsOff: getCentsOff,
    playNote: playNote,
    playClick: playClick,
    MicController: MicController,
    SongPlayer: SongPlayer,
    RepeatedNoteGate: RepeatedNoteGate
  };
})(typeof window !== "undefined" ? window : globalThis);
