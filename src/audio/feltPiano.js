import { midiToFreq, mod12 } from '../music/notes.js';
import { createAmbientImpulse } from './reverb.js';

/**
 * Polyphonic Web Audio API Felt-Piano & Ambient Pad Synthesizer.
 * 100% offline — requires zero external audio samples.
 */
export class FeltPianoSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.dryGain = null;
    this.wetGain = null;
    this.convolver = null;
    this.reverbMix = 0.45;
    this.volume = 0.78;
    this.padNodes = null;
    this.padEnabled = false;
    this.padKeyPc = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      // Subtle master warmth compressor
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.25;

      this.dryGain = this.ctx.createGain();
      this.wetGain = this.ctx.createGain();
      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = createAmbientImpulse(this.ctx, 3.6, 2.7);

      this.dryGain.connect(compressor);
      this.convolver.connect(this.wetGain);
      this.wetGain.connect(compressor);
      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.setReverbMix(this.reverbMix);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setReverbMix(mix) {
    this.reverbMix = Math.max(0, Math.min(1, mix));
    if (this.dryGain && this.wetGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.dryGain.gain.setTargetAtTime(1 - this.reverbMix * 0.45, now, 0.04);
      this.wetGain.gain.setTargetAtTime(this.reverbMix * 0.95, now, 0.04);
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  /**
   * Play a single warm felt-piano note.
   */
  playNote(midi, { velocity = 0.65, duration = 2.6, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + delay;
    const freq = midiToFreq(midi);

    // Voice gain envelope
    const env = ctx.createGain();
    const peak = Math.max(0.05, Math.min(0.45, velocity * 0.32));
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.018);
    env.gain.exponentialRampToValueAtTime(peak * 0.42, now + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Warm felt low-pass filter (brighter on strike, melts to mellow warmth)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const baseCutoff = Math.min(2800, freq * 4.5 + 320);
    filter.frequency.setValueAtTime(baseCutoff, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.6), now + Math.min(1.4, duration * 0.7));
    filter.Q.value = 0.7;

    // Oscillator 1: Warm fundamental triangle
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    // Oscillator 2: Soft sine slightly detuned for organic acoustic shimmer
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 1.0018, now);
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.45;

    // Oscillator 3: Gentle 2nd harmonic (felt-damped)
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 2, now);
    const osc3Gain = ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.16, now);
    osc3Gain.gain.exponentialRampToValueAtTime(0.005, now + 0.65);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    osc3.connect(osc3Gain);
    osc3Gain.connect(filter);

    filter.connect(env);
    env.connect(this.dryGain);
    env.connect(this.convolver);

    const stopTime = now + duration + 0.1;
    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);
  }

  /**
   * Play a chord (array of MIDI notes), optionally rolled gently bottom-to-top.
   */
  playChord(midis, { rolled = true, duration = 3.2, velocity = 0.62 } = {}) {
    if (!midis || !midis.length) return;
    const sorted = [...midis].sort((a, b) => a - b);
    const stepDelay = rolled ? 0.055 : 0;
    sorted.forEach((m, idx) => {
      // Softly balance bass and upper voices
      const v = idx === 0 ? velocity * 0.92 : velocity * (0.85 + idx * 0.04);
      this.playNote(m, { velocity: v, duration, delay: idx * stepDelay });
    });
  }

  /**
   * Toggle a subtle, meditative warm ambient pad bed tuned to the session's tonic + 5th.
   */
  setPad(enabled, keyPc = this.padKeyPc) {
    this.padEnabled = enabled;
    this.padKeyPc = mod12(keyPc);

    if (!enabled) {
      this.stopPad();
      return;
    }

    this.stopPad();
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const rootMidi = 48 + this.padKeyPc; // C3..B3
    const fifthMidi = rootMidi + 7;
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(0.085, now + 1.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;

    const oscs = [
      { freq: midiToFreq(rootMidi - 12), type: 'sine', gain: 0.5 },
      { freq: midiToFreq(rootMidi), type: 'triangle', gain: 0.35 },
      { freq: midiToFreq(fifthMidi), type: 'sine', gain: 0.25 }
    ].map(({ freq, type, gain }) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      o.connect(g);
      g.connect(filter);
      o.start(now);
      return o;
    });

    filter.connect(padGain);
    padGain.connect(this.convolver);
    padGain.connect(this.dryGain);

    this.padNodes = { oscs, padGain };
  }

  stopPad() {
    if (!this.padNodes || !this.ctx) return;
    const { oscs, padGain } = this.padNodes;
    const now = this.ctx.currentTime;
    try {
      padGain.gain.cancelScheduledValues(now);
      padGain.gain.setValueAtTime(padGain.gain.value, now);
      padGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
      oscs.forEach((o) => o.stop(now + 0.55));
    } catch {
      // ignore if already stopped
    }
    this.padNodes = null;
  }
}

export const feltPiano = new FeltPianoSynth();
