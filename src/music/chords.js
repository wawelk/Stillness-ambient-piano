import { mod12, pcToName, midiToName } from './notes.js';

/**
 * Chord quality definitions (semitone intervals from root).
 */
export const CHORD_FORMULAS = {
  maj:    { intervals: [0, 4, 7],       suffix: '' },
  min:    { intervals: [0, 3, 7],       suffix: 'm' },
  dim:    { intervals: [0, 3, 6],       suffix: '°' },
  sus2:   { intervals: [0, 2, 7],       suffix: 'sus2' },
  sus4:   { intervals: [0, 5, 7],       suffix: 'sus4' },
  add9:   { intervals: [0, 2, 4, 7],    suffix: 'add9' },
  madd9:  { intervals: [0, 2, 3, 7],    suffix: 'm(add9)' },
  maj7:   { intervals: [0, 4, 7, 11],   suffix: 'maj7' },
  min7:   { intervals: [0, 3, 7, 10],   suffix: 'm7' },
  dom7:   { intervals: [0, 4, 7, 10],   suffix: '7' },
  '7sus4':{ intervals: [0, 5, 7, 10],   suffix: '7sus4' },
  maj9:   { intervals: [0, 2, 4, 7, 11], suffix: 'maj9' },
  min9:   { intervals: [0, 2, 3, 7, 10], suffix: 'm9' }
};

export const VOICING_TIERS = [
  {
    id: 'triads',
    name: 'Pure Triads',
    shortName: 'Tier 1 · Triads',
    description: 'Clean 3-note major & minor triads focused on smooth inversions.'
  },
  {
    id: 'ambient',
    name: 'Ambient Color',
    shortName: 'Tier 2 · Ambient',
    description: 'Adds open sus2, sus4 & add9 resonance while keeping inversion clarity.'
  },
  {
    id: 'lush',
    name: 'Lush Extended',
    shortName: 'Tier 3 · Lush 7/9',
    description: 'Rich maj7, m7 & m9 voicings for cinematic felt-piano depth.'
  }
];

export const INVERSION_NAMES = ['Root Position', '1st Inversion', '2nd Inversion', '3rd Inversion'];
export const INVERSION_SHORT = ['Root', '1st inv', '2nd inv', '3rd inv'];

/**
 * Build a playable chord voicing for a given root pitch class, quality, and inversion.
 * Places right-hand notes near `centerMidi` (default 67 = G4) and adds a warm left-hand bass note.
 */
export function buildChordVoicing({
  rootPc,
  quality = 'maj',
  inversion = 0,
  bassPc = null,
  useFlats = false,
  centerMidi = 67,
  roman = ''
}) {
  const formula = CHORD_FORMULAS[quality] || CHORD_FORMULAS.maj;
  // For 5-note chords (maj9/min9), omit the 5th (7) in close inversions so 4-finger RH shapes stay comfortable
  const baseIntervals = formula.intervals.length > 4
    ? formula.intervals.filter((iv) => iv !== 7)
    : [...formula.intervals];

  const count = baseIntervals.length;
  const inv = ((inversion % count) + count) % count;

  // Rotate intervals for the requested inversion
  const rotated = [];
  for (let i = 0; i < count; i++) {
    const idx = (i + inv) % count;
    let semitone = baseIntervals[idx];
    if (i > 0) {
      while (semitone <= rotated[i - 1]) semitone += 12;
    }
    rotated.push(semitone);
  }

  // Place rotated voicing in the octave closest to centerMidi
  const rawNotes = rotated.map((iv) => 60 + mod12(rootPc) + iv);
  let bestNotes = rawNotes;
  let bestDist = Infinity;
  for (const shift of [-24, -12, 0, 12]) {
    const candidate = rawNotes.map((n) => n + shift);
    const avg = candidate.reduce((a, b) => a + b, 0) / candidate.length;
    // Keep right-hand strictly in a comfortable piano range (C4=60 to C6=84, soft floor G3=55)
    if (candidate[0] < 55 || candidate[candidate.length - 1] > 84) continue;
    const dist = Math.abs(avg - centerMidi);
    if (dist < bestDist) {
      bestDist = dist;
      bestNotes = candidate;
    }
  }

  // Warm left-hand bass note in F2 (41) – E3 (52)
  const effectiveBassPc = bassPc !== null ? mod12(bassPc) : mod12(rootPc);
  let bassMidi = 36 + effectiveBassPc;
  if (bassMidi < 41) bassMidi += 12;
  if (bassMidi > 54) bassMidi -= 12;

  const rootName = pcToName(rootPc, useFlats, true);
  const bassName = pcToName(effectiveBassPc, useFlats, true);
  const slash = bassPc !== null && mod12(bassPc) !== mod12(rootPc) ? `/${bassName}` : '';
  const symbol = `${rootName}${formula.suffix}${slash}`;

  return {
    rootPc: mod12(rootPc),
    bassPc: effectiveBassPc,
    quality,
    roman,
    symbol,
    inversion: inv,
    inversionName: INVERSION_NAMES[inv] || `${inv}th Inversion`,
    inversionShort: INVERSION_SHORT[inv] || `${inv}th inv`,
    bassMidi,
    rhNotes: bestNotes,
    allNotes: [bassMidi, ...bestNotes],
    rhPitchClasses: bestNotes.map(mod12),
    bottomRhPc: mod12(bestNotes[0]),
    noteNames: bestNotes.map((m) => midiToName(m, useFlats, true)),
    bassNoteName: midiToName(bassMidi, useFlats, true),
    useFlats
  };
}

/**
 * Return all available inversions (0 .. N-1) for a chord.
 */
export function getAllInversions(chordSpec) {
  const formula = CHORD_FORMULAS[chordSpec.quality] || CHORD_FORMULAS.maj;
  const count = Math.min(formula.intervals.length, 4);
  const result = [];
  for (let inv = 0; inv < count; inv++) {
    result.push(buildChordVoicing({ ...chordSpec, inversion: inv }));
  }
  return result;
}
