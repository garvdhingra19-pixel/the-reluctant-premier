import type { Scene } from 'phaser';
import { EvidenceHunt, evidenceHuntKey } from './EvidenceHunt';
import { LeakScene, leakSceneKey } from './LeakScene';
import { VoteMathScene, voteMathKey } from './VoteMathScene';

// Scene keys are the values used by JSON mini-game triggers.
export const miniGames = new Map<string, new () => Scene>([
  [evidenceHuntKey, EvidenceHunt],
  [leakSceneKey, LeakScene],
  [voteMathKey, VoteMathScene]
]);
