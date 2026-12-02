type Background = { key: string; file: string; width: number; height: number; label: string };
type Portrait = { key: string; file: string; width: number; height: number; label: string; style: 'kabir' | 'devrani' | 'meera'; expression: string };

export const backgrounds: Background[] = [
  { key: 'rajnagar', file: 'bg-rajnagar.webp', width: 1600, height: 900, label: 'Rajnagar' },
  { key: 'deathbed', file: 'bg-deathbed.webp', width: 1600, height: 900, label: 'The Prime Minister’s Residence' }
];

const characters = [
  { style: 'kabir', label: 'Kabir Sanyal', expressions: ['neutral', 'troubled'] },
  { style: 'devrani', label: 'Raghunath Devrani', expressions: ['weary', 'resolute'] },
  { style: 'meera', label: 'Meera Joshi', expressions: ['alert'] }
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
