import { mod12, prefersFlats } from './notes.js';
import { solveVoiceLeading } from './voiceLeading.js';

/**
 * Curated Major & Minor Ambient Piano Progressions.
 * Each chord step defines:
 *   offset: semitones above key tonic
 *   bassOffset: optional slash bass semitones above key tonic
 *   roman: Roman numeral label
 *   triad: Tier 1 quality
 *   ambient: Tier 2 ambient color quality (sus2, sus4, add9, etc.)
 *   lush: Tier 3 extended quality (maj7, min7, maj9, min9, 7sus4)
 */
export const AMBIENT_PROGRESSIONS = [
  // ======================== MAJOR AMBIENT ========================
  {
    id: 'maj-still-horizon',
    mode: 'major',
    name: 'Still Horizon',
    mood: 'Warm, open & sunlit',
    bpm: 62,
    description: 'A spacious tonic-to-mediant drift that lets common tones ring like morning light.',
    steps: [
      { offset: 0, roman: 'I',   triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 4, roman: 'iii', triad: 'min', ambient: 'min',   lush: 'min7' },
      { offset: 9, roman: 'vi',  triad: 'min', ambient: 'madd9', lush: 'min7' },
      { offset: 5, roman: 'IV',  triad: 'maj', ambient: 'sus2',  lush: 'maj7' }
    ]
  },
  {
    id: 'maj-floating-lydian',
    mode: 'major',
    name: 'Floating Glass',
    mood: 'Weightless & dreamy',
    bpm: 58,
    description: 'Starts on the subdominant IV so the harmony feels suspended in mid-air before settling home.',
    steps: [
      { offset: 5, roman: 'IV', triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 0, roman: 'I',  triad: 'maj', ambient: 'sus2',  lush: 'maj7' },
      { offset: 7, roman: 'V',  triad: 'maj', ambient: 'sus4',  lush: '7sus4' },
      { offset: 9, roman: 'vi', triad: 'min', ambient: 'madd9', lush: 'min7' }
    ]
  },
  {
    id: 'maj-descending-rain',
    mode: 'major',
    name: 'Descending Rain',
    mood: 'Cinematic & tender',
    bpm: 60,
    description: 'A stepwise descending bass line underneath gentle right-hand inversions.',
    steps: [
      { offset: 0, roman: 'I',    triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 7, bassOffset: 11, roman: 'V/7', triad: 'maj', ambient: 'maj', lush: 'maj' },
      { offset: 9, roman: 'vi',   triad: 'min', ambient: 'madd9', lush: 'min7' },
      { offset: 5, roman: 'IV',   triad: 'maj', ambient: 'add9',  lush: 'maj7' }
    ]
  },
  {
    id: 'maj-quiet-meadow',
    mode: 'major',
    name: 'Quiet Meadow',
    mood: 'Nostalgic & grounded',
    bpm: 64,
    description: 'Classic expansive cycle softened by smooth inversions and suspended resolutions.',
    steps: [
      { offset: 0, roman: 'I',  triad: 'maj', ambient: 'sus2',  lush: 'maj9' },
      { offset: 7, roman: 'V',  triad: 'maj', ambient: 'add9',  lush: 'maj' },
      { offset: 9, roman: 'vi', triad: 'min', ambient: 'min',   lush: 'min9' },
      { offset: 5, roman: 'IV', triad: 'maj', ambient: 'add9',  lush: 'maj7' }
    ]
  },
  {
    id: 'maj-amber-dusk',
    mode: 'major',
    name: 'Amber Dusk',
    mood: 'Bittersweet & reflective',
    bpm: 56,
    description: 'Moves through ii and IV before returning home — ideal for practicing 1st & 2nd inversions.',
    steps: [
      { offset: 0, roman: 'I',  triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 2, roman: 'ii', triad: 'min', ambient: 'madd9', lush: 'min7' },
      { offset: 9, roman: 'vi', triad: 'min', ambient: 'min',   lush: 'min7' },
      { offset: 5, roman: 'IV', triad: 'maj', ambient: 'sus2',  lush: 'maj7' }
    ]
  },
  {
    id: 'maj-northern-sky',
    mode: 'major',
    name: 'Northern Sky',
    mood: 'Serene & expansive',
    bpm: 54,
    description: 'Slow, breathing plagal motion with wide emotional stillness.',
    steps: [
      { offset: 0, roman: 'I',   triad: 'maj', ambient: 'sus2',  lush: 'maj7' },
      { offset: 5, roman: 'IV',  triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 9, roman: 'vi',  triad: 'min', ambient: 'madd9', lush: 'min9' },
      { offset: 7, roman: 'V',   triad: 'maj', ambient: 'sus4',  lush: '7sus4' }
    ]
  },

  // ======================== MINOR AMBIENT ========================
  {
    id: 'min-velvet-mist',
    mode: 'minor',
    name: 'Velvet Mist',
    mood: 'Expansive & cinematic',
    bpm: 58,
    description: 'The quintessential ambient minor cycle — deep, resonant, and effortlessly voice-led.',
    steps: [
      { offset: 0,  roman: 'i',   triad: 'min', ambient: 'madd9', lush: 'min7' },
      { offset: 8,  roman: 'VI',  triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 3,  roman: 'III', triad: 'maj', ambient: 'sus2',  lush: 'maj7' },
      { offset: 10, roman: 'VII', triad: 'maj', ambient: 'sus2',  lush: 'maj' }
    ]
  },
  {
    id: 'min-midnight-felt',
    mode: 'minor',
    name: 'Midnight Felt',
    mood: 'Intimate & melancholic',
    bpm: 54,
    description: 'Slow minor plagal movement with a tender suspended cadence.',
    steps: [
      { offset: 0, roman: 'i',  triad: 'min', ambient: 'madd9', lush: 'min9' },
      { offset: 5, roman: 'iv', triad: 'min', ambient: 'min',   lush: 'min7' },
      { offset: 8, roman: 'VI', triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 7, roman: 'v',  triad: 'min', ambient: 'sus4',  lush: 'min7' }
    ]
  },
  {
    id: 'min-drifting-snow',
    mode: 'minor',
    name: 'Drifting Snow',
    mood: 'Quiet & suspended',
    bpm: 56,
    description: 'Stepwise downward motion from i to VII to VI with minimal finger movement.',
    steps: [
      { offset: 0,  roman: 'i',   triad: 'min', ambient: 'sus2',  lush: 'min7' },
      { offset: 10, roman: 'VII', triad: 'maj', ambient: 'add9',  lush: 'maj' },
      { offset: 8,  roman: 'VI',  triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 3,  roman: 'III', triad: 'maj', ambient: 'sus2',  lush: 'maj7' }
    ]
  },
  {
    id: 'min-dorian-lantern',
    mode: 'minor',
    name: 'Dorian Lantern',
    mood: 'Mysterious & hopeful',
    bpm: 60,
    description: 'Borrows the bright Dorian IV chord to cast a warm glow inside a minor key.',
    steps: [
      { offset: 0,  roman: 'i',   triad: 'min', ambient: 'madd9', lush: 'min7' },
      { offset: 5,  roman: 'IV',  triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 8,  roman: 'VI',  triad: 'maj', ambient: 'sus2',  lush: 'maj7' },
      { offset: 10, roman: 'VII', triad: 'maj', ambient: 'sus2',  lush: 'maj' }
    ]
  },
  {
    id: 'min-distant-shore',
    mode: 'minor',
    name: 'Distant Shore',
    mood: 'Wistful & spacious',
    bpm: 56,
    description: 'Starts on the warm VI chord before gently resolving into the minor tonic.',
    steps: [
      { offset: 8,  roman: 'VI',  triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 10, roman: 'VII', triad: 'maj', ambient: 'sus2',  lush: 'maj' },
      { offset: 0,  roman: 'i',   triad: 'min', ambient: 'madd9', lush: 'min9' },
      { offset: 3,  roman: 'III', triad: 'maj', ambient: 'add9',  lush: 'maj7' }
    ]
  },
  {
    id: 'min-rain-on-wood',
    mode: 'minor',
    name: 'Rain on Wood',
    mood: 'Deep & meditative',
    bpm: 52,
    description: 'Anchors around i and iv with subtle color shifts — great for slow rolled inversions.',
    steps: [
      { offset: 0,  roman: 'i',   triad: 'min', ambient: 'madd9', lush: 'min7' },
      { offset: 8,  roman: 'VI',  triad: 'maj', ambient: 'add9',  lush: 'maj7' },
      { offset: 5,  roman: 'iv',  triad: 'min', ambient: 'madd9', lush: 'min7' },
      { offset: 10, roman: 'VII', triad: 'maj', ambient: 'sus4',  lush: '7sus4' }
    ]
  }
];

export function getProgressionsByMode(mode) {
  return AMBIENT_PROGRESSIONS.filter((p) => p.mode === mode);
}

/**
 * Realize a progression in a given key, voicing tier, and starting inversion,
 * returning voice-led chord voicings ready to display and play.
 */
export function realizeProgression(progression, {
  keyPc = 0,
  tier = 'triads',
  startInversion = 0,
  centerMidi = 67
} = {}) {
  const useFlats = prefersFlats(keyPc, progression.mode);
  const specs = progression.steps.map((step) => {
    const quality = tier === 'lush'
      ? step.lush
      : tier === 'ambient'
        ? step.ambient
        : step.triad;
    return {
      rootPc: mod12(keyPc + step.offset),
      bassPc: step.bassOffset !== undefined ? mod12(keyPc + step.bassOffset) : null,
      quality,
      roman: step.roman,
      useFlats
    };
  });

  return solveVoiceLeading(specs, { startInversion, centerMidi });
}
