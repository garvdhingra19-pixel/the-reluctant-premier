import Phaser from 'phaser';
import { missions } from '../story';
import { StoryEngine } from '../systems/StoryEngine';
import { AudioManager } from '../systems/AudioManager';

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    let storage: Storage | undefined;
    try { storage = localStorage; } catch { /* Private contexts can disable storage. */ }
    this.registry.set('story', new StoryEngine(missions, storage));
    const audio = new AudioManager(this);
    this.registry.set('audio', audio);
    const unlock = () => {
      window.removeEventListener('pointerup', unlock);
      window.removeEventListener('keydown', unlock);
      audio.unlock();
    };
    window.addEventListener('pointerup', unlock);
    window.addEventListener('keydown', unlock);
    this.scene.start('Preload');
  }
}
