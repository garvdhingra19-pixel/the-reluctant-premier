import { statNames, type Effects, type MiniGameProgress, type RunState, type Stats } from '../story/types';

export const HOUSE_SEATS = 543;
export const MAJORITY = Math.floor(HOUSE_SEATS / 2) + 1;
export const REDDIAR_INTEGRITY = 60;
export const REDDIAR_EVIDENCE = 4;

interface Argument {
  text: string;
  reply: string;
  supports?: true;
  concession?: true;
  requirement?: 'north' | 'madhavi' | 'public';
  stats?: Partial<Stats>;
}

interface Faction {
  id: string;
  leader: string;
  portrait: string;
  seats: number;
  prompt: string;
  arguments: readonly Argument[];
}

export const factions = [
  {
    id: 'NJP-North', leader: 'Bhairav Chauhan', portrait: 'bhairav', seats: 120,
    prompt: 'My members need to walk in together tomorrow. What makes you a candidate they can all stand behind?',
    arguments: [
      { text: 'Call a public caucus vote and have every faction sign the same agreement.', reply: 'A single agreement gives me something I can take back to the caucus. You have the North.', supports: true, stats: { Trust: 4, Integrity: 3 } },
      { text: 'Give his party office private control of committee appointments.', reply: 'Then the North can live with your name. I’ll hold you to the appointments.', supports: true, concession: true, requirement: 'north', stats: { Influence: 10, Integrity: -5 } },
      { text: 'Threaten to call an early election if the party splits.', reply: 'An election threat only tells my members you’re prepared to lose their seats.' }
    ]
  },
  {
    id: 'NJP-South', leader: 'Madhavi Rao', portrait: 'madhavi', seats: 80,
    prompt: 'The South has spent years making budgets add up whilst other people take credit. I want something I can defend to my members.',
    arguments: [
      { text: 'Ask her to support you as a personal favor to Devrani.', reply: 'His memory can’t finance our promises. I need a plan I can defend.' },
      { text: 'Publish a funded budget with an independent review and a vote on every change.', reply: 'My members can put their names to numbers they can check. The South will back you.', supports: true, stats: { Integrity: 4, Trust: 3 } },
      { text: 'Honor your private understanding and give her office control of the budget calendar.', reply: 'Then I have your word and my members have a reason to stay. The South is with you.', supports: true, concession: true, requirement: 'madhavi', stats: { Influence: 11, Integrity: -5 } }
    ]
  },
  {
    id: 'Allies-A', leader: 'Sudhakar Reddiar', portrait: 'sudhakar', seats: 38,
    prompt: 'People keep promising me posts. Bring me the records from Devrani’s study and tell me what you’ll put in public.',
    arguments: [
      { text: 'Offer his bloc a ministry in exchange for all 38 votes.', reply: 'You’re asking me to price a vote. I came here for an answer about the records.' },
      { text: 'Ask him to wait until after the vote to see what you found.', reply: 'If the papers can wait until after the vote, so can my answer.' },
      { text: 'Put the recovered records before an independent inquiry and publish its findings.', reply: 'You brought enough records to show what happened, and I believe you’ll let others examine them. All 38 will stand with you.', supports: true }
    ]
  },
  {
    id: 'Allies-B', leader: 'Tarin Kale', portrait: 'tarin', seats: 45,
    prompt: 'My districts have plans for a freight link and no start date. I want to know what you’ll actually deliver.',
    arguments: [
      { text: 'Promise that national growth will reach every district eventually.', reply: 'Eventually is already in the last agreement. I’m still waiting for a start date.' },
      { text: 'Put a funded freight timetable in the coalition agreement.', reply: 'A timetable I can show my districts is worth taking to the floor. You have our bloc.', supports: true, stats: { Influence: 6 } },
      { text: 'Guarantee him the procurement chair in a private side letter.', reply: 'With the chair in writing, I can deliver all 45.', supports: true, concession: true, stats: { Influence: 10, Integrity: -5 } }
    ]
  },
  {
    id: 'Allies-C', leader: 'Leela Nairav', portrait: 'leela', seats: 30,
    prompt: 'The flood money was announced twice. The villages still haven’t seen it. What will be different this time?',
    arguments: [
      { text: 'Ring-fence relief, and let each district track payments in a public ledger.', reply: 'If the villages can see where the money is, I can defend the deal. You have our 30.', supports: true, stats: { Integrity: 3, Influence: 6 } },
      { text: 'Use public momentum to promise her first access to emergency funds outside the published schedule.', reply: 'My people need that money now. I’ll bring all 30 with me.', supports: true, concession: true, requirement: 'public', stats: { Influence: 9, Integrity: -5 } },
      { text: 'Ask her to rally behind a speech about alliance unity.', reply: 'A speech won’t repair a culvert. I can’t ask my members to vote on that.' }
    ]
  }
] as const satisfies readonly Faction[];

type FactionId = typeof factions[number]['id'];
export type Ballot = Partial<Record<FactionId, number>>;
type Profile = Pick<RunState, 'stats' | 'loyalty' | 'flags'>;

export const CONTESTED_SEATS = factions.reduce((sum, faction) => sum + faction.seats, 0);

export function restoreBallot(progress?: MiniGameProgress): Ballot {
  const answers: Ballot = {};
  for (const { id, arguments: choices } of factions) {
    const index = progress?.[id];
    if (typeof index === 'number' && Number.isInteger(index) && choices[index]) answers[id] = index;
  }
  return answers;
}

function rejection(argument: Argument, profile: Profile) {
  if (argument.requirement === 'north' && (profile.loyalty['NJP-North'] ?? 0) < 35 && profile.stats.Influence < 44) {
    return 'You haven’t the votes inside the North to keep that promise. Give me a proposition my caucus can sign.';
  }
  if (argument.requirement === 'madhavi' && !['accept', 'playAlong'].includes(String(profile.flags.madhaviDeal))) {
    return 'There is no private understanding between us. Give me a proposal my members can put on the record.';
  }
  if (argument.requirement === 'public' && profile.stats.PublicSupport < 25) {
    return 'You haven’t the public support to get an exception through. The villages need an agreement the whole house can see.';
  }
}

export function voteCount(profile: Profile, answers: Ballot) {
  const stats = { ...profile.stats };
  const deltas: Partial<Stats> = {};
  const blocks = factions.map(faction => {
    const index = answers[faction.id];
    const argument: Argument | undefined = index === undefined ? undefined : faction.arguments[index];
    const objection = argument && rejection(argument, profile);
    const backs = !!argument?.supports && !objection;
    if (backs) {
      for (const stat of statNames) deltas[stat] = (deltas[stat] ?? 0) + (argument.stats?.[stat] ?? 0);
    }
    return { faction, argument, backs, reply: objection ?? argument?.reply };
  });
  for (const stat of statNames) stats[stat] = Math.max(0, Math.min(100, stats[stat] + (deltas[stat] ?? 0)));

  const records = typeof profile.flags.evidenceCount === 'number' ? profile.flags.evidenceCount : 0;
  const reddiar = blocks.find(block => block.faction.id === 'Allies-A')!;
  const evidencePass = records >= REDDIAR_EVIDENCE;
  const integrityPass = stats.Integrity >= REDDIAR_INTEGRITY;
  if (reddiar.backs && (!evidencePass || !integrityPass)) {
    reddiar.backs = false;
    reddiar.reply = 'I need at least four recovered records and enough confidence that you’ll let the inquiry run. My bloc is holding its votes.';
  }
  const backers = blocks.filter(block => block.backs);
  const seats = backers.reduce((sum, block) => sum + block.faction.seats, 0);
  return {
    blocks, backers, seats, stats, deltas, records, evidencePass, integrityPass,
    complete: blocks.every(block => block.argument),
    concessions: backers.filter(block => block.argument?.concession).length
  };
}

export function voteEffects(profile: Profile, answers: Ballot): Effects | undefined {
  const count = voteCount(profile, answers);
  if (!count.complete || count.seats < MAJORITY) return;
  const compromises = count.concessions + Number(['accept', 'playAlong'].includes(String(profile.flags.madhaviDeal)));
  const { Integrity, Influence } = count.stats;
  const ending = Integrity >= 75 && Integrity >= Influence && compromises <= 1 ? 'idealist'
    : Influence >= 65 && (Influence > Integrity + 8 || compromises >= 3) ? 'pragmatist'
    : 'strongman';
  return {
    stats: count.deltas,
    loyalty: Object.fromEntries(count.blocks.map(block => [block.faction.id, block.backs ? 12 : -5])),
    flags: {
      floorSeats: count.seats,
      floorBackers: count.backers.map(block => block.faction.id).join(', '),
      floorConcessions: count.concessions,
      sudhakarBacked: count.blocks.some(block => block.faction.id === 'Allies-A' && block.backs),
      premierEnding: ending
    }
  };
}
