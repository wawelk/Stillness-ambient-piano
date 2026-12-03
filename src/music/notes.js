/**
 * Pitch, note naming, key signature spelling, and MIDI math utilities.
 */

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT_NAMES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export const DISPLAY_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const DISPLAY_FLAT  = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

// Keys that conventionally use flat spelling
const FLAT_MAJOR_KEYS = new Set([5, 10, 3, 8, 1, 6]); // F, Bb, Eb, Ab, Db, Gb
const FLAT_MINOR_KEYS = new Set([2, 7, 0, 5, 10, 3]); // Dm, Gm, Cm, Fm, Bbm, Ebm

// Ordered circle-of-fifths keys for balanced daily rotation
export const ALL_KEYS = [
  { pc: 0,  majorName: 'C',  minorName: 'C'  },
  { pc: 7,  majorName: 'G',  minorName: 'G'  },
  { pc: 2,  majorName: 'D',  minorName: 'D'  },
  { pc: 9,  majorName: 'A',  minorName: 'A'  },
  { pc: 4,  majorName: 'E',  minorName: 'E'  },
  { pc: 11, majorName: 'B',  minorName: 'B'  },
  { pc: 5,  majorName: 'F',  minorName: 'F'  },
  { pc: 10, majorName: 'Bb', minorName: 'Bb' },
  { pc: 3,  majorName: 'Eb', minorName: 'Eb' },
  { pc: 8,  majorName: 'Ab', minorName: 'G#' },
  { pc: 1,  majorName: 'Db', minorName: 'C#' },
  { pc: 6,  majorName: 'Gb', minorName: 'F#' }
];

export function mod12(n) {
  return ((n % 12) + 12) % 12;
}

export function prefersFlats(keyPc, mode = 'major') {
  const pc = mod12(keyPc);
  return mode === 'minor' ? FLAT_MINOR_KEYS.has(pc) : FLAT_MAJOR_KEYS.has(pc);
}

export function pcToName(pc, useFlats = false, pretty = true) {
  const idx = mod12(pc);
  if (pretty) {
    return useFlats ? DISPLAY_FLAT[idx] : DISPLAY_SHARP[idx];
  }
  return useFlats ? FLAT_NAMES[idx] : SHARP_NAMES[idx];
}

export function midiToName(midi, useFlats = false, pretty = true) {
  const octave = Math.floor(midi / 12) - 1;
  return `${pcToName(midi, useFlats, pretty)}${octave}`;
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function isBlackKey(midi) {
  const pc = mod12(midi);
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

export function formatKeyLabel(keyPc, mode = 'major') {
  const flats = prefersFlats(keyPc, mode);
  const root = pcToName(keyPc, flats, true);
  return `${root} ${mode === 'minor' ? 'Minor' : 'Major'}`;
}
