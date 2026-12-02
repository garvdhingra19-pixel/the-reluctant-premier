import { assetURL, backgrounds } from '../assets.manifest';
import { button, element } from '../ui/Interface';
import { HINT_AFTER_MS, HUNT_DURATION_MS, decodeEvidence, documents, huntEffects, type EvidenceId } from './evidence';
import { MiniGameScene, type MiniGameLaunch } from './MiniGameScene';

export const evidenceHuntKey = 'EvidenceHunt';

interface SearchSpot {
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  document?: EvidenceId;
  detail?: string;
}

// Bounds are percentages of the 16:9 study image, so the clicks follow the art on any screen.
const spots: SearchSpot[] = [
  { label: 'Left bookcase', x: 9, y: 28, width: 17, height: 50, document: 'dispatch-log' },
  { label: 'Desk blotter', x: 51, y: 60, width: 23, height: 8, document: 'transfer-order' },
  { label: 'Desk drawer', x: 73, y: 73, width: 14, height: 12, document: 'whip-ledger' },
  { label: 'Paper tray', x: 70, y: 56, width: 11, height: 10, document: 'draft-brief' },
  { label: 'Frame on the right wall', x: 95, y: 16, width: 9, height: 22, document: 'private-minutes' },
  { label: 'Filing cabinet', x: 90, y: 60, width: 10, height: 38, document: 'fund-memo' },
  { label: 'Desk lamp', x: 30, y: 50, width: 10, height: 22, detail: 'The lamp is still warm.' },
  { label: 'Window', x: 78, y: 28, width: 15, height: 38, detail: 'Rain blurs the lights of Rajnagar.' },
  { label: 'Rug', x: 48, y: 94, width: 62, height: 11, detail: 'A trail of wet footprints leads toward the door.' }
];

export class EvidenceHunt extends MiniGameScene {
  private found = new Set<EvidenceId>();
  private deadline?: number;
  private hotspots: { spot: SearchSpot; control: HTMLButtonElement }[] = [];
  private clock!: HTMLElement;
  private count!: HTMLElement;
  private hint!: HTMLElement;
  private detail!: HTMLElement;
  private collection!: HTMLUListElement;
  private startSearch!: HTMLButtonElement;
  private leave!: HTMLButtonElement;
  private over = false;
  private lastSecond = -1;
  private hintTarget?: SearchSpot;

  constructor() { super(evidenceHuntKey); }

  create(data: MiniGameLaunch) {
    const saved = this.engine.state.miniGame;
    this.found = new Set(decodeEvidence(saved?.found).map(document => document.id));
    this.deadline = typeof saved?.deadline === 'number' && Number.isFinite(saved.deadline) ? saved.deadline : undefined;
    this.over = false;
    this.lastSecond = -1;
    this.hintTarget = undefined;
    const body = this.mount(data, 'Evidence Hunt', 'Search the Prime Minister’s study before the guards return.');
    const layout = element('div', 'hunt-layout');
    const room = element('div', 'hunt-room');
    const board = element('div', 'hunt-board');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', 'Searchable objects in the study');
    const asset = this.textures.get('study').getSourceImage();
    if (asset instanceof HTMLCanvasElement) {
      board.style.backgroundImage = `url("${asset.toDataURL()}")`;
      board.classList.add('hunt-board-fallback');
    } else {
      // Phaser can revoke the loader’s blob URL after creating the texture.
      const study = backgrounds.find(background => background.key === 'study')!;
      board.style.backgroundImage = `url("${assetURL(study.file)}")`;
    }

    this.hotspots = spots.map(spot => {
      const control = button('', 'hunt-spot', () => this.inspect(spot, Date.now()));
      control.style.setProperty('--x', `${spot.x}%`);
      control.style.setProperty('--y', `${spot.y}%`);
      control.style.setProperty('--spot-width', `${spot.width}%`);
      control.style.setProperty('--spot-height', `${spot.height}%`);
      control.setAttribute('aria-label', `Inspect ${spot.label.toLowerCase()}`);
      control.append(element('span', 'hunt-spot-label', spot.label));
      control.disabled = true;
      if (spot.document && this.found.has(spot.document)) control.classList.add('recovered');
      board.append(control);
      return { spot, control };
    });
    room.append(board);

    const panel = element('aside', 'mini-panel hunt-panel');
    const status = element('div', 'hunt-status');
    this.clock = element('strong', 'hunt-clock', '1:00');
    this.clock.setAttribute('role', 'timer');
    this.clock.setAttribute('aria-label', 'Time remaining');
    this.count = element('span', 'hunt-count');
    this.count.setAttribute('role', 'status');
    status.append(this.clock, this.count);
    this.hint = element('p', 'hunt-hint');
    this.hint.setAttribute('role', 'status');
    this.hint.hidden = true;
    this.detail = element('p', 'hunt-detail', 'You have 60 seconds. Click or tap objects to inspect them. Use Tab and Enter to search by keyboard.');
    this.detail.setAttribute('role', 'status');
    this.collection = element('ul', 'hunt-collection');
    this.collection.setAttribute('aria-label', 'Documents recovered');
    for (const document of decodeEvidence(saved?.found)) {
      this.collection.append(element('li', '', document.title));
    }
    this.startSearch = button('Begin search', 'button primary', () => this.begin(Date.now()));
    this.leave = button('Review evidence', 'button primary', () => this.finish(huntEffects([...this.found])));
    this.leave.hidden = true;
    const notes = element('div', 'hunt-notes');
    notes.append(this.detail, this.hint, this.collection);
    const actions = element('div', 'hunt-actions');
    actions.append(this.startSearch, this.leave);
    panel.append(status, notes, actions);
    layout.append(room, panel);
    body.append(layout);
    this.updateCount();
    if (this.deadline !== undefined) {
      this.activate();
      this.tick(Date.now());
    }
  }

  override update(time: number, delta: number) {
    super.update(time, delta);
    if (this.deadline !== undefined && !this.over) this.tick(Date.now());
  }

  private begin(now: number) {
    if (this.deadline !== undefined) return;
    this.deadline = now + HUNT_DURATION_MS;
    this.persistHunt();
    this.activate();
    this.hotspots.find(({ control }) => !control.disabled)?.control.focus({ preventScroll: true });
  }

  private activate() {
    this.startSearch.hidden = true;
    this.detail.textContent = 'Find six hidden documents. You can inspect any object in the room.';
    for (const { spot, control } of this.hotspots) {
      control.disabled = !!spot.document && this.found.has(spot.document);
    }
  }

  private inspect(spot: SearchSpot, now: number) {
    if (this.deadline === undefined || this.over) return;
    this.tick(now);
    if (this.over) return;
    const document = documents.find(item => item.id === spot.document);
    if (!document) {
      this.detail.textContent = spot.detail ?? 'Nothing of interest.';
      return;
    }
    if (this.found.has(document.id)) return;
    this.found.add(document.id);
    this.persistHunt();
    this.audio.cue('choice');
    this.collection.append(element('li', '', document.title));
    this.detail.textContent = `Recovered: ${document.title}. ${document.detail}`;
    const foundControl = this.hotspots.find(item => item.spot === spot)?.control;
    foundControl?.classList.add('recovered');
    // Keep keyboard focus where it is so the next Tab continues through the room.
    if (foundControl) {
      foundControl.setAttribute('aria-disabled', 'true');
      foundControl.tabIndex = -1;
    }
    this.updateCount();
    this.tick(now);
  }

  private updateCount() {
    this.count.textContent = `${this.found.size} / ${documents.length} documents`;
  }

  private tick(now: number) {
    const remaining = Math.max(0, (this.deadline ?? now) - now);
    const seconds = Math.min(60, Math.ceil(remaining / 1000));
    if (seconds !== this.lastSecond) {
      this.lastSecond = seconds;
      this.clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      this.clock.classList.toggle('urgent', seconds <= 10);
    }
    if (this.found.size === documents.length || remaining === 0) {
      this.over = true;
      for (const { control } of this.hotspots) control.disabled = true;
      this.hint.hidden = true;
      this.detail.textContent = this.found.size === documents.length
        ? 'You recovered all six documents. Footsteps are approaching the study.'
        : 'Time is up. The night guard is at the door.';
      this.leave.hidden = false;
      this.leave.focus({ preventScroll: true });
      return;
    }
    if (remaining <= HUNT_DURATION_MS - HINT_AFTER_MS) {
      const target = this.hotspots.find(({ spot }) => spot.document && !this.found.has(spot.document));
      if (target && target.spot !== this.hintTarget) {
        for (const { control } of this.hotspots) control.classList.remove('hinted');
        target.control.classList.add('hinted');
        this.hintTarget = target.spot;
        this.hint.hidden = false;
        this.hint.textContent = `Hint: inspect the ${target.spot.label.toLowerCase()}.`;
      }
    }
  }

  private persistHunt() {
    if (this.deadline === undefined) return;
    this.save({ deadline: this.deadline, found: [...this.found].join(',') });
  }
}
