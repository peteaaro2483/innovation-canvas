(function (root) {
  "use strict";

  const BS = (root.BandStudio = root.BandStudio || {});

  function renderValves(note) {
    const v = note.valves || [0, 0, 0];
    const fingers = ["Index", "Middle", "Ring"];
    let html = '<div class="valves-row">';
    for (let i = 0; i < 3; i++) {
      html +=
        '<div class="valve-col">' +
          '<div class="valve-cap' + (v[i] ? " pressed" : "") + '">' + (i + 1) + "</div>" +
          '<span class="valve-finger-lbl">' + fingers[i] + "</span>" +
        "</div>";
    }
    html += '</div><div class="fingering-caption">Filled = Pressed · Open = Released</div>';
    return html;
  }

  function renderSlide(note) {
    const pos = note.position || 1;
    const leftPct = 10 + (pos - 1) * 8.4;
    let ruler = "";
    for (let p = 1; p <= 7; p++) {
      ruler += '<div class="tpos-cell st-tabular' + (p === pos ? " active" : "") + '">' + p + "</div>";
    }
    return (
      '<div class="trombone-wrap">' +
        '<div class="trombone-track">' +
          '<div class="trombone-rail top"></div>' +
          '<div class="trombone-rail bottom"></div>' +
          '<div class="trombone-bell">Bell</div>' +
          '<div class="trombone-outer" style="left:' + leftPct + '%;"><div class="trombone-brace"></div></div>' +
        "</div>" +
        '<div class="trombone-ruler">' + ruler + "</div>" +
        '<div class="fingering-caption">Slide Positions 1 (Closed) to 7 (Extended)</div>' +
      "</div>"
    );
  }

  function renderFlute(note) {
    // [Thumb, L1, L2, L3, R1, R2, R3, Pinky]
    const k = note.keys || [0,0,0,0,0,0,0,0];
    function keyEl(idx, label, cls) {
      return (
        '<div class="flute-key-col">' +
          '<div class="flute-key ' + (cls || "") + (k[idx] ? " pressed" : "") + '">' + label + "</div>" +
          '<span class="flute-lbl">' + label + "</span>" +
        "</div>"
      );
    }
    return (
      '<div class="flute-bar">' +
        keyEl(0, "Th", "thumb") +
        '<div class="flute-sep"></div>' +
        keyEl(1, "1", "") + keyEl(2, "2", "") + keyEl(3, "3", "") +
        '<div class="flute-sep"></div>' +
        keyEl(4, "1", "") + keyEl(5, "2", "") + keyEl(6, "3", "") +
        keyEl(7, "Pk", "pinky") +
      '</div><div class="fingering-caption">Left Hand (Th, 1–3) · Right Hand (1–3, Pinky)</div>'
    );
  }

  function renderClarinet(note) {
    // [Reg, Th, A, L1, L2, L3, R1, R2, R3, LP, RP]
    const k = note.keys || [0,0,0,0,0,0,0,0,0,0,0];
    function key(idx, lbl, extra) {
      return '<div class="ww-key ' + (extra || "") + (k[idx] ? " pressed" : "") + '">' + lbl + "</div>";
    }
    return (
      '<div class="woodwind-grid">' +
        '<div class="ww-col"><span class="ww-col-title">Back</span>' + key(0, "R", "tear") + key(1, "Th", "") + "</div>" +
        '<div class="ww-divider"></div>' +
        '<div class="ww-col"><span class="ww-col-title">Left</span>' + key(2, "A", "tear") + key(3, "1", "") + key(4, "2", "") + key(5, "3", "") + key(9, "Pk", "pinky") + "</div>" +
        '<div class="ww-col"><span class="ww-col-title">Right</span><div class="ww-spacer"></div>' + key(6, "1", "") + key(7, "2", "") + key(8, "3", "") + key(10, "Pk", "pinky") + "</div>" +
      "</div>"
    );
  }

  function renderSax(inst, note) {
    // [Oct, L1, L2, L3, R1, R2, R3 (, Pinky for Tenor)]
    const k = note.keys || [0,0,0,0,0,0,0,0];
    function key(idx, lbl, extra) {
      return '<div class="ww-key ' + (extra || "") + (k[idx] ? " pressed" : "") + '">' + lbl + "</div>";
    }
    const pinkyHtml = inst.hasPinky ? key(7, "Pk", "pinky") : "";
    return (
      '<div class="woodwind-grid">' +
        '<div class="ww-col"><span class="ww-col-title">Left</span>' + key(0, "Oct", "tear") + key(1, "1", "") + key(2, "2", "") + key(3, "3", "") + "</div>" +
        '<div class="ww-divider"></div>' +
        '<div class="ww-col"><span class="ww-col-title">Right</span><div class="ww-spacer"></div>' + key(4, "1", "") + key(5, "2", "") + key(6, "3", "") + pinkyHtml + "</div>" +
      '</div><div class="fingering-caption">Pearls Top to Bottom · Oct = Thumb Octave Key</div>'
    );
  }

  function renderFretboard(note) {
    const strings = [
      { name: "G", thick: 2 },
      { name: "D", thick: 2.6 },
      { name: "A", thick: 3.3 },
      { name: "E", thick: 4 }
    ];
    const strIdx = note.strIndex != null ? note.strIndex : 2;
    const fret = note.fret != null ? note.fret : 0;

    // Dot X positions inside fretboard-box (nut at 34px, 3 frets across remaining width)
    const dotLeftMap = { 0: "20px", 1: "26%", 2: "56%", 3: "85%" };
    const dotTopPct = [16, 39, 62, 85][strIdx];

    let rows = "";
    strings.forEach(function (s) {
      rows +=
        '<div class="fb-string-row">' +
          '<span class="fb-str-name">' + s.name + "</span>" +
          '<div class="fb-str-line" style="height:' + s.thick + 'px;"></div>' +
        "</div>";
    });

    const dotCls = fret === 0 ? "fb-dot open" : "fb-dot";
    const dotTxt = fret === 0 ? "0" : String(fret);

    return (
      '<div class="fretboard-wrap">' +
        '<div class="fretboard-box">' +
          '<div class="fb-nut"></div>' +
          '<div class="fb-fret" style="left:41%;"></div>' +
          '<div class="fb-fret" style="left:70%;"></div>' +
          rows +
          '<div class="' + dotCls + '" style="left:' + dotLeftMap[fret] + ";top:" + dotTopPct + '%;">' + dotTxt + "</div>" +
        "</div>" +
        '<div class="fb-labels"><span>Open</span><span>Fret 1</span><span>Fret 2</span><span>Fret 3</span></div>' +
      "</div>"
    );
  }

  function renderPiano(note, range) {
    // Keyboard spans A3..C5 (10 white keys, 10% each) so Bb3, Eb4, and Bb4 sit cleanly unclipped
    const whites = [
      { id: "A3", label: "A" },
      { id: "B3", label: "B" },
      { id: "C4", label: "C" },
      { id: "D4", label: "D" },
      { id: "E4", label: "E" },
      { id: "F4", label: "F" },
      { id: "G4", label: "G" },
      { id: "A4", label: "A" },
      { id: "B4", label: "B" },
      { id: "C5", label: "C5" }
    ];
    // Black key left% aligned cleanly to boundaries of 10 equal white keys (10% each)
    const blacks = [
      { id: "Bb3", left: 10 },
      { id: "Cs4", left: 30 },
      { id: "Eb4", left: 40 },
      { id: "Fs4", left: 60 },
      { id: "Ab4", left: 70 },
      { id: "Bb4", left: 80 }
    ];

    const activeId = note.keyId || (note.name + note.octave);
    const finger = range === 5 ? (note.finger5 || 1) : (note.finger8 || 1);

    let html = '<div class="piano-wrap"><div class="piano-keys">';
    whites.forEach(function (w) {
      const isAct = w.id === activeId;
      html +=
        '<div class="p-white' + (isAct ? " active" : "") + '">' +
          (isAct ? '<span class="p-finger-badge">' + finger + "</span>" : "") +
          '<span class="p-key-note">' + w.label + "</span>" +
        "</div>";
    });
    blacks.forEach(function (b) {
      const isAct = b.id === activeId;
      html +=
        '<div class="p-black' + (isAct ? " active" : "") + '" style="left:' + b.left + '%;">' +
          (isAct ? '<span class="p-finger-badge">' + finger + "</span>" : "") +
        "</div>";
    });
    html += '</div><div class="fingering-caption">Right Hand · 1 = Thumb, 5 = Pinky</div></div>';
    return html;
  }

  function renderFingering(container, inst, note, options) {
    const opts = options || {};
    const range = opts.range || 5;
    let markup = "";
    switch (inst.fingeringType) {
      case "valves":    markup = renderValves(note); break;
      case "slide":     markup = renderSlide(note); break;
      case "flute":     markup = renderFlute(note); break;
      case "clarinet":  markup = renderClarinet(note); break;
      case "sax":       markup = renderSax(inst, note); break;
      case "fretboard": markup = renderFretboard(note); break;
      case "piano":     markup = renderPiano(note, range); break;
      default:          markup = "";
    }
    container.innerHTML = markup;
  }

  BS.Fingerings = {
    renderFingering: renderFingering
  };
})(typeof window !== "undefined" ? window : globalThis);
