import { ACESFilmicToneMapping, PCFShadowMap, Scene, Vector2, WebGLRenderer, type PerspectiveCamera } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export type Quality = 'low' | 'medium' | 'high';

export class Renderer {
  readonly raw: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly focus: BokehPass;
  private quality: Quality = 'medium';
  private cinematic = false;

  constructor(parent: HTMLElement, scene: Scene, private readonly camera: PerspectiveCamera) {
    this.raw = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.raw.toneMapping = ACESFilmicToneMapping;
    this.raw.toneMappingExposure = 1.13;
    this.raw.shadowMap.type = PCFShadowMap;
    this.raw.domElement.setAttribute('aria-hidden', 'true');
    parent.append(this.raw.domElement);
    this.composer = new EffectComposer(this.raw);
    this.bloom = new UnrealBloomPass(new Vector2(1, 1), .21, .65, .95);
    this.focus = new BokehPass(scene, camera, { focus: 3.2, aperture: .00019, maxblur: .006 });
    this.composer.addPass(new RenderPass(scene, camera));
    this.composer.addPass(this.focus);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    window.addEventListener('resize', () => this.resize());
    this.setQuality('medium');
  }

  setQuality(quality: Quality) {
    this.quality = quality;
    this.raw.shadowMap.enabled = quality !== 'low';
    this.bloom.enabled = quality !== 'low';
    this.focus.enabled = quality === 'high' && this.cinematic;
    this.resize();
  }

  cutscene(enabled: boolean, focalDistance?: number) {
    this.cinematic = enabled;
    this.focus.enabled = this.quality === 'high' && enabled;
    if (focalDistance !== undefined) (this.focus.uniforms as { focus: { value: number } }).focus.value = focalDistance;
  }

  draw(scene: Scene) {
    if (this.quality === 'low') this.raw.render(scene, this.camera);
    else this.composer.render();
  }

  private resize() {
    const parent = this.raw.domElement.parentElement!;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    const cap = this.quality === 'high' ? 1.65 : this.quality === 'medium' ? 1.2 : .9;
    const ratio = Math.min(window.devicePixelRatio, cap);
    this.raw.setPixelRatio(ratio);
    this.raw.setSize(width, height, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
