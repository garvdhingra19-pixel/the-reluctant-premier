import { button, element } from './Interface';
import type { Choice, StoryNode } from '../story/types';

export class Dialogue3D {
  readonly panel = element('section', 'hospital-dialogue');
  private readonly speaker = element('h2', 'hospital-speaker');
  private readonly body = element('p', 'hospital-line');
  private readonly options = element('div', 'hospital-options');
  private readonly timer = element('p', 'hospital-timer');
  private readonly next = button('Continue', 'button primary', () => this.advance());
  private readonly announce = element('p', 'screen-reader');
  private elapsed = 0;
  private revealed = false;
  private characters: string[] = [];
  private proceed?: () => void;
  private choose?: (choice: Choice) => void;
  private choices: Choice[] = [];
  private node?: StoryNode;

  constructor() {
    this.announce.setAttribute('role', 'status');
    this.body.setAttribute('aria-hidden', 'true');
    this.body.addEventListener('click', () => { if (!this.revealed) this.reveal(); });
    this.speaker.tabIndex = -1;
    this.panel.append(this.speaker, this.body, this.options, this.timer, this.next, this.announce);
    this.panel.hidden = true;
  }

  show(node: StoryNode, choices: Choice[], proceed: () => void, choose: (choice: Choice) => void) {
    this.node = node;
    this.choices = choices;
    this.proceed = proceed;
    this.choose = choose;
    this.paint(node.speaker, node.text);
  }

  inspect(speaker: string, text: string, close: () => void) {
    this.node = undefined;
    this.choices = [];
    this.proceed = close;
    this.choose = undefined;
    this.paint(speaker, text);
    this.reveal();
    this.next.textContent = 'Close';
  }

  hide() {
    this.panel.hidden = true;
    this.proceed = this.choose = undefined;
  }

  key(event: KeyboardEvent) {
    if (this.panel.hidden || event.repeat) return;
    if (this.revealed && /^[1-9]$/.test(event.key)) {
      const choice = this.choices[Number(event.key) - 1];
      if (choice) { event.preventDefault(); this.choose?.(choice); }
    }
    if ((event.code === 'Space' || event.code === 'Enter') && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      this.advance();
    }
  }

  update(dt: number) {
    if (this.panel.hidden || document.hidden) return;
    this.elapsed += dt;
    if (!this.revealed) {
      const count = Math.floor(this.elapsed * 47);
      if (count >= this.characters.length) this.reveal();
      else this.body.textContent = this.characters.slice(0, count).join('');
    } else if (this.node?.timeout) {
      const remaining = this.node.timeout.seconds - this.elapsed;
      this.timer.textContent = `${Math.max(0, Math.ceil(remaining))}s to respond`;
      const fallback = this.node.choices?.[this.node.timeout.choice];
      if (remaining <= 0 && fallback) this.choose?.(fallback);
    }
  }

  private paint(speaker: string, text: string) {
    this.panel.hidden = false;
    this.characters = Array.from(text);
    this.elapsed = 0;
    this.revealed = false;
    this.speaker.textContent = speaker;
    this.body.textContent = '';
    this.announce.textContent = '';
    this.options.replaceChildren();
    this.timer.hidden = true;
    this.next.hidden = false;
    this.next.textContent = 'Reveal line';
    this.speaker.focus({ preventScroll: true });
  }

  private advance() {
    if (!this.revealed) this.reveal();
    else if (!this.choices.length) this.proceed?.();
  }

  private reveal() {
    this.revealed = true;
    this.elapsed = 0;
    const text = this.characters.join('');
    this.body.textContent = text;
    this.announce.textContent = text;
    this.next.textContent = 'Continue';
    if (this.choices.length) {
      this.next.hidden = true;
      this.choices.forEach((choice, index) => {
        const control = button('', 'choice', () => this.choose?.(choice));
        const number = element('span', 'choice-key', String(index + 1));
        number.setAttribute('aria-hidden', 'true');
        control.append(number, element('span', '', choice.text));
        this.options.append(control);
      });
      this.options.querySelector('button')?.focus({ preventScroll: true });
    }
    if (this.node?.timeout) {
      this.timer.hidden = false;
      this.timer.textContent = `${this.node.timeout.seconds}s to respond`;
    }
  }
}
