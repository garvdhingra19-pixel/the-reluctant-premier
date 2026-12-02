import type { AudioManager } from '../systems/AudioManager';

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

export function masthead() {
  const bar = element('header', 'masthead');
  const brand = element('div', 'brand');
  brand.append(element('span', 'seal', '◆'), element('span', 'brand-name', 'VERADESH'));
  bar.append(brand);
  return bar;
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
