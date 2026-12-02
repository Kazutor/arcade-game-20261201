// Tiny WebAudio synth: no audio files, everything is an oscillator. Silent when
// AudioContext is unavailable (headless screenshots) or before first gesture.
export class Sfx {
  constructor() { this.ctx = null; this.enabled = true; }
  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch { this.ctx = null; }
  }
  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch { /* audio is garnish, never fatal */ }
  }
  burn() { this.tone(520, 0.09, 'triangle', 0.10, 900); }
  hit() { this.tone(140, 0.25, 'sawtooth', 0.16, 60); }
  wave() { this.tone(330, 0.12, 'sine', 0.10, 660); }
  over() { this.tone(220, 0.7, 'sawtooth', 0.14, 55); }
  start() { this.tone(440, 0.1, 'sine', 0.10, 880); }
}
