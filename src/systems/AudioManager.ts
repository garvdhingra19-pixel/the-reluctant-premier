import type Phaser from 'phaser';

export class AudioManager {
  private desired?: string;
  private current?: { key: string; sound: Phaser.Sound.BaseSound };
  private unlocked = false;
  musicVolume = .45;
  cueVolume = .55;

  constructor(private readonly scene: Phaser.Scene) {
    try {
      const preferences = JSON.parse(localStorage.getItem('reluctant-premier/audio') ?? '{}') as Partial<AudioManager>;
      this.musicVolume = this.loadVolume(preferences.musicVolume, this.musicVolume);
      this.cueVolume = this.loadVolume(preferences.cueVolume, this.cueVolume);
    } catch { /* Use defaults if browser storage is restricted. */ }
  }

  unlock() {
    this.unlocked = true;
    this.sync();
  }

  music(key?: string) {
    if (key === this.desired) return;
    this.desired = key;
    this.sync();
  }

  cue(key: string) {
    if (this.unlocked && this.cueVolume > 0 && this.scene.cache.audio.exists(key)) {
      this.scene.sound.play(key, { volume: this.cueVolume });
    }
  }

  setVolume(channel: 'musicVolume' | 'cueVolume', value: number) {
    this[channel] = value;
    if (this.current) {
      const sound = this.current.sound as Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;
      sound.setVolume(this.musicVolume);
    }
    try {
      localStorage.setItem('reluctant-premier/audio', JSON.stringify({ musicVolume: this.musicVolume, cueVolume: this.cueVolume }));
    } catch { /* Volume still applies for this session. */ }
  }

  private sync() {
    if (this.current?.key === this.desired) return;
    this.current?.sound.destroy();
    this.current = undefined;
    if (this.unlocked && this.desired && this.scene.cache.audio.exists(this.desired)) {
      const sound = this.scene.sound.add(this.desired, { volume: this.musicVolume, loop: true });
      sound.play();
      this.current = { key: this.desired, sound };
    }
  }

  private loadVolume(value: unknown, fallback: number) {
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
  }
}
