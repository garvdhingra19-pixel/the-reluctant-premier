import { assetURL, assets3d } from '../assets.manifest';

export class Soundscape {
  private readonly sounds = Object.fromEntries(Object.entries(assets3d.audio).map(([name, asset]) => {
    const audio = new Audio(assetURL(asset.file));
    audio.preload = 'auto';
    return [name, audio];
  })) as Record<keyof typeof assets3d.audio, HTMLAudioElement>;
  private allowed = false;
  private muted = false;
  private nextBeep = 0;

  constructor() {
    this.sounds.room.loop = true;
    this.sounds.room.volume = .27;
    this.sounds.flatline.volume = .44;
    this.sounds.step.volume = .31;
    this.sounds.beep.volume = .24;
  }

  start() {
    this.allowed = true;
    if (!this.muted) void this.sounds.room.play().catch(() => undefined);
  }
  mute(muted: boolean) {
    this.muted = muted;
    for (const sound of Object.values(this.sounds)) sound.muted = muted;
    if (muted) this.sounds.room.pause();
    else if (this.allowed) this.start();
  }
  pulse(now: number, active: boolean) {
    if (active && now >= this.nextBeep) {
      this.nextBeep = now + 1.21;
      this.cue('beep');
    }
  }
  cue(name: 'flatline' | 'step' | 'beep') {
    if (!this.allowed || this.muted) return;
    const sound = this.sounds[name];
    sound.currentTime = 0;
    void sound.play().catch(() => undefined);
  }
}
