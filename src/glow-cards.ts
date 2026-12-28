import * as T from 'three';

/**
 * Glow cards: every soft, glowing or drawn piece of an effect (light, cartoon smoke, rings, magic circles, slashes,
 * sparkles, snowflakes...) is one quad in ONE instanced draw, and its picture is drawn by the shader. No textures, no
 * lights, nothing allocated per frame: callers clear(), put what is alive, then commit().
 *
 * Blending is premultiplied: `add` slides each card from paint (0) to light (1). About a half reads everywhere: pure
 * light vanishes on snow and candy ground, pure paint looks dull at night.
 */
export const CARD = {
  glow: 0, puff: 1, ring: 2, streak: 3, spark: 4, rune: 5, slash: 6, petal: 7, bubble: 8, crack: 9, burst: 10, note: 11, flake: 12, heart: 13, star: 14, swirl: 15, rays: 16, pool: 17, lane: 18, leaf: 19,
} as const;
export type CardKind = keyof typeof CARD;
/** Share of light in each kind when the caller does not say. */
const LIGHT: Partial<Record<CardKind, number>> = { glow: .4, ring: .1, streak: .3, spark: .4, rune: .1, slash: .2, swirl: .1, rays: .15, lane: .1, bubble: .25 };

const VERTEX = /* glsl */`
attribute vec3 aPos; attribute vec3 aU; attribute vec3 aV; attribute vec4 aTint; attribute vec4 aInfo;
varying vec2 vP; varying vec4 vC; varying vec4 vI;
void main(){
  float mode=floor(aInfo.x/64.+.001), lift;
  vec3 c=(modelViewMatrix*vec4(aPos,1.)).xyz; vec2 q=position.xy;
  if(mode<.5){c+=mat3(modelViewMatrix)*(aU*q.x+aV*q.y);lift=.1;}
  else if(mode<1.5){float s=sin(aV.z),k=cos(aV.z);c.xy+=mat2(k,s,-s,k)*vec2(q.x*aU.x,q.y*aV.y);lift=max(aU.x,aV.y);}
  else{vec3 a=mat3(modelViewMatrix)*aU,s=cross(a,c);float l=length(s);c+=a*q.x+(l>1e-5?s/l:vec3(1.,0.,0.))*aV.x*q.y;lift=aV.x;}
  vP=q;vC=aTint;vI=vec4(aInfo.x-mode*64.,aInfo.yzw);
  gl_Position=projectionMatrix*vec4(c,1.);
  // Only the depth moves towards the eye: a glow standing on the ground is not cut off along it.
  vec4 n=projectionMatrix*vec4(c-normalize(c)*lift,1.);gl_Position.z=n.z/n.w*gl_Position.w;
}`;
const FRAGMENT = /* glsl */`
varying vec2 vP; varying vec4 vC; varying vec4 vI;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float ln(float x,float w){return smoothstep(w,w*.35,abs(x));}
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
void main(){
  vec2 p=vP;float d=length(p),g=atan(p.x,p.y),s=vI.z,o=vI.w,a=0.,w=0.,k=1.,al=vC.a;int t=int(vI.x+.5);
  if(t==0){float q=max(0.,1.-d);a=q*q*.95+smoothstep(.45,.06,d)*.6;w=smoothstep(.42,.0,d)*.6;}
  else if(t==1){float r=.74+.13*sin(g*3.+s*6.)+.09*sin(g*5.-s*9.),n=vn(p*2.6+s*17.),cut=1.15*(1.-al);a=smoothstep(r+.02,r-.09,d)*smoothstep(cut-.18,cut,n*.6+.55*(1.-d)+.001);k=mix(.72,1.12,smoothstep(-.5,.7,dot(p,vec2(-.45,.8))+n*.4));al=min(1.,al*1.6);}
  else if(t==2){float h=max(.035,s*.4),m=1.-h*1.15,l=exp(-pow((d-m)/h*1.5,2.));a=(min(1.,l*1.25)+.18*smoothstep(m-.4,m,d)*step(d,m))*smoothstep(1.,.985,d);float u=(d-m)/h;w=.42*exp(-u*u*30.);k=1.05-.4*smoothstep(.12,.75,abs(u));}
  else if(t==3){float e=max(0.,1.-p.x*p.x),q=mix(sqrt(e),smoothstep(-1.,.75,p.x)*sqrt(e),s),y=abs(p.y)/max(q,.02);a=smoothstep(1.,.1,y)*mix(1.,smoothstep(-1.,.1,p.x),s);w=smoothstep(.36,.04,y)*.8;}
  else if(t==4){vec2 q=sqrt(abs(p));float v=1.-q.x-q.y,z=max(0.,1.-d*1.5);a=smoothstep(0.,.16,v)+.55*z*z;w=smoothstep(-.05,.35,v);}
  else if(t==5){float A=g+s*6.2832,n=.7854,b=mod(A,n)-n*.5,m=9.,G=ln(d-.965,.02)+.7*ln(d-.86,.012);for(int j=-1;j<2;j++)m=min(m,abs(d*cos(b+n*float(j))-.306));
    G+=.8*smoothstep(.017,.006,m)*step(d,.85);G+=.9*smoothstep(.05,.03,length(vec2((fract(A*1.9099)-.5)*d/1.9099,d-.912)));G+=.8*ln(d-.24,.014);a=min(1.,G)+.16*smoothstep(1.,.2,d);w=min(1.,G)*.22;}
  else if(t==6){float H=max(.05,s*3.1416),q=min(1.,abs(g)/H),th=max(.04,o)*(1.-q*q*.92);a=step(abs(g),H)*smoothstep(1.-th,.98,d)*smoothstep(1.,.97,d)*mix(.3,1.,smoothstep(-H,H*.7,g));w=smoothstep(1.-th*.25,.98,d)*.5;}
  else if(t==7){a=smoothstep(1.,.88,d);k=mix(1.12,.8,p.y*.5+.5);w=.3*smoothstep(.55,.0,length(p-vec2(-.25,-.3)));}
  else if(t==8){float e=d*d;a=(.12+.85*e*e*e)*smoothstep(1.,.96,d)+(.9-s)*smoothstep(.2,.12,length((p-vec2(-.42,.46))*vec2(1.,1.4)));w=.35+.5*smoothstep(.3,.1,length(p-vec2(-.42,.46)));}
  else if(t==9){float A=g*1.114+s*7.,i=floor(A),L=.6+.4*h1(vec2(i,s)),j=(vn(vec2(d*7.,i*7.+s*31.))-.5)*.55,x=abs(fract(A)-.5+j)*d*.9,W=.085*max(0.,1.-d/L);a=smoothstep(W,W*.35,x)*step(d,L)+.4*smoothstep(.5,.0,d);}
  else if(t==10){float A=g*1.7507+s*11.,z=abs(fract(A)-.5)*2.,r=mix(.58,.8+.2*h1(vec2(floor(A+.5),s)),z*z);a=smoothstep(r,r-.025,d);k=mix(1.,.22,smoothstep(r-.1,r-.07,d));w=smoothstep(r-.3,r-.36,d)*(1.-o);}
  else if(t==11){vec2 q=p-vec2(-.24,-.55);q=mat2(.93,-.37,.37,.93)*q;float m=max(smoothstep(.04,-.04,length(q*vec2(1.,1.45))-.32),smoothstep(.09,.06,sg(p,vec2(.05,-.5),vec2(.05,.78))));m=max(m,smoothstep(.12,.08,sg(p,vec2(.05,.74),vec2(.5,.38))));a=m;w=.2*smoothstep(.2,.0,length(p-vec2(-.34,-.46)));}
  else if(t==12){float b=abs(mod(g+.5236,1.0472)-.5236);vec2 q=d*vec2(sin(b),cos(b));float m=sg(q,vec2(0.),vec2(0.,.9));m=min(m,min(sg(q,vec2(0.,.45),vec2(.2,.65)),sg(q,vec2(0.,.68),vec2(.15,.83))));a=smoothstep(.085,.04,m)+.25*max(0.,1.-d);w=.6*smoothstep(.06,.0,m);}
  else if(t==13){vec2 q=vec2(p.x*1.22,p.y*1.2+.12);float e=dot(q,q)-1.;float f=e*e*e-q.x*q.x*q.y*q.y*q.y;a=smoothstep(.02,-.04,f);k=mix(.78,1.12,smoothstep(-.8,.7,p.y-p.x*.3));w=.75*smoothstep(.2,.08,length((p-vec2(-.4,.34))*vec2(1.,1.35)));}
  else if(t==14){float n=1.2566,b=abs(mod(g+n*.5,n)-n*.5);vec2 q=d*vec2(sin(b),cos(b));float m=dot(q-vec2(0.,.98),normalize(vec2(.58,.33)));a=smoothstep(.02,-.03,m);k=mix(.8,1.12,smoothstep(-.7,.7,p.y-p.x*.4));w=.5*smoothstep(-.12,-.38,m);}
  else if(t==15){float v=sin(g*(o>.5?2.:3.)+log(d+.06)*5.5+s*6.2832);a=smoothstep(-.1,.95,v)*smoothstep(1.,.72,d)*smoothstep(.02,.22,d)+.18*smoothstep(1.,.5,d);w=.3*smoothstep(.8,1.,v);k=.8+.3*smoothstep(-.1,.9,v);}
  else if(t==16){float v=.5+.5*sin(g*11.+s*6.2832)*sin(g*5.-s*9.),q=max(0.,1.-d);a=pow(q,1.1)*smoothstep(.25,.9,v)*.95+q*q*.45;w=smoothstep(.4,.0,d)*.6;}
  else if(t==17){float r=.88+.05*sin(g*5.+s*9.)+.05*sin(g*3.-s*5.),n=vn(p*3.+s*9.);a=smoothstep(r,r-.05,d)*mix(o,1.,smoothstep(r-.32,r-.04,d));k=.86+.3*n;w=.45*smoothstep(r-.13,r-.05,d);}
  else if(t==18){float x=abs(p.x),y=abs(p.y),e=smoothstep(.78,.93,x)*smoothstep(1.,.96,x);a=(e+.3*smoothstep(.2,.95,x)*step(x,.96)+.16)*smoothstep(1.,.85,y);w=.2*e;}
  else{float W=(1.-p.y*p.y)*.92;a=smoothstep(W,W-.14,abs(p.x));k=p.x>0.?1.08:.84;w=.35*smoothstep(.09,.03,abs(p.x));}
  a=min(1.,a)*al;if(a<.004)discard;
  gl_FragColor=vec4(mix(vC.rgb*k,vec3(1.),w),1.);
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vI.y));
}`;

const S = Math.sin, C = Math.cos;
/** Numbers per card: place 3, U 3, V 3, colour and opacity 4, kind/light/two parameters 4. */
const STRIDE = 17;
let shared: T.ShaderMaterial | null = null;
/** One material (one GPU program) for every batch of cards in the game. */
const cardMaterial = () => shared ??= new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });

export class CardBatch {
  readonly mesh: T.Mesh;
  /** Cards put since clear(), and the numbers behind them (17 each; tests read them). */
  count = 0; readonly data: Float32Array; readonly max: number;
  private buffer: T.InstancedInterleavedBuffer; private geometry = new T.InstancedBufferGeometry();
  /** Parsed colours by CSS string: cards are put hundreds of times a frame and parsing is not free. */
  private colors = new Map<string, T.Color>();

  constructor(max = 512, renderOrder = 3) {
    this.max = max; this.data = new Float32Array(max * STRIDE);
    this.buffer = new T.InstancedInterleavedBuffer(this.data, STRIDE); this.buffer.setUsage(T.DynamicDrawUsage);
    this.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
    this.geometry.setIndex([0, 1, 2, 2, 1, 3]);
    ([['aPos', 3], ['aU', 3], ['aV', 3], ['aTint', 4], ['aInfo', 4]] as const).reduce((at, [name, size]) => { this.geometry.setAttribute(name, new T.InterleavedBufferAttribute(this.buffer, size, at)); return at + size; }, 0);
    this.geometry.instanceCount = 0;
    this.mesh = new T.Mesh(this.geometry, cardMaterial());
    this.mesh.frustumCulled = false; this.mesh.renderOrder = renderOrder; this.mesh.name = 'glow-cards'; this.mesh.visible = false;
  }
  clear() { this.count = 0; }

  private write(kind: CardKind, mode: number, color: string, x: number, y: number, z: number, ux: number, uy: number, uz: number, vx: number, vy: number, vz: number, alpha: number, a: number, b: number, add = LIGHT[kind] ?? 0) {
    if (this.count >= this.max || !(alpha > .004)) return;
    let c = this.colors.get(color); if (!c) { c = new T.Color(color); if (this.colors.size < 256) this.colors.set(color, c); }
    const d = this.data; let i = this.count++ * STRIDE;
    d[i++] = x; d[i++] = y; d[i++] = z; d[i++] = ux; d[i++] = uy; d[i++] = uz; d[i++] = vx; d[i++] = vy; d[i++] = vz;
    d[i++] = c.r; d[i++] = c.g; d[i++] = c.b; d[i++] = Math.min(1, alpha); d[i++] = CARD[kind] + mode * 64; d[i++] = add; d[i++] = a; d[i] = b;
  }
  /** A card that always faces the camera, `w` × `h` m from its middle to its edge, rolled by `roll`. */
  face(kind: CardKind, color: string, x: number, y: number, z: number, w: number, h = w, alpha = 1, roll = 0, a = 0, b = 0, add?: number) { this.write(kind, 1, color, x, y, z, w, 0, 0, 0, h, roll, alpha, a, b, add); }
  /** A card lying on the ground, its top towards `facing`. */
  flat(kind: CardKind, color: string, x: number, y: number, z: number, w: number, l = w, facing = 0, alpha = 1, a = 0, b = 0, add?: number) { const s = S(facing), c = C(facing); this.write(kind, 0, color, x, y, z, c * w, 0, -s * w, s * l, 0, c * l, alpha, a, b, add); }
  /** A card turned like an object (rotation order YXZ): lying in its XZ plane, or standing in its XY plane (`upright`). */
  turned(kind: CardKind, color: string, x: number, y: number, z: number, w: number, l: number, rx: number, ry: number, rz: number, upright = false, alpha = 1, a = 0, b = 0, add?: number) {
    const cx = C(rx), sx = S(rx), cy = C(ry), sy = S(ry), cz = C(rz), sz = S(rz), u = [(cy * cz + sy * sx * sz) * w, cx * sz * w, (cy * sx * sz - sy * cz) * w];
    if (upright) this.write(kind, 0, color, x, y, z, u[0], u[1], u[2], (sy * sx * cz - cy * sz) * l, cx * cz * l, (sy * sz + cy * sx * cz) * l, alpha, a, b, add);
    else this.write(kind, 0, color, x, y, z, u[0], u[1], u[2], sy * cx * l, -sx * l, cy * cx * l, alpha, a, b, add);
  }
  /** A streak of light from one point to another, `width` m from its middle to its edge; `comet` 1 = a tail at the start and a bright head at the end. */
  line(color: string, ax: number, ay: number, az: number, bx: number, by: number, bz: number, width: number, alpha = 1, comet = 0, add?: number) { this.write('streak', 2, color, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, (bx - ax) / 2, (by - ay) / 2, (bz - az) / 2, width, 0, 0, alpha, comet, 0, add); }

  commit() {
    this.geometry.instanceCount = this.count; this.mesh.visible = this.count > 0; if (!this.count) return;
    this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, this.count * STRIDE); this.buffer.needsUpdate = true;
  }
}
