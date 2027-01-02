import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonMaterial } from './toon.ts';
import { blocked as standsIn } from './navigation.ts';
import { terrainHeight } from './environments.ts';
import { DECOY, decoyPoint } from './combat.ts';
import { attackClass } from './jump-rules.ts';
import type { Cue } from './creatures/bodies.ts';
import type { World, Enemy } from './world.ts';
import { BOUNCE, ROOTS, SIGNATURES, SIGNATURE_COLORS, isSignature, type SignatureAttack, type SignatureMark, type SignaturePoint } from './signature-rules.ts';
import { AMBUSH, SIGNATURE_OPEN, beginSignature, mergeSignature, sanitizeSignature, signatureFill, signatureHeight, stepSignature, type SignatureTarget } from './signature-attacks.ts';

/**
 * The guardians' own attacks in the world (rules: signature-rules.ts, signature-attacks.ts): it walks the body, hands the
 * blows on, lays the marks and draws what belongs to them (roots, ripples, bubbles). World calls it through
 * `world.signatures`, which a feature sets after Start (features/signatures.ts).
 */
const ROOT = ['#d08a42', '#e8a65a', '#a5e85c'], WATER = ['#d9f6ff', '#8fdcf5', '#ffffff'], DUST = ['#fff3d6', '#e8c992'], STAR = ['#ffe14d', '#fff7a8', '#ffffff'];
type Aim = Parameters<World['hitEnemyTarget']>[0];
/** How long the roots stand before they slip back, and how many there may be. */
const STAND = 1.5, MAX_ROOTS = 80, RINGS = 4;

export class Signatures {
  private readonly world: World; private readonly aims = new Map<string, Aim>(); private readonly root = new T.Group();
  private readonly roots: T.InstancedMesh; private readonly rings: T.Mesh[] = []; private count = 0; private ring = 0; private bubble = 0;
  private readonly say: (text: string) => string;
  constructor(world: World, say: (text: string) => string = text => text) {
    this.world = world; this.say = say; this.root.name = 'signature-attacks';
    this.roots = new T.InstancedMesh(rootShape(), toonMaterial({ color: '#ffffff' }), MAX_ROOTS); this.roots.setColorAt(0, new T.Color('#ffffff')); this.roots.instanceMatrix.setUsage(T.DynamicDrawUsage); this.roots.count = 0; this.roots.visible = this.roots.frustumCulled = false; this.roots.name = 'signature-roots'; (this.roots.material as T.MeshToonMaterial).emissive.set('#5a3a16'); // warm also in the dark of an unlit place
    this.roots.raycast = () => {};
    // The ripples' material is the danger marks' own kind (telegraph.ts), so the first dive waits for no new shader.
    const shape = new T.RingGeometry(.8, 1, 40).rotateX(-Math.PI / 2); shape.userData.sharedKit = true;
    for (let i = 0; i < RINGS; i++) { const m = new T.Mesh(shape, new T.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#9be4f7', transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false })); m.visible = false; m.renderOrder = 4; m.raycast = () => {}; this.rings.push(m); this.root.add(m); }
    this.root.add(this.roots);
  }

  private ground(p: SignaturePoint) { return Math.max(.02, terrainHeight(this.world.environment.layout, p)); }
  private stands(e: Enemy) { const w = this.world, o = w.navigationOptions(e.radius, true), solids = w.creatureObstacles(); o.walkable = p => w.creatureWalkable(e, p); return (p: SignaturePoint) => !standsIn(p, solids, o); }
  /** The marks of a wind-up that has just begun: a first bounce does not aim into water or a wall. */
  plan(e: Enemy) { const m = e.telegraphs?.[0]; if (e.skill !== 'bounce' || !m) return; const ok = this.stands(e); for (let i = 0; i < 5 && !ok(m); i++) { m.x = e.x + (m.x - e.x) * .7; m.z = e.z + (m.z - e.z) * .7; } }
  /** The wind-up is over. */
  cast(e: Enemy) { if (!isSignature(e.skill) || e.signature?.id === (e.attackCount ?? 0)) return; e.signature = beginSignature(e.skill, e, e.telegraphs ?? [], e.attackCount ?? 0); e.signatureGo = undefined; /* of a run that was broken off */ this.show(e, e.signature); }

  /** Everybody it can hit: the explorers outside the village and the summons, each with what World needs to hand on a blow. */
  private targets(e: Enemy): SignatureTarget[] {
    const w = this.world, out: SignatureTarget[] = []; this.aims.clear(); const add = (id: string, x: number, z: number, aim: Aim, sign: Pick<SignatureTarget, 'hidden' | 'lure'>) => { this.aims.set(id, aim); out.push({ id, x, z, ...sign }); };
    for (const t of w.titanTargets()) { const me = t.id === (w.localPlayerId ?? 'local'); add(t.id, t.x, t.z, me ? { x: t.x, z: t.z } : { x: t.x, z: t.z, id: t.id }, { hidden: me ? !!w.playerStealth : !!w.remotePlayers?.get(t.id)?.pose.visual?.stealth }); }
    for (const d of w.decoyList ?? []) { const p = decoyPoint(d, e); add(`decoy ${d.owner ?? ''} ${d.id}`, p.x, p.z, { x: p.x, z: p.z, decoy: { owner: d.owner, id: d.id } }, { lure: d.taunt && Math.hypot(p.x - e.x, p.z - e.z) <= DECOY.lure }); }
    return out;
  }
  /** One step of its attack; `own`: this browser moves it and deals its blows (solo or host). `harmless`: blinded. */
  step(e: Enemy, dt: number, own = true, harmless = false) {
    const a = e.signature, w = this.world; if (!a) return; const place = w.environment, targets = this.targets(e); let stopped = false;
    // A guest's browser runs the same attack between two reports, for the eye only.
    if (!own) { const r = stepSignature(a, dt, e, targets); if (r.at) { e.x = r.at.x; e.z = r.at.z; } this.burst(e, r.bursts, a); if (r.into) this.show(e, a); if (r.done) e.signature = undefined; return; }
    if (a.skill === 'ram' && a.stage === 'run' && e.signatureGo) { const g = e.signatureGo; stopped = (e.x - g.x) * g.dx + (e.z - g.z) * g.dz < (g.dx * g.dx + g.dz * g.dz) * .35; }
    const r = stepSignature(a, dt, e, targets, { blocked: stopped, walk: a.skill === 'bounce' ? this.stands(e) : undefined });
    e.signatureGo = undefined; e.phase = a.skill === 'ram' && a.stage === 'run' ? 'charge' : 'signature'; e.phaseTime = 0;
    if (r.go) { e.signatureGo = { x: e.x, z: e.z, dx: r.go.x, dz: r.go.z }; w.moveCreature(e, r.go.x, r.go.z); e.mesh.rotation.y = Math.atan2(r.go.x, r.go.z); }
    if (r.at) { if (a.stage === 'air') { const m = a.marks[a.next]; if (m && Math.hypot(m.x - a.x, m.z - a.z) > .3) e.mesh.rotation.y = Math.atan2(m.x - a.x, m.z - a.z); } e.x = r.at.x; e.z = r.at.z; }
    this.burst(e, r.bursts, a); if (r.into) this.show(e, a);
    if (!harmless) for (const h of r.hits) {
      const aim = this.aims.get(h.id); if (!aim) continue;
      w.hitEnemyTarget(aim, e.damage * h.multiplier, 'melee', e.id, attackClass(a.skill)); if (w.environment !== place) return;
      if (a.skill === 'ram' && !aim.id && !aim.decoy) w.bossFeel?.thrown(w.feel(), e);
    }
    if (r.done) { e.signature = undefined; e.phase = 'chase'; e.cooldown = Math.max(e.cooldown, .5); this.settle(e, a); }
  }
  /** Wherever a leap ended, it goes on from a spot it can walk from: if need be back towards where it came from. */
  private settle(e: Enemy, a: SignatureAttack) { const ok = this.stands(e); this.world.resolveOverlap(e, this.world.creatureObstacles(), e.radius); for (let i = 1; i <= 8 && !ok(e); i++) { const k = i / 8; e.x += (a.x - e.x) * k; e.z += (a.z - e.z) * k; } }
  /** What a snapshot says about its attack. */
  adopt(e: Enemy, theirs: unknown) { e.signature = mergeSignature(e.signature, sanitizeSignature(theirs), this.world.networkRole !== 'peer'); }

  /** Dust, splashes and the word at each turn of the attack. */
  private burst(e: Enemy, marks: readonly SignatureMark[], a: SignatureAttack) {
    const fx = this.world.fx; if (!fx || !marks.length) return;
    if (a.skill === 'roots') { for (const m of marks) fx.burst({ x: m.x, z: m.z }, { n: 4, color: ROOT, speed: 2.5, up: 3.5, life: .5, size: .13 }); if (a.next <= marks.length * 2) fx.shake(.25); return; }
    for (const m of marks) { fx.ring(m, { color: a.skill === 'ambush' ? WATER[1] : DUST[0], from: .4, to: m.r, life: .4, thick: .3 }); fx.burst({ x: m.x, z: m.z }, { n: 22, color: a.skill === 'ambush' ? WATER : DUST, speed: 5, up: a.skill === 'ambush' ? 7 : 3, life: .6, size: .17 }); fx.shake(.5); }
  }
  private show(e: Enemy, a: SignatureAttack) {
    const w = this.world, fx = w.fx; if (!fx || Math.hypot(e.x - w.position.x, e.z - w.position.z) > 30) return; const y = this.ground(e), top = y + w.modelHeight(e) * .6;
    if (a.stage === 'dive') fx.burst({ x: e.x, z: e.z }, { n: 20, color: WATER, speed: 4, up: 4, life: .6, size: .16 });
    if (a.stage !== 'open') return;
    fx.text({ x: e.x, y: top - 1.2, z: e.z }, this.say(SIGNATURES[a.skill].word), 'callout'); fx.burst({ x: e.x, y: top, z: e.z }, { n: 12, color: STAR, glow: true, size: .15, speed: 4, up: 3, y: 0, life: .5 });
    if (a.skill === 'ram') { const f = e.mesh.rotation.y, p = { x: e.x + Math.sin(f) * e.radius, z: e.z + Math.cos(f) * e.radius }; fx.spark({ ...p, y: y + 1.6 }, 2.2, .16); fx.burst(p, { n: 16, color: DUST, speed: 4, up: 3, life: .6, size: .17 }); fx.shake(.45); }
    if (a.skill === 'ambush') { fx.burst({ x: e.x, z: e.z }, { n: 16, color: [...WATER, DUST[1]], speed: 4, up: 2.5, life: .5, size: .15 }); fx.shake(.3); }
  }

  /** The danger marks still to come, on the ground (World.drawTelegraphs). */
  marks(e: Enemy, draw: (m: SignaturePoint, r: number, fill: number, color: string) => void) {
    const a = e.signature; if (!a || a.stage === 'open' || a.stage === 'rest') return; const color = SIGNATURE_COLORS[a.skill], fill = signatureFill(a);
    for (let i = a.skill === 'ram' ? 0 : a.next; i < a.marks.length; i++) draw(a.marks[i], a.marks[i].r, fill, color);
  }
  /** What its body is told (creatures/moves.ts), on top of the usual; returns how high it is over its ground. */
  cue(e: Enemy, cue: Cue, windup: number) {
    const a = e.signature, skill = a?.skill ?? (e.phase === 'windup' && isSignature(e.skill) ? e.skill : undefined); cue.act = undefined; cue.much = 0; if (!skill) return 0;
    if (!a) { if (skill === 'bounce') { cue.act = 'squash'; cue.much = windup * .5; cue.windup = 0; } return 0; }
    const left = SIGNATURE_OPEN[a.skill] - a.age, k = a.stage === 'open' ? Math.max(0, Math.min(1, a.age * 7, left * 4)) : 1, air = signatureHeight(a); cue.windup = cue.strike = 0; cue.spent = false; cue.much = k;
    if (a.skill === 'roots') cue.act = 'stuck'; else if (a.skill === 'ram') cue.act = a.stage === 'open' ? 'dizzy' : a.stage === 'run' ? 'ram' : undefined;
    else if (a.skill === 'ambush') { cue.act = a.stage === 'open' ? 'flop' : a.stage === 'leap' ? 'leap' : 'dive'; cue.much = a.stage === 'leap' ? Math.min(1, a.age / AMBUSH.leap) : a.stage === 'dive' ? Math.min(1, a.age / AMBUSH.dive) : k; }
    else { cue.act = a.stage === 'air' ? 'float' : 'squash'; cue.much = a.stage === 'air' ? Math.sin(Math.PI * Math.min(1, a.age / BOUNCE.air)) : a.stage === 'squat' ? .6 * Math.sin(Math.PI * Math.min(1, a.age / BOUNCE.squat)) : k; }
    if (air) cue.air = true; return air;
  }
  /** Seconds it is still open: the stars circle its head so long (boss-feel.ts). */
  open(e: Enemy) { const a = e.signature; return a?.stage === 'open' ? Math.max(.01, SIGNATURE_OPEN[a.skill] - a.age) : 0; }

  /** Once a frame: the roots that stand and the water over the crocodile. */
  draw(dt: number) {
    const w = this.world; if (this.root.parent !== w.scene) w.scene.add(this.root); this.count = this.ring = 0;
    for (const e of w.enemies) { if (!(e.hp > 0) || !e.boss || !isSignature(e.skill)) continue; const a = e.signature;
      if (a?.skill === 'roots') this.standing(a);
      if (a?.skill === 'ambush' && (a.stage === 'dive' || a.stage === 'follow' || a.stage === 'lurk') || !a && e.skill === 'ambush' && e.phase === 'windup') this.water(e, dt, a?.stage === 'lurk'); }
    this.roots.count = this.count; this.roots.visible = this.count > 0; if (this.count) { this.roots.instanceMatrix.needsUpdate = true; this.roots.instanceColor!.needsUpdate = true; }
    for (let i = this.ring; i < RINGS; i++) this.rings[i].visible = false;
  }
  private standing(a: SignatureAttack) {
    const lines = Math.max(1, Math.round(a.marks.length / ROOTS.count));
    for (let i = 0; i < a.next; i++) {
      const m = a.marks[i], t = a.total - Math.floor(i / lines) * ROOTS.gap, up = Math.min(1, t * 9) * (1 + .25 * Math.sin(Math.min(1, t * 5) * Math.PI)) * Math.max(0, Math.min(1, (STAND - t) * 4)); if (up <= .01) continue;
      for (let j = 0; j < 3 && this.count < MAX_ROOTS; j++) { const turn = i * 2.4 + j * 2.1, out = j ? .42 : 0, size = j ? .72 : 1.08; P.set(m.x + Math.sin(turn) * out, this.ground(m) - .06, m.z + Math.cos(turn) * out); Q.setFromEuler(E.set(0, turn, 0)); S.set(size, size * up, size); this.roots.setMatrixAt(this.count, M.compose(P, Q, S)); this.roots.setColorAt(this.count++, C.set(ROOT[(i + j) % 3 ? j % 2 : 2])); }
    }
  }
  private water(e: Enemy, dt: number, still: boolean) {
    const w = this.world, y = this.ground(e) + .07; for (let i = 0; i < 2 && this.ring < RINGS; i++) { const m = this.rings[this.ring++], k = (w.time * (still ? 1.6 : 1.1) + i / 2) % 1; m.visible = true; m.position.set(e.x, y, e.z); m.scale.setScalar(.5 + k * 1.5); (m.material as T.MeshBasicMaterial).opacity = .95 * (1 - k * k); }
    this.bubble -= dt; if (this.bubble <= 0 && w.fx) { this.bubble = still ? .07 : .11; w.fx.burst({ x: e.x + (Math.random() - .5) * 1.5, z: e.z + (Math.random() - .5) * 1.5 }, { n: 2, color: WATER, speed: .7, up: 2.4, life: .6, size: .17, gravity: 3 }); }
  }
}
const M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler(), C = new T.Color();
/** One root: a bent spike of three tapering lengths, its foot in the ground. */
function rootShape() {
  const parts: T.BufferGeometry[] = []; let x = 0, y = 0; const r = [.24, .17, .1, .015];
  for (let i = 0; i < 3; i++) { const g = new T.CylinderGeometry(r[i + 1], r[i], .5, 6, 1, i > 0); g.translate(0, .25, 0).rotateZ(-.16 - i * .34).translate(x, y, 0); parts.push(g); const a = .16 + i * .34; x += Math.sin(a) * .47; y += Math.cos(a) * .47; }
  const shape = mergeGeometries(parts)!; for (const p of parts) p.dispose(); return shape;
}
