import { mod12, pcToName } from './notes.js';

/**
 * Evaluate active MIDI or on-screen notes against a target chord voicing.
 * Supports both right-hand-only practice and two-hand practice (LH bass + RH inversion).
 *
 * Returns:
 *   {
 *     status: 'idle' | 'exact' | 'wrong-inversion' | 'partial',
 *     message: string,
 *     matchedPcs: number[],
 *     missingPcs: number[],
 *     extraPcs: number[]
 *   }
 */
export function evaluatePlayedNotes(activeMidis, targetVoicing) {
  if (!targetVoicing) {
    return { status: 'idle', message: '', matchedPcs: [], missingPcs: [], extraPcs: [] };
  }

  const sorted = [...new Set(activeMidis)].sort((a, b) => a - b);
  if (sorted.length === 0) {
    return {
      status: 'idle',
      message: `Play ${targetVoicing.symbol} (${targetVoicing.inversionName})`,
      matchedPcs: [],
      missingPcs: [...new Set(targetVoicing.rhPitchClasses)],
      extraPcs: []
    };
  }

  const targetRhPcs = [...new Set(targetVoicing.rhPitchClasses)];
  const allowedPcs = new Set([...targetRhPcs, targetVoicing.bassPc]);

  // Separate potential LH bass note if the user plays a note below the RH cluster
  // Heuristic: if >= targetRhPcs.length + 1 notes are held and the lowest note is the bass note
  // (or <= 55 / G3 while remaining notes still cover the chord), evaluate inversion on the upper hand.
  let rhGroup = sorted;
  if (sorted.length > targetRhPcs.length && (mod12(sorted[0]) === targetVoicing.bassPc || sorted[0] <= 55)) {
    const withoutBass = sorted.slice(1);
    const withoutBassPcs = new Set(withoutBass.map(mod12));
    if (targetRhPcs.every((pc) => withoutBassPcs.has(pc))) {
      rhGroup = withoutBass;
    }
  }

  const playedPcs = [...new Set(sorted.map(mod12))];
  const rhPcs = new Set(rhGroup.map(mod12));

  const matchedPcs = targetRhPcs.filter((pc) => rhPcs.has(pc));
  const missingPcs = targetRhPcs.filter((pc) => !rhPcs.has(pc));
  const extraPcs = playedPcs.filter((pc) => !allowedPcs.has(pc));

  const hasAllNotes = missingPcs.length === 0 && extraPcs.length === 0;

  if (hasAllNotes) {
    const bottomPlayedPc = mod12(rhGroup[0]);
    if (bottomPlayedPc === targetVoicing.bottomRhPc) {
      return {
        status: 'exact',
        message: `Clean ${targetVoicing.symbol} — ${targetVoicing.inversionName}!`,
        matchedPcs,
        missingPcs: [],
        extraPcs: []
      };
    }
    const expectedBottom = pcToName(targetVoicing.bottomRhPc, targetVoicing.useFlats, true);
    return {
      status: 'wrong-inversion',
      message: `Right chord (${targetVoicing.symbol}) — try ${targetVoicing.inversionName} with ${expectedBottom} on the bottom.`,
      matchedPcs,
      missingPcs: [],
      extraPcs: []
    };
  }

  const missingNames = missingPcs.map((pc) => pcToName(pc, targetVoicing.useFlats, true)).join(', ');
  let message = '';
  if (extraPcs.length > 0 && missingPcs.length > 0) {
    message = `Keep going — looking for ${missingNames}`;
  } else if (extraPcs.length > 0) {
    const extraNames = extraPcs.map((pc) => pcToName(pc, targetVoicing.useFlats, true)).join(', ');
    message = `Almost there — release ${extraNames}`;
  } else {
    message = `Add ${missingNames} to complete ${targetVoicing.symbol}`;
  }

  return {
    status: 'partial',
    message,
    matchedPcs,
    missingPcs,
    extraPcs
  };
}
