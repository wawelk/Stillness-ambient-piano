import { VOICING_TIERS } from '../music/chords.js';

/**
 * Daily Dashboard ("Today") — shows today's 15-minute ambient piano routine,
 * progressive voicing tier selector, 4-block breakdown, and streak stats.
 */
export function renderDailyDashboard({
  routine,
  settings,
  stats,
  onStartSession,
  onTierChange,
  onToggleMode,
  onShuffleRoutine,
  onAuditionProgression
}) {
  const container = document.createElement('div');
  container.className = 'stack-lg';

  const modeBadgeClass = routine.mode === 'minor' ? 'badge-minor' : 'badge-major';
  const modeLabel = routine.mode === 'minor' ? 'Minor Ambient' : 'Major Ambient';

  const hero = document.createElement('section');
  hero.className = 'card stack-md';
  hero.innerHTML = `
    <div class="row-between">
      <div class="row">
        <span class="badge ${modeBadgeClass}">${modeLabel}</span>
        <span class="badge">15 Minutes · 4 Blocks</span>
        ${stats.completedToday ? '<span class="badge badge-sage">✓ Completed Today</span>' : ''}
      </div>
      <div class="row">
        <button class="btn btn-ghost btn-sm" data-action="toggle-mode">
          Switch to ${routine.mode === 'minor' ? 'Major' : 'Minor'}
        </button>
        <button class="btn btn-ghost btn-sm" data-action="shuffle">↻ New Key / Cycle</button>
      </div>
    </div>

    <div class="stack-sm">
      <div class="section-label">Today’s Ambient Focus · ${routine.dateStr}</div>
      <h1 class="hero-title">${routine.keyLabel} — ${routine.progression.name}</h1>
      <p class="muted">${routine.progression.description} <em>(${routine.progression.mood})</em></p>
    </div>

    <div class="chord-strip" data-preview-strip></div>

    <div class="row-between" style="padding-top: 6px;">
      <div class="row">
        <button class="btn btn-primary btn-lg" data-action="start">Begin 15-Minute Routine</button>
        <button class="btn btn-lg" data-action="preview-audio">♪ Preview Progression</button>
      </div>
      <div class="row muted" style="font-size: 0.88rem;">
        <span>🔥 <strong>${stats.streak}</strong> day streak</span>
        <span>·</span>
        <span><strong>${stats.totalMinutes}</strong> min practiced</span>
      </div>
    </div>
  `;

  // Populate preview chord cards
  const strip = hero.querySelector('[data-preview-strip]');
  routine.voicings.forEach((v) => {
    const card = document.createElement('div');
    card.className = 'chord-card';
    card.innerHTML = `
      <div class="chord-roman">${v.roman}</div>
      <div class="chord-symbol">${v.symbol}</div>
      <div class="chord-inv-label">${v.inversionName}</div>
      <div class="note-pills">
        <span class="note-pill bass" title="Left-hand bass">${v.bassNoteName}</span>
        ${v.noteNames.map((n) => `<span class="note-pill rh">${n}</span>`).join('')}
      </div>
    `;
    card.addEventListener('click', () => onAuditionProgression([v]));
    strip.appendChild(card);
  });

  hero.querySelector('[data-action="start"]').addEventListener('click', onStartSession);
  hero.querySelector('[data-action="preview-audio"]').addEventListener('click', () => {
    onAuditionProgression(routine.voicings);
  });
  hero.querySelector('[data-action="toggle-mode"]').addEventListener('click', onToggleMode);
  hero.querySelector('[data-action="shuffle"]').addEventListener('click', onShuffleRoutine);

  container.appendChild(hero);

  // Voicing Tier Selector
  const tierCard = document.createElement('section');
  tierCard.className = 'card stack-sm';
  tierCard.innerHTML = `
    <div class="row-between">
      <div>
        <div class="section-label">Progressive Voicing Complexity</div>
        <h3 style="margin-top: 2px;">Choose Today’s Harmonic Depth</h3>
      </div>
      <span class="badge badge-lavender">Applies instantly to all 4 blocks</span>
    </div>
    <div class="tier-grid" data-tier-grid></div>
  `;

  const tierGrid = tierCard.querySelector('[data-tier-grid]');
  VOICING_TIERS.forEach((t) => {
    const btn = document.createElement('button');
    btn.className = `tier-option ${settings.tier === t.id ? 'active' : ''}`;
    btn.innerHTML = `
      <div class="tier-option-title">${t.shortName}</div>
      <div class="tier-option-desc">${t.description}</div>
    `;
    btn.addEventListener('click', () => onTierChange(t.id));
    tierGrid.appendChild(btn);
  });
  container.appendChild(tierCard);

  // 4-Block Routine Map
  const mapCard = document.createElement('section');
  mapCard.className = 'card stack-sm';
  mapCard.innerHTML = `
    <div class="section-label">Your 15-Minute Flow</div>
    <div class="grid-4" data-block-map></div>
  `;
  const mapGrid = mapCard.querySelector('[data-block-map]');
  routine.blocks.forEach((b, idx) => {
    const el = document.createElement('div');
    el.className = 'card-subtle stack-sm';
    el.innerHTML = `
      <div class="row-between">
        <span class="section-label">Block ${idx + 1}</span>
        <span class="badge">${Math.round(b.durationSec / 60)} min</span>
      </div>
      <strong>${b.title}</strong>
      <p class="muted" style="font-size: 0.82rem;">${b.subtitle}</p>
    `;
    mapGrid.appendChild(el);
  });
  container.appendChild(mapCard);

  return container;
}
