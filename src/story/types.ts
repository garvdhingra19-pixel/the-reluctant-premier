export const statNames = ['Trust', 'Integrity', 'Influence', 'PublicSupport'] as const;
export type Stat = typeof statNames[number];
export type Stats = Record<Stat, number>;
export type Scalar = string | number | boolean;
export type MiniGameProgress = Record<string, Scalar>;
export type Bulletin = string | { text: string; breaking?: boolean };

export type Condition =
  | { stat: Stat; min: number }
  | { loyalty: string; min: number }
  | { flag: string; equals: Scalar };

export interface Effects {
  stats?: Partial<Stats>;
  loyalty?: Record<string, number>;
  flags?: Record<string, Scalar>;
}

export interface Choice {
  text: string;
  effects?: Effects;
  conditions?: Condition[];
  next: string;
}

interface RecapField {
  label: string;
  flag: string;
  labels?: Record<string, string>;
  suffix?: string;
}

export interface StoryNode {
  id: string;
  act: number;
  speaker: string;
  text: string;
  background: string;
  music?: string;
  portrait?: string;
  expression?: string;
  ticker?: Bulletin;
  heartbeat?: 'steady' | 'faltering' | 'flat';
  shake?: boolean;
  cue?: string;
  cameraFlashes?: boolean;
  transition?: 'iris' | 'fade';
  choices?: Choice[];
  instruction?: string;
  next?: string;
  conditions?: Condition[];
  otherwise?: string;
  timeout?: { seconds: number; choice: number };
  trigger?: { game: string; next: string };
  checkpoint?: {
    title: string;
    text: string;
    next?: string;
    recap?: RecapField[];
  };
  ending?: { title: string; text: string };
}

export interface Mission {
  id: string;
  title: string;
  start: string;
  initialStats: Stats;
  initialLoyalty: Record<string, number>;
  nodes: StoryNode[];
  endingRecap?: RecapField[];
}

export interface RunState {
  missionId: string;
  nodeId: string;
  stats: Stats;
  loyalty: Record<string, number>;
  flags: Record<string, Scalar>;
  bulletin?: Bulletin;
  miniGame?: MiniGameProgress;
}
