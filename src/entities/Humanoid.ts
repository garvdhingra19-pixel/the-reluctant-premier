import {
  AnimationAction, AnimationClip, AnimationMixer, Box3, BoxGeometry, CapsuleGeometry, Group,
  MathUtils, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, Vector3
} from 'three';
import type { Motion } from '../engine/AssetLoader';

export class Humanoid {
  readonly root = new Group();
  private readonly body = new Group();
  private readonly arms: Group[] = [];
  private readonly legs: Group[] = [];
  private readonly head = new Group();
  private mixer?: AnimationMixer;
  private readonly animations = new Map<Motion, AnimationAction>();
  private active?: Motion;
  private time = 0;

  constructor(role: 'kabir' | 'nurse' | 'devrani', custom?: { scene: Object3D; animations: AnimationClip[] }, separate?: Partial<Record<Motion, AnimationClip>>) {
    this.root.add(this.body);
    if (custom) {
      const model = custom.scene;
      const bounds = new Box3().setFromObject(model);
      const size = bounds.getSize(new Vector3());
      if (size.y > .001 && Number.isFinite(size.y)) {
        const scale = 1.73 / size.y;
        const center = bounds.getCenter(new Vector3());
        model.scale.multiplyScalar(scale);
        model.position.sub(new Vector3(center.x * scale, bounds.min.y * scale, center.z * scale));
        model.traverse(child => { if (child instanceof Mesh) { child.castShadow = true; child.receiveShadow = true; } });
        this.body.add(model);
        this.mixer = new AnimationMixer(model);
        for (const motion of ['idle', 'walk', 'run'] as const) {
          const clip = separate?.[motion] ?? custom.animations.find(item => item.name.toLowerCase().includes(motion));
          if (clip) this.animations.set(motion, this.mixer.clipAction(clip));
        }
        return;
      }
    }

    const coat = new MeshStandardMaterial({ color: role === 'nurse' ? 0xadc5b7 : role === 'devrani' ? 0xa49a77 : 0x173b36, roughness: .82 });
    const piping = new MeshStandardMaterial({ color: role === 'nurse' ? 0x416b60 : 0x927757, roughness: .64 });
    const pants = new MeshStandardMaterial({ color: role === 'nurse' ? 0x445b55 : 0x202d2b, roughness: .94 });
    const boots = new MeshStandardMaterial({ color: 0x191e1b, roughness: .52 });
    const skin = new MeshStandardMaterial({ color: role === 'devrani' ? 0xb77f57 : 0x9d6244, roughness: .58 });
    const hair = new MeshStandardMaterial({ color: role === 'devrani' ? 0xaaa093 : 0x191c1a, roughness: .86 });
    const eye = new MeshStandardMaterial({ color: 0x302218, roughness: .42 });

    const add = (parent: Group, geometry: CapsuleGeometry | SphereGeometry | BoxGeometry, material: MeshStandardMaterial, x: number, y: number, z: number) => {
      const part = new Mesh(geometry, material);
      part.position.set(x, y, z);
      part.castShadow = true;
      part.receiveShadow = true;
      parent.add(part);
      return part;
    };

    const jacket = add(this.body, new CapsuleGeometry(.224, .28, 5, 12), coat, 0, 1.09, 0);
    jacket.scale.set(1.13, 1, .63);
    add(this.body, new CapsuleGeometry(.147, .025, 4, 10), pants, 0, .81, 0).scale.set(1.35, 1, .68);
    add(this.body, new CapsuleGeometry(.071, .056, 5, 10), skin, 0, 1.397, .008);
    add(this.body, new CapsuleGeometry(.101, .025, 5, 10), piping, 0, 1.356, 0).scale.z = .75;
    for (let i = 0; i < 4; i++) add(this.body, new SphereGeometry(.009, 6, 4), piping, 0, 1.3 - i * .084, .139);
    if (role === 'nurse') add(this.body, new BoxGeometry(.082, .059, .012), piping, .105, 1.22, .13);

    this.head.position.set(0, 1.575, 0);
    this.body.add(this.head);
    add(this.head, new SphereGeometry(.154, 18, 13), skin, 0, 0, 0).scale.set(.88, 1.15, .89);
    add(this.head, new SphereGeometry(.155, 16, 10, 0, Math.PI * 2, 0, Math.PI * .47), hair, 0, .036, -.014).scale.set(.91, .98, .92);
    add(this.head, new SphereGeometry(.039, 10, 8), skin, 0, -.018, .127).scale.set(.65, .91, 1);
    for (const x of [-1, 1]) {
      add(this.head, new SphereGeometry(.037, 9, 6), skin, x * .123, -.018, -.002).scale.set(.55, 1, .64);
      add(this.head, new SphereGeometry(.013, 8, 6), eye, x * .056, .026, .116).scale.y = .69;
      add(this.head, new BoxGeometry(.038, .011, .012), hair, x * .057, .063, .115);
    }
    add(this.head, new BoxGeometry(.06, .009, .011), eye, 0, -.074, .114);

    for (const side of [-1, 1]) {
      const arm = new Group();
      arm.position.set(side * .217, 1.28, 0);
      arm.rotation.z = side * .14;
      this.body.add(arm);
      add(arm, new CapsuleGeometry(.077, .33, 5, 10), coat, side * .033, -.186, 0);
      add(arm, new CapsuleGeometry(.053, .057, 5, 9), skin, side * .033, -.434, .012);
      this.arms.push(arm);

      const leg = new Group();
      leg.position.set(side * .102, .783, 0);
      this.body.add(leg);
      const thigh = add(leg, new CapsuleGeometry(.084, .56, 5, 10), pants, 0, -.344, 0);
      thigh.scale.z = .79;
      const shoe = add(leg, new CapsuleGeometry(.077, .143, 5, 10), boots, 0, -.704, .056);
      shoe.rotation.x = Math.PI / 2;
      this.legs.push(leg);
    }
  }

  animate(dt: number, speed: number, jumping = false, sitting = false, motion = true) {
    const mode: Motion = speed > 3.15 ? 'run' : speed > .12 ? 'walk' : 'idle';
    const action = this.animations.get(mode) ?? this.animations.get('idle');
    if (mode !== this.active) {
      this.animations.get(this.active ?? 'idle')?.fadeOut(.17);
      action?.reset().fadeIn(.17).play();
      this.active = mode;
    }
    if (motion) this.mixer?.update(dt);
    this.time += motion ? dt * (mode === 'idle' ? 2 : speed * 3.4) : 0;
    const swing = Math.sin(this.time) * Math.min(.66, speed * .135);
    this.body.position.y = sitting ? -.36 : Math.abs(swing) * .045 + Math.sin(this.time) * .008;
    for (let i = 0; i < this.arms.length; i++) {
      const sign = i === 0 ? -1 : 1;
      this.arms[i]!.rotation.x = jumping ? -.56 : swing * sign;
      this.legs[i]!.rotation.x = sitting ? -1.18 : jumping ? -.29 * sign : -swing * sign;
    }
    this.head.rotation.z = sitting ? .04 : Math.sin(this.time * .32) * .028;
  }

  face(yaw: number, dt: number) {
    const difference = Math.atan2(Math.sin(yaw - this.root.rotation.y), Math.cos(yaw - this.root.rotation.y));
    this.root.rotation.y += difference * MathUtils.clamp(dt * 12, 0, 1);
  }
}
