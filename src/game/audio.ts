import { GameEvent } from './types';

// Procedural retro chiptune synthesizer using native Web Audio API
export class RetroAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmPlaying = false;

  // Cheerful original upbeat Mario-inspired arpeggio melody (Hz, 0 = rest)
  private readonly melodyNotes = [
    659.25, 0, 659.25, 0, 0, 659.25, 0, 523.25,
    659.25, 0, 783.99, 0, 0, 0, 392.0, 0,
    523.25, 0, 0, 392.0, 0, 0, 329.63, 0,
    0, 440.0, 0, 493.88, 0, 466.16, 440.0, 0,
    392.0, 659.25, 783.99, 880.0, 0, 698.46, 783.99, 0,
    659.25, 0, 523.25, 587.33, 493.88, 0, 0, 0,
  ];

  private readonly bassNotes = [
    130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
    196.0, 0, 146.83, 0, 196.0, 0, 98.0, 0,
    130.81, 0, 196.0, 0, 164.81, 0, 130.81, 0,
    174.61, 0, 196.0, 0, 146.83, 0, 196.0, 0,
    130.81, 0, 164.81, 0, 174.61, 0, 196.0, 0,
    130.81, 0, 146.83, 0, 196.0, 0, 130.81, 0,
  ];

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.muted) {
      this.stopMusic();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public startMusic(): void {
    if (this.muted || this.bgmPlaying) return;
    this.unlock();
    if (!this.ctx) return;
    this.bgmPlaying = true;
    const stepMs = 155;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % this.melodyNotes.length;
      const mel = this.melodyNotes[idx];
      const bass = this.bassNotes[idx];
      if (mel > 0) {
        this.playTone(mel, mel, 0.11, 'square', 0.032);
      }
      if (bass > 0) {
        this.playTone(bass, bass, 0.14, 'triangle', 0.05);
      }
      this.bgmStep += 1;
    }, stepMs);
  }

  public stopMusic(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public handleEvent(ev: GameEvent): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const jitter = 0.94 + Math.random() * 0.12;

    switch (ev.type) {
      case 'jump':
        this.playTone(
          (ev.big ? 210 : 280) * jitter,
          (ev.big ? 580 : 690) * jitter,
          0.14,
          'square',
          0.08
        );
        break;
      case 'land':
        this.playTone(130 * jitter, 75, 0.05, 'triangle', 0.06);
        break;
      case 'coin':
        this.playTone(987.77, 987.77, 0.06, 'square', 0.075);
        this.playTone(1318.51, 1318.51, 0.18, 'square', 0.075, 0.055);
        break;
      case 'bump':
        this.playTone(165 * jitter, 90, 0.08, 'triangle', 0.09);
        break;
      case 'brick_break':
        this.playNoise(0.12, 0.11);
        this.playTone(220, 75, 0.11, 'sawtooth', 0.08);
        break;
      case 'powerup_spawn':
        this.playArpeggio([330, 392, 494, 587, 659], 0.05, 'square', 0.065);
        break;
      case 'powerup_collect':
        if (ev.kind === 'oneup') {
          this.playArpeggio([659, 784, 1318, 1046, 1175, 1568], 0.065, 'square', 0.08);
        } else {
          this.playArpeggio([523, 659, 784, 1046, 1318], 0.055, 'square', 0.08);
        }
        break;
      case 'stomp':
        this.playTone(340 * (1 + Math.min(ev.combo - 1, 5) * 0.12), 120, 0.09, 'square', 0.09);
        this.playTone(540 * (1 + Math.min(ev.combo - 1, 5) * 0.1), 720, 0.08, 'triangle', 0.07, 0.04);
        break;
      case 'shell_kick':
        this.playTone(240, 520, 0.09, 'square', 0.085);
        break;
      case 'enemy_ko':
        this.playTone(460 * jitter, 180, 0.1, 'sawtooth', 0.07);
        break;
      case 'fireball':
        this.playTone(880 * jitter, 320, 0.08, 'square', 0.065);
        break;
      case 'spring':
        this.playTone(220, 880, 0.22, 'sawtooth', 0.085);
        break;
      case 'telegraph':
        this.playTone(310, 440, 0.07, 'triangle', 0.045);
        break;
      case 'checkpoint':
        this.playArpeggio([523.25, 659.25, 783.99, 1046.5], 0.075, 'triangle', 0.09);
        break;
      case 'hurt':
        this.playArpeggio([420, 330, 240], 0.065, 'sawtooth', 0.09);
        break;
      case 'death':
        this.stopMusic();
        this.playArpeggio([494, 466, 440, 349, 294, 220], 0.09, 'square', 0.09);
        break;
      case 'flagpole':
        this.stopMusic();
        this.playArpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5, 1568], 0.07, 'square', 0.085);
        break;
      case 'stage_clear':
        this.playArpeggio([523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5], 0.085, 'square', 0.09);
        break;
    }
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (startFreq !== endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private playArpeggio(
    notes: number[],
    stepSec: number,
    type: OscillatorType,
    volume: number
  ): void {
    notes.forEach((freq, i) => {
      this.playTone(freq, freq, stepSec * 1.15, type, volume, i * stepSec);
    });
  }

  private playNoise(duration: number, volume: number): void {
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }
}
