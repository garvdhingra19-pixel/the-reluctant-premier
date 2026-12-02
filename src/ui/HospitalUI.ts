import { Vector3 } from 'three';
import { button, element, masthead } from './Interface';
import { statsHUD } from './StatsHUD';
import { newsTicker } from './NewsTicker';
import { Dialogue3D } from './Dialogue3D';
import type { Bulletin, Stats } from '../story/types';
import type { Quality } from '../engine/Renderer';
import { hospitalMap } from '../world/Hospital';

export const legacyPage = `${import.meta.env.BASE_URL}legacy.html`;
type Action = () => void;

function legacyLink(text = '2D edition') {
  const link = element('a', 'hospital-link', text);
  link.href = legacyPage;
  return link;
}

export class HospitalUI {
  readonly dialogue = new Dialogue3D();
  readonly mobile = element('div', 'hospital-touch');
  readonly prompt: HTMLButtonElement;
  private readonly hudRoot = element('section', 'hospital-hud');
  private readonly menuRoot = element('section', 'hospital-menu');
  private readonly sheet = element('section', 'hospital-sheet');
  private readonly objective = element('strong', 'hospital-objective');
  private readonly distance = element('span', 'hospital-distance');
  private readonly compass = element('div', 'hospital-compass');
  private readonly map = element('canvas', 'hospital-map');
  private readonly wire = newsTicker();
  private readonly hud;
  private lastMap = -1;

  constructor(private readonly root: HTMLElement, initial: Stats, interact: Action,
    openObjectives: Action, menu: Action, quality: Quality, changeQuality: (value: Quality) => void,
    muted: boolean, changeMute: (value: boolean) => void) {
    this.hud = statsHUD(initial);
    const bar = masthead();
    const controls = element('div', 'hospital-tools');
    controls.append(button('Objectives', 'quiet-button', openObjectives), button('Menu', 'quiet-button', menu));
    bar.append(this.hud.group, controls);
    const objectiveCard = element('div', 'hospital-task');
    objectiveCard.append(element('span', 'eyebrow', 'CURRENT OBJECTIVE'), this.objective, this.distance);
    this.compass.setAttribute('aria-hidden', 'true');
    this.map.width = 144;
    this.map.height = 142;
    this.map.setAttribute('aria-label', 'Hospital floor plan and objective position');
    this.map.setAttribute('role', 'img');
    this.prompt = button('', 'hospital-prompt', interact);
    this.prompt.hidden = true;
    this.hudRoot.append(bar, objectiveCard, this.compass, this.map, this.prompt, this.mobile, this.wire.bar);

    const settings = element('div', 'hospital-settings');
    const qualityLabel = element('label', '', 'Graphics');
    const select = element('select');
    for (const option of ['low', 'medium', 'high'] as const) {
      const line = element('option', '', option[0]!.toUpperCase() + option.slice(1));
      line.value = option;
      select.append(line);
    }
    select.value = quality;
    select.addEventListener('change', () => changeQuality(select.value as Quality));
    qualityLabel.append(select);
    const audio = button(muted ? 'Sound off' : 'Sound on', 'quiet-button', () => {
      muted = !muted;
      audio.textContent = muted ? 'Sound off' : 'Sound on';
      audio.setAttribute('aria-pressed', String(!muted));
      changeMute(muted);
    });
    audio.setAttribute('aria-pressed', String(!muted));
    settings.append(qualityLabel, audio);
    this.menuRoot.append(settings);
    root.replaceChildren(this.menuRoot, this.hudRoot, this.dialogue.panel, this.sheet);
  }

  menu(start: Action, resume: Action | undefined, laterSave: boolean) {
    this.root.dataset.view = 'menu';
    this.menuRoot.querySelectorAll('.hospital-intro, .hospital-menubar').forEach(item => item.remove());
    const bar = masthead();
    bar.classList.add('hospital-menubar');
    bar.append(legacyLink());
    const intro = element('div', 'hospital-intro');
    const title = element('h1', 'hospital-title');
    title.append(element('span', '', 'The Reluctant'), element('em', '', 'Premier'));
    intro.append(element('p', 'eyebrow', 'REPUBLIC OF VERADESH'), title,
      element('p', 'hospital-intro-copy', 'A late summons to Rajnagar General. The Prime Minister has asked to see you alone.'));
    const actions = element('div', 'hospital-menu-actions');
    if (resume) actions.append(button('Continue', 'button primary', resume));
    if (laterSave) actions.append(legacyLink('Continue in 2D'));
    actions.append(button('New game', resume ? 'button secondary' : 'button primary', start));
    intro.append(actions);
    this.menuRoot.prepend(bar, intro);
  }

  view(name: 'play' | 'dialogue' | 'objectives' | 'complete') {
    this.root.dataset.view = name;
    if (name !== 'dialogue') this.dialogue.hide();
    if (name !== 'play') this.prompt.hidden = true;
  }

  stats(stats: Stats, bulletin?: Bulletin) {
    this.hud.update(stats);
    this.wire.update(bulletin);
  }

  updateObjective(text: string, meters: number, angle: number) {
    if (this.objective.textContent !== text) this.objective.textContent = text;
    const range = `${Math.max(0, Math.round(meters))} m`;
    if (this.distance.textContent !== range) this.distance.textContent = range;
    this.compass.textContent = `‹    ◇    ›`;
    this.compass.style.setProperty('--bearing', `${Math.sin(angle) * 42}px`);
  }

  showPrompt(text?: string, x = 0, y = 0) {
    this.prompt.hidden = !text;
    if (!text) return;
    this.prompt.style.left = `${x}px`;
    this.prompt.style.top = `${y}px`;
    if (this.prompt.getAttribute('aria-label') !== text) {
      this.prompt.setAttribute('aria-label', text);
      this.prompt.replaceChildren(element('kbd', '', 'E'), element('span', '', text));
    }
  }

  drawMap(time: number, player: Vector3, marker: Vector3, facing: number, open: boolean) {
    if (time - this.lastMap < .062) return;
    this.lastMap = time;
    const ctx = this.map.getContext('2d')!;
    const point = (x: number, z: number) => [
      21 + (x - hospitalMap.left) / (hospitalMap.right - hospitalMap.left) * 102,
      12 + (z - hospitalMap.far) / (hospitalMap.near - hospitalMap.far) * 118
    ] as const;
    ctx.fillStyle = '#0b201beb';
    ctx.fillRect(0, 0, 144, 142);
    ctx.strokeStyle = '#a38756';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(21, 12, 102, 118);
    const wall = point(0, hospitalMap.wall)[1];
    ctx.beginPath();
    ctx.moveTo(21, wall); ctx.lineTo(open ? point(hospitalMap.doorLeft, 2)[0] : 123, wall);
    if (open) { ctx.moveTo(point(hospitalMap.doorRight, 2)[0], wall); ctx.lineTo(123, wall); }
    ctx.stroke();
    const [mx, my] = point(marker.x, marker.z);
    ctx.strokeStyle = '#f3c681';
    ctx.strokeRect(mx - 3, my - 3, 6, 6);
    const [px, py] = point(player.x, player.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(facing + Math.PI);
    ctx.fillStyle = '#d7efcc';
    ctx.beginPath();
    ctx.moveTo(0,-5); ctx.lineTo(3.6,4); ctx.lineTo(-3.6,4); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  objectives(text: string, stats: Stats, close: Action) {
    this.sheet.replaceChildren();
    const card = element('article', 'hospital-sheet-card');
    const title = element('h2', '', 'Objectives');
    title.tabIndex = -1;
    card.append(title, element('p', 'hospital-sheet-copy', text), statsHUD(stats).group,
      element('p', 'hospital-sheet-copy', 'WASD move · Shift run · Drag to orbit · Space jump · E interact'),
      button('Return', 'button primary', close));
    this.sheet.append(card);
    this.view('objectives');
    title.focus({ preventScroll: true });
  }

  complete(titleText: string, text: string, stats: Stats, menu: Action) {
    this.sheet.replaceChildren();
    const card = element('article', 'hospital-sheet-card');
    const title = element('h2', '', titleText);
    title.tabIndex = -1;
    const actions = element('div', 'hospital-menu-actions');
    actions.append(legacyLink('Continue in 2D'), button('Main menu', 'button primary', menu));
    card.append(element('p', 'eyebrow', 'HOSPITAL CHECKPOINT'), title,
      element('p', 'hospital-sheet-copy', text), statsHUD(stats).group, actions);
    this.sheet.append(card);
    this.view('complete');
    title.focus({ preventScroll: true });
  }
}
