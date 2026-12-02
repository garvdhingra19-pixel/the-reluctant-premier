import { Vec3 } from 'cannon-es';
import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, ExtrudeGeometry, FogExp2, Group, HemisphereLight, InstancedMesh,
  MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry,
  Points, PointsMaterial, RepeatWrapping, Scene, ShaderMaterial, Shape, SRGBColorSpace, Vector3
} from 'three';
import type { HospitalAssets } from '../engine/AssetLoader';
import type { Physics } from '../engine/Physics';
import { Humanoid } from '../entities/Humanoid';

export type HospitalTargetId = 'door' | 'bed' | 'envelope' | 'monitor' | 'nurse' | 'phone' | 'bench' | 'exit';
export interface HospitalTarget {
  id: HospitalTargetId;
  point: Vector3;
  object: Object3D;
  label: string;
}

export const hospitalSpawn = new Vector3(-2.65, 0, 7.25);
export const wardSpawn = new Vector3(-2.64, 0, -.7);
export const bedSpawn = new Vector3(-.38, 0, -4.35);
export const hospitalMap = { left: -7.6, right: 7.6, near: 10, far: -10, wall: 2, doorLeft: -3.78, doorRight: -1.5 };

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const surfaces = {
  plaster: new MeshStandardMaterial({ color: 0x537572, roughness: .95 }),
  teal: new MeshStandardMaterial({ color: 0x103a35, roughness: .8 }),
  panel: new MeshStandardMaterial({ color: 0x235147, roughness: .79 }),
  wood: new MeshStandardMaterial({ color: 0x4c2c20, roughness: .56 }),
  amber: new MeshStandardMaterial({ color: 0xb78c48, roughness: .51, metalness: .36 }),
  ivory: new MeshStandardMaterial({ color: 0xd9d2b6, roughness: .88 }),
  black: new MeshStandardMaterial({ color: 0x152521, roughness: .48 }),
  cloth: new MeshStandardMaterial({ color: 0x48796b, roughness: .92 }),
  chrome: new MeshStandardMaterial({ color: 0x9eaaa7, roughness: .37, metalness: .72 }),
  lamps: new MeshBasicMaterial({ color: 0xffca83, toneMapped: false })
};

function block(parent: Object3D, size: Vector3, at: Vector3, material: MeshStandardMaterial | MeshBasicMaterial, cast = false) {
  const mesh = new Mesh(new BoxGeometry(size.x, size.y, size.z), material);
  mesh.position.copy(at);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sign(text: string, w: number, h: number, color = '#efd6a3') {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#12332e';
  ctx.fillRect(0, 0, 480, 128);
  ctx.strokeStyle = '#bc9258';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 464, 112);
  ctx.fillStyle = color;
  ctx.font = '600 39px Georgia';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 240, 65, 420);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: texture }));
}

function floorMarble() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e2d9c3';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 21; i++) {
    const x = (i * 29) % 256;
    const y = (i * 107) % 256;
    const radius = 11 + (i % 6) * 8;
    const shade = ctx.createRadialGradient(x, y, 0, x, y, radius);
    shade.addColorStop(0, i % 3 === 0 ? '#867a6026' : '#f8f2df72');
    shade.addColorStop(1, '#e2d9c300');
    ctx.fillStyle = shade;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (let i = 0; i < 13; i++) {
    const y = i * 25 - 32;
    ctx.strokeStyle = i % 4 === 0 ? '#786b5326' : '#84796116';
    ctx.lineWidth = i % 3 === 0 ? 1.2 : .55;
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.bezierCurveTo(123, y + 66, 92, y + 6, 276, y + 106);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function windowGlass() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, '#a4abad');
  sky.addColorStop(.59, '#ecd7a5');
  sky.addColorStop(1, '#ccaa72');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 384, 384);
  for (let layer = 0; layer < 2; layer++) {
    const horizon = 309 + layer * 29;
    ctx.fillStyle = layer ? '#af9674' : '#c0ab8c';
    for (let n = 0; n < 12; n++) {
      const x = n * 33;
      const y = horizon - 12 - ((n * 17 + layer * 6) % 42);
      ctx.fillRect(x, y, 27, 100);
      ctx.beginPath();
      ctx.ellipse(x + 13, y, 11, 9, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function arch(width: number, height: number, thickness: number, material: MeshStandardMaterial, depth: number) {
  const radius = width / 2;
  const upper = height - radius;
  const outline = new Shape();
  outline.moveTo(-radius - thickness, 0);
  outline.lineTo(-radius - thickness, upper);
  outline.absarc(0, upper, radius + thickness, Math.PI, 0, true);
  outline.lineTo(radius + thickness, 0);
  outline.lineTo(radius, 0);
  outline.lineTo(radius, upper);
  outline.absarc(0, upper, radius, 0, Math.PI, false);
  outline.lineTo(-radius, 0);
  outline.closePath();
  const mesh = new Mesh(new ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 18 }), material);
  mesh.receiveShadow = true;
  return mesh;
}

export class Hospital {
  readonly scene = new Scene();
  readonly targets = new Map<HospitalTargetId, HospitalTarget>();
  readonly menuEye = v(-3.82, 2.49, -.28);
  readonly menuFocus = v(.91, 1.55, -5.91);
  readonly bedsideFocus = v(1.73, 1.47, -6.05);
  private readonly sun = new DirectionalLight(0xffd39a, 3.1);
  private readonly door = new Group();
  private readonly doorAxis = new Vec3(0, 1, 0);
  private readonly glow = new MeshBasicMaterial({ color: 0xffd49e, map: windowGlass(), toneMapped: false });
  private readonly doorCollider;
  private readonly nurse: Humanoid;
  private readonly patient: Humanoid;
  private readonly monitor = document.createElement('canvas');
  private readonly monitorTexture = new CanvasTexture(this.monitor);
  private readonly dust: Points;
  private doorOpen = false;
  private pathIndex = 0;
  private readonly patrol = [v(-5.6, 0, 5.0), v(-5.6, 0, 7.8), v(-4.35, 0, 7.8)];
  private heartbeatFrame = -1;
  private readonly warm = new Color(0xffd39a);
  private readonly evening = new Color(0xf1a475);
  private readonly heading = new Vector3();
  private readonly dustPosition: Float32Array;

  constructor(private readonly physics: Physics, assets: HospitalAssets) {
    this.scene.background = new Color(0x142d2a);
    this.scene.fog = new FogExp2(0x183430, .025);
    this.scene.add(new HemisphereLight(0xc1ded9, 0x4e483b, 1.6), new AmbientLight(0xb4b8a1, .15));
    this.sun.position.set(6.6, 5.0, -6.3);
    this.sun.target.position.set(0, .6, -3.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.left = -9;
    this.sun.shadow.camera.right = 9;
    this.sun.shadow.camera.top = 9;
    this.sun.shadow.camera.bottom = -9;
    this.sun.shadow.camera.far = 24;
    this.sun.shadow.normalBias = .028;
    this.sun.shadow.bias = -.00025;
    this.scene.add(this.sun, this.sun.target);
    const fill = new DirectionalLight(0x9fd6d3, .82);
    fill.position.set(-6, 3.8, 7);
    this.scene.add(fill);

    const floorMat = new MeshStandardMaterial({ color: 0xa5a48e, map: assets.marble ?? null, roughness: .47, metalness: .1 });
    if (assets.marble) {
      assets.marble.wrapS = assets.marble.wrapT = RepeatWrapping;
      assets.marble.repeat.set(8, 10);
    }
    const floor = new Mesh(new PlaneGeometry(15.3, 20.2), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const tiles = new InstancedMesh(new PlaneGeometry(.97, .97).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({ color: 0xffffff, map: assets.marble ?? floorMarble(), roughness: .48 }), 15 * 20);
    const tileTransform = new Matrix4();
    const tileTone = new Color();
    let tileIndex = 0;
    for (let x = 0; x < 15; x++) for (let z = 0; z < 20; z++) {
      tiles.setMatrixAt(tileIndex, tileTransform.makeTranslation(x - 7, .004, z - 9.5));
      tileTone.set((x + z) % 2 === 0 ? 0xb4ad91 : 0x939781).multiplyScalar(.95 + Math.sin(x * 7 + z * 4) * .035);
      tiles.setColorAt(tileIndex++, tileTone);
    }
    tiles.receiveShadow = true;
    this.scene.add(tiles);
    const runner = block(this.scene, v(2.08, .014, 7.77), v(-2.65, .009, 5.88), surfaces.teal);
    runner.material = new MeshStandardMaterial({ color: 0x224b43, roughness: .98 });
    for (const x of [-3.64, -1.67]) block(this.scene, v(.036, .018, 7.73), v(x, .012, 5.88), surfaces.amber);

    const wall = (size: Vector3, center: Vector3) => {
      block(this.scene, size, center, surfaces.plaster);
      this.physics.box(center, size);
      block(this.scene, v(size.x + .028, .91, size.z + .028), v(center.x, .47, center.z), surfaces.teal);
      block(this.scene, v(size.x + .06, .064, size.z + .06), v(center.x, .95, center.z), surfaces.amber);
      block(this.scene, v(size.x + .06, .15, size.z + .06), v(center.x, 3.55, center.z), surfaces.teal);
    };
    wall(v(.27, 3.75, 20.3), v(-7.72, 1.87, 0));
    wall(v(.27, 3.75, 20.3), v(7.72, 1.87, 0));
    wall(v(15.65, 3.75, .25), v(0, 1.87, -10.1));
    wall(v(15.65, 3.75, .25), v(0, 1.87, 10.1));
    wall(v(3.88, 3.75, .3), v(-5.72, 1.87, 2));
    wall(v(9.16, 3.75, .3), v(3.07, 1.87, 2));
    block(this.scene, v(2.32, 1.0, .33), v(-2.64, 3.25, 2), surfaces.plaster);
    this.physics.box(v(-2.64, 3.25, 2), v(2.32, 1.0, .33));
    block(this.scene, v(15.7, .22, 20.35), v(0, 3.87, 0), surfaces.ivory);
    this.physics.box(v(0, 3.87, 0), v(15.7, .22, 20.35));

    for (const z of [-8.45, -4.25, -.2, 4.8, 8.9]) {
      block(this.scene, v(15.35, .16, .19), v(0, 3.66, z), surfaces.teal);
      block(this.scene, v(15.35, .033, .23), v(0, 3.562, z), surfaces.amber);
    }
    for (const x of [-4.7,.32,4.93]) {
      const stem = new Mesh(new CylinderGeometry(.021,.021,.48,8), surfaces.amber);
      stem.position.set(x,3.49,-4.77);
      this.scene.add(stem);
      const lamp = new Mesh(new CylinderGeometry(.11,.27,.18,16), surfaces.wood);
      lamp.position.set(x,3.24,-4.77);
      this.scene.add(lamp);
      const diffuser = new Mesh(new CylinderGeometry(.22,.22,.035,14), surfaces.lamps);
      diffuser.position.set(x,3.145,-4.77);
      this.scene.add(diffuser);
    }

    const wardArch = arch(2.28, 2.75, .12, surfaces.amber, .39);
    wardArch.position.set(-2.64, 0, 1.81);
    this.scene.add(wardArch);
    for (const x of [-6.35, 1.01, 5.45]) {
      const frame = arch(2.09, 2.72, .08, surfaces.panel, .07);
      frame.position.set(x, .05, -9.94);
      this.scene.add(frame);
      block(this.scene, v(2.11, .1, .13), v(x, .91, -9.9), surfaces.amber);
    }
    for (const z of [-7.35, -3.85, 5.8]) this.addWindow(z);
    for (const z of [-8.9, -5.52, -.85, 3.45, 6.9]) {
      const shade = new Mesh(new CylinderGeometry(.095, .17, .19, 12), surfaces.lamps);
      shade.position.set(-7.43, 2.28, z);
      this.scene.add(shade);
      block(this.scene, v(.27, .04, .07), v(-7.49, 2.16, z), surfaces.amber);
    }
    const wardSign = sign('PRIVATE WARD', 1.68, .44);
    wardSign.position.set(-2.64, 3.17, 2.18);
    this.scene.add(wardSign);
    const reception = sign('RAJNAGAR GENERAL', 2.1, .48);
    reception.rotation.y = Math.PI / 2;
    reception.position.set(-7.56, 2.9, 6.3);
    this.scene.add(reception);

    this.door.position.set(-3.77, 0, 2);
    block(this.door, v(2.20, 2.44, .10), v(1.1, 1.23, 0), surfaces.wood, true);
    block(this.door, v(1.78, .86, .13), v(1.10, .63, 0), surfaces.teal);
    for (const z of [-.083, .083]) block(this.door, v(.12, .056, .054), v(1.91, 1.19, z), surfaces.amber);
    this.scene.add(this.door);
    this.doorCollider = physics.box(v(-2.67, 1.23, 2), v(2.24, 2.47, .15));
    this.addTarget('door', v(-2.65, 0, 2), this.door, 'Open ward door');

    const bed = new Group();
    bed.position.set(1.6, 0, -5.75);
    const replacement = assets.bed?.scene;
    if (replacement) {
      bed.add(replacement);
      replacement.traverse(child => { if (child instanceof Mesh) { child.castShadow = true; child.receiveShadow = true; } });
    } else {
      for (const x of [-.65, .65]) {
        for (const z of [-1.27, 1.27]) block(bed, v(.085, .66, .085), v(x, .38, z), surfaces.chrome, true);
        block(bed, v(.052, .08, 2.79), v(x, .68, 0), surfaces.chrome, true);
      }
      block(bed, v(1.47, .19, 3.04), v(0, .73, 0), surfaces.ivory, true);
      block(bed, v(1.47, .1, 1.80), v(0, .90, .59), surfaces.cloth, true);
      block(bed, v(1.26, .19, .53), v(0, .89, -1.12), surfaces.ivory, true).rotation.x = -.11;
      block(bed, v(1.55, .62, .11), v(0, 1.0, -1.49), surfaces.wood, true);
      block(bed, v(1.53, .36, .10), v(0, .79, 1.47), surfaces.wood);
    }
    this.scene.add(bed);
    this.physics.box(v(1.6, .48, -5.75), v(1.5, .96, 3.04));
    this.patient = new Humanoid('devrani', assets.devrani);
    const recline = new Group();
    recline.position.set(1.64, .81, -5.01);
    recline.rotation.x = -1.27;
    recline.add(this.patient.root);
    this.scene.add(recline);
    this.addTarget('bed', v(.22, 0, -4.93), this.patient.root, 'Speak to Devrani');

    this.counter(-.36, -6.4, .7, .65);
    const envelope = new Group();
    envelope.position.set(-.38, .879, -6.4);
    block(envelope, v(.34, .023, .22), v(0,0,0), surfaces.ivory);
    const seal = new Mesh(new CylinderGeometry(.045, .045, .012, 12),
      new MeshStandardMaterial({ color: 0x7d211e, roughness: .65 }));
    seal.position.set(.05, .016, -.01);
    envelope.add(seal);
    this.scene.add(envelope);
    this.addTarget('envelope', v(-.44, 0, -5.91), envelope, 'Take sealed envelope');

    this.counter(3.21, -6.15, .81, .71);
    const monitor = new Group();
    monitor.position.set(3.2, .87, -6.11);
    monitor.rotation.y = -.34;
    block(monitor, v(.67, .44, .20), v(0,.25,0), surfaces.black, true);
    this.monitor.width = 256;
    this.monitor.height = 128;
    this.monitorTexture.colorSpace = SRGBColorSpace;
    const image = new Mesh(new PlaneGeometry(.57, .31), new MeshBasicMaterial({ map: this.monitorTexture, toneMapped: false }));
    image.position.set(0,.27,.105);
    monitor.add(image);
    this.scene.add(monitor);
    this.addTarget('monitor', v(3.15, 0, -5.63), monitor, 'Inspect heart monitor');
    const iv = new Mesh(new CylinderGeometry(.019, .019, 1.96, 10), surfaces.chrome);
    iv.position.set(2.77, 1.05, -7.0);
    this.scene.add(iv);
    block(this.scene, v(.24, .31, .107), v(2.70, 1.7, -6.99), surfaces.ivory).rotation.z = .075;

    this.counter(-4.12, -.78, 1.0, .68);
    const phone = new Group();
    phone.position.set(-4.08, .89, -.72);
    block(phone, v(.142, .027, .238), v(0,0,0), surfaces.black);
    block(phone, v(.126, .006, .215), v(0,.018,0), new MeshBasicMaterial({ color: 0x3e7665 }));
    this.scene.add(phone);
    this.addTarget('phone', v(-3.70, 0, -.31), phone, 'Answer Meera’s call');
    const bench = new Group();
    bench.position.set(2.6, 0, 7.38);
    block(bench, v(2.15, .14, .67), v(0,.5,0), surfaces.cloth, true);
    block(bench, v(2.15, .55, .12), v(0,.8,.285), surfaces.wood, true);
    for (const x of [-.88, .88]) block(bench, v(.09,.48,.58), v(x,.25,0), surfaces.wood, true);
    this.scene.add(bench);
    this.physics.box(v(2.6,.42,7.38), v(2.17,.79,.68));
    this.addTarget('bench', v(2.6,0,6.93), bench, 'Sit on waiting bench');

    this.nurse = new Humanoid('nurse', assets.nurse);
    this.nurse.root.position.copy(this.patrol[0]!);
    this.scene.add(this.nurse.root);
    this.addTarget('nurse', this.nurse.root.position, this.nurse.root, 'Speak to the nurse');
    const exit = sign('EXIT', .61, .27);
    exit.position.set(-2.64, 2.45, 9.94);
    exit.rotation.y = Math.PI;
    this.scene.add(exit);
    this.addTarget('exit', v(-2.65, 0, 8.76), exit, 'Leave the hospital');

    this.dustPosition = new Float32Array(156 * 3);
    for (let i = 0; i < this.dustPosition.length; i += 3) {
      this.dustPosition[i] = Math.random() * 9 - 3;
      this.dustPosition[i + 1] = Math.random() * 3.2 + .13;
      this.dustPosition[i + 2] = -8.8 + Math.random() * 10;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.dustPosition, 3));
    this.dust = new Points(geometry, new PointsMaterial({ color: 0xffd29a, size: .027, transparent: true, opacity: .42, depthWrite: false }));
    this.scene.add(this.dust);
  }

  private addTarget(id: HospitalTargetId, point: Vector3, object: Object3D, label: string) {
    this.targets.set(id, { id, point, object, label });
  }

  private counter(x: number, z: number, width: number, depth: number) {
    block(this.scene, v(width,.81,depth), v(x,.414,z), surfaces.wood, true);
    block(this.scene, v(width + .09,.087,depth + .08), v(x,.824,z), surfaces.panel, true);
    for (const y of [.32,.62]) block(this.scene, v(width * .32,.058,.035), v(x,y,z + depth / 2 + .015), surfaces.amber);
    this.physics.box(v(x,.43,z), v(width + .05,.86,depth));
  }

  private addWindow(z: number) {
    const group = new Group();
    group.position.set(7.55,.96,z);
    group.rotation.y = -Math.PI / 2;
    this.scene.add(group);
    const face = new Mesh(new PlaneGeometry(2.10, 2.13), this.glow);
    face.position.set(0,1.07,0);
    group.add(face);
    const frame = arch(2.11,2.18,.09,surfaces.wood,.10);
    frame.position.z = .05;
    group.add(frame);
    for (const x of [-.70, -.35, 0, .35, .7]) block(group, v(.034,2.02,.074), v(x,1.024,.09), surfaces.wood);
    for (const y of [.06,.43,.8,1.18,1.52,1.91]) block(group, v(2.10,.033,.082), v(0,y,.09), surfaces.wood);
    block(group, v(2.38,.10,.31), v(0,.02,.1), surfaces.amber);
    if (z < 0) {
      const geometry = new BufferGeometry();
      const positions = new Float32Array([7.5,3.0,z-.82, 7.5,3,z+.82, -4,.04,z+2.8, -4,.04,z+2.8, -4,.04,z-2.35, 7.5,3,z-.82]);
      geometry.setAttribute('position', new BufferAttribute(positions,3));
      geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0,0,1,0,1,1,1,1,0,1,0,0]), 2));
      const shafts = new ShaderMaterial({
        transparent: true, side: DoubleSide, depthWrite: false,
        vertexShader: 'varying vec2 beam; void main(){beam=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'varying vec2 beam; void main(){float edge=smoothstep(0.0,0.32,beam.x)*smoothstep(0.0,0.32,1.0-beam.x);gl_FragColor=vec4(1.0,0.77,0.49,edge*0.13*(1.0-beam.y));}'
      });
      const shaft = new Mesh(geometry, shafts);
      this.scene.add(shaft);
    }
  }

  setDoor(open: boolean, snap = false) {
    this.doorOpen = open;
    if (snap) {
      this.door.rotation.y = open ? 1.47 : 0;
      this.syncDoorCollider();
    }
    this.targets.get('door')!.label = open ? 'Close ward door' : 'Open ward door';
  }
  private syncDoorCollider() {
    const angle = this.door.rotation.y;
    this.doorCollider.position.set(-3.77 + Math.cos(angle) * 1.1, 1.23, 2 - Math.sin(angle) * 1.1);
    this.doorCollider.quaternion.setFromAxisAngle(this.doorAxis, angle);
    this.doorCollider.aabbNeedsUpdate = true;
  }
  get wardOpen() { return this.doorOpen; }

  syncProps(envelopeAvailable: boolean, phoneAvailable: boolean, sitting: boolean) {
    this.targets.get('envelope')!.object.visible = envelopeAvailable;
    const phone = this.targets.get('phone')!;
    phone.label = phoneAvailable ? 'Answer Meera’s call' : 'Check your phone';
    this.targets.get('bench')!.label = sitting ? 'Stand up' : 'Sit on waiting bench';
  }

  update(dt: number, time: number, player: Vector3, pulse: 'steady' | 'faltering' | 'flat', quality: string) {
    const angle = MathUtils.damp(this.door.rotation.y, this.doorOpen ? 1.47 : 0, 8, dt);
    if (Math.abs(angle - this.door.rotation.y) > .0001) {
      this.door.rotation.y = angle;
      this.syncDoorCollider();
    }
    const near = this.nurse.root.position.distanceTo(player) < 2.5;
    const goal = near ? player : this.patrol[this.pathIndex]!;
    this.heading.subVectors(goal, this.nurse.root.position).y = 0;
    if (this.heading.lengthSq() > .035) {
      this.nurse.face(Math.atan2(this.heading.x, this.heading.z), dt);
      if (!near) this.nurse.root.position.addScaledVector(this.heading.normalize(), dt * .64);
    } else if (!near) { this.pathIndex = (this.pathIndex + 1) % this.patrol.length; }
    this.nurse.animate(dt, near ? 0 : .68);
    this.patient.animate(dt, 0, false, false, pulse !== 'flat');
    this.glow.color.lerp(pulse === 'flat' ? this.evening : this.warm, Math.min(1, dt * .48));
    this.sun.color.lerp(pulse === 'flat' ? this.evening : this.warm, Math.min(1, dt * .82));
    this.dust.visible = quality !== 'low';
    if (this.dust.visible) {
      this.dust.position.y = Math.sin(time * .21) * .1;
      this.dust.position.x = Math.sin(time * .12) * .19;
    }
    const frame = Math.floor(time * 21);
    if (frame !== this.heartbeatFrame) {
      this.heartbeatFrame = frame;
      const ctx = this.monitor.getContext('2d')!;
      ctx.fillStyle = '#081b13';
      ctx.fillRect(0,0,256,128);
      ctx.strokeStyle = '#1d4230';
      ctx.lineWidth = 1;
      for (let i=0;i<256;i+=16) {
        ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,128); ctx.stroke();
      }
      for (let i=0;i<128;i+=16) {
        ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(256,i); ctx.stroke();
      }
      ctx.strokeStyle = pulse === 'flat' ? '#e9ac75' : '#9cf0a7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const period = pulse === 'faltering' ? 111 : 79;
      for (let x = 0; x < 256; x++) {
        const p = (x - frame * 2 + 100000 * period) % period;
        const y = pulse === 'flat' ? 66 : 66 + (p < 5 ? p : p < 10 ? 5 - (p-5) * 5.5 : p < 17 ? -22.5 + (p-10)*4.2 : p < 24 ? 6.9-(p-17) : 0);
        if (x === 0) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.stroke();
      this.monitorTexture.needsUpdate = true;
    }
  }
}
