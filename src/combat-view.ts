import * as T from 'three';
import {ELECTRIC_SHOTS,type CombatAlly,type CombatEffect,type Projectile} from './combat.ts';
import {makeSummon,animateSummon,summonHealth} from './summon-art.ts';
import {createHarpoonProjectile} from './harpoon-art.ts';
import {makeShot,poseShot} from './shot-art.ts';
import {CardBatch} from './glow-cards.ts';
/** A dash leaves a puff every step: they barely swell (0.7 m to 0.84 m), so the trail is a streak the width of the explorer and not a 2.3 m tube. */
export const TRAIL_GROW=.2;
/** How high a shot fired from the air still is (combat.ts Projectile y, reach): it comes down in a straight line over its range. */
export const shotLift=(p:{y?:number;reach?:number;remaining:number})=>p.y&&p.reach?p.y*Math.max(0,Math.min(1,p.remaining/p.reach)):0;
export class CombatView {
  private scene:T.Scene;private shots=new Map<number,T.Object3D>();private spareShots=new Map<string,T.Group[]>();private clock=0;private effects:Array<{e:CombatEffect;life:number;max:number}>=[];
  /** Rings, beams and trails, in one draw (glow-cards.ts). */
  readonly cards=new CardBatch(160);
  private allies=new Map<number,T.Group>();private spareAllies=new Map<string,T.Group[]>();
  /** Called every frame for each flying electric shot (skill-fx.ts crackles around it). */
  electric?:(x:number,y:number,z:number,dx:number,dz:number)=>void;
  /** A faint mote left behind a flying shot now and then (the world's pooled glow particles draw it). */
  trail?:(x:number,y:number,z:number,color:string)=>void;
  constructor(scene:T.Scene){this.scene=scene;scene.add(this.cards.mesh);}
  effect(e:CombatEffect){const life=e.duration??(e.kind==='cast'?.7:e.kind==='trail'?.24:.38);this.effects.push({e,life,max:life});this.paint();}
  private paint(){const cards=this.cards;cards.clear();
    for(const {e,life,max} of this.effects){const k=Math.max(0,life/max),y=(e.kind==='cast'?.15:.6)+Math.max(0,Math.min(8,e.y||0)),f=e.facing??0,r=e.radius;
      if(e.kind==='beam'){const x=e.x+Math.sin(f)*r,z=e.z+Math.cos(f)*r,w=(e.width??.65)/2;cards.line(e.color,e.x,y,e.z,x,y,z,w,k*.85);cards.line('#ffffff',e.x,y,e.z,x,y,z,w*.4,k,0,.8);}
      else if(e.kind==='trail'){const s=r*(1+(1-k)*TRAIL_GROW);cards.face('puff',e.color,e.x,y-.2,e.z,s,s*.8,k*.7,0,(e.x+e.z)%1);}
      else if(e.kind==='arc')cards.flat('slash',e.color,e.x,y,e.z,r,r,f,k*.9,.65,.3);
      else cards.flat('ring',e.color,e.x,y,e.z,e.kind==='cast'?r:r*(1.65-k*.65),undefined,0,k*.8,e.kind==='cast'?.1:.3);}
    cards.commit();}
  /**
   * Builds `count` summons of `kind` ahead of time into the spare pool and lets `compile` warm their shaders, so the
   * first cast shows them on its first frame (four at once stalled ~60 ms on their first cast).
   */
  prewarm(kind:CombatAlly['kind'],count:number,compile?:(group:T.Group)=>void){
    const list=this.spareAllies.get(kind)??[];while(list.length<count){const model=makeSummon(kind);model.userData.allyKind=kind;list.push(model);}this.spareAllies.set(kind,list);
    if(compile){const group=new T.Group();for(const model of list)group.add(model);compile(group);for(const model of list)group.remove(model);}
  }
  /** More summons to draw besides ours (main.ts: other explorers' hittable summons online). */
  extraAllies?:()=>CombatAlly[];
  update(dt:number,projectiles:Projectile[],active=true,own:CombatAlly[]=[]){
    const extra=this.extraAllies?.(),allies=extra?.length?[...own,...extra]:own;
    const allyIds=new Set(allies.map(ally=>ally.id));for(const[id,model]of this.allies)if(!allyIds.has(id)){this.disposeAlly(model);this.allies.delete(id);}
    for(const ally of allies){let model=this.allies.get(ally.id);if(!model){model=this.spareAllies.get(ally.kind)?.pop()??makeSummon(ally.kind);model.userData.allyKind=ally.kind;this.allies.set(ally.id,model);this.scene.add(model);}model.position.set(ally.x,0,ally.z);model.rotation.y=ally.facing??0;animateSummon(model,ally.kind,this.clock);if(ally.maxHp)summonHealth(model,ally.kind,(ally.hp??0)/ally.maxHp,ally.hurt??0);}
    const ids=new Set(projectiles.map(p=>p.id));for(const[id,mesh]of this.shots)if(!ids.has(id)){this.release(mesh);this.shots.delete(id);}
    if(active)this.clock+=dt;
    for(const p of projectiles){let mesh=this.shots.get(p.id);const up=shotLift(p);
      if(!mesh){
        if(p.kind==='harpoon')mesh=createHarpoonProjectile();
        else if(ELECTRIC_SHOTS.has(p.kind))mesh=new T.Mesh(new T.IcosahedronGeometry(.13,1),new T.MeshBasicMaterial({color:'#f2fdff'}));
        else{const key=p.kind+':'+(p.initialRadius??p.radius).toFixed(2)+':'+p.color;mesh=this.spareShots.get(key)?.pop()??makeShot(p.kind,p.initialRadius??p.radius,p.color);mesh.userData.key=key;mesh.userData.trailT=0;}
        this.shots.set(p.id,mesh);this.scene.add(mesh);}
      if(mesh.userData.look){poseShot(mesh as T.Group,p.x,(p.kind==='wave'?.55:1.05)+up,p.z,p.direction.x,p.direction.z,this.clock);
        if(active&&this.trail&&(mesh.userData.trailT-=dt)<=0){mesh.userData.trailT=.07;this.trail(p.x,1.05+up,p.z,p.color);}}
      else{mesh.position.set(p.x,1.05+up,p.z);if(p.kind==='harpoon')mesh.rotation.y=Math.atan2(p.direction.x,p.direction.z);if(active&&ELECTRIC_SHOTS.has(p.kind))this.electric?.(p.x,1.05+up,p.z,p.direction.x,p.direction.z);}}
    if(!active)return;
    if(this.effects.length||this.cards.count){let kept=0;for(const e of this.effects){e.life-=dt;if(e.life>0)this.effects[kept++]=e;}this.effects.length=kept;this.paint();}
  }
  clear(){for(const mesh of this.shots.values())this.release(mesh);this.shots.clear();this.effects=[];this.paint();for(const model of this.allies.values())this.disposeAlly(model);this.allies.clear();}
  private disposeAlly(group:T.Group){this.scene.remove(group);const kind=group.userData.allyKind as string,list=this.spareAllies.get(kind)??[];if(list.length<12)list.push(group);this.spareAllies.set(kind,list);}
  /** Pooled shots (shared geometry and materials) go back to their pool; the harpoon and electric bolts own theirs. */
  private release(obj:T.Object3D){if(obj.userData.look){this.scene.remove(obj);const key=obj.userData.key as string,list=this.spareShots.get(key)??[];if(list.length<24)list.push(obj as T.Group);this.spareShots.set(key,list);}else this.dispose(obj as T.Mesh);}
  private dispose(mesh:T.Mesh){this.scene.remove(mesh);mesh.geometry.dispose();(mesh.material as T.Material).dispose();}
}
