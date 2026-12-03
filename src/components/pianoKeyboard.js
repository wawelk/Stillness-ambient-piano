import { isBlackKey, mod12, pcToName } from '../music/notes.js';

/**
 * Renders a responsive 3.5-octave interactive SVG piano keyboard (F2=41 to C6=84).
 * Highlights left-hand bass, right-hand inversion notes, common tones, and live pressed keys.
 */
export function renderPianoKeyboard({
  startMidi = 41, // F2
  endMidi = 84,   // C6
  targetVoicing = null,
  commonMidis = [],
  activeNotes = [],
  showNoteNames = true,
  onKeyDown = null
}) {
  const wrap = document.createElement('div');
  wrap.className = 'piano-wrap';

  const whiteKeys = [];
  const blackKeys = [];
  let whiteIndex = 0;

  for (let m = startMidi; m <= endMidi; m++) {
    if (isBlackKey(m)) {
      blackKeys.push({ midi: m, afterWhiteIndex: whiteIndex - 1 });
    } else {
      whiteKeys.push({ midi: m, index: whiteIndex });
      whiteIndex++;
    }
  }

  const whiteW = 34;
  const whiteH = 144;
  const blackW = 22;
  const blackH = 90;
  const totalW = whiteKeys.length * whiteW;

  const bassMidi = targetVoicing ? targetVoicing.bassMidi : null;
  const rhSet = new Set(targetVoicing ? targetVoicing.rhNotes : []);
  const commonSet = new Set(commonMidis || []);
  const activeSet = new Set(activeNotes || []);
  const allowedPcs = new Set(
    targetVoicing ? [...targetVoicing.rhPitchClasses, targetVoicing.bassPc] : []
  );
  const useFlats = targetVoicing ? targetVoicing.useFlats : false;

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${totalW} ${whiteH}`);
  svg.setAttribute('class', 'piano-svg');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', 'Interactive Piano Keyboard');

  const getKeyFill = (midi, black) => {
    const isPressed = activeSet.has(midi);
    const isBass = midi === bassMidi;
    const isCommon = commonSet.has(midi) && rhSet.has(midi);
    const isRh = rhSet.has(midi);

    if (isPressed) {
      if (!targetVoicing || allowedPcs.has(mod12(midi))) {
        return '#7ed39b'; // Matched / active sage
      }
      return '#e0828d'; // Gentle rose for non-chord note
    }
    if (isCommon) return black ? '#4ea370' : '#7ed39b';
    if (isRh) return black ? '#c79045' : '#e6b46c';
    if (isBass) return black ? '#42988d' : '#6cc4b8';
    return black ? '#1c222e' : '#ebe7df';
  };

  const attachInteraction = (el, midi) => {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (onKeyDown) onKeyDown(midi);
    });
  };

  // Draw white keys first
  for (const wk of whiteKeys) {
    const x = wk.index * whiteW;
    const fill = getKeyFill(wk.midi, false);
    const isTarget = wk.midi === bassMidi || rhSet.has(wk.midi);
    const isPressed = activeSet.has(wk.midi);

    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', 'piano-key');
    g.setAttribute('data-midi', String(wk.midi));

    const rect = document.createElementNS(svgNS, 'rect');
    rect.setAttribute('x', String(x + 0.75));
    rect.setAttribute('y', '0.75');
    rect.setAttribute('width', String(whiteW - 1.5));
    rect.setAttribute('height', String(whiteH - 1.5));
    rect.setAttribute('rx', '4');
    rect.setAttribute('fill', fill);
    rect.setAttribute('stroke', '#0d1016');
    rect.setAttribute('stroke-width', '1.4');
    g.appendChild(rect);

    // Label C octaves or highlighted keys
    const isC = mod12(wk.midi) === 0;
    if ((showNoteNames && (isTarget || isPressed)) || isC) {
      const label = document.createElementNS(svgNS, 'text');
      label.setAttribute('x', String(x + whiteW / 2));
      label.setAttribute('y', String(whiteH - 12));
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('font-size', isTarget || isPressed ? '11.5' : '9.5');
      label.setAttribute('font-weight', isTarget || isPressed ? '700' : '500');
      label.setAttribute('fill', isTarget || isPressed ? '#111419' : '#6f7785');
      const oct = Math.floor(wk.midi / 12) - 1;
      label.textContent = isTarget || isPressed
        ? pcToName(wk.midi, useFlats, true)
        : `C${oct}`;
      g.appendChild(label);
    }

    // Bottom RH inversion indicator dot
    if (targetVoicing && wk.midi === targetVoicing.rhNotes[0]) {
      const dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('cx', String(x + whiteW / 2));
      dot.setAttribute('cy', String(whiteH - 29));
      dot.setAttribute('r', '3.5');
      dot.setAttribute('fill', '#141923');
      g.appendChild(dot);
    }

    attachInteraction(g, wk.midi);
    svg.appendChild(g);
  }

  // Draw black keys on top
  for (const bk of blackKeys) {
    const x = (bk.afterWhiteIndex + 1) * whiteW - blackW / 2;
    const fill = getKeyFill(bk.midi, true);
    const isTarget = bk.midi === bassMidi || rhSet.has(bk.midi);
    const isPressed = activeSet.has(bk.midi);

    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', 'piano-key');
    g.setAttribute('data-midi', String(bk.midi));

    const rect = document.createElementNS(svgNS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', '0.5');
    rect.setAttribute('width', String(blackW));
    rect.setAttribute('height', String(blackH));
    rect.setAttribute('rx', '3');
    rect.setAttribute('fill', fill);
    rect.setAttribute('stroke', '#090b10');
    rect.setAttribute('stroke-width', '1.4');
    g.appendChild(rect);

    if (showNoteNames && (isTarget || isPressed)) {
      const label = document.createElementNS(svgNS, 'text');
      label.setAttribute('x', String(x + blackW / 2));
      label.setAttribute('y', String(blackH - 10));
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('font-size', '9.5');
      label.setAttribute('font-weight', '700');
      label.setAttribute('fill', '#0d1016');
      label.textContent = pcToName(bk.midi, useFlats, true);
      g.appendChild(label);
    }

    attachInteraction(g, bk.midi);
    svg.appendChild(g);
  }

  wrap.appendChild(svg);

  // Legend
  const legend = document.createElement('div');
  legend.className = 'piano-legend';
  legend.innerHTML = `
    <span class="legend-item"><span class="legend-swatch" style="background: var(--teal)"></span>Left-Hand Bass</span>
    <span class="legend-item"><span class="legend-swatch" style="background: var(--amber)"></span>Right-Hand Inversion</span>
    <span class="legend-item"><span class="legend-swatch" style="background: var(--sage)"></span>Common Tone / Matched</span>
    <span class="legend-item"><span style="font-weight:700">•</span> Lowest RH Inversion Note</span>
  `;
  wrap.appendChild(legend);

  return wrap;
}
