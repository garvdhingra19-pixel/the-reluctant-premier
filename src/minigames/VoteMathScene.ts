import { assetURL, portraits } from '../assets.manifest';
import { button, element } from '../ui/Interface';
import { MiniGameScene, type MiniGameLaunch } from './MiniGameScene';
import {
  factions, HOUSE_SEATS, MAJORITY, CONTESTED_SEATS, REDDIAR_EVIDENCE, REDDIAR_INTEGRITY,
  restoreBallot, voteCount, voteEffects, type Ballot
} from './voteMath';

export const voteMathKey = 'VoteMath';

export class VoteMathScene extends MiniGameScene {
  constructor() { super(voteMathKey); }

  create(data: MiniGameLaunch) {
    const profile = this.engine.state;
    let answers: Ballot = restoreBallot(profile.miniGame);
    const nextUnanswered = () => factions.findIndex(faction => answers[faction.id] === undefined);
    let active = Math.max(0, nextUnanswered());
    const body = this.mount(data, 'Vote Math', `Negotiate with five Navodaya Alliance blocs. You need ${MAJORITY} of ${HOUSE_SEATS} Jan Sabha seats.`);
    const layout = element('div', 'vote-layout');
    const register = element('aside', 'mini-panel vote-register');
    const numbers = element('div', 'vote-tally');
    const tally = element('strong', 'vote-total');
    const countStatus = element('span', 'vote-count-status');
    numbers.setAttribute('role', 'status');
    numbers.setAttribute('aria-atomic', 'true');
    numbers.append(tally, countStatus);
    const track = element('div', 'vote-track');
    const fill = element('span', 'vote-fill');
    const goal = element('span', 'vote-goal');
    goal.style.left = `${MAJORITY / HOUSE_SEATS * 100}%`;
    track.setAttribute('aria-hidden', 'true');
    track.append(fill, goal);
    const blocks = element('div', 'vote-blocks');
    blocks.setAttribute('role', 'group');
    blocks.setAttribute('aria-label', 'Coalition factions');
    const entries = factions.map((faction, index) => {
      const pick = button('', 'vote-block', () => {
        active = index;
        render(true);
      });
      const status = element('small', 'vote-block-status');
      pick.append(element('strong', '', faction.id), element('span', 'vote-block-seats', `${faction.seats} seats`), status);
      blocks.append(pick);
      return { pick, status };
    });
    register.append(numbers, track, blocks, element('p', 'vote-register-note', `${CONTESTED_SEATS} seats across the five blocs`));
    const duel = element('section', 'mini-panel vote-duel');
    const conversation = element('div', 'vote-conversation');
    const actions = element('div', 'vote-actions');
    duel.append(conversation, actions);
    layout.append(register, duel);
    body.append(layout);
    const render = (focus = false) => {
      const count = voteCount(profile, answers);
      tally.textContent = `${count.seats} / ${MAJORITY}`;
      countStatus.textContent = count.seats >= MAJORITY ? 'Majority reached' : `${MAJORITY - count.seats} more needed`;
      track.classList.toggle('has-majority', count.seats >= MAJORITY);
      fill.style.width = `${count.seats / HOUSE_SEATS * 100}%`;
      for (const [index, { pick, status }] of entries.entries()) {
        const block = count.blocks[index]!;
        pick.setAttribute('aria-pressed', String(active === index));
        pick.dataset.support = !block.argument ? 'pending' : block.backs ? 'yes' : 'no';
        status.textContent = !block.argument ? 'Awaiting talks' : block.backs ? 'Backing Kabir' : 'Holding votes';
      }

      const block = count.blocks[active]!;
      const leader = element('h2', 'vote-leader', block.faction.leader);
      leader.tabIndex = -1;
      const header = element('div', 'vote-identity');
      const copy = element('div');
      copy.append(leader, element('p', 'vote-prompt', block.faction.prompt));
      const portrait = portraits.find(item => item.style === block.faction.portrait);
      if (portrait) {
        const face = element('img', 'vote-avatar');
        const texture = this.textures.get(portrait.key).getSourceImage();
        face.src = texture instanceof HTMLCanvasElement ? texture.toDataURL() : assetURL(portrait.file);
        face.alt = '';
        header.append(face);
      }
      header.append(copy);
      conversation.replaceChildren(header);
      if (block.faction.id === 'Allies-A') {
        const requirements = element('div', 'vote-requirements');
        const record = element('span', '', `Records ${count.records} / ${REDDIAR_EVIDENCE} required`);
        const integrity = element('span', '', `Projected Integrity ${count.stats.Integrity} / ${REDDIAR_INTEGRITY} required`);
        record.classList.toggle('passed', count.evidencePass);
        integrity.classList.toggle('passed', count.integrityPass);
        requirements.append(record, integrity);
        conversation.append(requirements);
      }
      if (block.argument) {
        const answer = element('blockquote', 'vote-answer', block.argument.text);
        const reply = element('p', 'vote-reply', block.reply);
        conversation.append(answer, reply);
      } else {
        const choices = element('div', 'vote-arguments');
        for (const [index, argument] of block.faction.arguments.entries()) {
          const pick = button('', 'choice vote-argument', () => {
            answers[block.faction.id] = index;
            this.save(answers);
            this.audio.cue('choice');
            render(true);
          });
          pick.append(element('span', '', argument.text));
          if ('concession' in argument) {
            pick.append(element('small', 'vote-private', 'Private concession'));
          }
          choices.append(pick);
        }
        conversation.append(choices);
      }

      actions.replaceChildren();
      if (count.complete && count.seats >= MAJORITY) {
        actions.append(button('File the count', 'button primary', () => {
          const effects = voteEffects(profile, answers);
          if (effects) this.finish(effects);
        }));
      } else if (count.complete) {
        actions.append(element('p', 'vote-shortfall', `The count is ${MAJORITY - count.seats} short. Reopen talks to try a different agreement.`));
        actions.append(button('Reopen talks', 'button primary', () => {
          answers = {};
          this.save(answers);
          active = 0;
          render(true);
        }));
      } else if (block.argument) {
        actions.append(button('Talk to next faction', 'button secondary', () => {
          active = nextUnanswered();
          render(true);
        }));
      }
      if (focus) {
        conversation.scrollTop = 0;
        leader.focus({ preventScroll: true });
      }
    };
    render();
  }
}
