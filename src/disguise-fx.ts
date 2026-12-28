import * as T from 'three';
import { patchShader } from './shader-patch.ts';
import { CardBatch } from './glow-cards.ts';
import { DISGUISE_LOOKS, type CombatEffect } from './combat.ts';
import type { LookContext, Painter, Shape } from './skill-visuals.ts';

type Looks = Pick<typeof import('./skill-visuals.ts'), 'LOOKS' | 'LOOK_LIFE' | 'FOLLOW'>;
interface Host { ground(x: number, z: number): number; explorerAt(x: number, z: number): T.Object3D | null; /** 0-1 particle density of the graphics setting. */ density?(): number; /** True when the cast is the local player's (screen pulses). */ isLocal?(x: number, z: number): boolean }
interface Cast { effect: CombatEffect; age: number; life: number; model: T.Object3D | null }
/** The pieces with a body (everything soft or glowing is a card, glow-cards.ts). */
export const SOLIDS = ['orb', 'box', 'cone', 'cyl', 'torus', 'rock', 'tri', 'dome'] as const;
type Solid = typeof SOLIDS[number];
/** Most pieces one cast may paint at full density (tests hold every look to it). */
export const MAX_PER_CAST = 160;
const BATCH = 600, MAX_CASTS = 48;
/** Soft hex-cell dome: a fresnel rim plus a faint honeycomb, patched into a plain basic material (no lights, no textures). */
function domeMaterial() {
  const m = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
  m.onBeforeCompile = shader => {
    shader.vertexShader = patchShader(shader.vertexShader, { '#include <common>': '#include <common>\nvarying vec3 vN;varying vec3 vV;varying vec3 vP;', '#include <project_vertex>': '#include <project_vertex>\nvec3 nn=normal;\n#ifdef USE_INSTANCING\nnn=mat3(instanceMatrix)*nn;\n#endif\nvN=normalize(normalMatrix*nn);vV=normalize(-mvPosition.xyz);vP=position;' });
    shader.fragmentShader = patchShader(shader.fragmentShader, { '#include <common>': '#include <common>\nvarying vec3 vN;varying vec3 vV;varying vec3 vP;\nfloat hexd(vec2 p){p=abs(p);return max(dot(p,vec2(.866,.5)),p.y);}',
      '#include <dithering_fragment>': '#include <dithering_fragment>\nfloat rim=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);vec2 g=vP.xz*3.2+vec2(vP.y*1.6,0.);vec2 r=vec2(1.,1.732);vec2 a=mod(g,r)-r*.5;vec2 b=mod(g-r*.5,r)-r*.5;vec2 gv=dot(a,a)<dot(b,b)?a:b;float edge=smoothstep(.40,.48,hexd(gv));gl_FragColor.rgb*=.25+rim*1.6+edge*.9;gl_FragColor.a*=.25+rim*.9+edge*.5;' });
  };
  return m;
}
/** Painted-toy shading without lights: a lit and a shaded side with a soft step, and a pale rim, in every world and light. */
function toyMaterial() {
  const m = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide });
  m.onBeforeCompile = shader => {
    shader.vertexShader = patchShader(shader.vertexShader, { '#include <common>': '#include <common>\nvarying vec3 vN;', '#include <project_vertex>': '#include <project_vertex>\nvN=normalMatrix*(mat3(instanceMatrix)*(normal/max(vec3(1e-6),vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2])))));' });
    shader.fragmentShader = patchShader(shader.fragmentShader, { '#include <common>': '#include <common>\nvarying vec3 vN;', '#include <color_fragment>': '#include <color_fragment>\nvec3 n=normalize(vN);if(n.z<0.)n=-n;diffuseColor.rgb*=mix(.58,1.08,smoothstep(.1,.62,dot(n,vec3(-.36,.72,.59))));diffuseColor.rgb+=.22*pow(1.-n.z,3.);' });
  };
  return m;
}
/** Every cast is painted into shared instanced batches: one draw for all its soft pieces and one per solid shape in use. */
export class DisguiseFx implements Painter {
  readonly root = new T.Group();
  /** Room for eight big casts at once (a big one paints about 90 cards); what is over that is left out. */
  readonly cards = new CardBatch(768);
  private casts: Cast[] = [];
  private solids: Record<Solid, T.InstancedMesh>; private solidList: T.InstancedMesh[] = [];
  /** Parsed colours by hex string: put() runs hundreds of times a frame and parsing is not free. */
  private colors = new Map<string, T.Color>();
  private dummy = new T.Object3D(); private origin = new T.Vector3();
  private host: Host; private painted = 0; private ctx: LookContext = { x: 0, y: 0, z: 0, r: 1, t: 0, a: 0, f: 0, color: '#fff', n: 1, life: 1 };
  /** Pieces painted for the busiest cast of the last draw (tests). */
  maxPainted = 0;
  /** The painters (skill-visuals.ts): a chunk of their own, fetched once the game has started. */
  private looks: Looks | null = null;
  constructor(host: Host, looks: Looks | null = null) {
    this.host = host; this.looks = looks; this.root.name = 'disguise-effects'; this.dummy.rotation.order = 'YXZ';
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 0, 0, 1, 1, 0, -1], 3)); tri.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    const shapes: Record<Solid, T.BufferGeometry> = { orb: new T.SphereGeometry(1, 12, 8), box: new T.BoxGeometry(1, 1, 1), cone: new T.ConeGeometry(1, 1, 10), cyl: new T.CylinderGeometry(1, 1, 1, 14), torus: new T.TorusGeometry(1, .26, 8, 18).rotateX(Math.PI / 2), rock: new T.IcosahedronGeometry(1, 0), tri, dome: new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2) };
    const toy = toyMaterial();
    this.solids = {} as Record<Solid, T.InstancedMesh>;
    for (const kind of SOLIDS) {
      const mesh = new T.InstancedMesh(shapes[kind], kind === 'dome' ? domeMaterial() : toy, BATCH);
      mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.setColorAt(0, this.colorOf('#ffffff')); mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
      mesh.renderOrder = 2; mesh.name = kind; mesh.visible = false; this.solids[kind] = mesh; this.solidList.push(mesh); this.root.add(mesh);
    }
    this.root.add(this.cards.mesh);
  }
  /** Fetches the painters; a cast that began before they arrive is drawn from that moment on. */
  async load() { this.looks ??= await import('./skill-visuals.ts'); return this; }
  get busy() { return this.casts.length > 0; }
  get count() { return this.casts.length; }
  play(effect: CombatEffect) {
    const look = effect.look;
    if (!look || !DISGUISE_LOOKS.includes(look as typeof DISGUISE_LOOKS[number])) return false;
    if (!Number.isFinite(effect.x) || !Number.isFinite(effect.z) || !Number.isFinite(effect.radius)) return false;
    if (!this.looks) void this.load().catch(() => {});
    if (this.casts.length >= MAX_CASTS) this.casts.shift();
    this.casts.push({ effect: { ...effect, radius: Math.max(0, Math.min(40, effect.radius)) }, age: 0, life: Math.max(.05, Math.min(12, effect.duration ?? this.looks?.LOOK_LIFE[look] ?? .6)), model: this.looks?.FOLLOW.has(look) ? this.host.explorerAt(effect.x, effect.z) : null });
    this.draw(); return true;
  }
  update(dt: number) {
    if (!this.busy || !Number.isFinite(dt) || dt <= 0) return;
    // Age and drop finished casts in place (no new array per frame).
    let kept = 0; for (const c of this.casts) { c.age += dt; if (c.age < c.life) this.casts[kept++] = c; } this.casts.length = kept; this.draw();
  }
  clear() { this.casts = []; this.draw(); }

  /** True while this cast may paint one more piece. */
  private room() { return this.painted < MAX_PER_CAST && !!++this.painted; }
  face(...card: Parameters<CardBatch['face']>) { if (this.room()) this.cards.face(...card); }
  flat(...card: Parameters<CardBatch['flat']>) { if (this.room()) this.cards.flat(...card); }
  turned(...card: Parameters<CardBatch['turned']>) { if (this.room()) this.cards.turned(...card); }
  line(...card: Parameters<CardBatch['line']>) { if (this.room()) this.cards.line(...card); }
  put(kind: Shape, color: string, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, alpha = 1) {
    if (!this.room()) return;
    const cards = this.cards, most = Math.max(sx, sy, sz), seed = this.painted % 16 / 16;
    switch (kind) {
      case 'ring': cards.turned('ring', color, x, y, z, sx, sz, rx, ry, rz, false, .95 * alpha); return;
      case 'gring': cards.turned('ring', color, x, y, z, sx, sz, rx, ry, rz, false, .75 * alpha); return;
      case 'petal': cards.turned(Math.min(sx, sz) < most * .7 ? 'leaf' : 'petal', color, x, y, z, sx < sz ? sx : sz, sx < sz ? sz : sx, rx, sx < sz ? ry : ry + Math.PI / 2, rz, false, alpha); return;
      case 'star': cards.turned('star', color, x, y, z, sx, sy, rx, ry, rz, true, alpha); return;
      case 'heart': cards.turned('heart', color, x, y, z, sx, sy, rx, ry, rz, true, alpha); return;
      case 'mist': cards.face('puff', color, x, y, z, most * 1.15, most * 1.05, .85 * alpha, 0, seed); return;
      case 'gorb': // flat as a plate: light lying down; else a round glow
        if (sy < most * .4) cards.turned('glow', color, x, y, z, sx * 1.1, sz * 1.1, rx, ry, rz, false, .8 * alpha); else cards.face('glow', color, x, y, z, most * 1.4, most * 1.4, .9 * alpha); return;
      case 'gbox': {
        const mid = sx + sy + sz - most - Math.min(sx, sy, sz); if (most < mid * 1.7) { cards.face('spark', color, x, y, z, most, most, alpha, ry); return; }
        const d = this.dummy; d.rotation.set(rx, ry, rz); this.origin.set(most === sx ? 1 : 0, most === sy ? 1 : 0, most === sz && most !== sx && most !== sy ? 1 : 0).applyQuaternion(d.quaternion).multiplyScalar(most / 2);
        const o = this.origin; cards.line(color, x - o.x, y - o.y, z - o.z, x + o.x, y + o.y, z + o.z, Math.max(.03, mid * .6), .9 * alpha); return;
      }
      case 'orb': if (most < .17) { cards.face('glow', color, x, y, z, most * 1.9, most * 1.9, alpha, 0, 0, 0, .35); return; }
    }
    const b = this.solids[kind as Solid]; if (b.count >= BATCH) return;
    const d = this.dummy; d.position.set(x, y, z); d.scale.set(Math.max(1e-4, sx), Math.max(1e-4, sy), Math.max(1e-4, sz)); d.rotation.set(rx, ry, rz); d.updateMatrix(); b.setMatrixAt(b.count, d.matrix); b.setColorAt(b.count++, this.colorOf(color));
  }
  private colorOf(hex: string) { let c = this.colors.get(hex); if (!c) { c = new T.Color(hex); if (this.colors.size < 256) this.colors.set(hex, c); } return c; }
  private draw() {
    for (const batch of this.solidList) batch.count = 0; this.cards.clear();
    const n = Math.max(.25, Math.min(1, this.host.density?.() ?? 1)), c = this.ctx; this.maxPainted = 0;
    if (this.looks) for (const cast of this.casts) {
      const e = cast.effect; let x = e.x, z = e.z, y = this.host.ground(x, z) + .12;
      let facing = e.facing ?? 0; if (cast.model?.parent) { cast.model.getWorldPosition(this.origin); x = this.origin.x; z = this.origin.z; y = this.origin.y + .12;/* turn with the explorer it follows */ if (Number.isFinite(cast.model.rotation.y)) facing = cast.model.rotation.y; }
      // A cast from the air (effect.y, air-cast.ts) is painted at the height it began at; one that follows the explorer is there already.
      const high = cast.model?.parent ? 0 : Math.max(0, Math.min(8, e.y ?? 0));
      c.x = x; c.y = y + high; c.z = z; c.r = e.radius; c.t = Math.min(1, cast.age / cast.life); c.a = cast.age; c.f = facing; c.color = e.color; c.n = n; c.life = cast.life;
      this.painted = 0; this.looks.LOOKS[e.look!]?.(this, c); this.maxPainted = Math.max(this.maxPainted, this.painted);
    }
    this.cards.commit();
    for (const b of this.solidList) { b.visible = b.count > 0; if (!b.visible) continue; for (const [a, size] of [[b.instanceMatrix, 16], [b.instanceColor!, 3]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, b.count * size); a.needsUpdate = true; } }
  }
}
