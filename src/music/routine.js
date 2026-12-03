import { ALL_KEYS, formatKeyLabel, prefersFlats } from './notes.js';
import { getAllInversions } from './chords.js';
import { AMBIENT_PROGRESSIONS, getProgressionsByMode, realizeProgression } from './progressions.js';

export const DRIFT_PROMPTS = [
  {
    title: 'Soft Rolled Chords',
    instruction: 'Roll each right-hand inversion gently from bottom to top, letting the sustain pedal bloom before changing chords.'
  },
  {
    title: 'High Pedal Shimmer',
    instruction: 'Hold or lightly repeat the 5th of the key on top of every chord while your lower fingers shift through the inversions.'
  },
  {
    title: 'Open Fifths in the Left Hand',
    instruction: 'Pair each right-hand inversion with a wide root + 5th pulse in the left hand, keeping dynamics whisper-quiet.'
  },
  {
    title: 'Broken 1–3–2–3 Arpeggio',
    instruction: 'Instead of playing block chords, play the notes of each inversion one by one in a slow, unhurried pattern.'
  },
  {
    title: 'Space Between Breaths',
    instruction: 'Play each chord once, listen to the decay for four full beats, and move only the voices that need to change.'
  }
];

/**
 * Simple deterministic integer hash from a YYYY-MM-DD date string.
 */
export function dateToSeed(dateStr) {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = ((hash << 5) - hash) + dateStr.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getTodayDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Generate a complete 15-minute (900-second) 4-block daily routine.
 * Alternates Major and Minor keys deterministically by date, or respects explicit overrides.
 */
export function generateDailyRoutine({
  dateStr = getTodayDateString(),
  tier = 'triads',
  modeOverride = null,
  keyPcOverride = null,
  progressionIdOverride = null,
  startInversion = null
} = {}) {
  const seed = dateToSeed(dateStr);
  // Alternate major and minor day-by-day using day number
  const dayNum = Math.floor(new Date(`${dateStr}T12:00:00`).getTime() / 86400000);
  const mode = modeOverride || (Math.abs(dayNum) % 2 === 0 ? 'major' : 'minor');

  const keyEntry = keyPcOverride !== null
    ? (ALL_KEYS.find((k) => k.pc === keyPcOverride) || ALL_KEYS[0])
    : ALL_KEYS[seed % ALL_KEYS.length];
  const keyPc = keyEntry.pc;
  const useFlats = prefersFlats(keyPc, mode);

  const pool = getProgressionsByMode(mode);
  const progression = progressionIdOverride
    ? (AMBIENT_PROGRESSIONS.find((p) => p.id === progressionIdOverride) || pool[0])
    : pool[Math.floor(seed / 3) % pool.length];

  const chosenStartInv = startInversion !== null ? startInversion : (seed % 3);
  const voicings = realizeProgression(progression, {
    keyPc,
    tier,
    startInversion: chosenStartInv
  });

  // Block 1 (3 min / 180s): Tonic + secondary chord across Root, 1st, 2nd inversions
  const tonicStep = progression.steps.find((s) => s.offset === 0) || progression.steps[0];
  const tonicQuality = tier === 'lush' ? tonicStep.lush : tier === 'ambient' ? tonicStep.ambient : tonicStep.triad;
  const tonicInversions = getAllInversions({
    rootPc: keyPc,
    quality: tonicQuality,
    roman: mode === 'minor' ? 'i' : 'I',
    useFlats
  }).slice(0, 3);

  const companionChord = voicings.find((v) => v.rootPc !== keyPc) || voicings[1];
  const companionInversions = getAllInversions({
    rootPc: companionChord.rootPc,
    quality: companionChord.quality,
    roman: companionChord.roman,
    useFlats
  }).slice(0, 3);

  const warmupChords = [...tonicInversions, ...companionInversions];

  // Block 2 (4 min / 240s): Voice-leading pairs (consecutive 2-chord transitions)
  const pairs = [];
  for (let i = 0; i < voicings.length; i++) {
    const from = voicings[i];
    const to = voicings[(i + 1) % voicings.length];
    pairs.push({
      id: `pair-${i}`,
      label: `${from.symbol} → ${to.symbol}`,
      chords: [from, to]
    });
  }

  // Block 4 (3 min / 180s): Ambient Drift prompt
  const driftPrompt = DRIFT_PROMPTS[seed % DRIFT_PROMPTS.length];

  const blocks = [
    {
      id: 'warmup',
      index: 0,
      title: 'Inversion Warm-Up',
      shortTitle: 'Warm-Up',
      durationSec: 180,
      subtitle: `Ground your hands in ${formatKeyLabel(keyPc, mode)} across Root, 1st, and 2nd inversions.`,
      chords: warmupChords
    },
    {
      id: 'pairs',
      index: 1,
      title: 'Voice-Leading Pairs',
      shortTitle: 'Voice Leading',
      durationSec: 240,
      subtitle: 'Feel how common tones stay anchored while only 1 or 2 fingers move.',
      pairs,
      chords: voicings
    },
    {
      id: 'progression',
      index: 2,
      title: 'Ambient Progression',
      shortTitle: 'Progression',
      durationSec: 300,
      subtitle: `Loop "${progression.name}" slowly (${progression.bpm} BPM) using smooth inversions.`,
      chords: voicings
    },
    {
      id: 'drift',
      index: 3,
      title: 'Ambient Drift',
      shortTitle: 'Drift',
      durationSec: 180,
      subtitle: 'Breathe, listen to the reverb tail, and explore texture over today’s cycle.',
      prompt: driftPrompt,
      chords: voicings
    }
  ];

  const totalDurationSec = blocks.reduce((sum, b) => sum + b.durationSec, 0);

  return {
    dateStr,
    keyPc,
    mode,
    keyLabel: formatKeyLabel(keyPc, mode),
    tier,
    startInversion: chosenStartInv,
    progression,
    voicings,
    blocks,
    totalDurationSec
  };
}
