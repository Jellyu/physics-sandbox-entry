/* Entire sound palette is synthesized after the first user gesture. */
(function () {
  'use strict';
  class SoundBank {
    constructor() {
      this.context = null;
      this.master = null;
      this.muted = false;
      this.lastThud = 0;
    }

    unlock() {
      if (!this.context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : 0.3;
        this.master.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.3;
      return this.muted;
    }

    tone(frequency, endFrequency, duration, volume, type, delay) {
      if (!this.context || this.muted) return;
      const now = this.context.currentTime + (delay || 0);
      const oscillator = this.context.createOscillator(), envelope = this.context.createGain();
      oscillator.type = type || 'sine';
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(volume, now + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
      oscillator.connect(envelope);
      envelope.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    }

    noise(duration, volume, lowpass) {
      if (!this.context || this.muted) return;
      const length = Math.floor(this.context.sampleRate * duration);
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter(), gain = this.context.createGain();
      source.buffer = buffer;
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      gain.gain.value = volume;
      source.connect(filter); filter.connect(gain); gain.connect(this.master);
      source.start();
    }

    thud(impact, material) {
      if (!this.context) return;
      const now = this.context.currentTime;
      if (now - this.lastThud < 0.045) return;
      this.lastThud = now;
      const volume = Math.min(0.65, impact / 1300);
      this.tone(material === 'metal' ? 190 : 105, 38, 0.13, volume, 'triangle');
      if (impact > 280) this.noise(0.1, volume * 0.4, 900);
    }
    click() { this.tone(510, 300, 0.045, 0.13, 'triangle'); }
    pop() { this.tone(160, 570, 0.095, 0.25, 'sine'); }
    blast() { this.noise(0.65, 1, 1800); this.tone(100, 22, 0.55, 0.7, 'triangle'); }
    win() {
      [392, 494, 587, 784, 988].forEach((note, i) => this.tone(note, note, 0.3, 0.22, 'triangle', i * 0.1));
    }
  }
  window.CW.SoundBank = SoundBank;
}());
