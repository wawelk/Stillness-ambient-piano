import { ALL_KEYS } from './music/notes.js';
import { getProgressionsByMode } from './music/progressions.js';
import { generateDailyRoutine, getTodayDateString, DRIFT_PROMPTS } from './music/routine.js';
import { evaluatePlayedNotes } from './music/matcher.js';
import { feltPiano } from './audio/feltPiano.js';
import { progressionPlayer } from './audio/player.js';
import { midiManager } from './midi/midiManager.js';
import { loadState, updateSettings, recordCompletedSession, computeStats } from './store/persistence.js';
import { renderDailyDashboard } from './components/dailyDashboard.js';
import { renderSessionRunner } from './components/sessionRunner.js';
import { renderExplorerView } from './components/explorerView.js';
import { renderProgressView } from './components/progressView.js';

// Register Service Worker for offline PWA support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

let persisted = loadState();
feltPiano.setReverbMix(persisted.settings.reverbMix);

const appState = {
  view: 'today', // 'today' | 'session' | 'explorer' | 'progress'
  dateStr: getTodayDateString(),
  modeOverride: null,
  keyPcOverride: null,
  progressionIdOverride: null,
  routine: null,
  isLooping: false,
  midiSnap: midiManager.getSnapshot(),
  virtualActiveNotes: new Set(),
  session: {
    blockIndex: 0,
    chordIndex: 0,
    pairIndex: 0,
    driftPromptIndex: 0,
    blockRemainingSec: 180,
    timerRunning: false,
    startedAtMs: null,
    autoAdvanceCooldown: false
  },
  explorer: {
    mode: 'minor',
    keyPc: 9, // A Minor
    progressionId: 'min-velvet-mist',
    startInversion: 0,
    chordIndex: 0
  }
};

function rebuildRoutine() {
  appState.routine = generateDailyRoutine({
    dateStr: appState.dateStr,
    tier: persisted.settings.tier,
    modeOverride: appState.modeOverride,
    keyPcOverride: appState.keyPcOverride,
    progressionIdOverride: appState.progressionIdOverride
  });
}

rebuildRoutine();

// Session 1-second timer interval
let sessionTimerId = null;
function startSessionTimer() {
  stopSessionTimer();
  appState.session.timerRunning = true;
  sessionTimerId = window.setInterval(() => {
    if (!appState.session.timerRunning || appState.view !== 'session') return;
    if (appState.session.blockRemainingSec > 1) {
      appState.session.blockRemainingSec--;
      updateTimerDomOnly();
    } else {
      // Advance to next block automatically
      if (appState.session.blockIndex < appState.routine.blocks.length - 1) {
        selectSessionBlock(appState.session.blockIndex + 1);
      } else {
        appState.session.blockRemainingSec = 0;
        appState.session.timerRunning = false;
        stopSessionTimer();
        render();
      }
    }
  }, 1000);
}

function stopSessionTimer() {
  if (sessionTimerId !== null) {
    window.clearInterval(sessionTimerId);
    sessionTimerId = null;
  }
}

function updateTimerDomOnly() {
  const el = document.querySelector('[data-timer]');
  if (!el) return;
  const s = Math.max(0, Math.floor(appState.session.blockRemainingSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  el.textContent = `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function selectSessionBlock(idx) {
  progressionPlayer.stop();
  appState.session.blockIndex = idx;
  appState.session.chordIndex = 0;
  appState.session.pairIndex = 0;
  appState.session.blockRemainingSec = appState.routine.blocks[idx].durationSec;
  render();
}

function getCombinedActiveNotes() {
  const merged = new Set([...appState.midiSnap.activeNotes, ...appState.virtualActiveNotes]);
  return [...merged].sort((a, b) => a - b);
}

// MIDI subscriptions
midiManager.subscribe((snap) => {
  appState.midiSnap = snap;

  // Auto-advance chord in session mode when exact inversion is held cleanly via MIDI
  if (appState.view === 'session' && !appState.isLooping && !appState.session.autoAdvanceCooldown && snap.activeNotes.length >= 3) {
    const block = appState.routine.blocks[appState.session.blockIndex];
    const chords = block.id === 'pairs' ? block.pairs[appState.session.pairIndex].chords : block.chords;
    const target = chords[appState.session.chordIndex % chords.length];
    const res = evaluatePlayedNotes(snap.activeNotes, target);
    if (res.status === 'exact') {
      appState.session.autoAdvanceCooldown = true;
      window.setTimeout(() => {
        appState.session.chordIndex = (appState.session.chordIndex + 1) % chords.length;
        appState.session.autoAdvanceCooldown = false;
        render();
      }, 950);
    }
  }

  render();
});

midiManager.onNoteOn((midi, velocity) => {
  if (persisted.settings.midiAudioThrough) {
    feltPiano.playNote(midi, { velocity: Math.max(0.35, velocity * 0.85), duration: 2.8 });
  }
});

// Progression player state callback
progressionPlayer.configure({
  onStateChange: (playing) => {
    appState.isLooping = playing;
    render();
  }
});

function handleSettingsChange(patch) {
  persisted = updateSettings(patch);
  if (patch.reverbMix !== undefined) {
    feltPiano.setReverbMix(patch.reverbMix);
  }
  if (patch.bpm !== undefined) {
    progressionPlayer.configure({ bpm: patch.bpm });
  }
  if (patch.rolled !== undefined) {
    progressionPlayer.configure({ rolled: patch.rolled });
  }
  if (patch.padEnabled !== undefined) {
    const keyPc = appState.view === 'explorer' ? appState.explorer.keyPc : appState.routine.keyPc;
    feltPiano.setPad(patch.padEnabled, keyPc);
  }
  if (patch.tier !== undefined) {
    rebuildRoutine();
  }
  render();
}

function handleVirtualKeyPress(midi) {
  feltPiano.playNote(midi, { velocity: 0.65, duration: 2.4 });
  appState.virtualActiveNotes.add(midi);
  render();
  window.setTimeout(() => {
    appState.virtualActiveNotes.delete(midi);
    render();
  }, 850);
}

function handleToggleLoop(chords) {
  if (progressionPlayer.isPlaying) {
    progressionPlayer.stop();
    return;
  }
  progressionPlayer.configure({
    chords,
    bpm: persisted.settings.bpm,
    rolled: persisted.settings.rolled,
    onStep: (idx) => {
      if (appState.view === 'session') {
        appState.session.chordIndex = idx;
      } else if (appState.view === 'explorer') {
        appState.explorer.chordIndex = idx;
      }
      render();
    }
  });
  progressionPlayer.start(0);
}

function handleAuditionProgression(chords) {
  progressionPlayer.stop();
  if (!chords || !chords.length) return;
  if (chords.length === 1) {
    feltPiano.playChord(chords[0].allNotes, { rolled: persisted.settings.rolled, duration: 3.0 });
    return;
  }
  // Play each chord once in sequence
  const stepMs = (60 / persisted.settings.bpm) * 3000;
  chords.forEach((c, idx) => {
    window.setTimeout(() => {
      feltPiano.playChord(c.allNotes, { rolled: persisted.settings.rolled, duration: 3.0 });
    }, idx * stepMs);
  });
}

function navigate(nextView) {
  progressionPlayer.stop();
  if (nextView !== 'session') {
    appState.session.timerRunning = false;
    stopSessionTimer();
  }
  appState.view = nextView;
  if (persisted.settings.padEnabled) {
    const keyPc = nextView === 'explorer' ? appState.explorer.keyPc : appState.routine.keyPc;
    feltPiano.setPad(true, keyPc);
  }
  render();
}

function renderTopbar() {
  const header = document.createElement('header');
  header.className = 'topbar';

  const midiLabel = !appState.midiSnap.supported
    ? 'Play-Along Mode'
    : appState.midiSnap.connected
      ? `MIDI: ${appState.midiSnap.devices[0].name}`
      : 'Connect MIDI';

  header.innerHTML = `
    <div class="brand" data-nav="today">
      <div class="brand-mark">🎹</div>
      <div>
        <div class="brand-title">Stillness</div>
        <div class="brand-sub">Ambient Piano · 15m Daily</div>
      </div>
    </div>

    <nav class="nav-tabs" aria-label="Primary Navigation">
      <button class="nav-tab ${appState.view === 'today' ? 'active' : ''}" data-nav="today">Today</button>
      <button class="nav-tab ${appState.view === 'session' ? 'active' : ''}" data-nav="session">15m Session</button>
      <button class="nav-tab ${appState.view === 'explorer' ? 'active' : ''}" data-nav="explorer">Explorer</button>
      <button class="nav-tab ${appState.view === 'progress' ? 'active' : ''}" data-nav="progress">Progress</button>
    </nav>

    <button class="midi-pill ${appState.midiSnap.connected ? 'connected' : ''}" data-action="midi">
      <span class="midi-dot"></span>
      <span>${midiLabel}</span>
    </button>
  `;

  header.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => navigate(el.getAttribute('data-nav')));
  });

  header.querySelector('[data-action="midi"]').addEventListener('click', () => {
    midiManager.connect();
  });

  return header;
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;
  root.innerHTML = '';

  root.appendChild(renderTopbar());

  const main = document.createElement('main');
  const stats = computeStats(persisted.history);
  const activeNotes = getCombinedActiveNotes();

  if (appState.view === 'today') {
    main.appendChild(renderDailyDashboard({
      routine: appState.routine,
      settings: persisted.settings,
      stats,
      onStartSession: () => {
        appState.session.blockIndex = 0;
        appState.session.chordIndex = 0;
        appState.session.pairIndex = 0;
        appState.session.blockRemainingSec = appState.routine.blocks[0].durationSec;
        appState.session.startedAtMs = Date.now();
        appState.view = 'session';
        startSessionTimer();
        render();
      },
      onTierChange: (tier) => handleSettingsChange({ tier }),
      onToggleMode: () => {
        const nextMode = appState.routine.mode === 'minor' ? 'major' : 'minor';
        appState.modeOverride = nextMode;
        appState.progressionIdOverride = null;
        rebuildRoutine();
        render();
      },
      onShuffleRoutine: () => {
        const nextMode = appState.routine.mode;
        const pool = getProgressionsByMode(nextMode);
        const randomKey = ALL_KEYS[Math.floor(Math.random() * ALL_KEYS.length)].pc;
        const randomProg = pool[Math.floor(Math.random() * pool.length)].id;
        appState.keyPcOverride = randomKey;
        appState.progressionIdOverride = randomProg;
        rebuildRoutine();
        render();
      },
      onAuditionProgression: handleAuditionProgression
    }));
  } else if (appState.view === 'session') {
    main.appendChild(renderSessionRunner({
      routine: appState.routine,
      sessionState: appState.session,
      settings: persisted.settings,
      activeNotes,
      isLooping: appState.isLooping,
      onSelectBlock: selectSessionBlock,
      onSelectChord: (idx, voicing) => {
        appState.session.chordIndex = idx;
        feltPiano.playChord(voicing.allNotes, { rolled: persisted.settings.rolled, duration: 2.8 });
        render();
      },
      onSelectPair: (pairIdx) => {
        progressionPlayer.stop();
        appState.session.pairIndex = pairIdx;
        appState.session.chordIndex = 0;
        render();
      },
      onToggleTimer: () => {
        if (appState.session.timerRunning) {
          appState.session.timerRunning = false;
          stopSessionTimer();
        } else {
          startSessionTimer();
        }
        render();
      },
      onNextChord: () => {
        const block = appState.routine.blocks[appState.session.blockIndex];
        const chords = block.id === 'pairs' ? block.pairs[appState.session.pairIndex].chords : block.chords;
        appState.session.chordIndex = (appState.session.chordIndex + 1) % chords.length;
        render();
      },
      onPrevChord: () => {
        const block = appState.routine.blocks[appState.session.blockIndex];
        const chords = block.id === 'pairs' ? block.pairs[appState.session.pairIndex].chords : block.chords;
        appState.session.chordIndex = (appState.session.chordIndex - 1 + chords.length) % chords.length;
        render();
      },
      onNextDriftPrompt: () => {
        appState.session.driftPromptIndex = (appState.session.driftPromptIndex + 1) % DRIFT_PROMPTS.length;
        render();
      },
      onFinishSession: () => {
        progressionPlayer.stop();
        stopSessionTimer();
        appState.session.timerRunning = false;
        const elapsedSec = appState.session.startedAtMs
          ? Math.max(60, Math.round((Date.now() - appState.session.startedAtMs) / 1000))
          : 900;
        persisted = recordCompletedSession({
          dateStr: appState.routine.dateStr,
          keyPc: appState.routine.keyPc,
          keyLabel: appState.routine.keyLabel,
          mode: appState.routine.mode,
          progressionId: appState.routine.progression.id,
          progressionName: appState.routine.progression.name,
          tier: persisted.settings.tier,
          durationSec: Math.min(900, elapsedSec)
        });
        appState.view = 'progress';
        render();
      },
      onAuditionChord: (v) => feltPiano.playChord(v.allNotes, { rolled: persisted.settings.rolled, duration: 3.0 }),
      onToggleLoop: handleToggleLoop,
      onSettingsChange: handleSettingsChange,
      onVirtualKeyPress: handleVirtualKeyPress
    }));
  } else if (appState.view === 'explorer') {
    main.appendChild(renderExplorerView({
      explorerState: appState.explorer,
      settings: persisted.settings,
      activeNotes,
      isLooping: appState.isLooping,
      onExplorerChange: (patch) => {
        progressionPlayer.stop();
        appState.explorer = { ...appState.explorer, ...patch };
        if (persisted.settings.padEnabled && patch.keyPc !== undefined) {
          feltPiano.setPad(true, appState.explorer.keyPc);
        }
        render();
      },
      onAuditionChord: (v) => feltPiano.playChord(v.allNotes, { rolled: persisted.settings.rolled, duration: 3.0 }),
      onToggleLoop: handleToggleLoop,
      onSettingsChange: handleSettingsChange,
      onVirtualKeyPress: handleVirtualKeyPress
    }));
  } else if (appState.view === 'progress') {
    main.appendChild(renderProgressView({
      history: persisted.history,
      stats
    }));
  }

  root.appendChild(main);
}

render();
