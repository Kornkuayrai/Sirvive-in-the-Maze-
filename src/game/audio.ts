import { ThemeId } from './types';

type MusicMode = 'title' | ThemeId;

// 100% original copyright-free procedural Web Audio synthesizer
export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private currentMode: MusicMode = 'title';
  private paused = false;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.5;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(p ? 0.05 : 0.24, this.ctx.currentTime, 0.08);
    }
  }

  public startMusic(mode: MusicMode): void {
    if (this.currentMode === mode && this.musicTimer !== null) return;
    this.currentMode = mode;
    this.stopMusicLoop();
    this.stepIdx = 0;

    const tempoMs =
      mode === 'lava' ? 210 :
      mode === 'rain' ? 260 :
      mode === 'snow' ? 320 :
      mode === 'china' ? 270 :
      mode === 'japan' ? 300 :
      mode === 'india' ? 225 :
      mode === 'usa' ? 245 :
      mode === 'forest' ? 290 : 340;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.paused || !this.ctx || this.ctx.state !== 'running' || !this.musicGain) return;
      this.playMusicStep(this.currentMode, this.stepIdx++);
    }, tempoMs);
  }

  public stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    dest: AudioNode,
    delay = 0,
    slideTo?: number
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.025, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration: number, freq: number, q: number, volume: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const sampleCount = Math.max(128, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
  }

  private midiToHz(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private playMusicStep(mode: MusicMode, step: number): void {
    if (!this.musicGain) return;
    const scales: Record<MusicMode, { bass: number[]; lead: number[]; wave: OscillatorType }> = {
      title: { bass: [50, 50, 48, 45], lead: [62, 69, 74, 72, 69, 65, 67, 69], wave: 'triangle' },
      forest: { bass: [48, 52, 55, 52], lead: [60, 64, 67, 72, 69, 67, 64, 62], wave: 'triangle' },
      lava: { bass: [40, 40, 41, 40, 38, 40, 43, 41], lead: [52, 55, 58, 57, 52, 53, 55, 52], wave: 'sawtooth' },
      rain: { bass: [45, 45, 43, 41], lead: [64, 60, 67, 65, 64, 62, 57, 60], wave: 'sine' },
      snow: { bass: [57, 55, 53, 52], lead: [76, 79, 81, 79, 74, 76, 72, 74], wave: 'sine' },
      china: { bass: [48, 50, 55, 52], lead: [67, 69, 72, 74, 79, 74, 72, 69], wave: 'triangle' },
      japan: { bass: [45, 46, 45, 50], lead: [69, 70, 74, 76, 81, 76, 74, 70], wave: 'triangle' },
      india: { bass: [50, 50, 50, 50], lead: [62, 63, 66, 69, 70, 69, 66, 63], wave: 'sawtooth' },
      usa: { bass: [43, 43, 48, 50], lead: [67, 71, 74, 71, 69, 72, 74, 71], wave: 'triangle' },
    };

    const s = scales[mode];
    const barStep = step % 8;

    // Bass groove
    if (barStep % 2 === 0) {
      const bNote = s.bass[Math.floor(step / 2) % s.bass.length];
      this.playTone(this.midiToHz(bNote), 0.34, mode === 'lava' ? 'sawtooth' : 'sine', mode === 'lava' ? 0.14 : 0.18, this.musicGain);
    }

    // Melody pattern with breathing rests
    if (step % 1 === 0 && (step % 8 !== 3 || mode === 'snow')) {
      const mNote = s.lead[step % s.lead.length] + (Math.floor(step / 16) % 2 === 1 ? 5 : 0);
      const vol = s.wave === 'sawtooth' ? 0.055 : 0.12;
      this.playTone(this.midiToHz(mNote), mode === 'snow' ? 0.45 : 0.24, s.wave, vol, this.musicGain);
    }

    // Subtle biome percussion / weather texture
    if (mode === 'lava' && barStep % 2 === 0) {
      this.playTone(88, 0.14, 'triangle', 0.2, this.musicGain, 0, 38);
    } else if (mode === 'india' && (barStep === 0 || barStep === 3 || barStep === 6)) {
      this.playTone(190, 0.09, 'sine', 0.12, this.musicGain, 0, 95);
    } else if (mode === 'rain' && barStep === 0) {
      this.playNoiseBurst(0.28, 1800, 0.8, 0.04, this.musicGain);
    }
  }

  public playAttack(kind: 'sword' | 'bow' | 'staff' | 'dagger'): void {
    if (this.muted || !this.sfxGain) return;
    const pitchJitter = 0.92 + Math.random() * 0.16;
    if (kind === 'sword') {
      this.playNoiseBurst(0.09, 1200 * pitchJitter, 1.5, 0.22, this.sfxGain);
      this.playTone(260 * pitchJitter, 0.1, 'triangle', 0.18, this.sfxGain, 0, 95);
    } else if (kind === 'bow') {
      this.playTone(460 * pitchJitter, 0.08, 'triangle', 0.16, this.sfxGain, 0, 170);
      this.playNoiseBurst(0.05, 2200 * pitchJitter, 2.0, 0.14, this.sfxGain);
    } else if (kind === 'staff') {
      this.playTone(580 * pitchJitter, 0.16, 'sine', 0.16, this.sfxGain, 0, 880);
    } else {
      this.playNoiseBurst(0.05, 2800 * pitchJitter, 2.2, 0.2, this.sfxGain);
      this.playTone(620 * pitchJitter, 0.06, 'square', 0.08, this.sfxGain, 0, 310);
    }
  }

  public playSkill(type: string): void {
    if (this.muted || !this.sfxGain) return;
    if (type === 'heal' || type === 'shield') {
      this.playTone(523, 0.18, 'sine', 0.22, this.sfxGain, 0);
      this.playTone(659, 0.2, 'sine', 0.2, this.sfxGain, 0.06);
      this.playTone(784, 0.28, 'triangle', 0.2, this.sfxGain, 0.12);
    } else if (type === 'frost') {
      this.playTone(980, 0.22, 'sine', 0.18, this.sfxGain, 0, 1380);
      this.playNoiseBurst(0.2, 3200, 3, 0.18, this.sfxGain);
    } else if (type === 'fireball') {
      this.playNoiseBurst(0.22, 420, 1.0, 0.3, this.sfxGain);
      this.playTone(240, 0.24, 'sawtooth', 0.16, this.sfxGain, 0, 70);
    } else {
      this.playTone(360, 0.14, 'sawtooth', 0.14, this.sfxGain, 0, 720);
      this.playNoiseBurst(0.11, 1600, 1.8, 0.22, this.sfxGain);
    }
  }

  public playDash(): void {
    if (this.muted || !this.sfxGain) return;
    this.playNoiseBurst(0.12, 950, 1.2, 0.22, this.sfxGain);
    this.playTone(320, 0.1, 'sine', 0.12, this.sfxGain, 0, 140);
  }

  public playHit(heavy = false): void {
    if (this.muted || !this.sfxGain) return;
    const j = 0.92 + Math.random() * 0.16;
    this.playTone(heavy ? 120 * j : 185 * j, heavy ? 0.15 : 0.09, 'sawtooth', heavy ? 0.25 : 0.16, this.sfxGain, 0, 48);
    if (heavy) {
      this.playNoiseBurst(0.1, 600, 1.0, 0.2, this.sfxGain);
    }
  }

  public playHurt(): void {
    if (this.muted || !this.sfxGain) return;
    this.playTone(210, 0.18, 'sawtooth', 0.24, this.sfxGain, 0, 62);
  }

  public playPickup(kind: 'key' | 'heal' | 'shield' | 'coin'): void {
    if (this.muted || !this.sfxGain) return;
    if (kind === 'key') {
      this.playTone(659, 0.14, 'triangle', 0.24, this.sfxGain, 0);
      this.playTone(880, 0.16, 'triangle', 0.24, this.sfxGain, 0.08);
      this.playTone(1174, 0.3, 'sine', 0.25, this.sfxGain, 0.16);
    } else if (kind === 'coin') {
      this.playTone(988, 0.08, 'sine', 0.16, this.sfxGain, 0);
      this.playTone(1319, 0.14, 'sine', 0.16, this.sfxGain, 0.06);
    } else if (kind === 'heal') {
      this.playTone(523, 0.12, 'sine', 0.2, this.sfxGain, 0);
      this.playTone(784, 0.2, 'sine', 0.2, this.sfxGain, 0.07);
    } else {
      this.playTone(440, 0.12, 'triangle', 0.22, this.sfxGain, 0);
      this.playTone(659, 0.18, 'triangle', 0.22, this.sfxGain, 0.06);
    }
  }

  public playTrap(): void {
    if (this.muted || !this.sfxGain) return;
    this.playTone(165, 0.16, 'square', 0.18, this.sfxGain, 0, 55);
    this.playNoiseBurst(0.14, 1500, 1.5, 0.2, this.sfxGain);
  }

  public playBossRoar(): void {
    if (this.muted || !this.sfxGain) return;
    this.playTone(125, 0.45, 'sawtooth', 0.26, this.sfxGain, 0, 52);
    this.playNoiseBurst(0.4, 340, 1.1, 0.22, this.sfxGain);
  }

  public playVictory(): void {
    if (this.muted || !this.sfxGain) return;
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.playTone(n, i === 3 ? 0.55 : 0.18, 'triangle', 0.26, this.sfxGain!, i * 0.11);
    });
  }

  public playDefeat(): void {
    if (this.muted || !this.sfxGain) return;
    const notes = [330, 294, 247, 196];
    notes.forEach((n, i) => {
      this.playTone(n, i === 3 ? 0.5 : 0.2, 'sawtooth', 0.18, this.sfxGain!, i * 0.14);
    });
  }

  public playShopBuy(): void {
    if (this.muted || !this.sfxGain) return;
    this.playTone(740, 0.1, 'sine', 0.22, this.sfxGain, 0);
    this.playTone(988, 0.12, 'sine', 0.22, this.sfxGain, 0.06);
    this.playTone(1480, 0.26, 'triangle', 0.24, this.sfxGain, 0.12);
  }
}

export const gameAudio = new GameAudio();
