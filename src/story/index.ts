import type { Mission } from './types';

// Adding a JSON file here includes the mission automatically on the next build.
const files = import.meta.glob<Mission>('./*.json', { eager: true, import: 'default' });
export const missions = Object.values(files).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
