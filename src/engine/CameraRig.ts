import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { Physics } from './Physics';

export class CameraRig {
  readonly camera = new PerspectiveCamera(59, 1, .06, 100);
  yaw = 0;
  private pitch = .25;
  private distance = 3.15;
  private readonly focus = new Vector3();
  private readonly eye = new Vector3();
  private readonly destination = new Vector3();
  private readonly offset = new Vector3();
  private readonly shot = new Vector3();
  private readonly target = new Vector3();

  constructor(private readonly physics: Physics) {}

  reset(position: Vector3) {
    this.yaw = 0;
    this.pitch = .25;
    this.distance = 3.15;
    this.focus.copy(position).add(this.offset.set(0, 1.24, 0));
    this.camera.position.copy(this.focus);
    this.follow(position, 1, 0, 0);
  }

  follow(position: Vector3, dt: number, dx: number, dy: number) {
    this.yaw -= dx * .0048;
    this.pitch = MathUtils.clamp(this.pitch + dy * .0035, -.18, .83);
    const motion = 1 - Math.exp(-dt * 13);
    this.target.copy(position).add(this.offset.set(0, 1.23, 0));
    this.focus.lerp(this.target, motion);
    this.eye.copy(this.focus);
    this.offset.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    this.destination.copy(this.eye).addScaledVector(this.offset, 3.15);
    const hit = this.physics.distance(this.eye, this.destination);
    const available = hit === undefined ? 3.15 : Math.max(.12, hit - .32);
    this.distance = available < this.distance ? available : MathUtils.lerp(this.distance, available, motion);
    this.camera.position.copy(this.eye).addScaledVector(this.offset, this.distance);
    this.camera.lookAt(this.focus);
  }

  cinematic(position: Vector3, focus: Vector3, dt: number, snap = false) {
    this.shot.copy(position);
    const hit = this.physics.distance(focus, this.shot);
    if (hit !== undefined) this.shot.sub(focus).setLength(Math.max(.2, hit - .2)).add(focus);
    this.camera.position.lerp(this.shot, snap ? 1 : 1 - Math.exp(-dt * 4.7));
    this.camera.lookAt(focus);
  }
}
