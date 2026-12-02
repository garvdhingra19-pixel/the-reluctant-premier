import { statNames, type Choice, type Condition, type Effects, type MiniGameProgress, type Mission, type RunState, type StoryNode } from '../story/types';

const SAVE_KEY = 'reluctant-premier/save-v1';
const clamp = (value: number) => Math.max(0, Math.min(100, value));

export class StoryEngine {
  private readonly missions = new Map<string, Mission>();
  private readonly nodes = new Map<string, Map<string, StoryNode>>();
  private run?: RunState;

  constructor(missions: Mission[], private readonly storage?: Storage) {
    for (const mission of missions) {
      const nodes = new Map(mission.nodes.map(node => [node.id, node]));
      if (this.missions.has(mission.id) || nodes.size !== mission.nodes.length || !nodes.has(mission.start)) {
        throw new Error(`Invalid mission graph: ${mission.id}`);
      }
      for (const node of nodes.values()) {
        const links = [node.next, node.otherwise, node.trigger?.next, node.checkpoint?.next, ...(node.choices ?? []).map(choice => choice.next)];
        if (links.some(link => link !== undefined && !nodes.has(link))) {
          throw new Error(`Unknown destination in ${mission.id}/${node.id}`);
        }
        if (node.conditions?.length && !node.otherwise) {
          throw new Error(`Conditional node needs a fallback: ${node.id}`);
        }
        if (node.timeout && (node.timeout.seconds <= 0 || !node.choices?.[node.timeout.choice] ||
            node.choices[node.timeout.choice]?.conditions?.length)) {
          throw new Error(`Timed choice needs an unconditional fallback: ${node.id}`);
        }
        const exits = [node.next, node.choices?.length, node.trigger, node.checkpoint, node.ending].filter(Boolean);
        if (exits.length !== 1) throw new Error(`Expected one exit in ${mission.id}/${node.id}`);
      }
      this.missions.set(mission.id, mission);
      this.nodes.set(mission.id, nodes);
    }
    this.run = this.readSave();
  }

  get catalog(): Mission[] { return [...this.missions.values()]; }
  get hasSave(): boolean { return this.run !== undefined; }
  get state(): Readonly<RunState> {
    if (!this.run) throw new Error('Start or load a mission first.');
    return this.run;
  }
  get mission(): Mission { return this.missions.get(this.state.missionId)!; }
  get current(): StoryNode { return this.nodes.get(this.state.missionId)!.get(this.state.nodeId)!; }
  get bulletin() {
    return this.current.ticker ?? this.state.bulletin ?? this.nodes.get(this.state.missionId)?.get(this.mission.start)?.ticker;
  }
  get choices(): Choice[] { return (this.current.choices ?? []).filter(choice => this.matches(choice.conditions, this.state)); }

  start(missionId: string): StoryNode {
    const mission = this.missions.get(missionId);
    if (!mission) throw new Error(`Unknown mission: ${missionId}`);
    const run: RunState = {
      missionId, nodeId: mission.start, stats: { ...mission.initialStats },
      loyalty: { ...mission.initialLoyalty }, flags: {}
    };
    return this.commit(run, mission.start);
  }

  advance(): StoryNode {
    const next = this.current.next;
    if (!next) throw new Error('This node cannot advance directly.');
    return this.move(next);
  }

  resumeCheckpoint(): StoryNode {
    const next = this.current.checkpoint?.next;
    if (!next) throw new Error('This checkpoint does not lead to another act.');
    return this.move(next);
  }

  choose(choice: Choice): StoryNode {
    if (!this.choices.includes(choice)) throw new Error('This choice is unavailable.');
    return this.move(choice.next, choice.effects);
  }

  saveMiniGameProgress(game: string, progress: MiniGameProgress) {
    if (this.current.trigger?.game !== game) throw new Error(`Mini-game is not active: ${game}`);
    const run = { ...this.state, miniGame: { ...progress } };
    this.persist(run);
  }

  finishMiniGame(game: string, effects: Effects): StoryNode {
    const trigger = this.current.trigger;
    if (!trigger || trigger.game !== game) throw new Error(`Unexpected mini-game result: ${game}`);
    return this.move(trigger.next, effects);
  }

  private move(next: string, effects?: Effects): StoryNode {
    const run = structuredClone(this.state);
    for (const name of statNames) {
      run.stats[name] = clamp(run.stats[name] + (effects?.stats?.[name] ?? 0));
    }
    for (const [name, delta] of Object.entries(effects?.loyalty ?? {})) {
      run.loyalty[name] = clamp((run.loyalty[name] ?? 0) + delta);
    }
    Object.assign(run.flags, effects?.flags ?? {});
    return this.commit(run, next);
  }

  // Resolve against the proposed state before committing, so a broken branch cannot partially apply effects.
  private commit(run: RunState, destination: string): StoryNode {
    const visited = new Set<string>();
    const graph = this.nodes.get(run.missionId)!;
    let node = graph.get(destination);
    while (node && !this.matches(node.conditions, run)) {
      if (visited.has(node.id)) throw new Error(`Conditional cycle at ${node.id}`);
      visited.add(node.id);
      node = node.otherwise ? graph.get(node.otherwise) : undefined;
    }
    if (!node) throw new Error(`No reachable node from ${destination}`);
    run.nodeId = node.id;
    delete run.miniGame;
    if (node.ticker !== undefined) run.bulletin = node.ticker;
    this.persist(run);
    return node;
  }

  private persist(run: RunState) {
    this.run = run;
    try { this.storage?.setItem(SAVE_KEY, JSON.stringify(run)); } catch { /* In-memory play remains available. */ }
  }

  private matches(conditions: Condition[] | undefined, run: Readonly<RunState>): boolean {
    return conditions?.every(condition => {
      if ('stat' in condition) return run.stats[condition.stat] >= condition.min;
      if ('loyalty' in condition) return (run.loyalty[condition.loyalty] ?? 0) >= condition.min;
      return run.flags[condition.flag] === condition.equals;
    }) ?? true;
  }

  private readSave(): RunState | undefined {
    try {
      const raw = this.storage?.getItem(SAVE_KEY);
      if (!raw) return;
      const run = JSON.parse(raw) as RunState;
      if (!this.nodes.get(run.missionId)?.has(run.nodeId)) return;
      const validScore = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100;
      if (!statNames.every(name => validScore(run.stats[name])) ||
          !run.loyalty || typeof run.loyalty !== 'object' || Array.isArray(run.loyalty) ||
          !Object.values(run.loyalty).every(validScore) ||
          !run.flags || typeof run.flags !== 'object' || Array.isArray(run.flags) ||
          !Object.values(run.flags).every(flag =>
            ['string', 'boolean'].includes(typeof flag) || (typeof flag === 'number' && Number.isFinite(flag)))) return;
      const bulletin = run.bulletin;
      if (typeof bulletin !== 'string' && (!bulletin || typeof bulletin.text !== 'string')) {
        delete run.bulletin;
      }
      const progress = run.miniGame;
      if (progress && (!this.nodes.get(run.missionId)?.get(run.nodeId)?.trigger ||
          typeof progress !== 'object' || Array.isArray(progress))) {
        delete run.miniGame;
      }
      return run;
    } catch { return undefined; }
  }
}
