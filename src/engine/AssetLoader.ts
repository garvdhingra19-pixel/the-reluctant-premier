import { SRGBColorSpace, TextureLoader, type AnimationClip } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetURL, assets3d, modelURL } from '../assets.manifest';

export type Motion = 'idle' | 'walk' | 'run';
const loader = new GLTFLoader();

async function model(file: string) {
  const url = new URL(modelURL(file), document.baseURI);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!response.ok) return undefined;
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength < 12 || new DataView(buffer).getUint32(0, true) !== 0x46546c67) return undefined;
    return await loader.parseAsync(buffer, new URL('.', url).href);
  } catch {
    return undefined;
  }
}

export async function loadHospitalAssets(progress: (percent: number) => void) {
  let finished = 0;
  const total = 8;
  const track = async <T>(promise: Promise<T>) => {
    try { return await promise; }
    finally { progress(++finished / total); }
  };
  const [kabir, devrani, nurse, bed, idle, walk, run, marble] = await Promise.all([
    track(model(assets3d.models.kabir.file)), track(model(assets3d.models.devrani.file)),
    track(model(assets3d.models.nurse.file)), track(model(assets3d.models.bed.file)),
    track(model(assets3d.animations.idle.file)), track(model(assets3d.animations.walk.file)), track(model(assets3d.animations.run.file)),
    track(new TextureLoader().loadAsync(assetURL(assets3d.textures.marble.file)).catch(() => undefined))
  ]);
  if (marble) marble.colorSpace = SRGBColorSpace;
  const clips: Partial<Record<Motion, AnimationClip>> = {
    idle: idle?.animations[0], walk: walk?.animations[0], run: run?.animations[0]
  };
  return { kabir, devrani, nurse, bed, clips, marble };
}

export type HospitalAssets = Awaited<ReturnType<typeof loadHospitalAssets>>;
