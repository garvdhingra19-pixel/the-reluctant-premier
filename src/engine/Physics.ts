import { Body, Box, Cylinder, RaycastResult, Sphere, Vec3, World } from 'cannon-es';
import { Vector3 } from 'three';

const SCENERY = 1;
const ACTOR = 2;

export class Physics {
  private readonly world = new World({ gravity: new Vec3(0, -19, 0) });
  private readonly hit = new RaycastResult();
  private readonly start = new Vec3();
  private readonly end = new Vec3();

  constructor() {
    this.world.defaultContactMaterial.friction = 0;
    this.box(new Vector3(0, -.25, 0), new Vector3(36, .5, 42));
  }

  box(center: Vector3, size: Vector3, rotation = 0) {
    const body = new Body({ mass: 0, collisionFilterGroup: SCENERY,
      shape: new Box(new Vec3(size.x / 2, size.y / 2, size.z / 2)),
      position: new Vec3(center.x, center.y, center.z) });
    body.quaternion.setFromAxisAngle(new Vec3(0, 1, 0), rotation);
    this.world.addBody(body);
    return body;
  }

  player(spawn: Vector3) {
    const body = new Body({ mass: 70, fixedRotation: true, collisionFilterGroup: ACTOR,
      collisionFilterMask: SCENERY, linearDamping: .08, position: new Vec3(spawn.x, spawn.y + .76, spawn.z) });
    body.addShape(new Cylinder(.3, .3, .9, 10));
    body.addShape(new Sphere(.3), new Vec3(0, .45, 0));
    body.addShape(new Sphere(.3), new Vec3(0, -.45, 0));
    this.world.addBody(body);
    return body;
  }

  step(dt: number) {
    this.world.step(1 / 60, dt, 6);
  }

  distance(from: Vector3, to: Vector3): number | undefined {
    this.start.set(from.x, from.y, from.z);
    this.end.set(to.x, to.y, to.z);
    this.hit.reset();
    this.world.raycastClosest(this.start, this.end, { collisionFilterMask: SCENERY, skipBackfaces: true }, this.hit);
    return this.hit.hasHit ? this.hit.distance : undefined;
  }
}
