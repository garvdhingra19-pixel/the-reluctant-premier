import { statNames, type Stat } from '../story/types';
import { button, element } from '../ui/Interface';
import { decodeEvidence, leakOutcome, type EvidenceId } from './evidence';
import { MiniGameScene, type MiniGameLaunch } from './MiniGameScene';

export const leakSceneKey = 'TheLeak';
const statLabels: Record<Stat, string> = {
  Trust: 'Trust', Integrity: 'Integrity', Influence: 'Influence', PublicSupport: 'Public support'
};

export class LeakScene extends MiniGameScene {
  constructor() { super(leakSceneKey); }

  create(data: MiniGameLaunch) {
    const stats = this.engine.state.stats;
    const found = decodeEvidence(this.engine.state.flags.evidenceIds);
    const restored = new Set(decodeEvidence(this.engine.state.miniGame?.selected).map(document => document.id));
    const selected = new Set(found.filter(document => restored.has(document.id)).map(document => document.id));
    const body = this.mount(data, 'The Leak', 'Choose what to send to Meera Joshi. She’ll publish only what she can verify.');
    const layout = element('div', 'leak-layout');
    const filePanel = element('section', 'mini-panel leak-files');
    const fileHeader = element('div', 'leak-file-header');
    const shortcuts = element('div', 'leak-shortcuts');
    fileHeader.append(element('h2', 'mini-section-title', 'Recovered documents'), shortcuts);

    const list = element('div', 'leak-list');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', 'Documents to send');
    const controls = new Map<EvidenceId, HTMLInputElement>();
    for (const document of found) {
      const row = element('label', 'leak-file');
      const control = element('input');
      control.type = 'checkbox';
      control.checked = selected.has(document.id);
      control.addEventListener('change', () => {
        if (control.checked) selected.add(document.id);
        else selected.delete(document.id);
        saveSelection();
      });
      const copy = element('span', 'leak-file-copy');
      copy.append(element('strong', '', document.title),
        element('span', 'leak-file-detail', document.detail),
        element('span', 'leak-file-target', document.target));
      controls.set(document.id, control);
      row.append(control, copy);
      list.append(row);
    }
    if (!found.length) list.append(element('p', 'leak-empty', 'You recovered no documents. Meera can investigate the tip, but she has no evidence to publish.'));
    filePanel.append(fileHeader, list);

    const briefing = element('aside', 'mini-panel leak-briefing');
    const preview = element('div', 'leak-preview');
    preview.setAttribute('role', 'status');
    const label = element('h2', 'mini-section-title');
    const assessment = element('p', 'leak-assessment');
    const effects = element('ul', 'leak-effects');
    const actions = element('div', 'leak-actions');
    const send = button('Send to Meera', 'button primary', () => {
      if (selected.size) this.finish(leakOutcome(found, selected).effects);
    });
    const hold = button('Continue without sending', 'button secondary', () => this.finish(leakOutcome(found, new Set()).effects));
    preview.append(label, assessment, effects);
    actions.append(send, hold);
    briefing.append(preview, actions);
    layout.append(filePanel, briefing);
    body.append(layout);

    const select = (ids: readonly EvidenceId[]) => {
      selected.clear();
      for (const id of ids) selected.add(id);
      for (const [id, control] of controls) control.checked = selected.has(id);
      saveSelection();
    };
    const vikram = found.filter(document => document.target === 'Vikram');
    const focused = button('Vikram only', 'quiet-button', () => select(vikram.map(document => document.id)));
    const full = button('Select all', 'quiet-button', () => select(found.map(document => document.id)));
    focused.disabled = !vikram.length;
    full.disabled = !found.length;
    shortcuts.append(focused, full);
    renderPreview();

    const saveDraft = () => this.save({ selected: [...selected].join(',') });
    function saveSelection() {
      // The selected packet is a draft until the player sends or withholds it.
      saveDraft();
      renderPreview();
    }
    function renderPreview() {
      const outcome = leakOutcome(found, selected);
      label.textContent = outcome.label;
      assessment.textContent = outcome.assessment;
      effects.replaceChildren();
      for (const stat of statNames) {
        const expected = stats[stat] + (outcome.effects.stats?.[stat] ?? 0);
        const delta = Math.max(0, Math.min(100, expected)) - stats[stat];
        if (!delta) continue;
        effects.append(element('li', delta < 0 ? 'negative' : '', `${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${statLabels[stat]}`));
      }
      send.disabled = !selected.size;
      send.textContent = selected.size ? `Send ${selected.size} to Meera` : 'Send to Meera';
    }
  }
}
