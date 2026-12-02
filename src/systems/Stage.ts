import Phaser from 'phaser';
import { portraits } from '../assets.manifest';
import type { StoryNode } from '../story/types';

const WIDTH = 1280;
const HEIGHT = 720;
const PORTRAIT_X = 933;
const PORTRAIT_Y = 701;
const PORTRAIT_SCALE = .78;
const CURTAIN = 0x051513;
const RADIUS = 1600;
const SHUTTER_CENTER = { x: 765, y: 323 };
const irisDirections = Array.from({ length: 65 }, (_, i) => new Phaser.Math.Vector2(
  Math.cos(i * Math.PI / 32), Math.sin(i * Math.PI / 32)
));

export class Stage {
  private readonly haze: Phaser.GameObjects.Image;
  private readonly rays: Phaser.GameObjects.Image;
  private readonly distantDust: Phaser.GameObjects.Graphics;
  private readonly foregroundDust: Phaser.GameObjects.Graphics;
  private readonly waveform: Phaser.GameObjects.Graphics;
  private readonly curtain: Phaser.GameObjects.Graphics;
  private readonly pressGlow: Phaser.GameObjects.Image;
  private readonly grain: Phaser.GameObjects.TileSprite;
  private readonly quad = Array.from({ length: 4 }, () => new Phaser.Math.Vector2());
  private readonly motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly drift = { x: 0, y: 0 };
  private readonly pointerTarget = { x: 0, y: 0 };
  private readonly reveal = { progress: 1 };
  private readonly dust = Array.from({ length: 58 }, (_, i) => ({
    x: Math.random() * (WIDTH + 36) - 18,
    y: Math.random() * (HEIGHT + 36) - 18,
    speed: 7 + Math.random() * 14,
    size: i < 46 ? .55 + Math.random() * .95 : 1.4 + Math.random() * 1.8,
    phase: Math.random() * Math.PI * 2,
    near: i >= 46
  }));
  private backdrop?: Phaser.GameObjects.Image;
  private oldBackdrop?: Phaser.GameObjects.Image;
  private portrait?: Phaser.GameObjects.Image;
  private oldPortrait?: Phaser.GameObjects.Image;
  private pulse?: StoryNode['heartbeat'];
  private ambientLight = 1;
  private transitionTween?: Phaser.Tweens.Tween;
  private stageTime = 0;
  private pressStart?: number;

  constructor(private readonly scene: Phaser.Scene) {
    this.rays = scene.add.image(WIDTH / 2, HEIGHT / 2, 'stage-rays').setDepth(1);
    this.haze = scene.add.image(1012, 315, 'stage-light').setDepth(2).setScale(1.42).setAlpha(.28);
    this.distantDust = scene.add.graphics().setDepth(3);
    scene.add.image(WIDTH / 2, HEIGHT / 2, 'vignette').setDepth(5);
    this.foregroundDust = scene.add.graphics().setDepth(6);
    this.pressGlow = scene.add.image(0, 0, 'stage-light').setDepth(6).setScale(1.4).setVisible(false);
    this.waveform = scene.add.graphics().setDepth(7);
    this.grain = scene.add.tileSprite(0, 0, WIDTH, HEIGHT, 'grain').setOrigin(0).setDepth(8).setAlpha(.32);
    this.curtain = scene.add.graphics().setDepth(9);
  }

  background(key: string) {
    const texture = this.scene.textures.exists(key) ? key : 'deathbed';
    if (this.backdrop?.texture.key === texture) return;
    this.oldBackdrop?.destroy();
    this.oldBackdrop = this.backdrop;
    const image = this.scene.add.image(WIDTH / 2 - this.drift.x * 14, HEIGHT / 2 - this.drift.y * 8, texture)
      .setDisplaySize(WIDTH + 38, HEIGHT + 26);
    this.backdrop = image;
    if (!this.oldBackdrop) return;
    if (this.motionPreference.matches) {
      this.oldBackdrop.destroy();
      this.oldBackdrop = undefined;
      return;
    }
    const outgoing = this.oldBackdrop;
    this.scene.tweens.killTweensOf(outgoing);
    outgoing.setAlpha(1);
    image.setAlpha(0);
    this.scene.tweens.add({
      targets: image, alpha: 1, duration: 460, ease: 'Sine.inOut',
      onComplete: () => {
        if (this.oldBackdrop === outgoing) this.oldBackdrop = undefined;
        outgoing.destroy();
      }
    });
  }

  character(portrait?: string, expression?: string) {
    const exact = `portrait:${portrait}:${expression ?? 'neutral'}`;
    const key = portrait && (this.scene.textures.exists(exact) ? exact : portraits.find(item => item.style === portrait)?.key);
    if (key === this.portrait?.texture.key) return;

    if (this.oldPortrait) {
      this.scene.tweens.killTweensOf(this.oldPortrait);
      this.oldPortrait.destroy();
    }
    this.oldPortrait = this.portrait;
    this.portrait = undefined;
    const outgoing = this.oldPortrait;
    const reduced = this.motionPreference.matches;
    if (outgoing) {
      this.scene.tweens.killTweensOf(outgoing);
      if (reduced) {
        outgoing.destroy();
        this.oldPortrait = undefined;
      } else {
        this.scene.tweens.add({
          targets: outgoing, alpha: 0, duration: 310, ease: 'Sine.inOut',
          onComplete: () => {
            if (this.oldPortrait === outgoing) this.oldPortrait = undefined;
            outgoing.destroy();
          }
        });
      }
    }
    if (!key) return;
    const image = this.scene.add.image(PORTRAIT_X + this.drift.x * 10, PORTRAIT_Y + this.drift.y * 5, key)
      .setOrigin(.5, 1).setScale(PORTRAIT_SCALE).setDepth(4).setAlpha(reduced ? 1 : 0);
    this.portrait = image;
    if (!reduced) this.scene.tweens.add({ targets: image, alpha: 1, duration: 390, ease: 'Sine.out' });
  }

  heartbeat(mode?: StoryNode['heartbeat']) {
    this.pulse = mode;
  }

  transition(mode?: StoryNode['transition'], shake?: boolean) {
    // A rapid skip cancels a still-running reveal before showing the next line.
    this.transitionTween?.stop();
    this.transitionTween = undefined;
    this.curtain.clear();
    if (this.motionPreference.matches) return;
    if (shake) this.scene.cameras.main.shake(260, .0035);
    if (!mode) return;
    this.reveal.progress = 0;
    const draw = () => mode === 'iris' ? this.drawIris() : this.drawFade();
    draw();
    this.transitionTween = this.scene.tweens.add({
      targets: this.reveal, progress: 1, duration: mode === 'iris' ? 780 : 470, ease: 'Cubic.inOut',
      onUpdate: draw, onComplete: () => {
        this.curtain.clear();
        this.transitionTween = undefined;
      }
    });
  }

  cameraFlashes(enabled = false) {
    this.pressStart = enabled && !this.motionPreference.matches ? this.stageTime : undefined;
    this.pressGlow.setVisible(false);
  }

  pointer(x: number, y: number) {
    this.pointerTarget.x = Math.max(-1, Math.min(1, x));
    this.pointerTarget.y = Math.max(-1, Math.min(1, y));
  }

  update(_time: number, delta: number) {
    const reduced = this.motionPreference.matches;
    const elapsed = reduced ? 0 : Math.min(50, delta);
    const easing = reduced ? 1 : 1 - Math.exp(-elapsed / 105);
    this.stageTime += elapsed;
    this.updatePressLights(reduced);
    this.drift.x += ((reduced ? 0 : this.pointerTarget.x) - this.drift.x) * easing;
    this.drift.y += ((reduced ? 0 : this.pointerTarget.y) - this.drift.y) * easing;
    const { x, y } = this.drift;
    for (const backdrop of [this.backdrop, this.oldBackdrop]) {
      backdrop?.setPosition(WIDTH / 2 - x * 14, HEIGHT / 2 - y * 8);
    }
    for (const portrait of [this.portrait, this.oldPortrait]) {
      portrait?.setPosition(PORTRAIT_X + x * 10, PORTRAIT_Y + y * 5);
      portrait?.setScale(PORTRAIT_SCALE, PORTRAIT_SCALE + (reduced ? 0 : .005 * Math.sin(this.stageTime / 800)));
    }
    const lightTarget = this.pulse === 'flat' ? .28 : 1;
    this.ambientLight += (lightTarget - this.ambientLight) * easing;
    this.rays.setPosition(WIDTH / 2 + x * 8, HEIGHT / 2 + y * 4).setAlpha(this.ambientLight);
    this.haze.setPosition(1023 + x * 18, 315 + y * 7).setAlpha(this.ambientLight * .26);
    this.drawDust(elapsed, reduced ? 0 : this.stageTime);
    this.grain.tilePositionX = Math.floor(this.stageTime / 190) * 19;
    this.grain.tilePositionY = Math.floor(this.stageTime / 190) * 13;
    this.drawHeartbeat(reduced ? 330 : this.stageTime);
  }

  private updatePressLights(reduced: boolean) {
    const since = this.pressStart === undefined ? Infinity : this.stageTime - this.pressStart;
    // Small pools of reflected light keep the flashes off the whole screen.
    const acrossRoom = since >= 630;
    const age = acrossRoom ? since - 630 : since - 140;
    const active = !reduced && age >= 0 && age < 230;
    this.pressGlow.setVisible(active);
    if (active) this.pressGlow.setPosition(acrossRoom ? 1080 : 490, acrossRoom ? 261 : 419).setAlpha(.8 * (1 - age / 230));
  }

  private drawFade() {
    this.curtain.clear().fillStyle(CURTAIN, .94 * (1 - this.reveal.progress)).fillRect(0, 0, WIDTH, HEIGHT);
  }

  private drawIris() {
    const radius = this.reveal.progress * 912;
    const g = this.curtain.clear().fillStyle(CURTAIN);
    const { x, y } = SHUTTER_CENTER;
    // Draw the ring around the opening so the wipe works with both Phaser renderers.
    for (let i = 0; i < 64; i++) {
      const a = irisDirections[i]!;
      const b = irisDirections[i + 1]!;
      this.quad[0]!.set(x + a.x * radius, y + a.y * radius);
      this.quad[1]!.set(x + a.x * RADIUS, y + a.y * RADIUS);
      this.quad[2]!.set(x + b.x * RADIUS, y + b.y * RADIUS);
      this.quad[3]!.set(x + b.x * radius, y + b.y * radius);
      g.fillPoints(this.quad, true);
    }
    if (radius > 12) g.lineStyle(1.3, 0xe5ba77, .22 * (1 - this.reveal.progress)).strokeCircle(x, y, radius);
  }

  private drawDust(elapsed: number, time: number) {
    this.distantDust.clear();
    this.foregroundDust.clear();
    for (const mote of this.dust) {
      mote.y -= elapsed / 1000 * mote.speed * (mote.near ? 1.55 : 1);
      if (mote.y < -18) mote.y += HEIGHT + 36;
      const sway = Math.sin(time / 1800 + mote.phase);
      const x = mote.x + this.drift.x * (mote.near ? 26 : 10) + sway * 11;
      const alpha = (.28 + sway * .16) * this.ambientLight;
      const dustLayer = mote.near ? this.foregroundDust : this.distantDust;
      if (mote.near) dustLayer.fillStyle(0xe7a96b, alpha * .23).fillCircle(x, mote.y, mote.size * 2.1);
      dustLayer.fillStyle(0xfadcab, alpha * (mote.near ? .54 : 1)).fillCircle(x, mote.y, mote.size);
    }
  }

  private drawHeartbeat(time: number) {
    const g = this.waveform.clear();
    if (!this.pulse) return;
    const flat = this.pulse === 'flat';
    const color = flat ? 0xd7b38b : 0xa5d7b3;
    const width = 140;
    const x0 = 89;
    const y0 = 234;
    g.fillStyle(0x041512, .58).fillRoundedRect(x0 - 12, y0 - 28, width + 24, 52, 3);
    g.lineStyle(1, color, .13);
    g.strokeRoundedRect(x0 - 12, y0 - 28, width + 24, 52, 3);
    for (let x = 0; x <= width; x += 14) g.lineBetween(x0 + x, y0 - 17, x0 + x, y0 + 16);
    g.lineBetween(x0, y0, x0 + width, y0);
    const interval = this.pulse === 'steady' ? 70 : 112;
    const phase = (time / (this.pulse === 'steady' ? 13 : 23)) % interval;
    const amp = this.pulse === 'steady' ? .78 : .46;
    g.lineStyle(1.5, color, .87).beginPath();
    for (let x = 0; x <= width; x += 2) {
      const p = (x - phase + interval) % interval;
      const signal = p < 6 ? p * .7 : p < 10 ? 4.2 - (p - 6) * 6 : p < 16 ? -19.8 + (p - 10) * 4.7 : p < 25 ? 8.4 - (p - 16) * .93 : 0;
      const y = y0 + (flat ? 0 : signal * amp);
      if (x === 0) g.moveTo(x0, y);
      else g.lineTo(x0 + x, y);
    }
    g.strokePath();
  }
}
