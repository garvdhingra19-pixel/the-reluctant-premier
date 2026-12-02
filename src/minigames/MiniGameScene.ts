import { PresentationScene } from '../scenes/PresentationScene';
import type { Effects, MiniGameProgress } from '../story/types';
import { button, element, interfaceRoot, masthead } from '../ui/Interface';
import { newsTicker } from '../ui/NewsTicker';
import { statsHUD } from '../ui/StatsHUD';

export interface MiniGameLaunch {
  complete(effects: Effects): void;
}

export abstract class MiniGameScene extends PresentationScene {
  private launch?: MiniGameLaunch;

  protected mount(data: MiniGameLaunch, title: string, description: string) {
    this.launch = data;
    const node = this.engine.current;
    this.placeStage(node.background);
    this.audio.music(node.music);

    const screen = element('section', 'screen story mini-game');
    const bar = masthead();
    const controls = element('div', 'story-controls');
    controls.append(button('Menu', 'quiet-button', () => this.scene.start('MainMenu')));
    bar.append(statsHUD(this.engine.state.stats).group, controls);

    const body = element('div', 'mini-body');
    const heading = element('header', 'mini-heading');
    const titleText = element('h1', 'mini-title', title);
    titleText.tabIndex = -1;
    heading.append(titleText, element('p', 'mini-description', description));
    body.append(heading);

    screen.append(bar, body, newsTicker(this.engine.bulletin).bar);
    interfaceRoot().append(screen);
    titleText.focus({ preventScroll: true });
    return body;
  }

  protected save(progress: MiniGameProgress) {
    this.engine.saveMiniGameProgress(this.sys.settings.key, progress);
  }

  protected finish(effects: Effects) {
    const launch = this.launch;
    if (!launch) return;
    this.launch = undefined;
    launch.complete(effects);
  }
}
