import type { Bulletin } from '../story/types';
import { element } from './Interface';

export function newsTicker(initial?: Bulletin) {
  const bar = element('aside', 'ticker');
  bar.setAttribute('aria-label', 'Rajnagar Wire');
  const source = element('span', 'ticker-source');
  const status = element('span', 'ticker-edition');
  const copy = element('div', 'ticker-copy');
  copy.setAttribute('role', 'status');
  copy.setAttribute('aria-atomic', 'true');
  source.append(element('span', 'ticker-brand', 'RAJNAGAR WIRE'), status);
  bar.append(source, copy);

  let headline: string | undefined;
  let breaking = false;
  function update(bulletin?: Bulletin) {
    const text = typeof bulletin === 'string' ? bulletin : bulletin?.text;
    const urgent = typeof bulletin === 'object' && bulletin.breaking === true;
    if (text === headline && urgent === breaking) return;
    headline = text;
    breaking = urgent;
    bar.hidden = !text;
    bar.classList.toggle('ticker-breaking', breaking);
    status.textContent = breaking ? 'Breaking news' : 'Latest bulletin';
    copy.replaceChildren();
    if (text) copy.append(element('span', 'ticker-headline', text));
  }
  bar.hidden = true;
  update(initial);
  return { bar, update };
}
