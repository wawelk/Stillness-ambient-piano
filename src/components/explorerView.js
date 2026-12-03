import { ALL_KEYS, formatKeyLabel } from '../music/notes.js';
import { VOICING_TIERS, INVERSION_NAMES } from '../music/chords.js';
import { getProgressionsByMode, realizeProgression } from '../music/progressions.js';
import { analyzeTransition } from '../music/voiceLeading.js';
import { evaluatePlayedNotes } from '../music/matcher.js';
import { renderPianoKeyboard } from './pianoKeyboard.js';
import { renderAudioControls } from './audioControls.js';

/**
 * Free Explorer view — explore any key, major/minor mode, ambient progression,
 * voicing tier, and starting inversion with live audio & MIDI feedback.
 */
export function renderExplorerView({
  explorerState,
  settings,
  activeNotes,
  isLooping,
  onExplorerChange,
  onAuditionChord,
  onToggleLoop,
  onSettingsChange,
  onVirtualKeyPress
}) {
  const container = document.createElement('div');
  container.className = 'stack-md';

  const modeProgs = getProgressionsByMode(explorerState.mode);
  const progression = modeProgs.find((p) => p.id === explorerState.progressionId) || modeProgs[0];
  const voicings = realizeProgression(progression, {
    keyPc: explorerState.keyPc,
    tier: settings.tier,
    startInversion: explorerState.startInversion
  });

  const chordIdx = explorerState.chordIndex % voicings.length;
  const targetVoicing = voicings[chordIdx];
  const prevVoicing = chordIdx > 0 ? voicings[chordIdx - 1] : null;
  const transition = prevVoicing ? analyzeTransition(prevVoicing, targetVoicing) : null;
  const commonMidis = transition ? transition.commonMidis : [];
  const evalResult = evaluatePlayedNotes(activeNotes, targetVoicing);

  // Controls Card
  const controls = document.createElement('section');
  controls.className = 'card stack-md';
  controls.innerHTML = `
    <div class="row-between">
      <div>
        <div class="section-label">Free Practice Lab</div>
        <h2>Ambient Progression & Inversion Explorer</h2>
      </div>
      <div class="row">
        <button class="btn btn-sm ${explorerState.mode === 'major' ? 'btn-primary' : 'btn-ghost'}" data-mode="major">Major Ambient</button>
        <button class="btn btn-sm ${explorerState.mode === 'minor' ? 'btn-teal' : 'btn-ghost'}" data-mode="minor">Minor Ambient</button>
      </div>
    </div>

    <div class="grid-4">
      <label class="stack-sm" style="gap: 4px;">
        <span class="section-label">Key Center</span>
        <select class="select-input" data-select="key">
          ${ALL_KEYS.map((k) => `
            <option value="${k.pc}" ${k.pc === explorerState.keyPc ? 'selected' : ''}>
              ${formatKeyLabel(k.pc, explorerState.mode)}
            </option>
          `).join('')}
        </select>
      </label>

      <label class="stack-sm" style="gap: 4px;">
        <span class="section-label">Progression</span>
        <select class="select-input" data-select="prog">
          ${modeProgs.map((p) => `
            <option value="${p.id}" ${p.id === progression.id ? 'selected' : ''}>
              ${p.name} (${p.steps.map((s) => s.roman).join(' – ')})
            </option>
          `).join('')}
        </select>
      </label>

      <label class="stack-sm" style="gap: 4px;">
        <span class="section-label">Voicing Tier</span>
        <select class="select-input" data-select="tier">
          ${VOICING_TIERS.map((t) => `
            <option value="${t.id}" ${t.id === settings.tier ? 'selected' : ''}>${t.shortName}</option>
          `).join('')}
        </select>
      </label>

      <label class="stack-sm" style="gap: 4px;">
        <span class="section-label">Start Inversion</span>
        <select class="select-input" data-select="inv">
          ${[0, 1, 2].map((inv) => `
            <option value="${inv}" ${inv === explorerState.startInversion ? 'selected' : ''}>
              ${INVERSION_NAMES[inv]}
            </option>
          `).join('')}
        </select>
      </label>
    </div>

    <p class="muted" style="font-size: 0.88rem;">
      <strong>${progression.name}</strong> — ${progression.description} <em>(${progression.mood})</em>
    </p>
  `;

  controls.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.getAttribute('data-mode');
      const nextPool = getProgressionsByMode(nextMode);
      onExplorerChange({ mode: nextMode, progressionId: nextPool[0].id, chordIndex: 0 });
    });
  });

  controls.querySelector('[data-select="key"]').addEventListener('change', (e) => {
    onExplorerChange({ keyPc: Number(e.target.value), chordIndex: 0 });
  });
  controls.querySelector('[data-select="prog"]').addEventListener('change', (e) => {
    onExplorerChange({ progressionId: e.target.value, chordIndex: 0 });
  });
  controls.querySelector('[data-select="tier"]').addEventListener('change', (e) => {
    onSettingsChange({ tier: e.target.value });
  });
  controls.querySelector('[data-select="inv"]').addEventListener('change', (e) => {
    onExplorerChange({ startInversion: Number(e.target.value), chordIndex: 0 });
  });

  container.appendChild(controls);

  // Interactive Stage
  const stage = document.createElement('section');
  stage.className = 'card stack-md';

  const strip = document.createElement('div');
  strip.className = 'chord-strip';
  voicings.forEach((v, idx) => {
    const isCurrent = idx === chordIdx;
    const isMatched = isCurrent && evalResult.status === 'exact';
    const card = document.createElement('button');
    card.className = `chord-card ${isCurrent ? 'active' : ''} ${isMatched ? 'matched' : ''}`;
    const commonSet = isCurrent ? new Set(commonMidis) : new Set();

    card.innerHTML = `
      <div class="row-between">
        <span class="chord-roman">${v.roman}</span>
        ${v.transition && v.transition.distance > 0
          ? `<span class="badge" style="font-size:0.68rem;">Δ ${v.transition.distance} st</span>`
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
    card.addEventListener('click', () => {
      onExplorerChange({ chordIndex: idx });
      onAuditionChord(v);
    });
    strip.appendChild(card);
  });
  stage.appendChild(strip);

  const fbClass = evalResult.status === 'exact'
    ? 'match-exact'
    : evalResult.status === 'wrong-inversion'
      ? 'match-inversion'
      : 'match-partial';
  const fb = document.createElement('div');
  fb.className = `feedback-bar ${fbClass}`;
  fb.innerHTML = `
    <span>${evalResult.message}</span>
    <span class="muted" style="font-size:0.78rem;">Voice-led automatically from ${INVERSION_NAMES[explorerState.startInversion]}</span>
  `;
  stage.appendChild(fb);

  stage.appendChild(renderPianoKeyboard({
    targetVoicing,
    commonMidis,
    activeNotes,
    showNoteNames: settings.showNoteNames,
    onKeyDown: onVirtualKeyPress
  }));

  stage.appendChild(renderAudioControls({
    settings,
    isLooping,
    onAuditionChord: () => onAuditionChord(targetVoicing),
    onToggleLoop: () => onToggleLoop(voicings),
    onSettingsChange
  }));

  container.appendChild(stage);
  return container;
}
