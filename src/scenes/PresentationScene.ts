import Phaser from 'phaser';
import { Stage } from '../systems/Stage';
import type { AudioManager } from '../systems/AudioManager';
import type { StoryEngine } from '../systems/StoryEngine';

export abstract class PresentationScene extends Phaser.Scene {
  protected stage!: Stage;
  protected get engine() { return this.registry.get('story') as StoryEngine; }
  protected get audio() { return this.registry.get('audio') as AudioManager; }

  protected placeStage(background: string) {
    this.stage = new Stage(this);
    this.stage.background(background);
    const move = (event: PointerEvent) => {
      const rect = this.game.canvas.getBoundingClientRect();
      this.stage.pointer((event.clientX - rect.left) / rect.width * 2 - 1, (event.clientY - rect.top) / rect.height * 2 - 1);
    };
    const reset = () => this.stage.pointer(0, 0);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerleave', reset);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerleave', reset);
    });
  }

  override update(time: number, delta: number) {
    this.stage.update(time, delta);
  }
}
