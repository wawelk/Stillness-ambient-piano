/**
 * Web MIDI API manager with sustain pedal (CC 64) support and graceful fallback
 * for browsers without Web MIDI (e.g., Safari / iOS).
 */
export class MidiManager {
  constructor() {
    this.supported = typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
    this.access = null;
    this.devices = [];
    this.pressedNotes = new Set();
    this.sustainedNotes = new Set();
    this.sustainDown = false;
    this.listeners = new Set();
    this.noteOnListeners = new Set();
    this.status = this.supported ? 'ready' : 'unsupported';
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => this.listeners.delete(fn);
  }

  onNoteOn(fn) {
    this.noteOnListeners.add(fn);
    return () => this.noteOnListeners.delete(fn);
  }

  getActiveNotes() {
    const combined = new Set([...this.pressedNotes, ...this.sustainedNotes]);
    return [...combined].sort((a, b) => a - b);
  }

  getSnapshot() {
    return {
      supported: this.supported,
      status: this.status,
      devices: this.devices,
      connected: this.devices.length > 0,
      sustainDown: this.sustainDown,
      activeNotes: this.getActiveNotes()
    };
  }

  _emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  async connect() {
    if (!this.supported) {
      this.status = 'unsupported';
      this._emit();
      return false;
    }
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
      this.access.onstatechange = () => this._refreshInputs();
      this._refreshInputs();
      return true;
    } catch {
      this.status = 'denied';
      this._emit();
      return false;
    }
  }

  _refreshInputs() {
    if (!this.access) return;
    const list = [];
    for (const input of this.access.inputs.values()) {
      input.onmidimessage = (e) => this._handleMessage(e);
      list.push({ id: input.id, name: input.name || 'MIDI Keyboard', state: input.state });
    }
    this.devices = list;
    this.status = list.length > 0 ? 'connected' : 'no-device';
    this._emit();
  }

  _handleMessage(event) {
    const [statusByte, data1, data2] = event.data;
    const cmd = statusByte & 0xf0;

    if (cmd === 0x90 && data2 > 0) {
      // Note On
      this.pressedNotes.add(data1);
      this.sustainedNotes.delete(data1);
      const velocity = data2 / 127;
      this.noteOnListeners.forEach((fn) => fn(data1, velocity));
      this._emit();
    } else if (cmd === 0x80 || (cmd === 0x90 && data2 === 0)) {
      // Note Off
      this.pressedNotes.delete(data1);
      if (this.sustainDown) {
        this.sustainedNotes.add(data1);
      }
      this._emit();
    } else if (cmd === 0xb0 && data1 === 64) {
      // Sustain Pedal (CC 64)
      const isDown = data2 >= 64;
      this.sustainDown = isDown;
      if (!isDown) {
        this.sustainedNotes.clear();
      }
      this._emit();
    }
  }
}

export const midiManager = new MidiManager();
