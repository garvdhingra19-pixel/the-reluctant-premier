import { statNames, type Stats } from '../story/types';
import { element } from './Interface';

const labels = { Trust: 'Trust', Integrity: 'Integrity', Influence: 'Influence', PublicSupport: 'Public support' };

export function statsHUD(stats: Stats) {
  const group = element('section', 'stats');
  group.setAttribute('aria-label', 'Player stats');
  const live = element('p', 'screen-reader');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const items = statNames.map(name => {
    const box = element('div', 'stat');
    box.dataset.stat = name;
    const row = element('div', 'stat-row');
    row.setAttribute('aria-hidden', 'true');
    const number = element('span', 'stat-number', String(stats[name]));
    row.append(element('span', '', labels[name]), number);
    const track = element('div', 'stat-track');
    track.setAttribute('role', 'meter');
    track.setAttribute('aria-label', labels[name]);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(stats[name]));
    const fill = element('div', 'stat-fill');
    fill.style.width = `${stats[name]}%`;
    track.append(fill);
    box.append(row, track);
    group.append(box);
    return { box, number, fill, track, name, target: stats[name], frame: 0, popup: undefined as HTMLElement | undefined };
  });
  group.append(live);

  function update(values: Stats) {
    const changes: string[] = [];
    for (const stat of items) {
      const { box, number, fill, track, name } = stat;
      const target = values[name];
      const delta = target - stat.target;
      if (!delta) continue;
      stat.target = target;
      cancelAnimationFrame(stat.frame);
      stat.popup?.remove();
      const sign = delta > 0 ? '+' : '−';
      const amount = Math.abs(delta);
      changes.push(`${labels[name]} ${delta > 0 ? 'up' : 'down'} ${amount} to ${target}`);
      fill.style.width = `${target}%`;
      track.setAttribute('aria-valuenow', String(target));

      const pop = element('span', `stat-pop ${delta < 0 ? 'negative' : ''}`, `${sign}${amount} ${labels[name]}`);
      pop.setAttribute('aria-hidden', 'true');
      box.append(pop);
      stat.popup = pop;
      setTimeout(() => {
        pop.remove();
        if (stat.popup === pop) stat.popup = undefined;
      }, 1600);

      if (motion.matches) {
        number.textContent = String(target);
        continue;
      }
      const from = Number(number.textContent);
      const start = performance.now();
      const count = (now: number) => {
        if (!group.isConnected) return;
        const progress = Math.min(1, (now - start) / 540);
        number.textContent = String(Math.round(from + (target - from) * (1 - (1 - progress) ** 3)));
        if (progress < 1) stat.frame = requestAnimationFrame(count);
      };
      stat.frame = requestAnimationFrame(count);
    }
    if (changes.length) live.textContent = changes.join('. ');
  }

  return { group, update };
}
