import { analyzeTransition } from '../music/voiceLeading.js';
import { evaluatePlayedNotes } from '../music/matcher.js';
import { DRIFT_PROMPTS } from '../music/routine.js';
import { renderPianoKeyboard } from './pianoKeyboard.js';
import { renderAudioControls } from './audioControls.js';

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Interactive 15-minute 4-block practice session runner.
 */
export function renderSessionRunner({
  routine,
  sessionState,
  settings,
  activeNotes,
  isLooping,
  onSelectBlock,
  onSelectChord,
  onSelectPair,
  onToggleTimer,
  onNextChord,
  onPrevChord,
  onNextDriftPrompt,
  onFinishSession,
  onAuditionChord,
  onToggleLoop,
  onSettingsChange,
  onVirtualKeyPress
}) {
  const container = document.createElement('div');
  container.className = 'stack-md';

  const block = routine.blocks[sessionState.blockIndex];
  const isPairBlock = block.id === 'pairs';
  const activeChords = isPairBlock
    ? block.pairs[sessionState.pairIndex].chords
    : block.chords;

  const chordIdx = sessionState.chordIndex % activeChords.length;
  const targetVoicing = activeChords[chordIdx];
  const prevVoicing = chordIdx > 0 ? activeChords[chordIdx - 1] : null;
  const transition = prevVoicing ? analyzeTransition(prevVoicing, targetVoicing) : null;
  const commonMidis = transition ? transition.commonMidis : [];

  const evalResult = evaluatePlayedNotes(activeNotes, targetVoicing);

  const totalElapsed = routine.blocks.reduce((sum, b, i) => {
    if (i < sessionState.blockIndex) return sum + b.durationSec;
    if (i === sessionState.blockIndex) return sum + (b.durationSec - sessionState.blockRemainingSec);
    return sum;
  }, 0);
  const progressPct = Math.min(100, Math.round((totalElapsed / routine.totalDurationSec) * 100));

  // Header + Timer Card
  const header = document.createElement('section');
  header.className = 'card stack-sm';
  header.innerHTML = `
    <div class="row-between">
      <div class="row">
        <span class="badge ${routine.mode === 'minor' ? 'badge-minor' : 'badge-major'}">${routine.keyLabel}</span>
        <span class="badge">${routine.progression.name}</span>
        <span class="badge badge-lavender">Block ${sessionState.blockIndex + 1} of 4</span>
      </div>
      <div class="row">
        <div class="timer-display" data-timer>${formatTime(sessionState.blockRemainingSec)}</div>
        <button class="btn btn-sm" data-action="toggle-timer">
          ${sessionState.timerRunning ? '❚❚ Pause' : '▶ Resume'}
        </button>
        <button class="btn btn-sm btn-primary" data-action="finish">✓ Finish & Log</button>
      </div>
    </div>

    <div class="progress-track">
      <div class="progress-fill" style="width: ${progressPct}%"></div>
    </div>

    <div class="block-strip" data-block-strip></div>
  `;

  header.querySelector('[data-action="toggle-timer"]').addEventListener('click', onToggleTimer);
  header.querySelector('[data-action="finish"]').addEventListener('click', onFinishSession);

  const blockStrip = header.querySelector('[data-block-strip]');
  routine.blocks.forEach((b, idx) => {
    const btn = document.createElement('button');
    const isActive = idx === sessionState.blockIndex;
    const isDone = idx < sessionState.blockIndex;
    btn.className = `block-step ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`;
    btn.innerHTML = `
      <div class="block-step-meta">
        <span>Block ${idx + 1}</span>
        <span>${isDone ? '✓ Done' : `${Math.round(b.durationSec / 60)}m`}</span>
      </div>
      <div class="block-step-name">${b.shortTitle}</div>
    `;
    btn.addEventListener('click', () => onSelectBlock(idx));
    blockStrip.appendChild(btn);
  });
  container.appendChild(header);

  // Main Stage Card
  const stage = document.createElement('section');
  stage.className = 'card stack-md';

  const stageTop = document.createElement('div');
  stageTop.className = 'row-between';
  stageTop.innerHTML = `
    <div>
      <h2>${block.title}</h2>
      <p class="muted" style="font-size: 0.9rem; margin-top: 2px;">${block.subtitle}</p>
    </div>
    <div class="row">
      <button class="btn btn-sm btn-ghost" data-action="prev-chord">← Prev</button>
      <button class="btn btn-sm btn-ghost" data-action="next-chord">Next →</button>
    </div>
  `;
  stageTop.querySelector('[data-action="prev-chord"]').addEventListener('click', onPrevChord);
  stageTop.querySelector('[data-action="next-chord"]').addEventListener('click', onNextChord);
  stage.appendChild(stageTop);

  // Pair selector for Block 2
  if (isPairBlock) {
    const pairRow = document.createElement('div');
    pairRow.className = 'row';
    block.pairs.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = `btn btn-sm ${idx === sessionState.pairIndex ? 'btn-primary' : 'btn-ghost'}`;
      btn.textContent = p.label;
      btn.addEventListener('click', () => onSelectPair(idx));
      pairRow.appendChild(btn);
    });
    stage.appendChild(pairRow);
  }

  // Ambient Drift creative prompt for Block 4
  if (block.id === 'drift') {
    const prompt = DRIFT_PROMPTS[sessionState.driftPromptIndex % DRIFT_PROMPTS.length];
    const promptEl = document.createElement('div');
    promptEl.className = 'drift-prompt row-between';
    promptEl.innerHTML = `
      <div class="stack-sm" style="gap: 4px; max-width: 720px;">
        <span class="section-label" style="color: var(--lavender);">Ambient Texture Prompt</span>
        <strong>${prompt.title}</strong>
        <p class="muted" style="font-size: 0.9rem;">${prompt.instruction}</p>
      </div>
      <button class="btn btn-sm" data-action="next-prompt">↻ Another Idea</button>
    `;
    promptEl.querySelector('[data-action="next-prompt"]').addEventListener('click', onNextDriftPrompt);
    stage.appendChild(promptEl);
  }

  // Chord Strip
  const strip = document.createElement('div');
  strip.className = 'chord-strip';
  activeChords.forEach((v, idx) => {
    const isCurrent = idx === chordIdx;
    const isMatched = isCurrent && evalResult.status === 'exact';
    const card = document.createElement('button');
    card.className = `chord-card ${isCurrent ? 'active' : ''} ${isMatched ? 'matched' : ''}`;

    const commonSet = isCurrent ? new Set(commonMidis) : new Set();
    card.innerHTML = `
      <div class="row-between">
        <span class="chord-roman">${v.roman || ''}</span>
        ${isCurrent && transition && transition.commonMidis.length > 0
          ? `<span class="badge badge-sage" style="font-size:0.68rem;">${transition.commonMidis.length} held</span>`
          : ''}
      </div>
      <div class="chord-symbol">${v.symbol}</div>
      <div class="chord-inv-label">${v.inversionName}</div>
      <div class="note-pills">
        <span class="note-pill bass">${v.bassNoteName}</span>
        ${v.rhNotes.map((m, ni) => `
          <span class="note-pill ${commonSet.has(m) ? 'common' : 'rh'}">${v.noteNames[ni]}</span>
        `).join('')}
      </div>
    `;
    card.addEventListener('click', () => onSelectChord(idx, v));
    strip.appendChild(card);
  });
  stage.appendChild(strip);

  // Live Feedback Bar
  const fbClass = evalResult.status === 'exact'
    ? 'match-exact'
    : evalResult.status === 'wrong-inversion'
      ? 'match-inversion'
      : 'match-partial';
  const fb = document.createElement('div');
  fb.className = `feedback-bar ${fbClass}`;
  fb.innerHTML = `
    <div>
      <strong>${evalResult.status === 'exact' ? '✓ ' : evalResult.status === 'wrong-inversion' ? '↺ ' : '♪ '}</strong>
      <span>${evalResult.message}</span>
    </div>
    <span class="muted" style="font-size: 0.78rem;">
      ${activeNotes.length ? `${activeNotes.length} key${activeNotes.length > 1 ? 's' : ''} active` : 'Play on MIDI or tap keys below'}
    </span>
  `;
  stage.appendChild(fb);

  // Interactive Piano Keyboard
  stage.appendChild(renderPianoKeyboard({
    targetVoicing,
    commonMidis,
    activeNotes,
    showNoteNames: settings.showNoteNames,
    onKeyDown: onVirtualKeyPress
  }));

  // Audio Controls Bar
  stage.appendChild(renderAudioControls({
    settings,
    isLooping,
    onAuditionChord: () => onAuditionChord(targetVoicing),
    onToggleLoop: () => onToggleLoop(activeChords),
    onSettingsChange
  }));

  container.appendChild(stage);
  return container;
}
