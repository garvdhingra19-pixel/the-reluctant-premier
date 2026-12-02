import type { Effects, Scalar } from '../story/types';

export const HUNT_DURATION_MS = 60_000;
export const HINT_AFTER_MS = 30_000;

export const documents = [
  {
    id: 'transfer-order', title: 'Altered transfer order', target: 'Vikram',
    detail: 'Vikram’s office requested the emergency transfer. Madhavi’s initials appear on a later copy.'
  },
  {
    id: 'dispatch-log', title: 'Dispatch log', target: 'Vikram',
    detail: 'The original was sent to Home Ministry staff before the forged copy reached Finance.'
  },
  {
    id: 'draft-brief', title: 'Draft press brief', target: 'Vikram',
    detail: 'Vikram’s aides wrote the accusation two days before the alleged authorization.'
  },
  {
    id: 'whip-ledger', title: 'Whip’s ledger', target: 'Party leadership',
    detail: 'Bhairav promised committee seats to members who would demand Madhavi’s resignation.'
  },
  {
    id: 'private-minutes', title: 'Private minutes', target: 'Party leadership',
    detail: 'Several party officers agreed to distribute the altered order once Devrani died.'
  },
  {
    id: 'fund-memo', title: 'Campaign fund memo', target: 'Party leadership',
    detail: 'A party account paid for the dossier that Vikram planned to circulate as an independent audit.'
  }
] as const;

export type Evidence = typeof documents[number];
export type EvidenceId = Evidence['id'];

export function decodeEvidence(value: Scalar | undefined): Evidence[] {
  const ids = new Set(typeof value === 'string' ? value.split(',') : []);
  return documents.filter(document => ids.has(document.id));
}

export function huntEffects(found: readonly EvidenceId[]): Effects {
  const recovered = decodeEvidence(found.join(','));
  return {
    stats: { Influence: recovered.length },
    flags: {
      evidenceIds: recovered.map(document => document.id).join(','),
      evidenceCount: recovered.length
    }
  };
}

export function leakOutcome(found: readonly Evidence[], selected: ReadonlySet<EvidenceId>) {
  const sent = found.filter(document => selected.has(document.id));
  const count = sent.length;
  const implicatesParty = sent.some(document => document.target === 'Party leadership');
  const mode = count === 0 ? 'withheld' : !implicatesParty ? 'focused' : count === found.length ? 'full' : 'selective';
  const outcome: Record<typeof mode, { label: string; assessment: string; effects: Effects }> = {
    withheld: {
      label: 'Hold the evidence',
      assessment: 'Preserve your sources. For now, the accusation goes unanswered.',
      effects: { stats: { Integrity: 2, PublicSupport: -3 } }
    },
    focused: {
      label: 'Expose Vikram',
      assessment: 'Give Meera a focused story about the Home Ministry and keep the wider party material private.',
      effects: { stats: { Trust: 6, Integrity: 5, Influence: 3, PublicSupport: 5 + 2 * count } }
    },
    full: {
      label: 'Expose the wider plot',
      assessment: 'Give Meera every recovered document. A wider story can build public support and cost you votes inside the party.',
      effects: {
        stats: { Trust: -9, Integrity: 2, Influence: -5, PublicSupport: 12 + 2 * count },
        loyalty: { 'NJP-North': -9, 'NJP-South': -6 }
      }
    },
    selective: {
      label: 'Release selected party evidence',
      assessment: 'Give Meera part of the wider story. The implicated party officers can still organize against you.',
      effects: {
        stats: { Trust: -5, Influence: -3, PublicSupport: 6 + count },
        loyalty: { 'NJP-North': -4, 'NJP-South': -3 }
      }
    }
  };
  const result = outcome[mode];
  return {
    label: result.label,
    assessment: result.assessment,
    effects: {
      ...result.effects,
      flags: {
        leakMode: mode,
        leakEvidenceIds: sent.map(document => document.id).join(','),
        leakCount: count,
        leakBacklash: implicatesParty
      }
    } satisfies Effects
  };
}
