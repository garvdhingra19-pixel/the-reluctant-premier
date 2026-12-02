import type { Scene } from 'phaser';

// Register each future mini-game by the same key used by its JSON trigger.
export const miniGames = new Map<string, new () => Scene>();
