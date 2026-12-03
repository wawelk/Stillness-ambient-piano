/**
 * Reusable Audio Controls bar for felt-piano auditioning, progression looping,
 * tempo (BPM), reverb space, rolled vs. block playback, and tonic pad drone.
 */
export function renderAudioControls({
  settings,
  isLooping,
  onAuditionChord,
  onToggleLoop,
  onSettingsChange
}) {
  const bar = document.createElement('div');
  bar.className = 'audio-bar';

  bar.innerHTML = `
    <div class="row">
      <button class="btn btn-sm" data-action="audition" title="Hear current chord">♪ Hear Chord</button>
      <button class="btn btn-sm ${isLooping ? 'btn-teal' : ''}" data-action="loop" title="Loop progression">
        ${isLooping ? '■ Stop Loop' : '▶ Loop Cycle'}
      </button>
      <button class="btn btn-sm ${settings.rolled ? 'btn-primary' : 'btn-ghost'}" data-action="rolled" title="Toggle soft rolled chords">
        ${settings.rolled ? 'Rolled' : 'Block'}
      </button>
      <button class="btn btn-sm ${settings.padEnabled ? 'btn-teal' : 'btn-ghost'}" data-action="pad" title="Toggle warm ambient tonic pad">
        ${settings.padEnabled ? 'Pad: On' : 'Pad: Off'}
      </button>
    </div>
    <div class="row">
      <label class="slider-group">
        <span>Tempo <strong data-bpm-label>${settings.bpm}</strong></span>
        <input type="range" min="44" max="84" step="2" value="${settings.bpm}" data-slider="bpm" />
      </label>
      <label class="slider-group">
        <span>Reverb</span>
        <input type="range" min="0" max="100" step="5" value="${Math.round(settings.reverbMix * 100)}" data-slider="reverb" />
      </label>
    </div>
  `;

  bar.querySelector('[data-action="audition"]').addEventListener('click', () => {
    if (onAuditionChord) onAuditionChord();
  });
  bar.querySelector('[data-action="loop"]').addEventListener('click', () => {
    if (onToggleLoop) onToggleLoop();
  });
  bar.querySelector('[data-action="rolled"]').addEventListener('click', () => {
    onSettingsChange({ rolled: !settings.rolled });
  });
  bar.querySelector('[data-action="pad"]').addEventListener('click', () => {
    onSettingsChange({ padEnabled: !settings.padEnabled });
  });

  const bpmInput = bar.querySelector('[data-slider="bpm"]');
  const bpmLabel = bar.querySelector('[data-bpm-label]');
  bpmInput.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    bpmLabel.textContent = String(val);
    onSettingsChange({ bpm: val });
  });

  const reverbInput = bar.querySelector('[data-slider="reverb"]');
  reverbInput.addEventListener('input', (e) => {
    const val = Number(e.target.value) / 100;
    onSettingsChange({ reverbMix: val });
  });

  return bar;
}
