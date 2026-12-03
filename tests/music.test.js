import { mod12, prefersFlats, pcToName, midiToName, midiToFreq, formatKeyLabel } from '../src/music/notes.js';
import { buildChordVoicing, getAllInversions } from '../src/music/chords.js';
import { voiceLeadingDistance, solveVoiceLeading, analyzeTransition } from '../src/music/voiceLeading.js';
import { AMBIENT_PROGRESSIONS, getProgressionsByMode, realizeProgression } from '../src/music/progressions.js';
import { evaluatePlayedNotes } from '../src/music/matcher.js';
import { generateDailyRoutine } from '../src/music/routine.js';

const results = [];

function test(name, fn) {
  try {
    fn();
    results.push({ name, passed: true });
  } catch (err) {
    results.push({ name, passed: false, error: err.message || String(err) });
  }
}

function assertEqual(actual, expected, msg = '') {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    throw new Error(`${msg ? msg + ': ' : ''}expected ${b}, got ${a}`);
  }
}

function assert(cond, msg = 'Assertion failed') {
  if (!cond) throw new Error(msg);
}

export function runMusicTests() {
  results.length = 0;

  test('Note spelling respects major & minor key signatures', () => {
    assertEqual(prefersFlats(5, 'major'), true, 'F major uses flats');
    assertEqual(prefersFlats(7, 'major'), false, 'G major uses sharps');
    assertEqual(prefersFlats(2, 'minor'), true, 'D minor uses flats');
    assertEqual(prefersFlats(4, 'minor'), false, 'E minor uses sharps');
    assertEqual(pcToName(1, true, true), 'D♭');
    assertEqual(pcToName(1, false, true), 'C♯');
    assertEqual(midiToName(60, false, true), 'C4');
    assertEqual(Math.round(midiToFreq(69)), 440, 'A4 = 440Hz');
    assertEqual(formatKeyLabel(3, 'major'), 'E♭ Major');
    assertEqual(formatKeyLabel(6, 'minor'), 'F♯ Minor');
  });

  test('Chord inversions generate correct pitch classes and ascending notes', () => {
    const invs = getAllInversions({ rootPc: 0, quality: 'maj', useFlats: false });
    assertEqual(invs.length, 3, 'Triad has 3 inversions');
    assertEqual(invs[0].bottomRhPc, 0, 'Root position has C on bottom');
    assertEqual(invs[1].bottomRhPc, 4, '1st inversion has E on bottom');
    assertEqual(invs[2].bottomRhPc, 7, '2nd inversion has G on bottom');
    for (const v of invs) {
      assert(v.rhNotes[0] < v.rhNotes[1] && v.rhNotes[1] < v.rhNotes[2], 'RH notes strictly ascending');
      assert(v.bassMidi < v.rhNotes[0], 'Bass note below RH voicing');
    }
  });

  test('Progressive voicing tiers upgrade chord qualities cleanly', () => {
    const prog = AMBIENT_PROGRESSIONS.find((p) => p.id === 'maj-still-horizon');
    const t1 = realizeProgression(prog, { keyPc: 0, tier: 'triads' });
    const t2 = realizeProgression(prog, { keyPc: 0, tier: 'ambient' });
    const t3 = realizeProgression(prog, { keyPc: 0, tier: 'lush' });

    assertEqual(t1[0].quality, 'maj');
    assertEqual(t2[0].quality, 'add9');
    assertEqual(t3[0].quality, 'maj7');
    assertEqual(t1[0].rhNotes.length, 3);
    assertEqual(t2[0].rhNotes.length, 4);
    assertEqual(t3[0].rhNotes.length, 4);
  });

  test('Voice-leading solver minimizes hand movement and detects common tones', () => {
    const prog = AMBIENT_PROGRESSIONS.find((p) => p.id === 'min-velvet-mist');
    const voicings = realizeProgression(prog, { keyPc: 9, tier: 'triads', startInversion: 0 }); // A minor: Am - F - C - G
    assertEqual(voicings.length, 4);
    // Am (A C E) -> F (A C F) shares A and C (2 common tones), distance should be tiny (<= 2 semitones)
    const amToF = analyzeTransition(voicings[0], voicings[1]);
    assert(amToF.commonPcs.length >= 2, `Expected >=2 common tones Am->F, got ${amToF.commonPcs.length}`);
    assert(amToF.distance <= 3, `Expected smooth voice leading Am->F (<=3), got ${amToF.distance}`);
  });

  test('Curated library includes both Major and Minor ambient progressions', () => {
    const majors = getProgressionsByMode('major');
    const minors = getProgressionsByMode('minor');
    assert(majors.length >= 5, 'At least 5 major progressions');
    assert(minors.length >= 5, 'At least 5 minor progressions');
  });

  test('MIDI chord matcher distinguishes exact inversion, wrong inversion, and partial input', () => {
    const target = buildChordVoicing({ rootPc: 0, quality: 'maj', inversion: 1, useFlats: false }); // C maj 1st inv: E G C
    // Exact RH 1st inversion (E4=64, G4=67, C5=72)
    const exactRes = evaluatePlayedNotes([64, 67, 72], target);
    assertEqual(exactRes.status, 'exact', 'Exact RH 1st inversion');

    // Exact two-hand (C3=48 bass + E4, G4, C5)
    const twoHandRes = evaluatePlayedNotes([48, 64, 67, 72], target);
    assertEqual(twoHandRes.status, 'exact', 'Exact two-hand with LH bass');

    // Wrong inversion: Root position (C4=60, E4=64, G4=67)
    const wrongInvRes = evaluatePlayedNotes([60, 64, 67], target);
    assertEqual(wrongInvRes.status, 'wrong-inversion', 'Right chord, wrong inversion');

    // Partial notes (E4, G4)
    const partialRes = evaluatePlayedNotes([64, 67], target);
    assertEqual(partialRes.status, 'partial', 'Partial chord');
    assertEqual(partialRes.missingPcs, [0], 'Missing C');
  });

  test('Daily 15-minute routine totals 900s, has 4 blocks, and alternates Major/Minor days', () => {
    const dayA = generateDailyRoutine({ dateStr: '2026-12-03', tier: 'ambient' });
    const dayB = generateDailyRoutine({ dateStr: '2026-12-04', tier: 'ambient' });

    assertEqual(dayA.totalDurationSec, 900, 'Total duration is 15 minutes (900s)');
    assertEqual(dayA.blocks.length, 4, '4 routine blocks');
    assert(dayA.mode !== dayB.mode, `Consecutive days alternate major/minor (${dayA.mode} vs ${dayB.mode})`);
    assert(dayA.blocks[0].chords.length >= 6, 'Warm-up includes 3 inversions x 2 chords');
    assertEqual(dayA.blocks[1].pairs.length, dayA.voicings.length, 'Voice-leading pairs cover full cycle');
    assert(Boolean(dayA.blocks[3].prompt && dayA.blocks[3].prompt.title), 'Ambient Drift has prompt');
  });

  return results;
}
