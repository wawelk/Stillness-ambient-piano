import { feltPiano } from './feltPiano.js';

/**
 * Tempo-synced progression looper for ambient chord playback.
 */
export class ProgressionPlayer {
  constructor() {
    this.timerId = null;
    this.isPlaying = false;
    this.chords = [];
    this.currentIndex = 0;
    this.bpm = 58;
    this.beatsPerChord = 4;
    this.rolled = true;
    this.onStep = null;
    this.onStateChange = null;
  }

  configure({ chords, bpm, rolled, beatsPerChord = 4, onStep, onStateChange }) {
    if (chords !== undefined) this.chords = chords;
    if (bpm !== undefined) this.bpm = bpm;
    if (rolled !== undefined) this.rolled = rolled;
    if (beatsPerChord !== undefined) this.beatsPerChord = beatsPerChord;
    if (onStep !== undefined) this.onStep = onStep;
    if (onStateChange !== undefined) this.onStateChange = onStateChange;
  }

  start(startIndex = 0) {
    if (!this.chords.length) return;
    this.stop(false);
    this.isPlaying = true;
    this.currentIndex = startIndex % this.chords.length;
    if (this.onStateChange) this.onStateChange(true);
    this._tick();
  }

  _tick() {
    if (!this.isPlaying || !this.chords.length) return;
    const chord = this.chords[this.currentIndex];
    const chordDurationSec = (60 / this.bpm) * this.beatsPerChord;

    if (this.onStep) this.onStep(this.currentIndex, chord);
    feltPiano.playChord(chord.allNotes, {
      rolled: this.rolled,
      duration: Math.max(2.2, chordDurationSec * 1.12)
    });

    this.currentIndex = (this.currentIndex + 1) % this.chords.length;
    this.timerId = window.setTimeout(() => this._tick(), chordDurationSec * 1000);
  }

  stop(notify = true) {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.isPlaying = false;
    if (notify && this.onStateChange) this.onStateChange(false);
  }

  toggle(startIndex = 0) {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.start(startIndex);
    }
  }
}

export const progressionPlayer = new ProgressionPlayer();
