import { BOUNCE, RAM, ROOTS, isSignature, within, type SignatureAttack, type SignatureMark, type SignaturePoint, type SignatureSkill, type SignatureStage } from './signature-rules.ts';

/**
 * How the guardians' own attacks run, after their wind-up: pure steps, the same in solo play, on a room's host and on
 * the server. Nothing here throws dice: what is not in the marks follows from where the players stand.
 *
 * - roots (Treant): the lines spring up one after another from the trunk outwards; then its arms are stuck.
 * - ram (King Bear): it runs the whole lane; if it touched nobody it bumps its head, at whatever stops it first, and is dizzy.
 * - ambush (Crocodile King): it dives, follows, stops; the ring stands where it stopped; it leaps up and lands on its belly.
 * - bounce (Mushroom King): three bounces, the next ring shown as it lands; then it sits squashed.
 */
/** A blow as a multiple of the guardian's damage: one blow each, a bounce three. The replaced attacks: barrage 1 a shot, charge 1.3, spin .5 every .35 s for 2.4 s. */
export const SIGNATURE_POWER: Readonly<Record<SignatureSkill, number>> = { roots: 1, ram: 1.2, ambush: 1.2, bounce: .6 };
/** Seconds open afterwards. */
export const SIGNATURE_OPEN: Readonly<Record<SignatureSkill, number>> = { roots: 2, ram: 2.4, ambush: 1.8, bounce: 2 };
/** The crocodile: seconds to sink, to follow (at `speed` m/s, slower than a player walks) and of its ring; the ring's size; seconds in the air; metres under the ground. */
export const AMBUSH = { dive: .45, follow: 1.4, speed: 3.6, near: .3, warn: 1.1, r: 2.7, leap: .6, deep: 3.4 } as const;
/** The bear's run: metres a second; the longest it may take; how long it stands when it hit somebody. */
export const RUN = { speed: 18, most: .8, rest: .7 } as const;

/** `hidden`: unseen (stealth), so it is not followed; `lure`: a decoy near enough to go for first, as every creature does (world.ts enemyTarget). A blow lands on both all the same. */
export interface SignatureTarget extends SignaturePoint { id: string; hidden?: boolean; lure?: boolean }
export interface SignatureStep {
  hits: { id: string; multiplier: number }[]; /** Marks that struck in this step. */ bursts: SignatureMark[];
  /** Metres it wants to walk; what is in its way is the caller's to find. */ go?: SignaturePoint; /** Where it is, for a bounce in the air. */ at?: SignaturePoint;
  /** The stage it came into in this step. */ into?: SignatureStage; done: boolean;
}
export const beginSignature = (skill: SignatureSkill, source: SignaturePoint, marks: readonly SignatureMark[], id: number): SignatureAttack => ({ id, skill, stage: skill === 'ambush' ? 'dive' : skill === 'bounce' ? 'air' : 'run', age: 0, total: 0, x: source.x, z: source.z, marks: marks.map(m => ({ ...m })), next: 0, struck: [] });

const nearest = (p: SignaturePoint, targets: readonly SignatureTarget[]) => { let best: SignatureTarget | undefined, far = 24; for (const t of targets) { const d = Math.hypot(t.x - p.x, t.z - p.z), first = !!t.lure && !best?.lure; if (!t.hidden && d < 24 && (first || !!t.lure === !!best?.lure && d < far)) { far = d; best = t; } } return best; };
/**
 * One step of `dt` seconds. `blocked`: what it ran into has stopped it (the bear); `walk`: whether it could stand on a
 * spot (the next bounce falls short of water and walls; the server, which has no map, leaves that to the host).
 */
export function stepSignature(a: SignatureAttack, dt: number, source: SignaturePoint, targets: readonly SignatureTarget[], { blocked = false, walk }: { blocked?: boolean; walk?: (p: SignaturePoint) => boolean } = {}): SignatureStep {
  const out: SignatureStep = { hits: [], bursts: [], done: false }; if (!(dt > 0) || !Number.isFinite(dt)) return out;
  a.age += dt; a.total += dt;
  const into = (stage: SignatureStage) => { a.stage = stage; a.age = 0; out.into = stage; };
  const strike = (m: SignatureMark, again = false) => { out.bursts.push(m); for (const t of targets) if (Math.hypot(t.x - m.x, t.z - m.z) < m.r && (again || !a.struck.includes(t.id))) { if (!a.struck.includes(t.id)) a.struck.push(t.id); out.hits.push({ id: t.id, multiplier: SIGNATURE_POWER[a.skill] }); } };
  if (a.stage === 'open' || a.stage === 'rest') { out.done = a.age >= (a.stage === 'open' ? SIGNATURE_OPEN[a.skill] : RUN.rest); return out; }
  if (a.skill === 'roots') {
    const lines = Math.max(1, Math.round(a.marks.length / ROOTS.count));
    while (a.next < a.marks.length && a.age >= Math.floor(a.next / lines) * ROOTS.gap) strike(a.marks[a.next++]);
    if (a.next >= a.marks.length) into('open');
  } else if (a.skill === 'ram') {
    const end = a.marks.at(-1) ?? source, dx = end.x - a.x, dz = end.z - a.z, l = Math.hypot(dx, dz) || 1, was = a.ran ?? 0, now = ((source.x - a.x) * dx + (source.z - a.z) * dz) / l;
    // Only who is ahead of it, in its lane, is run over. Every half metre since the last step counts: on the server the bear moves in the jumps of the host's reports.
    const n = Math.max(1, Math.ceil((now - was) / .5)), fx = dx / l, fz = dz / l; a.ran = Math.max(was, now);
    for (let i = 1; i <= n; i++) { const k = (n - i) / n * Math.max(0, now - was); for (const t of targets) { const px = t.x - source.x + fx * k, pz = t.z - source.z + fz * k, ahead = px * fx + pz * fz; if (ahead > 0 && ahead < RAM.r + .3 && Math.abs(px * fz - pz * fx) < RAM.r && !a.struck.includes(t.id)) { a.struck.push(t.id); out.hits.push({ id: t.id, multiplier: SIGNATURE_POWER.ram }); } } }
    if (a.struck.length) into('rest'); else if (blocked || now >= RAM.length - .05 || a.age >= RUN.most) into('open');
    else { const go = Math.min(RUN.speed * dt, RAM.length - now); out.go = { x: fx * go, z: fz * go }; }
  } else if (a.skill === 'ambush') {
    if (a.stage === 'dive') { if (a.age >= AMBUSH.dive) into('follow'); }
    else if (a.stage === 'follow') {
      const t = nearest(source, targets), d = t ? Math.hypot(t.x - source.x, t.z - source.z) : 0;
      if (a.age >= AMBUSH.follow) { a.marks = [{ x: source.x, z: source.z, r: AMBUSH.r, delay: AMBUSH.warn }]; into('lurk'); }
      else if (t && d > AMBUSH.near) { const go = Math.min(AMBUSH.speed * dt, d); out.go = { x: (t.x - source.x) / d * go, z: (t.z - source.z) / d * go }; }
    } else if (a.stage === 'lurk') { if (a.age >= AMBUSH.warn) { strike(a.marks[0]); a.next = 1; into('leap'); } }
    else if (a.age >= AMBUSH.leap) into('open');
  } else {
    const m = a.marks[a.next]; if (!m) { into('open'); return out; }
    if (a.stage === 'squat') { if (a.age >= BOUNCE.squat) into('air'); return out; }
    const k = Math.min(1, a.age / BOUNCE.air); out.at = { x: a.x + (m.x - a.x) * k, z: a.z + (m.z - a.z) * k };
    if (k < 1) return out;
    strike(m, true); a.x = m.x; a.z = m.z; a.next++;
    if (a.next >= BOUNCE.r.length) { into('open'); return out; }
    // The next ring lies down the moment it lands: squat and flight together are its warning.
    const t = nearest(m, targets) ?? m; let p = within(m, t, BOUNCE.far); for (let i = 0; walk && i < 6 && !walk(p); i++) p = within(m, p, Math.hypot(p.x - m.x, p.z - m.z) * (i < 5 ? .75 : 0));
    a.marks.push({ x: p.x, z: p.z, r: BOUNCE.r[a.next], delay: BOUNCE.squat + BOUNCE.air }); into('squat');
  }
  return out;
}

/** How full the marks still to strike are, 0 to 1 (telegraph.ts), and how high the body is: metres over its ground, below 0 under it. */
export const signatureFill = (a: SignatureAttack) => a.stage === 'lurk' ? Math.min(1, a.age / AMBUSH.warn) : a.stage === 'squat' ? a.age / (BOUNCE.squat + BOUNCE.air) : a.stage === 'air' && a.next ? Math.min(1, (BOUNCE.squat + a.age) / (BOUNCE.squat + BOUNCE.air)) : 1;
const ease = (k: number) => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
export function signatureHeight(a: SignatureAttack): number {
  if (a.stage === 'dive') return -AMBUSH.deep * ease(a.age / AMBUSH.dive);
  if (a.stage === 'follow' || a.stage === 'lurk') return -AMBUSH.deep;
  if (a.stage === 'leap') { const k = Math.min(1, a.age / AMBUSH.leap); return k < .3 ? -AMBUSH.deep + (AMBUSH.deep + 1.6) * ease(k / .3) : 1.6 * (1 - ((k - .3) / .7) ** 2); }
  if (a.stage === 'air') { const k = Math.min(1, a.age / BOUNCE.air); return 4 * k * (1 - k) * (3.4 - a.next * .5); }
  return 0;
}

const STAGES: Readonly<Record<SignatureSkill, readonly SignatureStage[]>> = { roots: ['run', 'open'], ram: ['run', 'rest', 'open'], ambush: ['dive', 'follow', 'lurk', 'leap', 'open'], bounce: ['air', 'squat', 'open'] };
/** What came over the net, kept only when it is an attack this version knows, within its bounds; anything else is no attack. */
export function sanitizeSignature(value: unknown): SignatureAttack | undefined {
  if (!value || typeof value !== 'object') return undefined; const v = value as Record<string, unknown>, ok = (n: unknown, lo: number, hi: number): n is number => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
  if (typeof v.skill !== 'string' || !isSignature(v.skill) || !STAGES[v.skill].includes(v.stage as SignatureStage) || !ok(v.id, 0, 1e9) || !ok(v.age, 0, 10) || !ok(v.total, 0, 20) || !ok(v.x, -160, 160) || !ok(v.z, -160, 160) || !ok(v.next, 0, 64) || !Array.isArray(v.marks)) return undefined;
  const marks: SignatureMark[] = []; for (const m of v.marks.slice(0, 32)) if (m && ok(m.x, -160, 160) && ok(m.z, -160, 160) && ok(m.r, .1, 10) && ok(m.delay, 0, 5)) marks.push({ x: m.x, z: m.z, r: m.r, delay: m.delay });
  const stage = v.stage as SignatureStage, next = Math.floor(v.next); if (stage === 'lurk' && !marks.length) return undefined;
  return { id: v.id, skill: v.skill, stage, age: v.age, total: v.total, x: v.x, z: v.z, marks, next: Math.min(next, marks.length), struck: (Array.isArray(v.struck) ? v.struck : []).filter((s): s is string => typeof s === 'string').slice(0, 16), ...(ok(v.ran, 0, 20) ? { ran: v.ran } : {}) };
}
/**
 * The server's word on an attack this browser already runs: the same attack at nearly the same moment keeps its own clock
 * (or every report would jerk it back and land a blow twice) and takes only the marks, which are where the blows fall. The
 * host, who moves it, keeps its clock however slow the line is.
 */
export function mergeSignature(own: SignatureAttack | undefined, theirs: SignatureAttack | undefined, host: boolean): SignatureAttack | undefined {
  if (!theirs) return host ? own : undefined; if (!own || own.id !== theirs.id || own.skill !== theirs.skill || !host && Math.abs(own.total - theirs.total) > .4) return theirs;
  for (let i = own.next; i < own.marks.length && i < theirs.marks.length; i++) own.marks[i] = theirs.marks[i]; return own;
}
