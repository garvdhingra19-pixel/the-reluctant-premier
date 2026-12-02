import { statNames, type Stats } from '../story/types';
import type { AudioManager } from '../systems/AudioManager';

export const labelFor = { Trust: 'Trust', Integrity: 'Integrity', Influence: 'Influence', PublicSupport: 'Public support' };

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const item = document.createElement(tag);
  item.className = className;
  item.textContent = text;
  return item;
}

export function button(text: string, className: string, action: () => void) {
  const item = element('button', className, text);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

export function interfaceRoot() {
  const root = document.querySelector<HTMLElement>('#interface')!;
  root.replaceChildren();
  return root;
}

export function ticker(text: string) {
  const bar = element('div', 'ticker');
  bar.append(element('span', 'ticker-source', 'RAJNAGAR WIRE'), element('span', 'ticker-headline', text));
  bar.lastElementChild?.setAttribute('role', 'status');
  return bar;
}

export function masthead() {
  const bar = element('header', 'masthead');
  const brand = element('div', 'brand');
  brand.append(element('span', 'seal', '◆'), element('span', 'brand-name', 'VERADESH'));
  bar.append(brand);
  return bar;
}

export function statsHUD(stats: Stats) {
  const group = element('section', 'stats');
  group.setAttribute('aria-label', 'Player stats');
  const items = statNames.map(name => {
    const box = element('div', 'stat');
    const row = element('div', 'stat-row');
    const number = element('span', 'stat-number');
    row.append(element('span', '', labelFor[name]), number);
    const track = element('div', 'stat-track');
    const fill = element('div', 'stat-fill');
    track.append(fill);
    box.append(row, track);
    group.append(box);
    return { box, number, fill, name };
  });
  const update = (values: Stats, previous?: Stats) => {
    for (const { box, number, fill, name } of items) {
      const value = values[name];
      fill.style.width = `${value}%`;
      number.textContent = String(value);
      const delta = previous ? value - previous[name] : 0;
      if (delta) {
        const pop = element('span', `stat-pop ${delta < 0 ? 'negative' : ''}`, `${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${labelFor[name]}`);
        pop.setAttribute('aria-hidden', 'true');
        box.append(pop);
        setTimeout(() => pop.remove(), 1100);
      }
    }
  };
  update(stats);
  return { group, update };
}

export function settings(audio: AudioManager) {
  const dialog = element('dialog', 'settings');
  const title = element('h2', '', 'Audio settings');
  title.id = 'audio-settings-title';
  dialog.setAttribute('aria-labelledby', title.id);
  dialog.append(title);
  for (const [key, name] of [['musicVolume', 'Music'], ['cueVolume', 'Sound effects']] as const) {
    const label = element('label', 'volume', name);
    const control = element('input');
    control.type = 'range';
    control.min = '0';
    control.max = '100';
    control.value = String(Math.round(audio[key] * 100));
    const readout = element('output', '', `${control.value}%`);
    control.addEventListener('input', () => {
      audio.setVolume(key, Number(control.value) / 100);
      readout.value = `${control.value}%`;
    });
    label.append(control, readout);
    dialog.append(label);
  }
  dialog.append(button('Done', 'button primary', () => dialog.close()));
  return dialog;
}

export function settingsButton(dialog: HTMLDialogElement) {
  const open = button('⚙', 'icon-button', () => dialog.showModal());
  open.setAttribute('aria-label', 'Audio settings');
  open.title = 'Audio settings';
  return open;
}
