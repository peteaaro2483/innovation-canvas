(function (root) {
  "use strict";

  const BS = (root.BandStudio = root.BandStudio || {});

  function getInitialInstrument() {
    try {
      const params = new URLSearchParams(root.location.search);
      const q = params.get("instrument");
      if (q && BS.INSTRUMENTS[q]) return q;
    } catch (e) {}
    return "trumpet";
  }

  function initSongApp() {
    if (document.body.dataset.page !== "songs") return;

    let currentInstKey = getInitialInstrument();
    let currentSongKey = BS.SONG_ORDER[0];
    let labelMode = "name"; // 'name' | 'degree' | 'off'
    let hideFingering = false;
    let useMetronome = false;
    let bpm = BS.SONGS[currentSongKey].bpm;
    let songItems = [];
    let activeIdx = 0;
    let holdProgress = 0;
    let smoothedFreq = null;
    let activeNoteRms = 0;

    const mic = new BS.AudioEngine.MicController();
    const player = new BS.AudioEngine.SongPlayer();
    const gate = new BS.AudioEngine.RepeatedNoteGate();

    BS.Nav.init({ activePage: "songs", currentInstrumentKey: currentInstKey });

    const mount = document.getElementById("studioApp");

    // Build <select> options
    let instOptions = "";
    BS.INSTRUMENT_ORDER.forEach(function (k) {
      const inst = BS.INSTRUMENTS[k];
      instOptions += '<option value="' + k + '"' + (k === currentInstKey ? " selected" : "") + ">" + inst.name + " (" + inst.keyLabel + ")</option>";
    });

    let songOptions = "";
    BS.SONG_ORDER.forEach(function (k) {
      const s = BS.SONGS[k];
      songOptions += '<option value="' + k + '">' + s.title + "</option>";
    });

    mount.innerHTML =
      '<div class="control-ribbon">' +
        '<div class="ribbon-group">' +
          '<div class="inst-heading"><h1>Song Studio</h1></div>' +
          '<div class="ribbon-sep"></div>' +
          '<select id="songInstSelect" class="studio-select" aria-label="Select Instrument">' + instOptions + "</select>" +
          '<select id="songSelect" class="studio-select" aria-label="Select Song">' + songOptions + "</select>" +
        "</div>" +
        '<div class="ribbon-group">' +
          '<div class="seg-group" role="group" aria-label="Note Labels">' +
            '<button type="button" class="seg-btn active" id="sLblName">Names</button>' +
            '<button type="button" class="seg-btn" id="sLblDeg">1–8</button>' +
            '<button type="button" class="seg-btn" id="sLblOff">Off</button>' +
          "</div>" +
          '<div class="tempo-box" aria-label="Tempo">' +
            '<button type="button" class="tempo-step" id="bpmDown" title="Slower">−</button>' +
            '<span class="st-tabular" id="bpmVal">' + bpm + ' BPM</span>' +
            '<button type="button" class="tempo-step" id="bpmUp" title="Faster">+</button>' +
          "</div>" +
          '<button type="button" class="mini-btn" id="metroBtn" title="Toggle metronome count-in during preview">Metronome</button>' +
        "</div>" +
      "</div>" +

      '<div class="split-stage songs-split">' +
        // LEFT (~67%): SCROLLING SHEET MUSIC CARD
        '<section class="st-card">' +
          '<div class="card-topbar">' +
            '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
              '<span class="card-topbar-title" id="songTitleBar">Hot Cross Buns</span>' +
              '<span class="summary-pill st-tabular" id="songProgressPill">Note 1 / 17</span>' +
            "</div>" +
            '<div class="topbar-right">' +
              '<button type="button" class="mini-btn" id="previewMiniBtn">' +
                '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color:var(--st-brand)"><polygon points="5 3 19 12 5 21 5 3"/></svg>' +
                '<span id="previewMiniLbl">Preview</span>' +
              "</button>" +
              '<button type="button" class="mini-btn" id="restartMiniBtn">Restart</button>' +
            "</div>" +
          "</div>" +
          '<div class="song-sheet-wrap">' +
            '<div class="song-clef-rail" id="songClefRail"></div>' +
            '<div class="song-scroller" id="songScroller"><div class="song-strip" id="songStrip"></div></div>' +
          "</div>" +
        "</section>" +

        // RIGHT (~33%): SYNCED ACTIVE-NOTE FINGERING HELPER
        '<section class="st-card">' +
          '<div class="card-topbar">' +
            '<span class="card-topbar-title" id="songFingTitle">Fingering</span>' +
            '<div class="topbar-right">' +
              '<span class="summary-pill" id="songFingSummary">--</span>' +
              '<button type="button" class="mini-btn" id="toggleHelpBtn">Hide</button>' +
            "</div>" +
          "</div>" +
          '<div class="fingering-body">' +
            '<div class="fingering-content" id="songFingContent"></div>' +
            '<div class="peek-surface" id="songPeekSurface" role="button" tabindex="0" aria-label="Press and hold anywhere on this card to peek at fingering">' +
              '<div class="peek-icon">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>' +
              "</div>" +
              '<div class="peek-title">Fingerings Hidden</div>' +
              '<div class="peek-sub">Tap and hold anywhere on this panel to peek at the current note.</div>' +
              '<span class="peek-hint-pill">Tap &amp; Hold Anywhere to Peek</span>' +
            "</div>" +
          "</div>" +
        "</section>" +
      "</div>" +

      // ROW 4: UNIFIED STUDIO BOTTOM DOCK
      '<section class="studio-dock">' +
        '<div class="tuner-zone">' +
          '<div class="tuner-header">' +
            '<div class="tuner-status">' +
              '<span class="tuner-dot" id="tunerDot"></span>' +
              '<span class="tuner-status-text" id="tunerStatus">Select your instrument and click Start Microphone</span>' +
            "</div>" +
            '<span class="tuner-readout st-tabular" id="tunerReadout">-- Hz · -- ¢</span>' +
          "</div>" +
          '<div class="tuner-track-wrap">' +
            '<div class="tuner-track">' +
              '<div class="tuner-sweet-spot"></div>' +
              '<div class="tuner-center-tick"></div>' +
            "</div>" +
            '<div class="tuner-needle" id="tunerNeedle"></div>' +
          "</div>" +
          '<div class="tuner-footer">' +
            '<span class="tuner-end-lbl st-tabular">♭ -50¢</span>' +
            '<div class="hold-bar-wrap">' +
              '<div class="hold-track"><div class="hold-fill" id="holdFill"></div></div>' +
              '<span class="hold-pct st-tabular" id="holdPct">0%</span>' +
            "</div>" +
            '<span class="tuner-end-lbl st-tabular">+50¢ ♯</span>' +
          "</div>" +
        "</div>" +
        '<div class="dock-divider"></div>' +
        '<div class="dock-actions">' +
          '<button type="button" class="btn-primary" id="songMicBtn">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>' +
            '<span id="songMicLabel">Start Microphone</span>' +
          "</button>" +
          '<button type="button" class="btn-secondary" id="songHearBtn">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>' +
            "Hear Note" +
          "</button>" +
        "</div>" +
      "</section>";

    const stripEl = document.getElementById("songStrip");
    const clefRailEl = document.getElementById("songClefRail");
    const fingContent = document.getElementById("songFingContent");
    const fingSummary = document.getElementById("songFingSummary");
    const peekSurface = document.getElementById("songPeekSurface");
    const tunerDot = document.getElementById("tunerDot");
    const tunerStatus = document.getElementById("tunerStatus");
    const tunerReadout = document.getElementById("tunerReadout");
    const tunerNeedle = document.getElementById("tunerNeedle");
    const holdFill = document.getElementById("holdFill");
    const holdPct = document.getElementById("holdPct");

    function getInst() {
      return BS.getInstrument(currentInstKey);
    }

    function getSongScale(inst) {
      return inst.songScale || inst.scale;
    }

    function buildSongItems() {
      const inst = getInst();
      const scale = getSongScale(inst);
      const song = BS.SONGS[currentSongKey];
      songItems = song.sequence.map(function (step) {
        if (step.isBar) return { isBar: true };
        const base = scale[step.degree - 1] || scale[0];
        return Object.assign({}, base, {
          lyric: step.lyric || "",
          duration: step.duration || "q"
        });
      });
    }

    function findFirstNoteIndex() {
      for (let i = 0; i < songItems.length; i++) {
        if (!songItems[i].isBar) return i;
      }
      return 0;
    }

    function countNotes() {
      let total = 0;
      let currentNum = 0;
      for (let i = 0; i < songItems.length; i++) {
        if (!songItems[i].isBar) {
          total++;
          if (i <= activeIdx) currentNum++;
        }
      }
      return { current: Math.min(currentNum, total), total: total };
    }

    function renderSheet() {
      const inst = getInst();
      const song = BS.SONGS[currentSongKey];
      document.getElementById("songTitleBar").textContent = song.title;
      document.getElementById("songFingTitle").textContent = inst.fingeringTitle;
      clefRailEl.innerHTML = BS.Notation.renderClefHeaderSvg(inst.clef, inst.keyLabel + " · 4/4");

      stripEl.innerHTML = "";
      songItems.forEach(function (item, idx) {
        if (item.isBar) {
          const bar = document.createElement("div");
          bar.className = "song-bar-seg";
          bar.innerHTML = '<div class="song-bar-line"></div>';
          stripEl.appendChild(bar);
          return;
        }

        const seg = document.createElement("div");
        const state = idx < activeIdx ? "played" : (idx === activeIdx ? "active" : "upcoming");
        seg.className = "song-seg " + state;
        seg.id = "song-seg-" + idx;

        const lbl = labelMode === "off" ? "" : (labelMode === "degree" ? String(item.degree) : item.displayName);
        seg.innerHTML =
          BS.Notation.renderSongSegmentSvg(item, inst.clef, state) +
          '<div class="song-meta">' +
            '<span class="song-note-lbl">' + lbl + "</span>" +
            '<span class="song-lyric">' + item.lyric + "</span>" +
          "</div>";

        seg.addEventListener("click", function () {
          player.stop();
          updatePreviewBtn(false);
          activeIdx = idx;
          holdProgress = 0;
          activeNoteRms = 0;
          gate.reset();
          updateActiveDisplay();
        });

        stripEl.appendChild(seg);
      });

      updateActiveDisplay();
    }

    function updateActiveDisplay() {
      const inst = getInst();
      const counts = countNotes();
      document.getElementById("songProgressPill").textContent =
        activeIdx >= songItems.length ? "Complete" : ("Note " + counts.current + " / " + counts.total);

      document.getElementById("sLblName").classList.toggle("active", labelMode === "name");
      document.getElementById("sLblDeg").classList.toggle("active", labelMode === "degree");
      document.getElementById("sLblOff").classList.toggle("active", labelMode === "off");

      // Update segment classes & scroll active note into view
      songItems.forEach(function (item, idx) {
        if (item.isBar) return;
        const el = document.getElementById("song-seg-" + idx);
        if (!el) return;
        el.classList.remove("active", "played", "upcoming");
        const state = idx < activeIdx ? "played" : (idx === activeIdx ? "active" : "upcoming");
        el.classList.add(state);
        if (state === "active") {
          el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      });

      const cur = songItems[activeIdx];
      if (cur && !cur.isBar) {
        BS.Fingerings.renderFingering(fingContent, inst, cur, { range: 8 });
        fingSummary.textContent = hideFingering ? "Hidden" : BS.getNoteSummary(inst, cur, 8);
        if (!mic.isListening) {
          tunerStatus.textContent = "Next note: " + cur.displayName + " (" + cur.lyric + ")";
          tunerStatus.style.color = "var(--st-ink-secondary)";
        }
      } else {
        tunerStatus.textContent = "Song complete — click Restart to play again";
        tunerStatus.style.color = "var(--st-success)";
      }

      peekSurface.classList.toggle("active", hideFingering);
      peekSurface.classList.remove("peeking");
      document.getElementById("toggleHelpBtn").textContent = hideFingering ? "Show" : "Hide";
    }

    function loadSelection() {
      player.stop();
      updatePreviewBtn(false);
      bpm = BS.SONGS[currentSongKey].bpm;
      document.getElementById("bpmVal").textContent = bpm + " BPM";
      buildSongItems();
      activeIdx = findFirstNoteIndex();
      holdProgress = 0;
      smoothedFreq = null;
      activeNoteRms = 0;
      gate.reset();
      BS.Nav.init({ activePage: "songs", currentInstrumentKey: currentInstKey });
      BS.Nav.setMicStatus(mic.isListening);
      renderSheet();
    }

    function advanceSongNote() {
      const prevNote = songItems[activeIdx];
      const lastRms = activeNoteRms;

      activeIdx++;
      while (activeIdx < songItems.length && songItems[activeIdx].isBar) {
        activeIdx++;
      }

      const nextNote = songItems[activeIdx];
      const samePitch = !!(
        prevNote &&
        nextNote &&
        !prevNote.isBar &&
        !nextNote.isBar &&
        Math.abs(nextNote.frequency - prevNote.frequency) < 1
      );
      gate.onNoteAdvanced({
        samePitch: samePitch,
        lastRms: lastRms,
        nowMs: performance.now()
      });

      holdProgress = 0;
      smoothedFreq = null;
      activeNoteRms = 0;
      holdFill.style.width = "0%";
      holdPct.textContent = "0%";
      updateActiveDisplay();
    }

    function handleSongPitch(rawHz, rms) {
      if (activeIdx >= songItems.length) return;
      const cur = songItems[activeIdx];
      if (!cur || cur.isBar) return;

      const curRms = rms != null ? rms : 0;
      let cents = null;
      let isTargetPitch = false;

      if (rawHz > 0) {
        smoothedFreq = smoothedFreq == null ? rawHz : (smoothedFreq * 0.6 + rawHz * 0.4);
        cents = BS.AudioEngine.getCentsOff(smoothedFreq, cur.frequency, true);
        if (cents != null) {
          isTargetPitch = Math.abs(cents) <= 45;
          const clamped = Math.max(-50, Math.min(50, cents));
          tunerNeedle.style.left = (50 + clamped) + "%";
          tunerNeedle.style.opacity = "1";
          tunerReadout.textContent = smoothedFreq.toFixed(1) + " Hz · " + (cents >= 0 ? "+" : "") + Math.round(cents) + "¢";
        }
      }

      const g = gate.update({
        pitch: rawHz,
        rms: curRms,
        isTargetPitch: isTargetPitch,
        nowMs: performance.now()
      });

      if (!g.canScore) {
        holdProgress = 0;
        holdFill.style.width = "0%";
        holdPct.textContent = "0%";
        if (g.status === "need_reattack" || g.status === "armed") {
          tunerDot.style.backgroundColor = "var(--st-brand)";
          tunerNeedle.style.backgroundColor = "var(--st-brand)";
          tunerStatus.textContent = "Play " + cur.displayName + " again (tongue or separate)";
          tunerStatus.style.color = "var(--st-brand)";
        }
        return;
      }

      if (rawHz === -1 || cents == null) {
        holdProgress = Math.max(0, holdProgress - 5);
        holdFill.style.width = Math.round(holdProgress) + "%";
        holdPct.textContent = Math.round(holdProgress) + "%";
        return;
      }

      if (isTargetPitch) {
        activeNoteRms = activeNoteRms ? (activeNoteRms * 0.7 + curRms * 0.3) : curRms;
        tunerDot.style.backgroundColor = "var(--st-success)";
        tunerNeedle.style.backgroundColor = "var(--st-success)";
        holdFill.style.backgroundColor = "var(--st-success)";
        tunerStatus.textContent = "Good — " + cur.displayName;
        tunerStatus.style.color = "var(--st-success)";

        const stepInc = cur.duration === "w" ? 5.5 : (cur.duration === "h" ? 8 : 14);
        holdProgress = Math.min(100, holdProgress + stepInc);
        holdFill.style.width = Math.round(holdProgress) + "%";
        holdPct.textContent = Math.round(holdProgress) + "%";
        if (holdProgress >= 100) {
          advanceSongNote();
        }
      } else {
        tunerDot.style.backgroundColor = "var(--st-warn)";
        tunerNeedle.style.backgroundColor = "var(--st-warn)";
        holdFill.style.backgroundColor = "var(--st-warn)";
        tunerStatus.textContent = cents < 0 ? "Play slightly higher for " + cur.displayName : "Play slightly lower for " + cur.displayName;
        tunerStatus.style.color = "var(--st-warn)";
        holdProgress = Math.max(0, holdProgress - 3);
        holdFill.style.width = Math.round(holdProgress) + "%";
        holdPct.textContent = Math.round(holdProgress) + "%";
      }
    }

    function updatePreviewBtn(isPlaying) {
      document.getElementById("previewMiniLbl").textContent = isPlaying ? "Stop" : "Preview";
      document.getElementById("previewMiniBtn").classList.toggle("active", isPlaying);
    }

    // Wire events
    document.getElementById("songInstSelect").addEventListener("change", function (e) {
      currentInstKey = e.target.value;
      if (mic.isListening) {
        mic.stop();
        document.getElementById("songMicBtn").classList.remove("listening");
        document.getElementById("songMicLabel").textContent = "Start Microphone";
      }
      loadSelection();
    });

    document.getElementById("songSelect").addEventListener("change", function (e) {
      currentSongKey = e.target.value;
      loadSelection();
    });

    document.getElementById("sLblName").addEventListener("click", function () { labelMode = "name"; renderSheet(); });
    document.getElementById("sLblDeg").addEventListener("click", function () { labelMode = "degree"; renderSheet(); });
    document.getElementById("sLblOff").addEventListener("click", function () { labelMode = "off"; renderSheet(); });

    document.getElementById("bpmDown").addEventListener("click", function () {
      bpm = Math.max(60, bpm - 8);
      document.getElementById("bpmVal").textContent = bpm + " BPM";
    });

    document.getElementById("bpmUp").addEventListener("click", function () {
      bpm = Math.min(144, bpm + 8);
      document.getElementById("bpmVal").textContent = bpm + " BPM";
    });

    document.getElementById("metroBtn").addEventListener("click", function () {
      useMetronome = !useMetronome;
      document.getElementById("metroBtn").classList.toggle("active", useMetronome);
    });

    document.getElementById("previewMiniBtn").addEventListener("click", function () {
      if (player.isPlaying) {
        player.stop();
        updatePreviewBtn(false);
        return;
      }
      updatePreviewBtn(true);
      player.start(
        songItems,
        bpm,
        useMetronome,
        function (idx) {
          activeIdx = idx;
          updateActiveDisplay();
        },
        function () {
          updatePreviewBtn(false);
        }
      );
    });

    document.getElementById("restartMiniBtn").addEventListener("click", function () {
      player.stop();
      updatePreviewBtn(false);
      activeIdx = findFirstNoteIndex();
      holdProgress = 0;
      activeNoteRms = 0;
      gate.reset();
      updateActiveDisplay();
    });

    document.getElementById("toggleHelpBtn").addEventListener("click", function () {
      hideFingering = !hideFingering;
      updateActiveDisplay();
    });

    // Full-card Hold-to-Peek on Song Studio fingering panel too
    function startPeek(e) {
      if (!peekSurface.classList.contains("active")) return;
      if (e && e.type === "pointerdown") {
        e.preventDefault();
        if (peekSurface.setPointerCapture) {
          try { peekSurface.setPointerCapture(e.pointerId); } catch (err) {}
        }
      }
      peekSurface.classList.add("peeking");
      const cur = songItems[activeIdx];
      if (cur && !cur.isBar) fingSummary.textContent = BS.getNoteSummary(getInst(), cur, 8);
    }
    function endPeek() {
      if (!peekSurface.classList.contains("active")) return;
      peekSurface.classList.remove("peeking");
      fingSummary.textContent = "Hidden";
    }
    peekSurface.addEventListener("pointerdown", startPeek);
    peekSurface.addEventListener("pointerup", endPeek);
    peekSurface.addEventListener("pointercancel", endPeek);
    peekSurface.addEventListener("pointerleave", endPeek);

    document.getElementById("songHearBtn").addEventListener("click", function () {
      const cur = songItems[activeIdx];
      if (cur && !cur.isBar) {
        BS.AudioEngine.playNote(cur.frequency, 0.85);
        BS.Nav.showToast("Playing " + cur.displayName + cur.octave + " (Concert " + cur.concert + ")");
      }
    });

    const micBtn = document.getElementById("songMicBtn");
    const micLbl = document.getElementById("songMicLabel");
    micBtn.addEventListener("click", async function () {
      if (mic.isListening) {
        mic.stop();
        micBtn.classList.remove("listening");
        micLbl.textContent = "Start Microphone";
        BS.Nav.setMicStatus(false);
        tunerDot.classList.remove("live");
      } else {
        const inst = getInst();
        try {
          await mic.start({
            fftSize: inst.fftSize,
            minFreq: inst.minFreq,
            maxFreq: inst.maxFreq
          }, handleSongPitch);
          micBtn.classList.add("listening");
          micLbl.textContent = "Stop Microphone";
          BS.Nav.setMicStatus(true);
          tunerDot.style.backgroundColor = "var(--st-brand)";
          tunerDot.classList.add("live");
        } catch (err) {
          BS.Nav.showToast("Microphone permission denied or unavailable.");
        }
      }
    });

    loadSelection();
  }

  document.addEventListener("DOMContentLoaded", initSongApp);
})(typeof window !== "undefined" ? window : globalThis);
