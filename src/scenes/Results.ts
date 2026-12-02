import { PresentationScene } from './PresentationScene';
import { button, element, interfaceRoot, masthead, statsHUD, ticker } from '../ui/Interface';

export class EndingScene extends PresentationScene {
  constructor() { super('EndingScene'); }

  create() {
    const node = this.engine.current;
    if (!node.ending) throw new Error('An ending node is required.');
    this.placeStage(node.background);
    this.stage.transition('fade');
    this.audio.music(node.music);
    const screen = element('section', 'screen results');
    const card = element('article', 'result-card');
    card.append(element('p', 'eyebrow', 'ENDING UNLOCKED'), element('h1', '', node.ending.title),
      element('p', 'result-copy', node.ending.text),
      button('View mission summary', 'button primary', () => this.scene.start('MissionSummary')));
    screen.append(masthead(), card);
    interfaceRoot().append(screen);
  }
}

export class MissionSummary extends PresentationScene {
  constructor() { super('MissionSummary'); }

  create() {
    const node = this.engine.current;
    const result = node.checkpoint ?? node.ending;
    if (!result) throw new Error('A checkpoint or ending node is required.');
    this.placeStage(node.background);
    this.stage.transition(node.transition);
    this.audio.music(node.music);
    const screen = element('section', 'screen results');
    const card = element('article', 'result-card');
    card.append(element('p', 'eyebrow', node.checkpoint ? `ACT ${node.act} COMPLETE` : 'ENDING UNLOCKED'),
      element('h1', '', result.title), element('p', 'result-copy', result.text), statsHUD(this.engine.state.stats).group,
      element('p', 'save-note', node.checkpoint ? `Act ${node.act} checkpoint` : 'Mission complete'),
      button('Main menu', 'button primary', () => this.scene.start('MainMenu')));
    if (node.checkpoint?.next) {
      const proceed = button('Continue mission', 'button primary', () => {
        this.engine.resumeCheckpoint();
        this.scene.start('StoryScene');
      });
      card.lastElementChild?.before(proceed);
      card.lastElementChild?.classList.replace('primary', 'secondary');
    }
    screen.append(masthead(), card);
    if (node.ticker) screen.append(ticker(node.ticker));
    interfaceRoot().append(screen);
  }
}
