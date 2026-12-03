import { ALL_KEYS, formatKeyLabel } from '../music/notes.js';

/**
 * Practice Journal & Key Coverage Progress View.
 */
export function renderProgressView({ history, stats }) {
  const container = document.createElement('div');
  container.className = 'stack-lg';

  // Top Stats
  const statsGrid = document.createElement('section');
  statsGrid.className = 'grid-4';
  statsGrid.innerHTML = `
    <div class="card">
      <div class="section-label">Daily Streak</div>
      <div class="stat-value" style="color: var(--amber);">${stats.streak}</div>
      <div class="muted" style="font-size: 0.82rem;">consecutive days</div>
    </div>
    <div class="card">
      <div class="section-label">Total Practice</div>
      <div class="stat-value">${stats.totalMinutes}m</div>
      <div class="muted" style="font-size: 0.82rem;">${stats.totalSessions} sessions logged</div>
    </div>
    <div class="card">
      <div class="section-label">Major / Minor</div>
      <div class="stat-value" style="font-size: 1.65rem; padding-top: 4px;">
        <span style="color: var(--amber);">${stats.majorCount}</span>
        <span class="muted" style="font-size: 1rem;"> / </span>
        <span style="color: var(--teal);">${stats.minorCount}</span>
      </div>
      <div class="muted" style="font-size: 0.82rem;">balanced tonalities</div>
    </div>
    <div class="card">
      <div class="section-label">Keys Explored</div>
      <div class="stat-value" style="color: var(--sage);">${stats.practicedKeys.size}/24</div>
      <div class="muted" style="font-size: 0.82rem;">12 major + 12 minor</div>
    </div>
  `;
  container.appendChild(statsGrid);

  // 24-Key Coverage
  const keysCard = document.createElement('section');
  keysCard.className = 'card stack-md';
  keysCard.innerHTML = `
    <div>
      <div class="section-label">Key Mastery Map</div>
      <h3>Major & Minor Ambient Keys</h3>
    </div>
    <div class="stack-sm">
      <span class="badge badge-major" style="width: fit-content;">Major Keys</span>
      <div class="key-grid" data-major-keys></div>
    </div>
    <div class="stack-sm">
      <span class="badge badge-minor" style="width: fit-content;">Minor Keys</span>
      <div class="key-grid" data-minor-keys></div>
    </div>
  `;

  const majGrid = keysCard.querySelector('[data-major-keys]');
  const minGrid = keysCard.querySelector('[data-minor-keys]');
  ALL_KEYS.forEach((k) => {
    const majEl = document.createElement('div');
    const majDone = stats.practicedKeys.has(`${k.pc}-major`);
    majEl.className = `key-chip ${majDone ? 'practiced' : ''}`;
    majEl.textContent = formatKeyLabel(k.pc, 'major');
    majGrid.appendChild(majEl);

    const minEl = document.createElement('div');
    const minDone = stats.practicedKeys.has(`${k.pc}-minor`);
    minEl.className = `key-chip ${minDone ? 'practiced' : ''}`;
    minEl.textContent = formatKeyLabel(k.pc, 'minor');
    minGrid.appendChild(minEl);
  });
  container.appendChild(keysCard);

  // Recent Sessions Log
  const logCard = document.createElement('section');
  logCard.className = 'card stack-sm';
  logCard.innerHTML = `
    <div class="section-label">Practice Journal</div>
    <h3>Recent Sessions</h3>
  `;

  if (!history.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Complete your first 15-minute routine to start building your ambient piano journal.';
    logCard.appendChild(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'stack-sm';
    history.slice(0, 12).forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'card-subtle row-between';
      row.innerHTML = `
        <div class="row">
          <span class="badge ${entry.mode === 'minor' ? 'badge-minor' : 'badge-major'}">${entry.keyLabel}</span>
          <strong>${entry.progressionName}</strong>
          <span class="muted" style="font-size: 0.82rem;">(${entry.tier})</span>
        </div>
        <div class="row muted" style="font-size: 0.82rem;">
          <span>${Math.max(1, Math.round((entry.durationSec || 900) / 60))} min</span>
          <span>·</span>
          <span>${entry.dateStr}</span>
        </div>
      `;
      list.appendChild(row);
    });
    logCard.appendChild(list);
  }

  container.appendChild(logCard);
  return container;
}
