// Ember Rebound — synthesized sound, no audio files.
// One job: every beep, zap and thump the game makes, built with the Web
// Audio API so the game ships zero sound assets and works offline.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicOn = true;
    this._musicStep = 0;
    this._musicTimer = 0;
    // A slow minor-pentatonic bass walk: root, root, minor third, fifth...
    this._bassLine = [110, 0, 110, 130.81, 0, 98, 110, 146.83, 0, 110, 164.81, 130.81, 0, 98, 87.31, 0];
    this._sparkleLine = [440, 0, 0, 523.25, 0, 0, 659.25, 0, 0, 0, 587.33, 0, 523.25, 0, 0, 0];
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  play(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'catch':
        this._tone(620, 0.09, 'sine', 0.22, 940);
        break;
      case 'throw':
        this._noise(0.12, 0.16, 3200);
        this._tone(300, 0.12, 'sawtooth', 0.1, 720);
        break;
      case 'spark':
        this._tone(880, 0.06, 'square', 0.08, 660);
        break;
      case 'empty':
        this._tone(180, 0.05, 'square', 0.05);
        break;
      case 'kill':
        this._noise(0.18, 0.2, 1800);
        this._tone(520, 0.16, 'triangle', 0.18, 130);
        break;
      case 'hurt':
        this._tone(220, 0.3, 'sawtooth', 0.22, 55);
        this._noise(0.25, 0.2, 900);
        break;
      case 'powerup':
        this._tone(523, 0.1, 'sine', 0.18);
        this._tone(784, 0.14, 'sine', 0.18);
        break;
      case 'wave':
        this._tone(392, 0.12, 'triangle', 0.16);
        this._tone(523, 0.18, 'triangle', 0.16);
        break;
      case 'boss':
        this._tone(98, 0.5, 'sawtooth', 0.2, 49);
        break;
      case 'gameover':
        this._tone(392, 0.25, 'triangle', 0.18, 370);
        this._tone(311, 0.25, 'triangle', 0.18, 294);
        this._tone(233, 0.5, 'triangle', 0.2, 220);
        break;
      case 'start':
        this._tone(262, 0.1, 'triangle', 0.16);
        this._tone(392, 0.1, 'triangle', 0.16);
        this._tone(523, 0.16, 'triangle', 0.18);
        break;
      default:
        break;
    }
  }

  // Called every frame while playing: steps a quiet bass + sparkle loop.
  musicTick(dt) {
    if (!this.ctx || this.muted || !this.musicOn) return;
    this._musicTimer += dt;
    const stepDur = 0.21;
    while (this._musicTimer >= stepDur) {
      this._musicTimer -= stepDur;
      const bass = this._bassLine[this._musicStep % this._bassLine.length];
      const spark = this._sparkleLine[this._musicStep % this._sparkleLine.length];
      if (bass) this._tone(bass, 0.2, 'triangle', 0.07);
      if (spark && this._musicStep % 2 === 0) this._tone(spark, 0.16, 'sine', 0.035);
      this._musicStep++;
    }
  }
}
