import Phaser from 'phaser';
import { newsTicker } from '../ui/NewsTicker';
import { statsHUD } from '../ui/StatsHUD';
import { PresentationScene } from './PresentationScene';
import { button, element, interfaceRoot, masthead, settings, settingsButton } from '../ui/Interface';
import type { Choice, Effects, Stats, StoryNode } from '../story/types';
import { miniGames } from '../minigames/registry';

export class StoryScene extends PresentationScene {
  private node!: StoryNode;
  private speaker!: HTMLElement;
  private dialogue!: HTMLElement;
  private options!: HTMLElement;
  private prompt!: HTMLButtonElement;
  private instruction!: HTMLElement;
  private announcement!: HTMLElement;
  private timer!: HTMLElement;
  private wire!: ReturnType<typeof newsTicker>;
  private dialog!: HTMLDialogElement;
  private hud!: ReturnType<typeof statsHUD>;
  private characters: string[] = [];
  private visibleCount = 0;
  private elapsed = 0;
  private finished = false;
  private auto = false;
  private skip = false;

  constructor() { super('StoryScene'); }

  create(data?: { previousStats?: Stats }) {
    this.auto = false;
    this.skip = false;
    this.placeStage(this.engine.current.background);
    const screen = element('section', 'screen story');
    const bar = masthead();
    this.hud = statsHUD(data?.previousStats ?? this.engine.state.stats);
    this.dialog = settings(this.audio);
    const right = element('div', 'story-controls');
    const menu = button('Menu', 'quiet-button', () => this.scene.start('MainMenu'));
    right.append(menu, settingsButton(this.dialog));
    bar.append(this.hud.group, right);

    const position = element('div', 'story-position');
    position.append(element('p', 'eyebrow', `ACT ${String(this.engine.current.act).padStart(2, '0')}`),
      element('p', 'position-title', this.engine.mission.title));

    const card = element('article', 'dialogue-card');
    const controls = element('div', 'dialogue-controls');
    const auto = button('Auto', 'toggle', () => {
      this.auto = !this.auto;
      if (this.finished && !this.node.timeout) this.elapsed = 0;
      auto.setAttribute('aria-pressed', String(this.auto));
    });
    const skip = button('Skip typing', 'toggle', () => {
      this.skip = !this.skip;
      skip.setAttribute('aria-pressed', String(this.skip));
      if (this.skip && !this.finished) this.reveal();
    });
    auto.setAttribute('aria-pressed', 'false');
    skip.setAttribute('aria-pressed', 'false');
    controls.append(auto, skip);
    this.speaker = element('h1', 'speaker');
    const heading = element('div', 'dialogue-heading');
    heading.append(this.speaker, controls);
    this.dialogue = element('p', 'dialogue');
    this.dialogue.setAttribute('aria-hidden', 'true');
    this.dialogue.addEventListener('click', () => { if (!this.finished) this.reveal(); });
    this.announcement = element('p', 'screen-reader');
    this.announcement.setAttribute('aria-live', 'polite');
    this.instruction = element('p', 'choice-instruction');
    this.prompt = button('', 'prompt', () => this.interact());
    this.options = element('div', 'choices');
    this.timer = element('p', 'timer');
    card.append(heading, this.dialogue, this.announcement, this.instruction, this.options, this.timer, this.prompt);
    this.wire = newsTicker(this.engine.bulletin);
    screen.append(bar, position, card, this.wire.bar, this.dialog);
    interfaceRoot().append(screen);
    this.setNode(this.engine.current);

    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || this.dialog.open || event.target instanceof HTMLInputElement) return;
      if (this.finished && /^[1-9]$/.test(event.key)) {
        const choice = this.engine.choices[Number(event.key) - 1];
        if (choice) { event.preventDefault(); this.select(choice); }
      }
      if ((event.code === 'Space' || event.code === 'Enter') && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        this.interact();
      }
    };
    window.addEventListener('keydown', onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
  }

  override update(time: number, delta: number) {
    super.update(time, delta);
    if (!this.node || this.dialog.open || document.hidden) return;
    this.elapsed += delta;
    if (!this.finished) {
      const count = Math.floor(this.elapsed / 22);
      if (count >= this.characters.length) this.reveal();
      else if (count !== this.visibleCount) {
        this.visibleCount = count;
        this.dialogue.textContent = this.characters.slice(0, count).join('');
      }
      return;
    }
    if (this.node.timeout) {
      const timeLeft = this.node.timeout.seconds - this.elapsed / 1000;
      this.timer.textContent = `${Math.max(0, Math.ceil(timeLeft))}s to respond`;
      const fallback = this.node.choices?.[this.node.timeout.choice];
      if (timeLeft <= 0 && fallback) this.select(fallback);
    } else if (this.auto && this.node.next && this.elapsed >= Math.max(2300, this.characters.length * 24)) {
      this.setNode(this.engine.advance());
    }
  }

  private setNode(node: StoryNode) {
    this.node = node;
    if (node.checkpoint || node.ending) {
      this.scene.start(node.ending ? 'EndingScene' : 'MissionSummary');
      return;
    }
    if (node.trigger) {
      const trigger = node.trigger;
      if (!miniGames.has(trigger.game)) throw new Error(`Mini-game is unregistered: ${trigger.game}`);
      this.scene.start(trigger.game, {
        complete: (effects: Effects) => {
          const previousStats = this.engine.state.stats;
          this.engine.finishMiniGame(trigger.game, effects);
          this.game.scene.stop(trigger.game);
          this.game.scene.start('StoryScene', { previousStats });
        }
      });
      return;
    }
    this.hud.update(this.engine.state.stats);
    this.stage.background(node.background);
    this.stage.character(node.portrait, node.expression);
    this.stage.heartbeat(node.heartbeat);
    this.stage.transition(node.transition, node.shake);
    this.audio.music(node.music);
    this.stage.cameraFlashes(node.cameraFlashes);
    if (node.cue) this.audio.cue(node.cue);
    this.wire.update(this.engine.bulletin);
    this.speaker.textContent = node.speaker;
    this.characters = Array.from(node.text);
    this.dialogue.textContent = '';
    this.announcement.textContent = '';
    this.instruction.hidden = true;
    this.instruction.textContent = node.instruction ?? '';
    this.options.replaceChildren();
    this.timer.hidden = true;
    this.prompt.hidden = false;
    this.prompt.textContent = 'Reveal line';
    this.visibleCount = 0;
    this.elapsed = 0;
    this.finished = false;
    if (this.skip) this.reveal();
  }

  private reveal() {
    this.finished = true;
    this.elapsed = 0;
    this.dialogue.textContent = this.node.text;
    // Announce each complete line once, without streaming typewriter characters.
    this.announcement.textContent = this.node.text;
    this.prompt.textContent = 'Continue';
    const choices = this.engine.choices;
    if (choices.length) {
      this.instruction.hidden = !this.node.instruction;
      this.prompt.hidden = true;
      choices.forEach((choice, i) => {
        const pick = button('', 'choice', () => this.select(choice));
        const key = element('span', 'choice-key', String(i + 1));
        key.setAttribute('aria-hidden', 'true');
        pick.append(key, element('span', '', choice.text));
        this.options.append(pick);
      });
    }
    if (this.node.timeout) {
      this.timer.hidden = false;
      this.timer.textContent = `${this.node.timeout.seconds}s to respond`;
    }
  }

  private interact() {
    if (this.node.checkpoint || this.node.ending || this.node.trigger) return;
    if (!this.finished) this.reveal();
    else if (this.node.next) this.setNode(this.engine.advance());
  }

  private select(choice: Choice) {
    if (!this.finished || !this.engine.choices.includes(choice)) return;
    this.audio.cue('choice');
    this.setNode(this.engine.choose(choice));
  }
}
