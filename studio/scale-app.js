(function (root) {
  "use strict";

  const BS = (root.BandStudio = root.BandStudio || {});

  function initScaleApp() {
    const instKey = document.body.dataset.instrument;
    if (!instKey) return;

    const inst = BS.getInstrument(instKey);
    BS.Nav.init({ activePage: "scale", currentInstrumentKey: inst.key });

    // State
    let currentRange = 5;
    let labelMode = "name"; // 'name' | 'degree' | 'off'
    let currentLevel = 1;
    let currentNoteIdx = 0;
    let streak = 0;
    let holdProgress = 0; // 0..100
    let matchedLock = false;
    let smoothedFreq = null;

    const mic = new BS.AudioEngine.MicController();
    const mount = document.getElementById("studioApp");

    mount.innerHTML =
      '<div class="control-ribbon">' +
        '<div class="ribbon-group">' +
          '<div class="inst-heading">' +
            "<h1>" + inst.name + "</h1>" +
            '<span class="inst-badge ' + inst.family + '">' + inst.keyLabel + " · " + inst.clefLabel + "</span>" +
          "</div>" +
          '<div class="ribbon-sep"></div>' +
          '<div class="seg-group" role="group" aria-label="Practice Level">' +
            '<button type="button" class="seg-btn active" id="lvl1" data-lvl="1" title="Scale order with fingerings">1 · Guided</button>' +
            '<button type="button" class="seg-btn" id="lvl2" data-lvl="2" title="Scale order, fingerings hidden (hold to peek)">2 · Order</button>' +
            '<button type="button" class="seg-btn" id="lvl3" data-lvl="3" title="Random notes with fingerings">3 · Random</button>' +
            '<button type="button" class="seg-btn" id="lvl4" data-lvl="4" title="Random notes, fingerings hidden (hold to peek)">4 · Challenge</button>' +
          "</div>" +
        "</div>" +
        '<div class="ribbon-group">' +
          '<div class="seg-group" role="group" aria-label="Note Range">' +
            '<button type="button" class="seg-btn active" id="range5">First 5</button>' +
            '<button type="button" class="seg-btn" id="range8">Full Scale</button>' +
          "</div>" +
          '<div class="seg-group" role="group" aria-label="Note Labels">' +
            '<button type="button" class="seg-btn active" id="lblName">Names</button>' +
            '<button type="button" class="seg-btn" id="lblDeg">1–8</button>' +
            '<button type="button" class="seg-btn" id="lblOff">Off</button>' +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="split-stage">' +
        // LEFT: SIGHT-READING STAFF CARD
        '<section class="st-card">' +
          '<div class="card-topbar">' +
            '<div class="scale-stepper" id="scaleStepper" role="tablist" aria-label="Scale Notes"></div>' +
            '<div class="topbar-right">' +
              '<span class="streak-badge st-tabular">' +
                '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color:var(--st-brass)"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' +
                '<span id="streakCount">0</span>' +
              "</span>" +
              '<button type="button" class="mini-btn" id="hearMiniBtn" title="Hear reference pitch (Space)">' +
                '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color:var(--st-brand)"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>' +
                "Hear" +
              "</button>" +
            "</div>" +
          "</div>" +
          '<div class="staff-body">' +
            '<div class="matched-badge" id="matchedBadge">' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6 9 17l-5-5"/></svg>' +
              '<span id="matchedBadgeText">Correct</span>' +
            "</div>" +
            '<div class="staff-svg-wrap" id="staffWrap"></div>' +
            '<div class="note-readout">' +
              '<div class="readout-caption" id="readoutCaption">Written</div>' +
              '<div class="readout-main st-serif" id="noteMainLabel">--</div>' +
              '<div class="readout-sub" id="concertPitchLabel">--</div>' +
              '<div class="readout-freq st-tabular" id="targetFreqLabel">-- Hz</div>' +
            "</div>" +
          "</div>" +
        "</section>" +

        // RIGHT: DEDICATED FINGERING CARD (Full-Card Hold-to-Peek on Levels 2 & 4)
        '<section class="st-card">' +
          '<div class="card-topbar">' +
            '<span class="card-topbar-title">' + inst.fingeringTitle + "</span>" +
            '<span class="summary-pill" id="fingeringSummary">--</span>' +
          "</div>" +
          '<div class="fingering-body">' +
            '<div class="fingering-content" id="fingeringContent"></div>' +
            '<div class="peek-surface" id="peekSurface" role="button" tabindex="0" aria-label="Press and hold anywhere on this card to peek at fingering">' +
              '<div class="peek-icon">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>' +
              "</div>" +
              '<div class="peek-title">Fingerings Hidden</div>' +
              '<div class="peek-sub">Play from memory. Press and hold anywhere on this panel to peek.</div>' +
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
              '<span class="tuner-status-text" id="tunerStatus">Ready — click Start Microphone to listen</span>' +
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
          '<button type="button" class="btn-primary" id="micBtn">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>' +
            '<span id="micBtnLabel">Start Microphone</span>' +
          "</button>" +
          '<button type="button" class="btn-secondary" id="hearDockBtn">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>' +
            "Hear Pitch" +
          "</button>" +
          '<button type="button" class="btn-secondary" id="nextBtn">' +
            "Next" +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
          "</button>" +
        "</div>" +
      "</section>";

    // DOM refs
    const stepperEl = document.getElementById("scaleStepper");
    const staffWrap = document.getElementById("staffWrap");
    const fingeringContent = document.getElementById("fingeringContent");
    const fingeringSummary = document.getElementById("fingeringSummary");
    const peekSurface = document.getElementById("peekSurface");
    const matchedBadge = document.getElementById("matchedBadge");
    const matchedBadgeText = document.getElementById("matchedBadgeText");
    const tunerDot = document.getElementById("tunerDot");
    const tunerStatus = document.getElementById("tunerStatus");
    const tunerReadout = document.getElementById("tunerReadout");
    const tunerNeedle = document.getElementById("tunerNeedle");
    const holdFill = document.getElementById("holdFill");
    const holdPct = document.getElementById("holdPct");
    const micBtn = document.getElementById("micBtn");
    const micBtnLabel = document.getElementById("micBtnLabel");

    function getActiveNotes() {
      return inst.scale.slice(0, currentRange);
    }

    function getCurrentNote() {
      const notes = getActiveNotes();
      return notes[currentNoteIdx] || notes[0];
    }

    function render() {
      const notes = getActiveNotes();
      const note = getCurrentNote();
      const hideHelp = currentLevel === 2 || currentLevel === 4;

      // Toggle button active states
      [1, 2, 3, 4].forEach(function (l) {
        document.getElementById("lvl" + l).classList.toggle("active", l === currentLevel);
      });
      document.getElementById("range5").classList.toggle("active", currentRange === 5);
      document.getElementById("range8").classList.toggle("active", currentRange === 8);
      document.getElementById("lblName").classList.toggle("active", labelMode === "name");
      document.getElementById("lblDeg").classList.toggle("active", labelMode === "degree");
      document.getElementById("lblOff").classList.toggle("active", labelMode === "off");

      // Stepper
      stepperEl.innerHTML = "";
      notes.forEach(function (n, idx) {
        const b = document.createElement("button");
        b.type = "button";
        const isCur = idx === currentNoteIdx;
        const isDone = idx < currentNoteIdx && (currentLevel === 1 || currentLevel === 2);
        b.className = "step-pill st-tabular" + (isCur ? " current" : (isDone ? " done" : ""));
        const lbl = labelMode === "degree" ? String(n.degree) : n.displayName;
        b.innerHTML = isDone
          ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>' + lbl
          : lbl;
        b.addEventListener("click", function () {
          currentNoteIdx = idx;
          holdProgress = 0;
          matchedLock = false;
          render();
          resetTunerVisual();
        });
        stepperEl.appendChild(b);
      });

      document.getElementById("streakCount").textContent = String(streak);

      // Staff
      BS.Notation.renderSingleNoteStaff(staffWrap, {
        clef: inst.clef,
        note: note,
        matched: matchedLock
      });

      // Readout
      const cap = document.getElementById("readoutCaption");
      const main = document.getElementById("noteMainLabel");
      if (labelMode === "name") {
        cap.textContent = "Written";
        main.textContent = note.displayName;
        main.style.opacity = "1";
      } else if (labelMode === "degree") {
        cap.textContent = "Degree";
        main.textContent = String(note.degree);
        main.style.opacity = "1";
      } else {
        cap.textContent = "Hidden";
        main.textContent = "—";
        main.style.opacity = "0.35";
      }
      document.getElementById("concertPitchLabel").textContent = "Concert " + note.concert;
      document.getElementById("targetFreqLabel").textContent = note.frequency.toFixed(1) + " Hz";

      matchedBadge.classList.toggle("visible", matchedLock);
      matchedBadgeText.textContent = "Correct · " + note.displayName + note.octave;

      // Fingering
      BS.Fingerings.renderFingering(fingeringContent, inst, note, { range: currentRange });
      fingeringSummary.textContent = hideHelp ? "Hidden" : BS.getNoteSummary(inst, note, currentRange);
      peekSurface.classList.toggle("active", hideHelp);
      peekSurface.classList.remove("peeking");
    }

    function resetTunerVisual() {
      holdFill.style.width = "0%";
      holdPct.textContent = "0%";
      tunerNeedle.style.left = "50%";
      tunerNeedle.style.backgroundColor = "var(--st-ink-muted)";
      tunerNeedle.style.opacity = "0.4";
      tunerReadout.textContent = "-- Hz · -- ¢";
      if (mic.isListening) {
        tunerDot.style.backgroundColor = "var(--st-brand)";
        tunerDot.classList.add("live");
        tunerStatus.textContent = "Listening — play " + getCurrentNote().displayName;
        tunerStatus.style.color = "var(--st-ink-secondary)";
      } else {
        tunerDot.style.backgroundColor = "var(--st-ink-muted)";
        tunerDot.classList.remove("live");
        tunerStatus.textContent = "Ready — click Start Microphone to listen";
        tunerStatus.style.color = "var(--st-ink-secondary)";
      }
    }

    function advanceNote() {
      if (currentLevel === 3 || currentLevel === 4) {
        let next = currentNoteIdx;
        if (currentRange > 1) {
          while (next === currentNoteIdx) {
            next = Math.floor(Math.random() * currentRange);
          }
        }
        currentNoteIdx = next;
      } else {
        currentNoteIdx = (currentNoteIdx + 1) % currentRange;
      }
      holdProgress = 0;
      matchedLock = false;
      smoothedFreq = null;
      render();
      resetTunerVisual();
    }

    function handlePitch(rawHz) {
      if (matchedLock) return;
      const note = getCurrentNote();

      if (rawHz === -1) {
        holdProgress = Math.max(0, holdProgress - 4);
        holdFill.style.width = Math.round(holdProgress) + "%";
        holdPct.textContent = Math.round(holdProgress) + "%";
        return;
      }

      smoothedFreq = smoothedFreq == null ? rawHz : (smoothedFreq * 0.65 + rawHz * 0.35);
      const allowOct = inst.fftSize >= 4096;
      const cents = BS.AudioEngine.getCentsOff(smoothedFreq, note.frequency, allowOct);
      if (cents == null) return;

      const clamped = Math.max(-50, Math.min(50, cents));
      const pctLeft = 50 + clamped; // -50c -> 0%, 0c -> 50%, +50c -> 100%
      const centsSign = cents >= 0 ? "+" : "";
      tunerReadout.textContent = smoothedFreq.toFixed(1) + " Hz · " + centsSign + Math.round(cents) + "¢";
      tunerNeedle.style.left = pctLeft + "%";
      tunerNeedle.style.opacity = "1";

      const inTune = Math.abs(cents) <= 35;
      if (inTune) {
        tunerDot.style.backgroundColor = "var(--st-success)";
        tunerNeedle.style.backgroundColor = "var(--st-success)";
        holdFill.style.backgroundColor = "var(--st-success)";
        tunerStatus.textContent = "In tune — hold steady";
        tunerStatus.style.color = "var(--st-success)";

        holdProgress = Math.min(100, holdProgress + 4.5);
        holdFill.style.width = Math.round(holdProgress) + "%";
        holdPct.textContent = Math.round(holdProgress) + "%";

        if (holdProgress >= 100) {
          matchedLock = true;
          streak++;
          tunerDot.classList.remove("live");
          tunerStatus.textContent = "Matched " + note.displayName + note.octave + " — great tone";
          render();
          setTimeout(advanceNote, 1100);
        }
      } else {
        tunerDot.style.backgroundColor = "var(--st-warn)";
        tunerNeedle.style.backgroundColor = "var(--st-warn)";
        holdFill.style.backgroundColor = "var(--st-warn)";
        tunerStatus.textContent = cents < 0
          ? "Slightly flat — raise pitch"
          : "Slightly sharp — lower pitch";
        tunerStatus.style.color = "var(--st-warn)";
        holdProgress = Math.max(0, holdProgress - 2.5);
        holdFill.style.width = Math.round(holdProgress) + "%";
        holdPct.textContent = Math.round(holdProgress) + "%";
      }
    }

    // Wire Full-Card Hold-to-Peek (Touch + Mouse + Keyboard)
    function startPeek(e) {
      if (!peekSurface.classList.contains("active")) return;
      if (e && e.type === "pointerdown") {
        e.preventDefault();
        if (peekSurface.setPointerCapture) {
          try { peekSurface.setPointerCapture(e.pointerId); } catch (err) {}
        }
      }
      peekSurface.classList.add("peeking");
      fingeringSummary.textContent = BS.getNoteSummary(inst, getCurrentNote(), currentRange);
    }

    function endPeek() {
      if (!peekSurface.classList.contains("active")) return;
      peekSurface.classList.remove("peeking");
      fingeringSummary.textContent = "Hidden";
    }

    peekSurface.addEventListener("pointerdown", startPeek);
    peekSurface.addEventListener("pointerup", endPeek);
    peekSurface.addEventListener("pointercancel", endPeek);
    peekSurface.addEventListener("pointerleave", endPeek);
    peekSurface.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); startPeek(); }
    });
    peekSurface.addEventListener("keyup", function (e) {
      if (e.key === " " || e.key === "Enter") { endPeek(); }
    });

    // Controls
    [1, 2, 3, 4].forEach(function (l) {
      document.getElementById("lvl" + l).addEventListener("click", function () {
        currentLevel = l;
        currentNoteIdx = 0;
        holdProgress = 0;
        matchedLock = false;
        render();
        resetTunerVisual();
      });
    });

    document.getElementById("range5").addEventListener("click", function () {
      currentRange = 5;
      if (currentNoteIdx >= 5) currentNoteIdx = 0;
      render();
    });

    document.getElementById("range8").addEventListener("click", function () {
      currentRange = 8;
      render();
    });

    document.getElementById("lblName").addEventListener("click", function () { labelMode = "name"; render(); });
    document.getElementById("lblDeg").addEventListener("click", function () { labelMode = "degree"; render(); });
    document.getElementById("lblOff").addEventListener("click", function () { labelMode = "off"; render(); });

    function hearCurrent() {
      const n = getCurrentNote();
      BS.AudioEngine.playNote(n.frequency, 0.9);
      BS.Nav.showToast("Reference pitch: " + inst.shortName + " " + n.displayName + n.octave + " (Concert " + n.concert + ")");
    }

    document.getElementById("hearMiniBtn").addEventListener("click", hearCurrent);
    document.getElementById("hearDockBtn").addEventListener("click", hearCurrent);
    document.getElementById("nextBtn").addEventListener("click", advanceNote);

    micBtn.addEventListener("click", async function () {
      if (mic.isListening) {
        mic.stop();
        micBtn.classList.remove("listening");
        micBtnLabel.textContent = "Start Microphone";
        BS.Nav.setMicStatus(false);
        resetTunerVisual();
      } else {
        try {
          await mic.start({
            fftSize: inst.fftSize,
            minFreq: inst.minFreq,
            maxFreq: inst.maxFreq
          }, handlePitch);
          micBtn.classList.add("listening");
          micBtnLabel.textContent = "Stop Microphone";
          BS.Nav.setMicStatus(true);
          resetTunerVisual();
        } catch (err) {
          BS.Nav.showToast("Microphone permission denied or unavailable.");
        }
      }
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", function (e) {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target === peekSurface)) return;
      if (e.code === "Space" && e.target.tagName !== "BUTTON") {
        e.preventDefault();
        hearCurrent();
      } else if (e.code === "ArrowRight") {
        advanceNote();
      }
    });

    render();
    resetTunerVisual();
  }

  document.addEventListener("DOMContentLoaded", initScaleApp);
})(typeof window !== "undefined" ? window : globalThis);
