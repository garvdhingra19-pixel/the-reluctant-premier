import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import './ui/style.css';
import './ui/hospital.css';
import { BoxHelper, Group, Mesh, MeshBasicMaterial, OctahedronGeometry, RingGeometry, Vector3 } from 'three';
import { loadHospitalAssets, type HospitalAssets } from './engine/AssetLoader';
import { CameraRig } from './engine/CameraRig';
import { Input } from './engine/Input';
import { Physics } from './engine/Physics';
import { Renderer, type Quality } from './engine/Renderer';
import { Soundscape } from './engine/Soundscape';
import { Humanoid } from './entities/Humanoid';
import { Player } from './entities/Player';
import { missions } from './story';
import type { StoryNode } from './story/types';
import { StoryEngine } from './systems/StoryEngine';
import { HospitalUI, legacyPage } from './ui/HospitalUI';
import { element } from './ui/Interface';
import { Hospital, bedSpawn, hospitalSpawn, wardSpawn, type HospitalTarget, type HospitalTargetId } from './world/Hospital';

type View = 'menu' | 'play' | 'dialogue' | 'objectives' | 'complete';
const stage = document.querySelector<HTMLElement>('#stage')!;
const overlay = document.querySelector<HTMLElement>('#interface')!;

function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* The current session still works. */ }
}
function storyStorage() {
  try { return localStorage; } catch { return undefined; }
}

class HospitalGame {
  private readonly story = new StoryEngine(missions, storyStorage());
  private readonly physics = new Physics();
  private readonly rig = new CameraRig(this.physics);
  private readonly audio = new Soundscape();
  private readonly hospital: Hospital;
  private readonly renderer: Renderer;
  private readonly player: Player;
  private readonly ui: HospitalUI;
  private readonly input: Input;
  private readonly beacon = new Group();
  private readonly gem: Mesh;
  private readonly outline = new BoxHelper(new Group(), 0xe8bc78);
  private readonly point = new Vector3();
  private readonly eye = new Vector3();
  private readonly shot = new Vector3();
  private readonly focus = new Vector3();
  private view: View = 'menu';
  private focusTarget?: HospitalTargetId;
  private nearby?: HospitalTarget;
  private quality: Quality;
  private time = 0;
  private previousFrame = 0;
  private heart: 'steady' | 'faltering' | 'flat' = 'steady';

  constructor(assets: HospitalAssets) {
    this.hospital = new Hospital(this.physics, assets);
    this.renderer = new Renderer(stage, this.hospital.scene, this.rig.camera);
    const preference = read('premier-3d-quality');
    this.quality = preference === 'low' || preference === 'medium' || preference === 'high' ? preference
      : matchMedia('(pointer: coarse)').matches ? 'low' : 'medium';
    this.renderer.setQuality(this.quality);
    const character = new Humanoid('kabir', assets.kabir, assets.clips);
    this.player = new Player(character, this.physics, hospitalSpawn);
    this.hospital.scene.add(character.root);
    const ring = new Mesh(new RingGeometry(.25, .29, 32), new MeshBasicMaterial({ color: 0xd6a765, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = .025;
    this.gem = new Mesh(new OctahedronGeometry(.105), new MeshBasicMaterial({ color: 0xffd37e, toneMapped: false }));
    this.beacon.add(ring, this.gem);
    this.hospital.scene.add(this.beacon, this.outline);
    this.outline.visible = false;
    const muted = read('premier-3d-muted') === 'true';
    this.audio.mute(muted);
    const initial = this.story.hasSave ? this.story.state.stats : missions[0]!.initialStats;
    this.ui = new HospitalUI(overlay, initial, () => this.interact(), () => this.objectives(), () => this.menu(),
      this.quality, value => {
        this.quality = value;
        write('premier-3d-quality', value);
        this.renderer.setQuality(value);
      },
      muted, value => {
        write('premier-3d-muted', String(value));
        this.audio.mute(value);
      });
    this.input = new Input(this.renderer.raw.domElement, this.ui.mobile, () => this.interact(),
      () => this.objectives(), () => this.view === 'play');
    window.addEventListener('keydown', event => {
      if (this.view === 'dialogue') this.ui.dialogue.key(event);
      if (event.code === 'Escape' && this.view === 'objectives') this.explore();
    });
    this.menu(true);
    this.renderer.raw.setAnimationLoop(timestamp => this.frame(timestamp));
  }

  private menu(snap = false) {
    this.view = 'menu';
    this.input.clear();
    this.ui.dialogue.hide();
    this.beacon.visible = this.outline.visible = false;
    this.renderer.cutscene(false);
    if (snap) this.rig.cinematic(this.hospital.menuEye, this.hospital.menuFocus, 0, true);
    const local = this.story.hasSave && this.story.mission.id === 'mission1' && this.story.current.act === 1;
    this.ui.menu(() => {
      if (this.story.hasSave && !window.confirm('Start a new game and replace your saved campaign progress?')) return;
      this.story.start('mission1');
      this.start();
    }, local ? () => this.start() : undefined, this.story.hasSave && !local);
  }

  private start() {
    this.audio.start();
    const node = this.story.current;
    if (node.checkpoint) {
      this.complete(node);
      return;
    }
    const spawn = node.id === 'outside' ? hospitalSpawn : node.id === 'departure' || node.id === 'press' ? wardSpawn : bedSpawn;
    this.player.reset(spawn);
    this.rig.reset(spawn);
    this.hospital.setDoor(spawn !== hospitalSpawn, true);
    this.sync(node);
    this.explore();
  }

  private explore() {
    this.view = 'play';
    this.focusTarget = undefined;
    this.input.clear();
    this.renderer.cutscene(false);
    this.ui.view('play');
  }

  private objectives() {
    if (this.view !== 'play') return;
    this.view = 'objectives';
    this.input.clear();
    this.ui.objectives(this.objective().text, this.story.state.stats, () => this.explore());
  }

  private objective(): { id: HospitalTargetId; text: string } {
    const node = this.story.current;
    if (!this.hospital.wardOpen && (this.player.position.z > 2.05 ? node.id !== 'departure' : node.id === 'departure')) {
      return { id: 'door', text: 'Open the private ward door' };
    }
    if (node.id === 'envelope') return { id: 'envelope', text: 'Take Devrani’s sealed envelope' };
    if (node.id === 'press') return { id: 'phone', text: 'Answer Meera’s call' };
    if (node.id === 'departure') return { id: 'exit', text: 'Leave through the reception' };
    return { id: 'bed', text: 'Speak to Prime Minister Devrani' };
  }

  private available(target: HospitalTarget) {
    const id = target.id;
    if (this.player.sitting) return id === 'bench';
    if (id === 'envelope' || id === 'exit' || id === 'bed') return this.objective().id === id;
    return true;
  }

  private findInteraction(goal: HospitalTargetId) {
    this.eye.copy(this.player.position).y += 1.03;
    let winner: HospitalTarget | undefined;
    let nearest = Infinity;
    for (const target of this.hospital.targets.values()) {
      const distance = this.player.position.distanceTo(target.point);
      if (distance > (target.id === 'bed' ? 2.05 : 1.67) || !this.available(target)) continue;
      this.point.copy(target.point).y += 1.03;
      const hit = this.physics.distance(this.eye, this.point);
      if (hit !== undefined && hit + .36 < this.eye.distanceTo(this.point)) continue;
      const score = distance - (target.id === goal ? .67 : 0);
      if (score < nearest) { winner = target; nearest = score; }
    }
    return winner;
  }

  private interact() {
    if (this.view !== 'play') return;
    const target = this.findInteraction(this.objective().id);
    if (!target) return;
    switch (target.id) {
      case 'door':
        if (this.hospital.wardOpen && Math.abs(this.player.position.z - 2) < .54) return;
        this.hospital.setDoor(!this.hospital.wardOpen);
        break;
      case 'bench': {
        if (!this.player.sitting) {
          this.player.reset(new Vector3(2.58, 0, 6.99));
          this.player.avatar.root.rotation.y = Math.PI;
        }
        this.player.sitting = !this.player.sitting;
        this.input.clear();
        break;
      }
      case 'nurse':
        this.inspect('Ward nurse', 'The Prime Minister asked us to keep the ward quiet. His things are beside the bed.', target.id);
        break;
      case 'monitor':
        this.inspect('Heart monitor', this.heart === 'flat' ? 'There is no pulse on the monitor.' : 'The tracing moves slowly across the screen.', target.id);
        break;
      case 'phone':
        if (this.story.current.id === 'press') this.talk(target.id);
        else this.inspect('Phone', 'No new calls.', target.id);
        break;
      default:
        this.talk(target.id);
    }
  }

  private inspect(title: string, text: string, target: HospitalTargetId) {
    this.beginDialogue(target);
    this.ui.dialogue.inspect(title, text, () => this.explore());
  }

  private beginDialogue(target: HospitalTargetId) {
    this.view = 'dialogue';
    this.focusTarget = target;
    this.input.clear();
    this.ui.view('dialogue');
  }

  private talk(target: HospitalTargetId) {
    this.beginDialogue(target);
    this.line();
  }

  private line() {
    const node = this.story.current;
    this.ui.dialogue.show(node, this.story.choices,
      () => this.moveStory(this.story.advance()), choice => this.moveStory(this.story.choose(choice)));
  }

  private moveStory(node: StoryNode) {
    this.sync(node);
    if (node.checkpoint) { this.complete(node); return; }
    if (['envelope', 'press', 'departure'].includes(node.id)) { this.explore(); return; }
    this.line();
  }

  private sync(node: StoryNode) {
    const previous = this.heart;
    this.heart = node.heartbeat ?? (['press','departure','act1-complete'].includes(node.id) ? 'flat' : 'steady');
    if (this.heart === 'flat' && previous !== 'flat' && node.id === 'silence') this.audio.cue('flatline');
    this.ui.stats(this.story.state.stats, this.story.bulletin);
  }

  private complete(node: StoryNode) {
    this.view = 'complete';
    this.input.clear();
    this.renderer.cutscene(false);
    this.ui.complete(node.checkpoint!.title, node.checkpoint!.text, this.story.state.stats, () => this.menu());
  }

  private frame(timestamp: number) {
    const dt = this.previousFrame ? Math.min(.1, (timestamp - this.previousFrame) / 1000) : 0;
    this.previousFrame = timestamp;
    this.time += dt;
    const active = this.view === 'play';
    this.player.drive(this.input, this.rig.yaw, dt, active);
    this.physics.step(dt);
    this.player.render(dt, () => { if (active) this.audio.cue('step'); });
    this.hospital.syncProps(this.view !== 'menu' && this.story.hasSave && !this.story.state.flags.envelope,
      this.view !== 'menu' && this.story.hasSave && this.story.current.id === 'press', this.player.sitting);
    this.hospital.update(dt, this.time, this.player.position, this.heart, this.quality);
    const orbit = this.input.orbit();
    if (this.view === 'menu' || this.view === 'complete') {
      this.rig.cinematic(this.hospital.menuEye, this.hospital.menuFocus, dt);
    } else if (this.view === 'dialogue') {
      this.updateConversation(dt);
      this.ui.dialogue.update(dt);
    } else {
      this.rig.follow(this.player.position, dt, orbit.x, orbit.y);
    }
    this.audio.pulse(this.time, this.view !== 'menu' && this.heart !== 'flat' && this.player.position.z < -1);
    this.updateMarkers(active);
    this.renderer.draw(this.hospital.scene);
  }

  private updateConversation(dt: number) {
    if (this.focusTarget === 'bed' || this.focusTarget === 'envelope') {
      this.focus.copy(this.hospital.bedsideFocus);
      this.eye.subVectors(this.focus, this.player.position).setY(0).normalize();
      this.player.avatar.face(Math.atan2(this.eye.x, this.eye.z), dt);
      this.shot.copy(this.player.position).addScaledVector(this.eye, -1.02);
      this.shot.x += this.eye.z * .47;
      this.shot.z -= this.eye.x * .47;
      this.shot.y += 1.88;
      this.rig.cinematic(this.shot, this.focus, dt);
      this.renderer.cutscene(true, this.rig.camera.position.distanceTo(this.hospital.bedsideFocus));
    } else if (this.focusTarget) {
      const target = this.hospital.targets.get(this.focusTarget)!;
      this.focus.copy(target.point).y += this.focusTarget === 'nurse' ? 1.42 : .95;
      this.shot.set(this.player.position.x + .88, this.player.position.y + 1.71, this.player.position.z + 1.52);
      this.rig.cinematic(this.shot, this.focus, dt);
      this.renderer.cutscene(true, this.rig.camera.position.distanceTo(this.focus));
    }
  }

  private updateMarkers(active: boolean) {
    this.outline.visible = this.beacon.visible = false;
    if (this.view !== 'play' && this.view !== 'objectives') return;
    const task = this.objective();
    const target = this.hospital.targets.get(task.id)!;
    const distance = this.player.position.distanceTo(target.point);
    const angle = Math.atan2(target.point.x - this.player.position.x, this.player.position.z - target.point.z) + this.rig.yaw;
    this.ui.updateObjective(task.text, distance, angle);
    this.ui.drawMap(this.time, this.player.position, target.point, this.player.avatar.root.rotation.y, this.hospital.wardOpen);
    if (!active) return;
    this.beacon.visible = true;
    this.beacon.position.copy(target.point);
    this.gem.position.y = .35 + Math.sin(this.time * 2.2) * .075;
    this.gem.rotation.y = this.time;
    this.nearby = this.findInteraction(task.id);
    if (!this.nearby) { this.ui.showPrompt(); return; }
    this.outline.setFromObject(this.nearby.object);
    this.outline.visible = true;
    this.point.copy(this.nearby.point).y += this.nearby.id === 'door' ? 1.78 : 1.43;
    this.rig.camera.updateMatrixWorld();
    this.point.project(this.rig.camera);
    const visible = this.point.z >= -1 && this.point.z <= 1;
    const x = Math.min(innerWidth - 104, Math.max(104, (this.point.x + 1) / 2 * innerWidth));
    const y = visible ? Math.min(innerHeight * .72, Math.max(115, (1 - this.point.y) / 2 * innerHeight)) : innerHeight * .66;
    this.ui.showPrompt(this.nearby.label, visible ? x : innerWidth / 2, y);
  }
}

async function boot() {
  const loading = element('section', 'loading hospital-loading');
  loading.append(element('p', 'eyebrow', 'RAJNAGAR GENERAL HOSPITAL'), element('h1', '', 'The Reluctant Premier'));
  const bar = element('progress');
  bar.max = 1;
  bar.value = 0;
  bar.setAttribute('aria-label', 'Loading the hospital');
  loading.append(bar);
  overlay.append(loading);
  try {
    const assets = await loadHospitalAssets(progress => { bar.value = progress * .9; });
    bar.value = 1;
    new HospitalGame(assets);
  } catch (error) {
    console.error(error);
    const link = element('a', 'hospital-link', 'Open the 2D edition');
    link.href = legacyPage;
    loading.replaceChildren(element('h1', '', '3D view is unavailable'), element('p', '', 'The Hospital requires WebGL 2.'), link);
    overlay.replaceChildren(loading);
  }
}

void boot();
