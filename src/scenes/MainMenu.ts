import { PresentationScene } from './PresentationScene';
import { button, element, interfaceRoot, masthead, settings, settingsButton, ticker } from '../ui/Interface';

export class MainMenu extends PresentationScene {
  constructor() { super('MainMenu'); }

  create() {
    this.placeStage('rajnagar');
    this.audio.music('menu');
    const root = interfaceRoot();
    const screen = element('section', 'screen menu');
    const bar = masthead();
    const dialog = settings(this.audio);
    bar.append(settingsButton(dialog));

    const main = element('div', 'menu-main');
    main.append(element('p', 'eyebrow menu-kicker', 'A POLITICAL NARRATIVE GAME'));
    const title = element('h1', 'game-title');
    title.append(element('span', 'title-the', 'The'), element('span', '', 'Reluctant'), element('em', '', 'Premier'));
    main.append(title, element('p', 'menu-description', 'The Prime Minister is dying. His final request will draw an economist into the fight to lead Veradesh.'));

    const actions = element('div', 'menu-actions');
    const catalog = element('select', 'mission-select');
    catalog.setAttribute('aria-label', 'Select mission');
    for (const mission of this.engine.catalog) {
      const option = element('option', '', mission.title);
      option.value = mission.id;
      catalog.append(option);
    }
    if (this.engine.hasSave) {
      catalog.value = this.engine.state.missionId;
      actions.append(button('Continue', 'button primary', () => this.scene.start('StoryScene')));
    }
    actions.append(button('New game', this.engine.hasSave ? 'button secondary' : 'button primary', () => {
      if (this.engine.hasSave && !window.confirm('Start a new game and replace your saved progress?')) return;
      this.engine.start(catalog.value);
      this.scene.start('StoryScene');
    }));
    if (this.engine.catalog.length > 1) main.append(catalog);
    main.append(actions);

    const mission = this.engine.catalog.find(item => item.id === catalog.value);
    const plate = element('aside', 'mission-plate');
    const ornament = element('span', 'plate-ornament', '◆');
    ornament.setAttribute('aria-hidden', 'true');
    plate.append(ornament, element('p', 'eyebrow', 'MISSION 01'), element('h2', '', mission?.title ?? 'The Last Wish'),
      element('p', 'plate-location', 'Rajnagar, Republic of Veradesh'));
    const wire = ticker('');
    const headline = wire.querySelector('.ticker-headline')!;
    const plateMission = plate.querySelector('.eyebrow')!;
    const plateName = plate.querySelector('h2')!;
    const setPlate = () => {
      const index = catalog.selectedIndex;
      plateMission.textContent = `MISSION ${String(index + 1).padStart(2, '0')}`;
      const active = this.engine.catalog[index];
      plateName.textContent = active?.title ?? '';
      headline.textContent = active?.nodes.find(node => node.id === active.start)?.ticker ?? '';
    };
    catalog.addEventListener('change', setPlate);
    setPlate();

    screen.append(bar, main, plate, wire, dialog);
    root.append(screen);
  }
}
