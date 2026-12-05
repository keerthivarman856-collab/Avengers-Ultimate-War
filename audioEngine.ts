export type MusicMood = 'menu' | 'explore' | 'combat' | 'boss' | 'victory' | 'silent';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicVolume = 0.45;
  private sfxVolume = 0.7;
  private mood: MusicMood = 'silent';
  private loopTimer: number | null = null;
  private step = 0;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setVolumes(music: number, sfx: number) {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setMusicMood(mood: MusicMood) {
    if (this.mood === mood) return;
    this.mood = mood;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (mood === 'silent') return;

    this.step = 0;
    const tempoMs = mood === 'boss' ? 210 : mood === 'combat' ? 240 : mood === 'victory' ? 320 : 420;
    this.loopTimer = window.setInterval(() => this.playMusicStep(), tempoMs);
  }

  private playMusicStep() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.musicGain || this.musicVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const s = this.step++;

    // Heroic cinematic chord progressions (D minor / F / Bb / C -> epic superhero motif)
    const menuNotes = [146.83, 174.61, 220.0, 293.66, 261.63, 220.0, 196.0, 220.0];
    const combatNotes = [146.83, 146.83, 220.0, 261.63, 293.66, 220.0, 174.61, 196.0];
    const bossNotes = [110.0, 110.0, 130.81, 164.81, 146.83, 130.81, 116.54, 103.83];
    const victoryNotes = [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 392.0];

    const scale =
      this.mood === 'boss'
        ? bossNotes
        : this.mood === 'combat'
          ? combatNotes
          : this.mood === 'victory'
            ? victoryNotes
            : menuNotes;

    const note = scale[s % scale.length];

    // Brass / String pad on downbeats
    if (s % 2 === 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = this.mood === 'boss' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(note, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.mood === 'boss' ? 1100 : 750, now);

      const dur = this.mood === 'menu' || this.mood === 'explore' ? 0.78 : 0.42;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    // Epic heroic horn melody every 4th beat
    if (s % 4 === 0) {
      const horn = this.ctx.createOscillator();
      const hornFilter = this.ctx.createBiquadFilter();
      const hornGain = this.ctx.createGain();
      horn.type = 'sawtooth';
      horn.frequency.setValueAtTime(note * 2, now);
      hornFilter.type = 'lowpass';
      hornFilter.frequency.setValueAtTime(1400, now);

      hornGain.gain.setValueAtTime(0.001, now);
      hornGain.gain.linearRampToValueAtTime(0.08, now + 0.06);
      hornGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      horn.connect(hornFilter);
      hornFilter.connect(hornGain);
      hornGain.connect(this.musicGain);
      horn.start(now);
      horn.stop(now + 0.6);
    }

    // Timpani pulse in combat/boss
    if ((this.mood === 'combat' || this.mood === 'boss') && s % 2 === 0) {
      const drum = this.ctx.createOscillator();
      const drumGain = this.ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(95, now);
      drum.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      drumGain.gain.setValueAtTime(0.24, now);
      drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      drum.connect(drumGain);
      drumGain.connect(this.musicGain);
      drum.start(now);
      drum.stop(now + 0.18);
    }
  }

  public playSfx(
    type:
      | 'click'
      | 'punch'
      | 'heavy'
      | 'repulsor'
      | 'lightning'
      | 'shield'
      | 'web'
      | 'portal'
      | 'explosion'
      | 'jump'
      | 'dodge'
      | 'hit'
      | 'level_up'
      | 'collect'
      | 'size_shift'
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;

    const makeTone = (
      oscType: OscillatorType,
      fStart: number,
      fEnd: number,
      dur: number,
      vol = 0.25
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    };

    const makeNoise = (dur: number, cutoff: number, vol = 0.25) => {
      const sampleCount = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.4));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      src.start(now);
    };

    switch (type) {
      case 'click':
        makeTone('triangle', 680, 920, 0.07, 0.14);
        break;
      case 'punch':
        makeTone('sine', 160, 45, 0.14, 0.32);
        makeNoise(0.09, 900, 0.2);
        break;
      case 'heavy':
        makeTone('sawtooth', 140, 32, 0.28, 0.34);
        makeNoise(0.24, 700, 0.32);
        break;
      case 'repulsor':
        makeTone('sawtooth', 980, 210, 0.22, 0.22);
        makeTone('sine', 1400, 400, 0.18, 0.15);
        break;
      case 'lightning':
        makeNoise(0.32, 3200, 0.36);
        makeTone('sawtooth', 420, 85, 0.28, 0.2);
        break;
      case 'shield':
        makeTone('triangle', 1200, 740, 0.22, 0.28);
        makeTone('sine', 2400, 1800, 0.16, 0.16);
        break;
      case 'web':
        makeNoise(0.14, 4200, 0.18);
        makeTone('sine', 750, 1200, 0.11, 0.15);
        break;
      case 'portal':
        makeTone('sine', 220, 660, 0.32, 0.22);
        makeTone('triangle', 330, 880, 0.3, 0.16);
        break;
      case 'explosion':
        makeNoise(0.5, 580, 0.45);
        makeTone('sine', 95, 24, 0.45, 0.45);
        break;
      case 'jump':
        makeTone('sine', 200, 460, 0.16, 0.16);
        break;
      case 'dodge':
        makeNoise(0.15, 1800, 0.22);
        break;
      case 'hit':
        makeTone('square', 190, 65, 0.12, 0.2);
        break;
      case 'collect':
        makeTone('sine', 523.25, 783.99, 0.18, 0.22);
        window.setTimeout(() => makeTone('sine', 783.99, 1046.5, 0.2, 0.2), 90);
        break;
      case 'level_up':
        makeTone('triangle', 392, 523.25, 0.18, 0.24);
        window.setTimeout(() => makeTone('triangle', 523.25, 659.25, 0.18, 0.24), 110);
        window.setTimeout(() => makeTone('triangle', 659.25, 783.99, 0.3, 0.26), 220);
        break;
      case 'size_shift':
        makeTone('sawtooth', 260, 780, 0.26, 0.2);
        break;
    }
  }
}

export const audioEngine = new AudioEngine();
