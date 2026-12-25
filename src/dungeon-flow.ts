/**
 * One Delvers' Vault run as it is played: the lobby countdown, the party, the guardians' skill rhythm and the stage flow.
 * Pure like dungeon-rules.ts (the daily runs and the claims, which the start and the server need); used by dungeon.ts,
 * and the countdown by server/dungeon-lobby.mjs.
 */
import { DUNGEON, STAGE_COUNT } from './dungeon-rules.ts';

/**
 * Seconds until a guardian's next skill. The reference casts on every 2nd attack, on 2 of 3 below half health and on
 * every attack once enraged (below 30%), and its attack cooldown shrinks x0.7 below half and x0.6 enraged.
 */
export function skillDelay(atkCd: number, hpFraction: number, enraged: boolean) {
  const half = hpFraction < .5, cd = atkCd * (half ? .7 : 1) * (enraged ? .6 : 1) + .6, attacks = enraged ? 1 : half ? 1.5 : 2;
  return Math.round(cd * attacks * 100) / 100;
}

/** The 10 s lobby countdown. It runs while at least `need` explorers stand in the circle and resets when they leave. */
export class LobbyCountdown {
  remaining: number | null = null; order: string[] = []; need: number; length: number; max: number;
  constructor(need: number = DUNGEON.need, length: number = DUNGEON.countdown, max: number = DUNGEON.maxParty) { this.need = need; this.length = length; this.max = max; }
  /** Advance by dt with who stands in the circle now; returns the party (arrival order, at most max) when it reaches 0. */
  step(dt: number, inCircle: readonly string[]): string[] | null {
    this.order = [...this.order.filter(id => inCircle.includes(id)), ...inCircle.filter(id => !this.order.includes(id))];
    if (this.order.length < this.need) { this.remaining = null; return null; }
    this.remaining = (this.remaining ?? this.length) - Math.max(0, dt);
    if (this.remaining > 0) return null;
    const party = this.order.slice(0, this.max); this.remaining = null; this.order = this.order.filter(id => !party.includes(id));
    return party;
  }
  get seconds() { return this.remaining === null ? null : Math.max(0, Math.ceil(this.remaining)); }
}

export interface Neighbour { id: string; name: string; level: number }
/** Offline the AI neighbours make up the party: friends first (then the stronger ones), up to five with the explorer. */
export function fillParty<T extends Neighbour>(humans: number, cast: readonly T[], isFriend: (id: string) => boolean, max: number = DUNGEON.maxParty): T[] {
  const room = Math.max(0, max - Math.max(1, humans));
  return [...cast].sort((a, b) => Number(isFriend(b.id)) - Number(isFriend(a.id)) || b.level - a.level || a.id.localeCompare(b.id)).slice(0, room);
}

export type FlowPhase = 'intro' | 'mobs' | 'boss' | 'portal' | 'done' | 'over';
export type FlowEvent = { kind: 'spawnMobs'; stage: number } | { kind: 'spawnBoss'; stage: number } | { kind: 'portal'; stage: number } | { kind: 'next'; stage: number } | { kind: 'done' } | { kind: 'home'; reason: 'clear' | 'time' };
/**
 * One run's stage flow: intro, creatures, guardian, portal (auto after 8 s, or step in), … and after the last guardian
 * 25 s, then home. The 30-minute limit ends the run wherever it is.
 */
export class DungeonFlow {
  stage = 0; phase: FlowPhase = 'intro'; timer: number = DUNGEON.introTime; elapsed = 0;
  step(dt: number, alive: { mobs: number; boss: boolean }): FlowEvent[] {
    const out: FlowEvent[] = []; if (this.phase === 'over' || !(dt >= 0)) return out;
    this.elapsed += dt;
    if (this.elapsed > DUNGEON.timeLimit) { this.phase = 'over'; out.push({ kind: 'home', reason: 'time' }); return out; }
    if (this.phase === 'intro') { this.timer -= dt; if (this.timer <= 0) { this.phase = 'mobs'; out.push({ kind: 'spawnMobs', stage: this.stage }); } }
    else if (this.phase === 'mobs') { if (alive.mobs <= 0) { this.phase = 'boss'; out.push({ kind: 'spawnBoss', stage: this.stage }); this.timer = 1; } }
    else if (this.phase === 'boss') { this.timer -= dt; if (this.timer <= 0 && !alive.boss) { if (this.stage >= STAGE_COUNT - 1) { this.phase = 'done'; this.timer = DUNGEON.returnDelay; out.push({ kind: 'done' }); } else { this.phase = 'portal'; this.timer = DUNGEON.portalAuto; out.push({ kind: 'portal', stage: this.stage }); } } }
    else if (this.phase === 'portal') { this.timer -= dt; if (this.timer <= 0) out.push(...this.enterPortal()); }
    else if (this.phase === 'done') { this.timer -= dt; if (this.timer <= 0) { this.phase = 'over'; out.push({ kind: 'home', reason: 'clear' }); } }
    return out;
  }
  /** Stepping into the open portal: on to the next stage at once. */
  enterPortal(): FlowEvent[] {
    if (this.phase !== 'portal') return [];
    this.stage++; this.phase = 'intro'; this.timer = DUNGEON.introTime; return [{ kind: 'next', stage: this.stage }];
  }
  get timeLeft() { return Math.max(0, DUNGEON.timeLimit - this.elapsed); }
}
