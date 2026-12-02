type Background = { key: string; file: string; width: number; height: number; label: string };
type Portrait = { key: string; file: string; width: number; height: number; label: string; style: typeof characters[number]['style']; expression: string };

export const backgrounds: Background[] = [
  { key: 'rajnagar', file: 'bg-rajnagar.webp', width: 1600, height: 900, label: 'Rajnagar' },
  { key: 'deathbed', file: 'bg-deathbed.webp', width: 1600, height: 900, label: 'The Prime Minister’s Residence' },
  { key: 'corridor', file: 'bg-corridor.webp', width: 1600, height: 900, label: 'Residence Corridor' },
  { key: 'study', file: 'bg-study.webp', width: 1600, height: 900, label: 'The Prime Minister’s Study' },
  { key: 'chamber', file: 'bg-chamber.webp', width: 1600, height: 900, label: 'Jan Sabha Chamber' },
  { key: 'oath', file: 'bg-oath.webp', width: 1600, height: 900, label: 'Presidential Oath Hall' }
];

const characters = [
  { style: 'kabir', label: 'Kabir Sanyal', expressions: ['neutral', 'troubled'] },
  { style: 'devrani', label: 'Raghunath Devrani', expressions: ['weary', 'resolute'] },
  { style: 'meera', label: 'Meera Joshi', expressions: ['alert'] },
  { style: 'vikram', label: 'Vikram Singhal', expressions: ['cold'] },
  { style: 'bhairav', label: 'Bhairav Chauhan', expressions: ['calculating'] },
  { style: 'madhavi', label: 'Madhavi Rao', expressions: ['composed'] },
  { style: 'sudhakar', label: 'Sudhakar Reddiar', expressions: ['principled'] },
  { style: 'tarin', label: 'Tarin Kale', expressions: ['practical'] },
  { style: 'leela', label: 'Leela Nairav', expressions: ['firm'] },
  { style: 'varman', label: 'President Anila Varman', expressions: ['solemn'] }
] as const;

export const portraits: Portrait[] = characters.flatMap(({ style, label, expressions }) =>
  expressions.map(expression => ({
    key: `portrait:${style}:${expression}`, file: `portrait-${style}-${expression}.webp`,
    width: 640, height: 800, label, style, expression
  }))
);

export const music = [
  { key: 'menu', file: 'music-menu.ogg' },
  { key: 'deathbed', file: 'music-deathbed.ogg' }
];

export const assetURL = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`;

export const cues = [
  { key: 'choice', file: 'sfx-choice.ogg' },
  { key: 'flatline', file: 'sfx-flatline.ogg' }
];

// Optional 3D replacements. Models and clips live in public/models; art and audio in public/assets.
export const assets3d = {
  models: {
    kabir: { file: 'kabir.glb', source: 'Mixamo humanoid library or Quaternius characters' },
    devrani: { file: 'devrani.glb', source: 'Quaternius character library' },
    nurse: { file: 'nurse.glb', source: 'Quaternius character library' },
    bed: { file: 'hospital-bed.glb', source: 'Kenney furniture or a custom hospital bed' }
  },
  animations: {
    idle: { file: 'kabir-idle.glb', source: 'Mixamo breathing idle' },
    walk: { file: 'kabir-walk.glb', source: 'Mixamo in-place walking' },
    run: { file: 'kabir-run.glb', source: 'Mixamo in-place running' }
  },
  textures: {
    marble: { file: 'hospital-marble.webp', source: 'Poly Haven marble or polished stone, converted to WebP' }
  },
  audio: {
    room: { file: 'music-deathbed.ogg', source: 'Bundled original ambience' },
    flatline: { file: 'sfx-flatline.ogg', source: 'Bundled original cue' },
    step: { file: 'sfx-hospital-step.ogg', source: 'Bundled original cue' },
    beep: { file: 'sfx-monitor-beep.ogg', source: 'Bundled original cue' }
  }
} as const;

export const modelURL = (file: string) => `${import.meta.env.BASE_URL}models/${file}`;
