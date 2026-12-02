import { newsTicker } from '../ui/NewsTicker';
import { statsHUD } from '../ui/StatsHUD';
import { PresentationScene } from './PresentationScene';
import { button, element, interfaceRoot, masthead } from '../ui/Interface';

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
    if (node.ending) {
      const sheet = element('article', 'mission-sheet');
      const contents = element('section', 'summary-scroll');
      contents.tabIndex = 0;
      contents.setAttribute('aria-label', 'Mission results');
      const title = element('h1', 'summary-title', 'Mission Summary');
      title.tabIndex = -1;
      const summaryHeading = element('header', 'summary-heading');
      summaryHeading.append(element('p', 'eyebrow', this.engine.mission.title), title);
      contents.append(summaryHeading);
      const grid = element('div', 'summary-grid');
      const outcome = element('section', 'summary-outcome');
      outcome.append(element('p', 'eyebrow', 'ENDING UNLOCKED'), element('h2', 'summary-ending', result.title),
        element('h3', 'summary-subheading', 'Final stats'), statsHUD(this.engine.state.stats).group);
      const decisions = element('section', 'summary-decisions');
      decisions.append(element('h2', 'summary-subheading', 'Campaign record'), this.recap(this.engine.mission.endingRecap));
      grid.append(outcome, decisions);
      contents.append(grid);
      const actions = element('div', 'summary-actions');
      actions.append(button('Main menu', 'button primary', () => this.scene.start('MainMenu')));
      sheet.append(contents, actions);
      screen.append(masthead(), sheet);
      if (this.engine.bulletin) screen.append(newsTicker(this.engine.bulletin).bar);
      interfaceRoot().append(screen);
      title.focus({ preventScroll: true });
      return;
    }

    const card = element('article', 'result-card');
    card.append(element('p', 'eyebrow', `ACT ${node.act} COMPLETE`),
      element('h1', '', result.title), element('p', 'result-copy', result.text), statsHUD(this.engine.state.stats).group);
    if (node.checkpoint?.recap?.length) card.append(this.recap(node.checkpoint.recap));
    card.append(element('p', 'save-note', `Act ${node.act} checkpoint`));
    if (node.checkpoint?.next) {
      card.append(button('Continue mission', 'button primary', () => {
        this.engine.resumeCheckpoint();
        this.scene.start('StoryScene');
      }));
    }
    card.append(button('Main menu', node.checkpoint?.next ? 'button secondary' : 'button primary', () => this.scene.start('MainMenu')));
    screen.append(masthead(), card);
    if (this.engine.bulletin) screen.append(newsTicker(this.engine.bulletin).bar);
    interfaceRoot().append(screen);
  }

  private recap(fields = this.engine.mission.endingRecap) {
    const recap = element('dl', 'checkpoint-recap');
    for (const { label, flag, labels, suffix = '' } of fields ?? []) {
      const value = this.engine.state.flags[flag];
      if (value === undefined) continue;
      const display = labels?.[String(value)] ?? String(value);
      const item = element('div');
      item.append(element('dt', '', label), element('dd', '', display + suffix));
      recap.append(item);
    }
    return recap;
  }
}
