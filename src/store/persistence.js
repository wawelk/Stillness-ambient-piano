import { getTodayDateString } from '../music/routine.js';

const STORAGE_KEY = 'stillness_ambient_piano_v1';

const DEFAULT_DATA = {
  settings: {
    tier: 'triads',
    bpm: 58,
    reverbMix: 0.48,
    rolled: true,
    padEnabled: false,
    midiAudioThrough: true,
    showNoteNames: true
  },
  history: [] // { dateStr, keyPc, keyLabel, mode, progressionId, progressionName, tier, durationSec, completedAt }
};

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    return {
      settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
      history: Array.isArray(parsed.history) ? parsed.history : []
    };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function updateSettings(patch) {
  const state = loadState();
  state.settings = { ...state.settings, ...patch };
  saveState(state);
  return state;
}

export function recordCompletedSession(sessionInfo) {
  const state = loadState();
  state.history.unshift({
    ...sessionInfo,
    completedAt: new Date().toISOString()
  });
  // Keep up to 365 sessions
  state.history = state.history.slice(0, 365);
  saveState(state);
  return state;
}

export function computeStats(history) {
  const uniqueDates = [...new Set(history.map((h) => h.dateStr))].sort().reverse();
  const today = getTodayDateString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getTodayDateString(yesterdayDate);

  let streak = 0;
  if (uniqueDates.length > 0 && (uniqueDates[0] === today || uniqueDates[0] === yesterday)) {
    let cursor = new Date(`${uniqueDates[0]}T12:00:00`);
    const dateSet = new Set(uniqueDates);
    while (dateSet.has(getTodayDateString(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  const totalMinutes = Math.round(history.reduce((sum, h) => sum + (h.durationSec || 900), 0) / 60);
  const majorCount = history.filter((h) => h.mode === 'major').length;
  const minorCount = history.filter((h) => h.mode === 'minor').length;
  const practicedKeys = new Set(history.map((h) => `${h.keyPc}-${h.mode}`));
  const completedToday = uniqueDates.includes(today);

  return {
    streak,
    totalSessions: history.length,
    totalMinutes,
    majorCount,
    minorCount,
    practicedKeys,
    completedToday
  };
}
