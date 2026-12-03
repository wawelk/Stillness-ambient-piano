import { mod12 } from './notes.js';
import { buildChordVoicing, CHORD_FORMULAS } from './chords.js';

/**
 * Compute voice-leading distance (sum of semitone displacements) between two RH note arrays.
 */
export function voiceLeadingDistance(notesA, notesB) {
  if (!notesA.length || !notesB.length) return 0;
  // Pair notes by sorted index; if lengths differ, compare each note in B to closest in A
  if (notesA.length === notesB.length) {
    let total = 0;
    for (let i = 0; i < notesA.length; i++) {
      total += Math.abs(notesA[i] - notesB[i]);
    }
    return total;
  }
  let total = 0;
  for (const nb of notesB) {
    let minD = Infinity;
    for (const na of notesA) {
      const d = Math.abs(na - nb);
      if (d < minD) minD = d;
    }
    total += minD;
  }
  return total;
}

/**
 * Compute common pitch classes and moving notes between two voicings.
 */
export function analyzeTransition(fromVoicing, toVoicing) {
  if (!fromVoicing) {
    return {
      distance: 0,
      commonPcs: [],
      commonMidis: [],
      movingMidis: [...toVoicing.rhNotes]
    };
  }
  const fromPcSet = new Set(fromVoicing.rhNotes.map(mod12));
  const fromMidiSet = new Set(fromVoicing.rhNotes);

  const commonPcs = [];
  const commonMidis = [];
  const movingMidis = [];

  for (const m of toVoicing.rhNotes) {
    const pc = mod12(m);
    if (fromMidiSet.has(m)) {
      commonMidis.push(m);
      if (!commonPcs.includes(pc)) commonPcs.push(pc);
    } else if (fromPcSet.has(pc)) {
      if (!commonPcs.includes(pc)) commonPcs.push(pc);
      movingMidis.push(m);
    } else {
      movingMidis.push(m);
    }
  }

  return {
    distance: voiceLeadingDistance(fromVoicing.rhNotes, toVoicing.rhNotes),
    commonPcs,
    commonMidis,
    movingMidis
  };
}

/**
 * Given a list of chord specs, choose smooth minimal-movement inversions for each chord.
 * `startInversion` controls the inversion of the first chord (default 0 = Root, or 1/2).
 */
export function solveVoiceLeading(chordSpecs, { startInversion = 0, centerMidi = 67 } = {}) {
  if (!chordSpecs.length) return [];

  const solved = [];
  for (let i = 0; i < chordSpecs.length; i++) {
    const spec = chordSpecs[i];
    if (i === 0) {
      const first = buildChordVoicing({ ...spec, inversion: startInversion, centerMidi });
      solved.push({ ...first, transition: analyzeTransition(null, first) });
      continue;
    }

    const prev = solved[i - 1];
    const prevAvg = prev.rhNotes.reduce((a, b) => a + b, 0) / prev.rhNotes.length;
    const formula = CHORD_FORMULAS[spec.quality] || CHORD_FORMULAS.maj;
    const invCount = Math.min(formula.intervals.length, 4);

    let bestVoicing = null;
    let bestScore = Infinity;

    for (let inv = 0; inv < invCount; inv++) {
      // Evaluate candidate centered near the previous chord's register
      const candidate = buildChordVoicing({
        ...spec,
        inversion: inv,
        centerMidi: prevAvg
      });

      const dist = voiceLeadingDistance(prev.rhNotes, candidate.rhNotes);
      // Slight gentle pull back toward centerMidi so long loops don't drift too high/low
      const candAvg = candidate.rhNotes.reduce((a, b) => a + b, 0) / candidate.rhNotes.length;
      const driftPenalty = Math.abs(candAvg - centerMidi) * 0.25;
      // Reward exact shared MIDI notes (common tones held in place)
      const sharedMidis = candidate.rhNotes.filter((n) => prev.rhNotes.includes(n)).length;
      const score = dist + driftPenalty - sharedMidis * 0.8;

      if (score < bestScore) {
        bestScore = score;
        bestVoicing = candidate;
      }
    }

    solved.push({
      ...bestVoicing,
      transition: analyzeTransition(prev, bestVoicing)
    });
  }

  return solved;
}
