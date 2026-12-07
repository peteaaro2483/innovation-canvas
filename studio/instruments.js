(function (root) {
  "use strict";

  const BS = (root.BandStudio = root.BandStudio || {});

  function valveSummary(v) {
    const pressed = [];
    if (v[0]) pressed.push("1");
    if (v[1]) pressed.push("2");
    if (v[2]) pressed.push("3");
    if (pressed.length === 0) return "Open (0)";
    if (pressed.length === 1) return "Valve " + pressed[0];
    return "Valves " + pressed.join(" & ");
  }

  function ordinal(n) {
    const map = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th", 7: "7th" };
    return (map[n] || n + "th") + " Position";
  }

  const INSTRUMENTS = {
    flute: {
      key: "flute",
      name: "Flute",
      shortName: "Flute",
      href: "flute-practice.html",
      family: "woodwinds",
      familyLabel: "Woodwinds",
      keyLabel: "C",
      clef: "treble",
      clefLabel: "Treble Clef",
      transpose: 0,
      fftSize: 2048,
      minFreq: 240,
      maxFreq: 1200,
      fingeringType: "flute",
      fingeringTitle: "Key Fingering",
      scaleName: "B♭ Concert Scale",
      // keys: [Thumb, L1, L2, L3, R1, R2, R3, Pinky]
      scale: [
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 4, degree: 1, concert: "B♭4", frequency: 466.16, keys: [1,1,0,0,1,0,0,1], summary: "Th · L1 · R1 · Pk" },
        { name: "C",  displayName: "C",  letter: "C", acc: "",  octave: 5, degree: 2, concert: "C5",  frequency: 523.25, keys: [0,1,0,0,0,0,0,1], summary: "L1 · Pk" },
        { name: "D",  displayName: "D",  letter: "D", acc: "",  octave: 5, degree: 3, concert: "D5",  frequency: 587.33, keys: [1,0,1,1,1,1,1,0], summary: "Th · L23 · R123" },
        { name: "Eb", displayName: "E♭", letter: "E", acc: "♭", octave: 5, degree: 4, concert: "E♭5", frequency: 622.25, keys: [1,0,1,1,1,1,1,1], summary: "Th · L23 · R123 · Pk" },
        { name: "F",  displayName: "F",  letter: "F", acc: "",  octave: 5, degree: 5, concert: "F5",  frequency: 698.46, keys: [1,1,1,1,1,0,0,1], summary: "Th · L123 · R1 · Pk" },
        { name: "G",  displayName: "G",  letter: "G", acc: "",  octave: 5, degree: 6, concert: "G5",  frequency: 783.99, keys: [1,1,1,1,0,0,0,1], summary: "Th · L123 · Pk" },
        { name: "A",  displayName: "A",  letter: "A", acc: "",  octave: 5, degree: 7, concert: "A5",  frequency: 880.00, keys: [1,1,1,0,0,0,0,1], summary: "Th · L12 · Pk" },
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 5, degree: 8, concert: "B♭5", frequency: 932.33, keys: [1,1,0,0,1,0,0,1], summary: "Th · L1 · R1 · Pk" }
      ]
    },

    clarinet: {
      key: "clarinet",
      name: "Clarinet",
      shortName: "Clarinet",
      href: "clarinet-practice.html",
      family: "woodwinds",
      familyLabel: "Woodwinds",
      keyLabel: "B♭",
      clef: "treble",
      clefLabel: "Treble Clef",
      transpose: 2,
      fftSize: 2048,
      minFreq: 140,
      maxFreq: 850,
      fingeringType: "clarinet",
      fingeringTitle: "Key Fingering",
      scaleName: "B♭ Concert Scale",
      // keys: [Reg, Th, A, L1, L2, L3, R1, R2, R3, LP, RP]
      scale: [
        { name: "C", displayName: "C", letter: "C", acc: "", octave: 4, degree: 1, concert: "B♭3", frequency: 233.08, keys: [0,1,0,1,1,1,1,1,1,0,1], summary: "Th · L123 · R123 · Pk" },
        { name: "D", displayName: "D", letter: "D", acc: "", octave: 4, degree: 2, concert: "C4",  frequency: 261.63, keys: [0,1,0,1,1,1,1,1,1,0,0], summary: "Th · L123 · R123" },
        { name: "E", displayName: "E", letter: "E", acc: "", octave: 4, degree: 3, concert: "D4",  frequency: 293.66, keys: [0,1,0,1,1,1,1,1,0,0,0], summary: "Th · L123 · R12" },
        { name: "F", displayName: "F", letter: "F", acc: "", octave: 4, degree: 4, concert: "E♭4", frequency: 311.13, keys: [0,1,0,1,1,1,1,0,0,0,0], summary: "Th · L123 · R1" },
        { name: "G", displayName: "G", letter: "G", acc: "", octave: 4, degree: 5, concert: "F4",  frequency: 349.23, keys: [0,0,0,0,0,0,0,0,0,0,0], summary: "Open" },
        { name: "A", displayName: "A", letter: "A", acc: "", octave: 4, degree: 6, concert: "G4",  frequency: 392.00, keys: [0,0,1,0,0,0,0,0,0,0,0], summary: "A Key" },
        { name: "B", displayName: "B", letter: "B", acc: "", octave: 4, degree: 7, concert: "A4",  frequency: 440.00, keys: [1,1,0,1,1,1,1,1,1,0,0], summary: "Reg + Th · L123 · R123" },
        { name: "C", displayName: "C", letter: "C", acc: "", octave: 5, degree: 8, concert: "B♭4", frequency: 466.16, keys: [1,1,0,1,1,1,1,1,1,0,1], summary: "Reg + Th · L123 · R123 · Pk" }
      ]
    },

    altosax: {
      key: "altosax",
      name: "Alto Saxophone",
      shortName: "Alto Sax",
      href: "altosax-practice.html",
      family: "woodwinds",
      familyLabel: "Woodwinds",
      keyLabel: "E♭",
      clef: "treble",
      clefLabel: "Treble Clef",
      transpose: 9,
      fftSize: 2048,
      minFreq: 130,
      maxFreq: 850,
      fingeringType: "sax",
      hasPinky: false,
      fingeringTitle: "Key Fingering",
      scaleName: "B♭ Concert Scale",
      // keys: [Oct, L1, L2, L3, R1, R2, R3]
      scale: [
        { name: "G",  displayName: "G",  letter: "G", acc: "",  octave: 4, degree: 1, concert: "B♭3", frequency: 233.08, keys: [0,1,1,1,0,0,0], summary: "L123" },
        { name: "A",  displayName: "A",  letter: "A", acc: "",  octave: 4, degree: 2, concert: "C4",  frequency: 261.63, keys: [0,1,1,0,0,0,0], summary: "L12" },
        { name: "B",  displayName: "B",  letter: "B", acc: "",  octave: 4, degree: 3, concert: "D4",  frequency: 293.66, keys: [0,1,0,0,0,0,0], summary: "L1" },
        { name: "C",  displayName: "C",  letter: "C", acc: "",  octave: 5, degree: 4, concert: "E♭4", frequency: 311.13, keys: [0,0,1,0,0,0,0], summary: "L2 (Middle)" },
        { name: "D",  displayName: "D",  letter: "D", acc: "",  octave: 5, degree: 5, concert: "F4",  frequency: 349.23, keys: [1,1,1,1,1,1,1], summary: "Oct · L123 · R123" },
        { name: "E",  displayName: "E",  letter: "E", acc: "",  octave: 5, degree: 6, concert: "G4",  frequency: 392.00, keys: [1,1,1,1,1,1,0], summary: "Oct · L123 · R12" },
        { name: "F#", displayName: "F♯", letter: "F", acc: "♯", octave: 5, degree: 7, concert: "A4",  frequency: 440.00, keys: [1,1,1,1,0,1,0], summary: "Oct · L123 · R2" },
        { name: "G",  displayName: "G",  letter: "G", acc: "",  octave: 5, degree: 8, concert: "B♭4", frequency: 466.16, keys: [1,1,1,1,0,0,0], summary: "Oct · L123" }
      ]
    },

    tenorsax: {
      key: "tenorsax",
      name: "Tenor Saxophone",
      shortName: "Tenor Sax",
      href: "tenorsax-practice.html",
      family: "woodwinds",
      familyLabel: "Woodwinds",
      keyLabel: "B♭",
      clef: "treble",
      clefLabel: "Treble Clef",
      transpose: 14,
      fftSize: 4096,
      minFreq: 90,
      maxFreq: 600,
      fingeringType: "sax",
      hasPinky: true,
      fingeringTitle: "Key Fingering",
      scaleName: "B♭ Concert Scale",
      // keys: [Oct, L1, L2, L3, R1, R2, R3, Pinky]
      scale: [
        { name: "C", displayName: "C", letter: "C", acc: "", octave: 4, degree: 1, concert: "B♭2", frequency: 116.54, keys: [0,1,1,1,1,1,1,1], summary: "L123 · R123 · Pk" },
        { name: "D", displayName: "D", letter: "D", acc: "", octave: 4, degree: 2, concert: "C3",  frequency: 130.81, keys: [0,1,1,1,1,1,1,0], summary: "L123 · R123" },
        { name: "E", displayName: "E", letter: "E", acc: "", octave: 4, degree: 3, concert: "D3",  frequency: 146.83, keys: [0,1,1,1,1,1,0,0], summary: "L123 · R12" },
        { name: "F", displayName: "F", letter: "F", acc: "", octave: 4, degree: 4, concert: "E♭3", frequency: 155.56, keys: [0,1,1,1,1,0,0,0], summary: "L123 · R1" },
        { name: "G", displayName: "G", letter: "G", acc: "", octave: 4, degree: 5, concert: "F3",  frequency: 174.61, keys: [0,1,1,1,0,0,0,0], summary: "L123" },
        { name: "A", displayName: "A", letter: "A", acc: "", octave: 4, degree: 6, concert: "G3",  frequency: 196.00, keys: [0,1,1,0,0,0,0,0], summary: "L12" },
        { name: "B", displayName: "B", letter: "B", acc: "", octave: 4, degree: 7, concert: "A3",  frequency: 220.00, keys: [0,1,0,0,0,0,0,0], summary: "L1" },
        { name: "C", displayName: "C", letter: "C", acc: "", octave: 5, degree: 8, concert: "B♭3", frequency: 233.08, keys: [0,0,1,0,0,0,0,0], summary: "L2 (Middle)" }
      ]
    },

    trumpet: {
      key: "trumpet",
      name: "Trumpet",
      shortName: "Trumpet",
      href: "trumpet-practice.html",
      family: "brass",
      familyLabel: "Brass",
      keyLabel: "B♭",
      clef: "treble",
      clefLabel: "Treble Clef",
      transpose: 2,
      fftSize: 2048,
      minFreq: 150,
      maxFreq: 950,
      fingeringType: "valves",
      fingeringTitle: "Valve Fingering",
      scaleName: "B♭ Concert Scale",
      scale: [
        { name: "C", displayName: "C", letter: "C", acc: "", octave: 4, degree: 1, concert: "B♭3", frequency: 233.08, valves: [0,0,0], summary: valveSummary([0,0,0]) },
        { name: "D", displayName: "D", letter: "D", acc: "", octave: 4, degree: 2, concert: "C4",  frequency: 261.63, valves: [1,0,1], summary: valveSummary([1,0,1]) },
        { name: "E", displayName: "E", letter: "E", acc: "", octave: 4, degree: 3, concert: "D4",  frequency: 293.66, valves: [1,1,0], summary: valveSummary([1,1,0]) },
        { name: "F", displayName: "F", letter: "F", acc: "", octave: 4, degree: 4, concert: "E♭4", frequency: 311.13, valves: [1,0,0], summary: valveSummary([1,0,0]) },
        { name: "G", displayName: "G", letter: "G", acc: "", octave: 4, degree: 5, concert: "F4",  frequency: 349.23, valves: [0,0,0], summary: valveSummary([0,0,0]) },
        { name: "A", displayName: "A", letter: "A", acc: "", octave: 4, degree: 6, concert: "G4",  frequency: 392.00, valves: [1,1,0], summary: valveSummary([1,1,0]) },
        { name: "B", displayName: "B", letter: "B", acc: "", octave: 4, degree: 7, concert: "A4",  frequency: 440.00, valves: [0,1,0], summary: valveSummary([0,1,0]) },
        { name: "C", displayName: "C", letter: "C", acc: "", octave: 5, degree: 8, concert: "B♭4", frequency: 466.16, valves: [0,0,0], summary: valveSummary([0,0,0]) }
      ]
    },

    trombone: {
      key: "trombone",
      name: "Trombone",
      shortName: "Trombone",
      href: "trombone-practice.html",
      family: "brass",
      familyLabel: "Brass",
      keyLabel: "C",
      clef: "bass",
      clefLabel: "Bass Clef",
      transpose: 0,
      fftSize: 4096,
      minFreq: 80,
      maxFreq: 520,
      fingeringType: "slide",
      fingeringTitle: "Slide Position",
      scaleName: "B♭ Concert Scale",
      scale: [
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 2, degree: 1, concert: "B♭2", frequency: 116.54, position: 1, summary: ordinal(1) },
        { name: "C",  displayName: "C",  letter: "C", acc: "",  octave: 3, degree: 2, concert: "C3",  frequency: 130.81, position: 6, summary: ordinal(6) },
        { name: "D",  displayName: "D",  letter: "D", acc: "",  octave: 3, degree: 3, concert: "D3",  frequency: 146.83, position: 4, summary: ordinal(4) },
        { name: "Eb", displayName: "E♭", letter: "E", acc: "♭", octave: 3, degree: 4, concert: "E♭3", frequency: 155.56, position: 3, summary: ordinal(3) },
        { name: "F",  displayName: "F",  letter: "F", acc: "",  octave: 3, degree: 5, concert: "F3",  frequency: 174.61, position: 1, summary: ordinal(1) },
        { name: "G",  displayName: "G",  letter: "G", acc: "",  octave: 3, degree: 6, concert: "G3",  frequency: 196.00, position: 4, summary: ordinal(4) },
        { name: "A",  displayName: "A",  letter: "A", acc: "",  octave: 3, degree: 7, concert: "A3",  frequency: 220.00, position: 2, summary: ordinal(2) },
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 3, degree: 8, concert: "B♭3", frequency: 233.08, position: 1, summary: ordinal(1) }
      ]
    },

    baritone: {
      key: "baritone",
      name: "Baritone",
      shortName: "Baritone",
      href: "baritone-practice.html",
      family: "brass",
      familyLabel: "Brass",
      keyLabel: "C",
      clef: "bass",
      clefLabel: "Bass Clef",
      transpose: 0,
      fftSize: 4096,
      minFreq: 80,
      maxFreq: 520,
      fingeringType: "valves",
      fingeringTitle: "Valve Fingering",
      scaleName: "B♭ Concert Scale",
      scale: [
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 2, degree: 1, concert: "B♭2", frequency: 116.54, valves: [0,0,0], summary: valveSummary([0,0,0]) },
        { name: "C",  displayName: "C",  letter: "C", acc: "",  octave: 3, degree: 2, concert: "C3",  frequency: 130.81, valves: [1,0,1], summary: valveSummary([1,0,1]) },
        { name: "D",  displayName: "D",  letter: "D", acc: "",  octave: 3, degree: 3, concert: "D3",  frequency: 146.83, valves: [1,1,0], summary: valveSummary([1,1,0]) },
        { name: "Eb", displayName: "E♭", letter: "E", acc: "♭", octave: 3, degree: 4, concert: "E♭3", frequency: 155.56, valves: [1,0,0], summary: valveSummary([1,0,0]) },
        { name: "F",  displayName: "F",  letter: "F", acc: "",  octave: 3, degree: 5, concert: "F3",  frequency: 174.61, valves: [0,0,0], summary: valveSummary([0,0,0]) },
        { name: "G",  displayName: "G",  letter: "G", acc: "",  octave: 3, degree: 6, concert: "G3",  frequency: 196.00, valves: [1,1,0], summary: valveSummary([1,1,0]) },
        { name: "A",  displayName: "A",  letter: "A", acc: "",  octave: 3, degree: 7, concert: "A3",  frequency: 220.00, valves: [0,1,0], summary: valveSummary([0,1,0]) },
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 3, degree: 8, concert: "B♭3", frequency: 233.08, valves: [0,0,0], summary: valveSummary([0,0,0]) }
      ]
    },

    tuba: {
      key: "tuba",
      name: "Tuba",
      shortName: "Tuba",
      href: "tuba-practice.html",
      family: "brass",
      familyLabel: "Brass",
      keyLabel: "C",
      clef: "bass",
      clefLabel: "Bass Clef",
      transpose: 0,
      fftSize: 8192,
      minFreq: 45,
      maxFreq: 320,
      fingeringType: "valves",
      fingeringTitle: "Valve Fingering",
      scaleName: "B♭ Concert Scale",
      scale: [
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 1, degree: 1, concert: "B♭1", frequency: 58.27,  valves: [0,0,0], summary: valveSummary([0,0,0]) },
        { name: "C",  displayName: "C",  letter: "C", acc: "",  octave: 2, degree: 2, concert: "C2",  frequency: 65.41,  valves: [1,0,1], summary: valveSummary([1,0,1]) },
        { name: "D",  displayName: "D",  letter: "D", acc: "",  octave: 2, degree: 3, concert: "D2",  frequency: 73.42,  valves: [1,1,0], summary: valveSummary([1,1,0]) },
        { name: "Eb", displayName: "E♭", letter: "E", acc: "♭", octave: 2, degree: 4, concert: "E♭2", frequency: 77.78,  valves: [1,0,0], summary: valveSummary([1,0,0]) },
        { name: "F",  displayName: "F",  letter: "F", acc: "",  octave: 2, degree: 5, concert: "F2",  frequency: 87.31,  valves: [0,0,0], summary: valveSummary([0,0,0]) },
        { name: "G",  displayName: "G",  letter: "G", acc: "",  octave: 2, degree: 6, concert: "G2",  frequency: 98.00,  valves: [1,1,0], summary: valveSummary([1,1,0]) },
        { name: "A",  displayName: "A",  letter: "A", acc: "",  octave: 2, degree: 7, concert: "A2",  frequency: 110.00, valves: [0,1,0], summary: valveSummary([0,1,0]) },
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 2, degree: 8, concert: "B♭2", frequency: 116.54, valves: [0,0,0], summary: valveSummary([0,0,0]) }
      ]
    },

    bass: {
      key: "bass",
      name: "Bass Guitar",
      shortName: "Bass Guitar",
      href: "bass-practice.html",
      family: "rhythm",
      familyLabel: "Rhythm & Keys",
      keyLabel: "C",
      clef: "bass",
      clefLabel: "Bass Clef",
      transpose: 0,
      fftSize: 8192,
      minFreq: 45,
      maxFreq: 320,
      fingeringType: "fretboard",
      fingeringTitle: "Fretboard Position",
      scaleName: "B♭ Concert Scale",
      // strIndex: 0=G (top), 1=D, 2=A, 3=E (bottom)
      scale: [
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 1, degree: 1, concert: "B♭1", frequency: 58.27,  strIndex: 2, fret: 1, summary: "A String · Fret 1" },
        { name: "C",  displayName: "C",  letter: "C", acc: "",  octave: 2, degree: 2, concert: "C2",  frequency: 65.41,  strIndex: 2, fret: 3, summary: "A String · Fret 3" },
        { name: "D",  displayName: "D",  letter: "D", acc: "",  octave: 2, degree: 3, concert: "D2",  frequency: 73.42,  strIndex: 1, fret: 0, summary: "D String · Open" },
        { name: "Eb", displayName: "E♭", letter: "E", acc: "♭", octave: 2, degree: 4, concert: "E♭2", frequency: 77.78,  strIndex: 1, fret: 1, summary: "D String · Fret 1" },
        { name: "F",  displayName: "F",  letter: "F", acc: "",  octave: 2, degree: 5, concert: "F2",  frequency: 87.31,  strIndex: 1, fret: 3, summary: "D String · Fret 3" },
        { name: "G",  displayName: "G",  letter: "G", acc: "",  octave: 2, degree: 6, concert: "G2",  frequency: 98.00,  strIndex: 0, fret: 0, summary: "G String · Open" },
        { name: "A",  displayName: "A",  letter: "A", acc: "",  octave: 2, degree: 7, concert: "A2",  frequency: 110.00, strIndex: 0, fret: 2, summary: "G String · Fret 2" },
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 2, degree: 8, concert: "B♭2", frequency: 116.54, strIndex: 0, fret: 3, summary: "G String · Fret 3" }
      ]
    },

    piano: {
      key: "piano",
      name: "Piano",
      shortName: "Piano",
      href: "piano-practice.html",
      family: "rhythm",
      familyLabel: "Rhythm & Keys",
      keyLabel: "C",
      clef: "treble",
      clefLabel: "Treble Clef",
      transpose: 0,
      fftSize: 2048,
      minFreq: 180,
      maxFreq: 1050,
      fingeringType: "piano",
      fingeringTitle: "Right Hand Fingering",
      scaleName: "C Major Scale",
      // Preserves Piano's pedagogical 5-note (1-2-3-4-5) vs 8-note thumb-tuck (1-2-3-1-2-3-4-5) fingerings
      scale: [
        { name: "C", displayName: "C", letter: "C", acc: "", octave: 4, degree: 1, concert: "C4", frequency: 261.63, keyId: "C4", finger5: 1, finger8: 1, summary: "Thumb (1)" },
        { name: "D", displayName: "D", letter: "D", acc: "", octave: 4, degree: 2, concert: "D4", frequency: 293.66, keyId: "D4", finger5: 2, finger8: 2, summary: "Finger 2" },
        { name: "E", displayName: "E", letter: "E", acc: "", octave: 4, degree: 3, concert: "E4", frequency: 329.63, keyId: "E4", finger5: 3, finger8: 3, summary: "Finger 3" },
        { name: "F", displayName: "F", letter: "F", acc: "", octave: 4, degree: 4, concert: "F4", frequency: 349.23, keyId: "F4", finger5: 4, finger8: 1, summary: "Finger 4 / Thumb (1)" },
        { name: "G", displayName: "G", letter: "G", acc: "", octave: 4, degree: 5, concert: "G4", frequency: 392.00, keyId: "G4", finger5: 5, finger8: 2, summary: "Finger 5 / Finger 2" },
        { name: "A", displayName: "A", letter: "A", acc: "", octave: 4, degree: 6, concert: "A4", frequency: 440.00, keyId: "A4", finger5: 3, finger8: 3, summary: "Finger 3" },
        { name: "B", displayName: "B", letter: "B", acc: "", octave: 4, degree: 7, concert: "B4", frequency: 493.88, keyId: "B4", finger5: 4, finger8: 4, summary: "Finger 4" },
        { name: "C", displayName: "C", letter: "C", acc: "", octave: 5, degree: 8, concert: "C5", frequency: 523.25, keyId: "C5", finger5: 5, finger8: 5, summary: "Pinky (5)" }
      ],
      // Concert Bb Major for Band Song Studio play-along
      songScale: [
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 3, degree: 1, concert: "B♭3", frequency: 233.08, keyId: "Bb3", finger5: 2, finger8: 2, summary: "B♭ · Finger 2" },
        { name: "C",  displayName: "C",  letter: "C", acc: "",  octave: 4, degree: 2, concert: "C4",  frequency: 261.63, keyId: "C4",  finger5: 1, finger8: 1, summary: "C · Thumb (1)" },
        { name: "D",  displayName: "D",  letter: "D", acc: "",  octave: 4, degree: 3, concert: "D4",  frequency: 293.66, keyId: "D4",  finger5: 2, finger8: 2, summary: "D · Finger 2" },
        { name: "Eb", displayName: "E♭", letter: "E", acc: "♭", octave: 4, degree: 4, concert: "E♭4", frequency: 311.13, keyId: "Eb4", finger5: 3, finger8: 3, summary: "E♭ · Finger 3" },
        { name: "F",  displayName: "F",  letter: "F", acc: "",  octave: 4, degree: 5, concert: "F4",  frequency: 349.23, keyId: "F4",  finger5: 1, finger8: 1, summary: "F · Thumb (1)" },
        { name: "G",  displayName: "G",  letter: "G", acc: "",  octave: 4, degree: 6, concert: "G4",  frequency: 392.00, keyId: "G4",  finger5: 2, finger8: 2, summary: "G · Finger 2" },
        { name: "A",  displayName: "A",  letter: "A", acc: "",  octave: 4, degree: 7, concert: "A4",  frequency: 440.00, keyId: "A4",  finger5: 3, finger8: 3, summary: "A · Finger 3" },
        { name: "Bb", displayName: "B♭", letter: "B", acc: "♭", octave: 4, degree: 8, concert: "B♭4", frequency: 466.16, keyId: "Bb4", finger5: 4, finger8: 4, summary: "B♭ · Finger 4" }
      ]
    }
  };

  const INSTRUMENT_ORDER = [
    "flute", "clarinet", "altosax", "tenorsax",
    "trumpet", "trombone", "baritone", "tuba",
    "bass", "piano"
  ];

  const FAMILIES = [
    { key: "woodwinds", label: "Woodwinds", keys: ["flute", "clarinet", "altosax", "tenorsax"] },
    { key: "brass", label: "Brass", keys: ["trumpet", "trombone", "baritone", "tuba"] },
    { key: "rhythm", label: "Rhythm & Keys", keys: ["bass", "piano"] }
  ];

  BS.INSTRUMENTS = INSTRUMENTS;
  BS.INSTRUMENT_ORDER = INSTRUMENT_ORDER;
  BS.FAMILIES = FAMILIES;
  BS.getInstrument = function (key) {
    return INSTRUMENTS[key] || INSTRUMENTS.trumpet;
  };
  BS.getNoteSummary = function (inst, note, range) {
    if (inst.key === "piano" && note.finger5 && note.finger8) {
      const f = range === 5 ? note.finger5 : note.finger8;
      if (f === 1) return "Thumb (1)";
      if (f === 5) return "Pinky (5)";
      return "Finger " + f;
    }
    return note.summary || "";
  };
})(typeof window !== "undefined" ? window : globalThis);
