(function (root) {
  "use strict";

  const BS = (root.BandStudio = root.BandStudio || {});

  const LETTERS = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  const STAFF_TOP = 48;     // Top line (F5 treble / A3 bass)
  const LINE_GAP = 16;      // 48, 64, 80, 96, 112
  const STEP_Y = 8;         // Half line-gap per diatonic step
  const MID_LINE = 80;      // 3rd line (B4 treble / D3 bass)

  /**
   * Computes exact SVG Y coordinate and required ledger line Y coordinates.
   * All 10 band instruments (including Tuba Bb1=152 and Flute Bb5=24) fit cleanly inside 0..184.
   */
  function getNotePosition(letter, octave, clef) {
    const refStep = clef === "bass" ? (3 * 7 + LETTERS.A) : (5 * 7 + LETTERS.F);
    const noteStep = octave * 7 + LETTERS[letter.toUpperCase()];
    const y = STAFF_TOP + (refStep - noteStep) * STEP_Y;

    const ledgers = [];
    if (y >= STAFF_TOP + 5 * LINE_GAP) {
      for (let ly = STAFF_TOP + 5 * LINE_GAP; ly <= y; ly += LINE_GAP) {
        ledgers.push(ly);
      }
    } else if (y <= STAFF_TOP - LINE_GAP) {
      for (let ly = STAFF_TOP - LINE_GAP; ly >= y; ly -= LINE_GAP) {
        ledgers.push(ly);
      }
    }

    return {
      y: y,
      ledgers: ledgers,
      stemDown: y <= MID_LINE
    };
  }

  function trebleClefMarkup(inkColor) {
    return (
      '<g fill="none" stroke="' + inkColor + '" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M 62 132 C 53 132 48 125 51 119 C 54 114 61 116 60 122 C 60 125 57 127 55 126" stroke-width="2.4"/>' +
        '<path d="M 62 132 C 68 131 70 124 69 114 L 60 35 C 59 24 66 17 72 22 C 78 27 75 44 62 58 C 49 72 42 84 44 98 C 46 110 58 115 69 111 C 80 107 84 95 78 86 C 73 79 62 79 57 86 C 53 91 55 99 61 102" stroke-width="2.6"/>' +
      "</g>"
    );
  }

  function bassClefMarkup(inkColor) {
    return (
      '<g fill="none" stroke="' + inkColor + '" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="46" cy="64" r="4.5" fill="' + inkColor + '" stroke="none"/>' +
        '<path d="M 46 64 C 46 51 58 46 67 51 C 78 57 79 75 68 88 C 60 98 49 105 40 109" stroke-width="3.2"/>' +
        '<circle cx="85" cy="56" r="2.6" fill="' + inkColor + '" stroke="none"/>' +
        '<circle cx="85" cy="72" r="2.6" fill="' + inkColor + '" stroke="none"/>' +
      "</g>"
    );
  }

  function staffLinesMarkup(x1, x2, lineColor, withBarlines) {
    let html = '<g stroke="' + lineColor + '" stroke-width="1.35" stroke-linecap="round">';
    for (let i = 0; i < 5; i++) {
      const y = STAFF_TOP + i * LINE_GAP;
      html += '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '"/>';
    }
    if (withBarlines) {
      html += '<line x1="' + x1 + '" y1="' + STAFF_TOP + '" x2="' + x1 + '" y2="' + (STAFF_TOP + 4 * LINE_GAP) + '" stroke-width="1.8"/>';
      html += '<line x1="' + x2 + '" y1="' + STAFF_TOP + '" x2="' + x2 + '" y2="' + (STAFF_TOP + 4 * LINE_GAP) + '" stroke-width="1.8"/>';
    }
    html += "</g>";
    return html;
  }

  function noteGlyphMarkup(cx, pos, acc, duration, noteColor, lineColor, bgColor, matched) {
    let html = "<g>";
    pos.ledgers.forEach(function (ly) {
      html += '<line x1="' + (cx - 22) + '" y1="' + ly + '" x2="' + (cx + 22) + '" y2="' + ly + '" stroke="' + lineColor + '" stroke-width="1.6" stroke-linecap="round"/>';
    });

    if (acc) {
      html += '<text x="' + (cx - 29) + '" y="' + (pos.y + 7) + '" font-size="22" font-family="Georgia, serif" fill="' + noteColor + '">' + acc + "</text>";
    }

    if (matched) {
      html += '<circle cx="' + cx + '" cy="' + pos.y + '" r="21" fill="none" stroke="' + noteColor + '" stroke-width="2" opacity="0.4"/>';
    }

    const dur = duration || "q";
    if (dur !== "w") {
      if (pos.stemDown) {
        html += '<line x1="' + (cx - 9.2) + '" y1="' + (pos.y + 2) + '" x2="' + (cx - 9.2) + '" y2="' + (pos.y + 46) + '" stroke="' + noteColor + '" stroke-width="2.1" stroke-linecap="round"/>';
      } else {
        html += '<line x1="' + (cx + 9.2) + '" y1="' + (pos.y - 2) + '" x2="' + (cx + 9.2) + '" y2="' + (pos.y - 46) + '" stroke="' + noteColor + '" stroke-width="2.1" stroke-linecap="round"/>';
      }
    }

    if (dur === "w" || dur === "h") {
      html += '<ellipse cx="' + cx + '" cy="' + pos.y + '" rx="10" ry="7.4" transform="rotate(-16 ' + cx + " " + pos.y + ')" fill="' + bgColor + '" stroke="' + noteColor + '" stroke-width="2.3"/>';
    } else {
      html += '<ellipse cx="' + cx + '" cy="' + pos.y + '" rx="10" ry="7.4" transform="rotate(-16 ' + cx + " " + pos.y + ')" fill="' + noteColor + '"/>';
    }
    html += "</g>";
    return html;
  }

  function renderSingleNoteStaff(container, opts) {
    const clef = opts.clef || "treble";
    const note = opts.note;
    const matched = !!opts.matched;
    const pos = getNotePosition(note.letter, note.octave, clef);

    const lineCol = "var(--st-staff-line)";
    const inkCol = "var(--st-staff-ink)";
    const bgCol = "var(--st-staff-bg)";
    const noteCol = matched ? "var(--st-success)" : inkCol;

    const clefSvg = clef === "bass" ? bassClefMarkup(inkCol) : trebleClefMarkup(inkCol);
    const svg =
      '<svg viewBox="0 0 440 184" role="img" aria-label="Musical staff showing ' + note.displayName + note.octave + '">' +
        staffLinesMarkup(18, 422, lineCol, true) +
        clefSvg +
        noteGlyphMarkup(236, pos, note.acc, "q", noteCol, lineCol, bgCol, matched) +
      "</svg>";

    container.innerHTML = svg;
  }

  function renderClefHeaderSvg(clef, keyLabel) {
    const lineCol = "var(--st-staff-line)";
    const inkCol = "var(--st-staff-ink)";
    const clefSvg = clef === "bass" ? bassClefMarkup(inkCol) : trebleClefMarkup(inkCol);
    return (
      '<svg viewBox="0 0 96 184" width="84" height="162" aria-hidden="true">' +
        staffLinesMarkup(8, 96, lineCol, false) +
        '<line x1="8" y1="48" x2="8" y2="112" stroke="' + lineCol + '" stroke-width="1.8"/>' +
        clefSvg +
      "</svg>" +
      '<span style="font-size:10px;font-weight:700;color:var(--st-ink-muted);letter-spacing:0.06em;">' + (keyLabel || "") + "</span>"
    );
  }

  function renderSongSegmentSvg(note, clef, state) {
    const pos = getNotePosition(note.letter, note.octave, clef);
    const lineCol = "var(--st-staff-line)";
    const bgCol = "var(--st-staff-bg)";
    let noteCol = "var(--st-staff-ink)";
    if (state === "active") noteCol = "var(--st-brand)";
    else if (state === "played") noteCol = "var(--st-success)";

    return (
      '<svg viewBox="0 0 68 184" width="68" height="162" aria-hidden="true">' +
        staffLinesMarkup(0, 68, lineCol, false) +
        noteGlyphMarkup(38, pos, note.acc, note.duration, noteCol, lineCol, bgCol, false) +
      "</svg>"
    );
  }

  BS.Notation = {
    getNotePosition: getNotePosition,
    renderSingleNoteStaff: renderSingleNoteStaff,
    renderClefHeaderSvg: renderClefHeaderSvg,
    renderSongSegmentSvg: renderSongSegmentSvg
  };
})(typeof window !== "undefined" ? window : globalThis);
