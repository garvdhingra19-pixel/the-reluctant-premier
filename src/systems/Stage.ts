import Phaser from 'phaser';

const WIDTH = 1280;
const HEIGHT = 720;

export class Stage {
  private readonly atmosphere: Phaser.GameObjects.Graphics;
  private readonly waveform: Phaser.GameObjects.Graphics;
  private readonly curtain: Phaser.GameObjects.Graphics;
  private readonly grain: Phaser.GameObjects.TileSprite;
  private readonly motions = { x: 0, y: 0 };
  private readonly iris = { radius: 0 };
  private readonly dust = Array.from({ length: 52 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    speed: 6 + Math.random() * 16,
    size: .4 + Math.random() * 1.6,
    opacity: .15 + Math.random() * .52
  }));
  private backdrop?: Phaser.GameObjects.Image;
  private portrait?: Phaser.GameObjects.Image;
  private portraitKey?: string;
  private pulse?: 'steady' | 'faltering' | 'flat';

  constructor(private readonly scene: Phaser.Scene, private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)').matches) {
    this.atmosphere = scene.add.graphics().setDepth(1);
    scene.add.image(WIDTH / 2, HEIGHT / 2, 'vignette').setDepth(3);
    this.waveform = scene.add.graphics().setDepth(4);
    this.grain = scene.add.tileSprite(0, 0, WIDTH, HEIGHT, 'grain').setOrigin(0).setDepth(5).setAlpha(.44);
    this.curtain = scene.add.graphics().setDepth(6);
  }

  background(key: string) {
    if (this.backdrop?.texture.key === key) return;
    this.backdrop?.destroy();
    this.backdrop = this.scene.add.image(WIDTH / 2, HEIGHT / 2,
      this.scene.textures.exists(key) ? key : 'deathbed').setDisplaySize(WIDTH + 38, HEIGHT + 26);
  }

  character(portrait?: string, expression?: string) {
    const key = portrait && `portrait:${portrait}:${expression ?? 'neutral'}`;
    if (key === this.portraitKey) return;
    const previous = this.portrait;
    if (previous) {
      this.scene.tweens.killTweensOf(previous);
      if (this.reduced) previous.destroy();
      else this.scene.tweens.add({ targets: previous, alpha: 0, duration: 180, onComplete: () => previous.destroy() });
    }
    this.portrait = undefined;
    this.portraitKey = key;
    if (key && this.scene.textures.exists(key)) {
      const image = this.scene.add.image(889, 502, key).setOrigin(.5, .88).setScale(.68).setDepth(2);
      this.portrait = image;
      if (this.reduced) return;
      image.setAlpha(0);
      this.scene.tweens.add({ targets: image, alpha: 1, duration: 340 });
      this.scene.tweens.add({ targets: image, scaleY: .688, duration: 2100, ease: 'Sine.inOut', yoyo: true, repeat: -1 });
    }
  }

  heartbeat(mode?: 'steady' | 'faltering' | 'flat') {
    this.pulse = mode;
  }

  transition(mode?: 'iris' | 'fade', shake?: boolean) {
    if (this.reduced) return;
    if (shake) this.scene.cameras.main.shake(250, .004);
    if (mode === 'fade') this.scene.cameras.main.fadeIn(580, 3, 14, 14);
    if (mode === 'iris') {
      this.scene.tweens.killTweensOf(this.iris);
      this.iris.radius = 1;
      this.drawIris();
      this.scene.tweens.add({
        targets: this.iris, radius: 880, duration: 820, ease: 'Cubic.out',
        onUpdate: () => this.drawIris(), onComplete: () => this.curtain.clear()
      });
    }
  }

  pointer(x: number, y: number) {
    this.motions.x = this.reduced ? 0 : Math.max(-1, Math.min(1, x));
    this.motions.y = this.reduced ? 0 : Math.max(-1, Math.min(1, y));
  }

  update(time: number, delta: number) {
    const { x, y } = this.motions;
    if (this.backdrop) {
      this.backdrop.x += (WIDTH / 2 - x * 13 - this.backdrop.x) * .045;
      this.backdrop.y += (HEIGHT / 2 - y * 8 - this.backdrop.y) * .045;
    }
    if (this.portrait) {
      this.portrait.x += (889 + x * 11 - this.portrait.x) * .05;
      this.portrait.y += (502 + y * 6 - this.portrait.y) * .05;
    }
    const air = this.atmosphere.clear();
    air.fillStyle(0xf2be71, .045);
    air.fillTriangle(1210, 41, 1270, 45, 505 + x * 17, HEIGHT);
    air.fillStyle(0xf5cd91, .028);
    air.fillTriangle(1141, 30, 1197, 33, 353 + x * 14, HEIGHT);
    for (const mote of this.dust) {
      if (!this.reduced) mote.y = (mote.y + HEIGHT - Math.min(60, delta) / 1000 * mote.speed) % HEIGHT;
      air.fillStyle(0xf1c78b, mote.opacity * .6);
      air.fillCircle(mote.x + x * 15 + (this.reduced ? 0 : Math.sin(time / 1500 + mote.y) * 4), mote.y, mote.size);
    }
    if (!this.reduced) {
      this.grain.tilePositionX = Math.floor(time / 170) * 19;
      this.grain.tilePositionY = Math.floor(time / 170) * 13;
    }
    this.drawHeartbeat(this.reduced ? 330 : time);
  }

  private drawIris() {
    const radius = this.iris.radius;
    const g = this.curtain.clear().fillStyle(0x03100f);
    // Triangles cover the area outside the opening without requiring a WebGL mask.
    for (let i = 0; i < 64; i++) {
      const a = i * Math.PI / 32;
      const b = (i + 1) * Math.PI / 32;
      const ax = Math.cos(a);
      const ay = Math.sin(a);
      const bx = Math.cos(b);
      const by = Math.sin(b);
      g.fillPoints([
        new Phaser.Math.Vector2(640 + ax * radius, 335 + ay * radius),
        new Phaser.Math.Vector2(640 + ax * 1600, 335 + ay * 1600),
        new Phaser.Math.Vector2(640 + bx * 1600, 335 + by * 1600),
        new Phaser.Math.Vector2(640 + bx * radius, 335 + by * radius)
      ], true);
    }
  }

  private drawHeartbeat(time: number) {
    const g = this.waveform.clear();
    if (!this.pulse) return;
    const cycle = this.pulse === 'steady' ? 92 : 147;
    const offset = time / (this.pulse === 'steady' ? 13 : 23);
    const amplitude = this.pulse === 'steady' ? 1 : .65;
    g.lineStyle(1.4, this.pulse === 'flat' ? 0xbfa882 : 0x9cdfb0, .82);
    g.beginPath();
    for (let x = 0; x <= 192; x += 2) {
      const p = (x - offset + cycle * 1000000) % cycle;
      const signal = p < 6 ? p * 1.1 : p < 12 ? 6.6 - (p - 6) * 5 : p < 19 ? -23.4 + (p - 12) * 4.7 : p < 29 ? 9.5 - (p - 19) * .95 : 0;
      const y = 181 + (this.pulse === 'flat' ? 0 : signal * amplitude);
      if (x === 0) g.moveTo(1019 + x, y);
      else g.lineTo(1019 + x, y);
    }
    g.strokePath();
  }
}
