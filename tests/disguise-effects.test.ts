import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CombatSimulation,DISGUISE_LOOKS,type CombatEffect,type CombatTarget} from '../src/combat.ts';
import {DISGUISE_INFO} from '../src/skill-info.ts';
import {DisguiseFx} from '../src/disguise-fx.ts';
import * as VISUALS from '../src/skill-visuals.ts';
import {makeSummon,animateSummon} from '../src/summon-art.ts';
import {CombatView} from '../src/combat-view.ts';

function arena(){const p={x:0,z:0},effects:CombatEffect[]=[],hits:string[]=[],statuses:Array<{id:string;kind:string}>=[],targets:CombatTarget[]=[{id:'near',x:0,z:2,hp:10000,maxHp:10000,radius:.5,facing:Math.PI/2},{id:'far',x:4,z:10,hp:10000,radius:.5}];let facing=0,healed=0;
 const sim=new CombatSimulation({position:()=>p,facing:()=>facing,face:a=>facing=a,targets:()=>targets,weapon:()=>({kind:'fist'}),stats:()=>({attack:10,critChance:0}),move:(x,z)=>{p.x+=x;p.z+=z;},moveTarget:(t,x,z)=>{t.x=x;t.z=z;},hit:(t,h)=>{hits.push(t.id);t.hp-=h.amount;return h.amount;},effect:e=>effects.push(e),status:(t,kind)=>statuses.push({id:t.id,kind}),heal:f=>healed+=f},()=>.5);
 return{sim,p,effects,hits,statuses,targets,get healed(){return healed;}};
}
for(const id of Object.keys(DISGUISE_INFO))for(let slot=0;slot<4;slot++)test(`${id} slot ${slot+1} completes, renders and resets`,()=>{
 const a=arena();assert.equal(a.sim.disguise(id,slot),true);for(let i=0;i<600;i++)a.sim.update(.025);
 assert.ok(a.effects.length||a.hits.length||a.healed>0||a.statuses.length,`${id} needs an observable result`);
 for(const e of a.effects)assert.ok(Number.isFinite(e.x)&&Number.isFinite(e.z)&&Number.isFinite(e.radius));
 a.sim.reset();assert.equal(a.sim.projectiles.length,0);assert.equal(a.sim.allies.length,0);assert.deepEqual(a.sim.statuses,{});
});
test('every new effect is bounded, renders finite transforms, expires and reuses its nine batches',()=>{
 const fx=new DisguiseFx({ground:()=>2,explorerAt:()=>null},VISUALS);
 for(const look of DISGUISE_LOOKS){assert.equal(fx.play({look,kind:'cast',x:2,z:3,radius:4,color:'#bbaaee',duration:2}),true);fx.update(.35);}
 assert.equal(fx.root.children.length,9,'eight solid shapes and one batch of cards');assert.ok(fx.busy);
 for(const child of fx.root.children){if(!(child instanceof T.InstancedMesh))continue;const b=child;assert.ok(b.count<=1024);for(const value of b.instanceMatrix.array.slice(0,b.count*16))assert.ok(Number.isFinite(value));}
 assert.ok(fx.cards.count>0&&fx.cards.count<=fx.cards.max);for(const value of fx.cards.data.slice(0,fx.cards.count*17))assert.ok(Number.isFinite(value));
 for(let i=0;i<200;i++)fx.play({look:'garden',kind:'cast',x:i,z:0,radius:4,color:'#ffffff',duration:8});assert.equal(fx.count,48);
 const geometries=fx.root.children.map(c=>(c as T.Mesh).geometry);fx.update(0);assert.equal(fx.count,48);fx.update(9);assert.equal(fx.count,0);assert.ok(fx.root.children.every(c=>!c.visible));fx.clear();assert.deepEqual(fx.root.children.map(c=>(c as T.Mesh).geometry),geometries);
});
test('the magnets pull only when they snap; pause and reset cancel the pull',()=>{
 const a=arena();a.targets[0].z=8;a.sim.disguise('dz_mecha',1);assert.equal(a.effects[0].look,'magnet');assert.equal(a.targets[0].z,8);a.sim.update(10,false);assert.equal(a.targets[0].z,8);a.sim.update(.25);assert.ok(Math.abs(a.targets[0].z-2.3)<1e-9);
 const b=arena();b.targets[0].z=8;b.sim.disguise('dz_mecha',1);b.sim.reset();b.sim.update(1);assert.equal(b.targets[0].z,8);
});
test('six cranes leave at once, share out the targets, turn toward moving targets and do not chase dead ones',()=>{
 const a=arena();a.targets[0].z=11;a.sim.disguise('dz_ninja',0);assert.equal(a.sim.projectiles.length,6);assert.deepEqual([...new Set(a.sim.projectiles.map(p=>p.homing))].sort(),['far','near']);
 a.sim.update(.16);const crane=a.sim.projectiles[0],prey=a.targets.find(t=>t.id===crane.homing)!;prey.x=-5;const before=crane.direction.x;a.sim.update(.05);assert.ok(crane.direction.x<before,'it turns after its creature');
 prey.hp=0;const straight={...crane.direction};a.sim.update(.05);assert.deepEqual(crane.direction,straight,'and flies straight on when there is nobody to follow');
});
test('a thrown gear turns home at the end of its way and is caught; its model goes back to the pool',()=>{
 const a=arena();a.targets.length=0;a.sim.disguise('dz_mecha',0);const gear=a.sim.projectiles[1],view=new CombatView(new T.Scene());assert.equal(gear.back,'out');view.update(.1,a.sim.projectiles);assert.ok((view as any).shots.get(gear.id));
 for(let i=0;i<30;i++)a.sim.update(.025);assert.equal(gear.back,'home');for(let i=0;i<60;i++)a.sim.update(.025);assert.equal(a.sim.projectiles.length,0);view.update(.1,a.sim.projectiles);assert.equal((view as any).shots.size,0);assert.ok([...(view as any).spareShots.values()].some((list:unknown[])=>list.length>0));
});
test('summons of one kind share their geometry, and the doll sways',()=>{const a=makeSummon('doll'),b=makeSummon('doll');const list=(g:T.Object3D)=>{const out:T.Mesh[]=[];g.traverse(o=>{if(o instanceof T.Mesh)out.push(o);});return out;};assert.equal(list(a)[0].geometry,list(b)[0].geometry);animateSummon(a,'doll',.3);const at=a.rotation.toArray().join()+a.position.y;animateSummon(a,'doll',.9);assert.notEqual(a.rotation.toArray().join()+a.position.y,at);});
test('the whirlwind follows its explorer, and finished casts drop out while live ones keep their order',()=>{
 const scene=new T.Group(),model=new T.Object3D();scene.add(model);let asked=0;
 const fx=new DisguiseFx({ground:()=>0,explorerAt:()=>{asked++;return model;}},VISUALS);
 assert.equal(fx.play({look:'whirl',kind:'cast',x:0,z:0,radius:3,color:'#e5f6ff',duration:2.2}),true);assert.equal(asked,1,'whirl asks for the explorer to follow');
 const centre=()=>{let sx=0;for(let i=0;i<fx.cards.count;i++)sx+=fx.cards.data[i*17];return sx/fx.cards.count;};
 const before=centre();model.position.x=20;fx.update(.05);assert.ok(centre()-before>15,'the swirl moved with the explorer');
 fx.clear();fx.play({look:'garden',kind:'cast',x:0,z:0,radius:2,color:'#ffffff',duration:1});fx.play({look:'garden',kind:'cast',x:1,z:0,radius:2,color:'#ffffff',duration:3});fx.play({look:'garden',kind:'cast',x:2,z:0,radius:2,color:'#ffffff',duration:.5});
 fx.update(1.2);assert.equal(fx.count,1);fx.update(2);assert.equal(fx.count,0);assert.ok(!fx.busy);
});
