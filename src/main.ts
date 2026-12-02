import Phaser from 'phaser';
import { Boot } from './scenes/Boot';
import { Preload } from './scenes/Preload';
import { MainMenu } from './scenes/MainMenu';
import { StoryScene } from './scenes/StoryScene';
import { EndingScene, MissionSummary } from './scenes/Results';
import { miniGames } from './minigames/registry';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import './ui/style.css';
import './ui/minigames.css';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'stage',
  width: 1280,
  height: 720,
  backgroundColor: '#06191a',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Preload, MainMenu, StoryScene, ...miniGames.values(), EndingScene, MissionSummary]
});
