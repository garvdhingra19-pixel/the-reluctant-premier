import { Vector3 } from 'three';
import type { Body } from 'cannon-es';
import type { Physics } from '../engine/Physics';
import type { Input } from '../engine/Input';
import { Humanoid } from './Humanoid';

export class Player {
  readonly position = new Vector3();
  readonly body: Body;
  sitting = false;
  private readonly below = new Vector3();
  private readonly center = new Vector3();
  private stride = 0;
  private grounded = true;

  constructor(readonly avatar: Humanoid, private readonly physics: Physics, spawn: Vector3) {
    this.body = physics.player(spawn);
    this.reset(spawn);
  }

  reset(spawn: Vector3) {
    this.body.position.set(spawn.x, spawn.y + .76, spawn.z);
    this.body.previousPosition.copy(this.body.position);
    this.body.interpolatedPosition.copy(this.body.position);
    this.body.velocity.setZero();
    this.body.aabbNeedsUpdate = true;
    this.avatar.root.rotation.y = Math.PI;
    this.sitting = false;
    this.position.copy(spawn);
    this.avatar.root.position.copy(spawn);
  }

  drive(input: Input, yaw: number, dt: number, enabled: boolean) {
    const direction = input.direction;
    const speed = enabled && !this.sitting ? (input.running ? 4.2 : 2.45) : 0;
    const sine = Math.sin(yaw);
    const cosine = Math.cos(yaw);
    const x = (direction.x * cosine + direction.y * sine) * speed;
    const z = (direction.y * cosine - direction.x * sine) * speed;
    const smooth = 1 - Math.exp(-dt * 13);
    this.body.velocity.x += (x - this.body.velocity.x) * smooth;
    this.body.velocity.z += (z - this.body.velocity.z) * smooth;
    this.center.set(this.body.position.x, this.body.position.y, this.body.position.z);
    this.below.copy(this.center).y -= .81;
    this.grounded = this.physics.distance(this.center, this.below) !== undefined && this.body.velocity.y < .9;
    if (input.jump() && enabled && !this.sitting && this.grounded) {
      this.body.velocity.y = 5.1;
      this.grounded = false;
    }
    if (Math.hypot(x, z) > .12) this.avatar.face(Math.atan2(x, z), dt);
  }

  render(dt: number, footstep: () => void) {
    const position = this.body.interpolatedPosition;
    const distance = Math.hypot(this.position.x - position.x, this.position.z - position.z);
    this.position.set(position.x, Math.max(0, position.y - .75), position.z);
    this.avatar.root.position.copy(this.position);
    const speed = dt > 0 ? distance / dt : 0;
    this.avatar.animate(dt, speed, !this.grounded, this.sitting);
    if (!this.grounded || speed < .35) { this.stride = 0; return; }
    this.stride += distance;
    if (this.stride >= (speed > 3.15 ? .91 : .71)) {
      this.stride = 0;
      footstep();
    }
  }
}
