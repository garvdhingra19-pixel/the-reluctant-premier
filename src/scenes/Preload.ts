import Phaser from 'phaser';
import { assetURL, backgrounds, music, portraits, cues } from '../assets.manifest';
import { createPlaceholders } from '../systems/Placeholders';
import { element, interfaceRoot } from '../ui/Interface';

export class Preload extends Phaser.Scene {
  constructor() { super('Preload'); }

  preload() {
    const screen = element('section', 'loading');
    screen.append(element('p', 'eyebrow', 'VERADESH'), element('h1', '', 'The Reluctant Premier'));
    const bar = element('progress');
    bar.max = 1;
    bar.value = 0;
    bar.setAttribute('aria-label', 'Loading assets');
    screen.append(bar);
    interfaceRoot().append(screen);
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => { bar.value = progress; });
    for (const asset of [...backgrounds, ...portraits]) this.load.image(asset.key, assetURL(asset.file));
    for (const asset of [...music, ...cues]) this.load.audio(asset.key, [assetURL(asset.file)]);
  }

  create() {
    createPlaceholders(this);
    this.scene.start('MainMenu');
  }
}
