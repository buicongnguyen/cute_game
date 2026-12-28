import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type { CombatAlly } from './combat.ts';

/** Tiny shared models. CombatView owns instances, never disposes their shared resources. */
const sphere=new T.IcosahedronGeometry(1,1),box=new T.BoxGeometry(1,1,1),cone=new T.ConeGeometry(1,1,6),tube=new T.CylinderGeometry(1,1,1,8);
const taper=new T.CylinderGeometry(.75,1,1,10);
/** The lighthouse beam: a 12 m open cone from the lamp (combat.ts DZ.lighthouse.reach), glowing additive yellow. */
/** The beam is drawn double-sided and additive, so its two walls add up: 0.14 keeps the ground and creatures readable through it for its 6 s. */
export const BEAM_OPACITY=.14;
const beamGeometry=new T.ConeGeometry(3.2,12,20,1,true).rotateX(-Math.PI/2).translate(0,0,6).rotateX(.15);
const beamMaterial=new T.MeshBasicMaterial({color:'#fff2a0',transparent:true,opacity:BEAM_OPACITY,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),beamMaterial2=new T.MeshBasicMaterial({color:'#fff8d0'});
const mats=new Map<string,T.MeshStandardMaterial>();
const templates=new Map<string,T.Group>();
const mergedMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true});
function material(color:string){let m=mats.get(color);if(!m)mats.set(color,m=new T.MeshStandardMaterial({color,roughness:.85,flatShading:true}));return m;}
export function makeSummon(kind:CombatAlly['kind']){
  const cached=templates.get(kind);if(cached)return cached.clone(true);
  const root=new T.Group();root.name='summon-'+kind;
  const add=(geo:T.BufferGeometry,color:string,x:number,y:number,z:number,sx:number,sy=sx,sz=sx)=>{const m=new T.Mesh(geo,material(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);root.add(m);return m;};
  if(kind==='doll'){
    // The ninja's paper doll: folded from flat sheets, a round head with two dots and a smile, a bright belt, two pointed
    // arms and a stand. Creatures go for it, so it is white and red: easy to see on grass and on snow.
    add(tube,'#d8463f',0,.05,0,.42,.1,.42);
    const robe=add(cone,'#fffaf0',0,.72,0,.56,1.3,.34);robe.rotation.y=Math.PI/6;const back=add(cone,'#8d6bff',0,.7,-.07,.62,1.2,.32);back.rotation.y=Math.PI/6;
    add(box,'#ff5a4a',0,.78,.05,.52,.13,.4);add(box,'#ffd23f',0,.78,.27,.14,.17,.04);
    for(const side of [-1,1]){const arm=add(cone,'#fffaf0',side*.42,1.02,.04,.15,.62,.06);arm.rotation.z=side*1.15;add(box,'#ff5a4a',side*.13,1.02,.17,.05,.42,.03).rotation.z=side*.38;}
    add(sphere,'#fff4e2',0,1.5,0,.33,.34,.2);add(sphere,'#3a3350',0,1.62,-.05,.36,.3,.2);
    for(const side of [-1,1]){add(sphere,'#2a2440',side*.12,1.5,.19,.045,.06,.03);add(sphere,'#ff9fb0',side*.2,1.41,.17,.05,.035,.03);}
    add(box,'#d8463f',0,1.4,.2,.1,.025,.02);add(cone,'#ff5a4a',0,1.93,-.04,.12,.24,.08);
  }else if(kind==='lighthouse'){
    // A little lighthouse: red-and-white striped tower, a glowing lamp room, and the beam (pointing +z; the ally's facing turns it).
    for(let i=0;i<4;i++)add(taper,i%2?'#ffffff':'#e0403a',0,.3+i*.5,0,.48-i*.06,.5,.48-i*.06);
    add(tube,'#2c3e5a',0,2.12,0,.36,.14,.36);add(sphere,'#fff4b0',0,2.42,0,.26);add(cone,'#e0403a',0,2.85,0,.36,.4,.36);add(tube,'#6b5a3c',0,.04,0,.75,.08,.75);
    const lamp=new T.Mesh(sphere,beamMaterial2);lamp.name='lamp';lamp.position.set(0,2.42,0);lamp.scale.setScalar(.34);root.add(lamp);
    const beam=new T.Mesh(beamGeometry,beamMaterial);beam.name='beam';beam.position.set(0,2.35,0);root.add(beam);
  }else{
    // The army's sandbag wall: two courses of plump khaki bags round a 2.6 m ring (combat.ts DZ.sandbag.radius), the top
    // course offset like brickwork, and a little toy flag on the side it faces. Merged below into one draw.
    const r=2.4,n=16;
    for(let row=0;row<2;row++)for(let i=0;i<n;i++){const q=(i+row*.5)/n*Math.PI*2,bag=add(sphere,(i+row)%2?'#e2c98e':'#cdb075',Math.sin(q)*r,.2+row*.34,Math.cos(q)*r,.5,.2,.3);bag.rotation.y=q+Math.PI/2;}
    add(box,'#6b5a3c',0,1.3,r,.07,1.8,.07);add(box,'#4f8a2e',.36,1.95,r,.7,.42,.04);add(sphere,'#ffe45c',.36,1.95,r+.04,.1,.1,.03);
  }
  // Merge the rigid coloured parts once. Only named parts (the lamp, the beam) need separate draws.
  const pieces:T.BufferGeometry[]=[];
  for(const child of [...root.children])if(child instanceof T.Mesh&&!child.name){child.updateMatrix();const g=(child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone()).applyMatrix4(child.matrix),colors=new Float32Array(g.getAttribute('position').count*3),color=(child.material as T.MeshStandardMaterial).color;for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);g.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(g);root.remove(child);}
  if(pieces.length){root.add(new T.Mesh(mergeGeometries(pieces),mergedMaterial));for(const g of pieces)g.dispose();}
  templates.set(kind,root);return root.clone(true);
}
/**
 * A summon's hit points (combat.ts SUMMON_HP): a tiny two-sprite bar over it (shared materials, only scaled), and the
 * model itself settles lower and smaller as it weakens, with a short jolt when struck.
 */
const barBack=new T.SpriteMaterial({color:'#2a2633',depthWrite:false}),barFill={high:new T.SpriteMaterial({color:'#7be36a',depthWrite:false}),mid:new T.SpriteMaterial({color:'#ffc43d',depthWrite:false}),low:new T.SpriteMaterial({color:'#ff5a4a',depthWrite:false})};
const BAR_HEIGHT:Record<string,number>={doll:2.25,sandbag:2.45};
export function summonHealth(model:T.Group,kind:string,fraction:number,hurt=0){
  let bar=model.getObjectByName('hp-bar') as T.Group|undefined;
  if(!bar){bar=new T.Group();bar.name='hp-bar';const back=new T.Sprite(barBack);back.name='back';back.scale.set(1,.14,1);const fill=new T.Sprite(barFill.high);fill.name='fill';fill.center.set(0,.5);fill.position.x=-.47;fill.scale.set(.94,.09,1);fill.renderOrder=1;bar.add(back,fill);bar.position.set(0,BAR_HEIGHT[kind]??2,kind==='sandbag'?2.4:0);model.add(bar);}
  // The bar stays square to the world (the model turns to face its foe), so the fill grows from its left end on screen.
  bar.rotation.y=-model.rotation.y;const f=Math.max(0,Math.min(1,fraction)),fill=bar.getObjectByName('fill') as T.Sprite;
  fill.scale.x=.94*Math.max(.001,f);fill.material=f>.6?barFill.high:f>.3?barFill.mid:barFill.low;bar.visible=f<.999||hurt>0;
  const body=.82+.18*f,jolt=hurt>0?Math.sin(hurt*80)*.06:0;model.scale.set(body+jolt,body-jolt,body+jolt);
}
export function animateSummon(model:T.Group,kind:string,time:number){
  if(kind==='lighthouse'){const lamp=model.getObjectByName('lamp');if(lamp)lamp.scale.setScalar(.32+.05*Math.sin(time*9));}
  if(kind==='doll')model.rotation.z=.07*Math.sin(time*4);// it sways like a sheet of paper in the wind
}
