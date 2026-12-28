import test from 'node:test';
import assert from 'node:assert/strict';
import {CombatSimulation,type CombatTarget,type CombatHost,type CombatHit} from '../src/combat.ts';
function arena(){
 const p={x:0,z:0},targets:CombatTarget[]=[],hits:CombatHit[]=[];let heals=0,moving=false;
 const host:CombatHost={position:()=>p,facing:()=>0,face(){},targets:()=>targets,weapon:()=>({kind:'fist'}),stats:()=>({attack:10,critChance:0}),move:(x,z)=>{p.x+=x;p.z+=z;},effect(){},moving:()=>moving,hit:(t,h)=>{hits.push(h);t.hp-=h.amount;},heal:n=>{heals+=n;}};
 const sim=new CombatSimulation(host,()=>.5),add=(hp=100,maxHp=100,boss=false)=>{const t={id:String(targets.length),x:0,z:2,hp,maxHp,boss,radius:.5,phase:'chase'/* fighting the explorer: its pets may shoot it (pet-guard.ts) */};targets.push(t);return t;};
 return {p,host,sim,hits,add,targets,heals:()=>heals,move:()=>{moving=true;},run:(time:number,active=true)=>{for(let t=0;t<time-.0001;t+=.025)sim.update(Math.min(.025,time-t),active);}};
}
test('the tail spring lands with 1.8x attack, a throw of four metres and a small hop',()=>{
 const a=arena();a.add().z=8;a.sim.disguise('dz_dino',1);assert.equal(a.hits.length,0,'nothing before the landing');a.run(.55);assert.equal(a.hits[0].amount,18);assert.equal(a.hits[0].knock,4);assert.equal(a.hits[0].stun,0);assert.equal(a.hits[0].lift,.5);
});
test('the wind-up key: faster, tougher and stronger on active time only, with a spark every half second',()=>{
 const a=arena();a.add(1e5,1e5);a.sim.disguise('dz_mecha',2);assert.equal(a.sim.speedBonus,.35);assert.equal(a.sim.defenseBonus,60);
 a.run(20,false);assert.equal(a.sim.defenseBonus,60);assert.equal(a.hits.length,0);
 a.run(1);assert.equal(a.hits.length,2);assert.ok(a.hits.every(h=>h.amount===7),'0.55 of 10, 30% stronger');a.run(7.1);assert.equal(a.sim.speedBonus,0);assert.equal(a.sim.defenseBonus,0);const n=a.hits.length;a.run(1);assert.equal(a.hits.length,n);
});
test('equipped combat pet fires a real travelling projectile, pauses and observes its cooldown',()=>{
 const a=arena();const target=a.add(1e5,1e5);target.z=5;a.host.pet=()=>({x:0,z:0,dmg:.6,cd:1,shot:'fire'});
 a.sim.update(.025);assert.equal(a.hits.length,0);assert.equal(a.sim.projectiles.length,1);a.run(5,false);assert.equal(a.sim.projectiles.length,1);
 a.run(.6);assert.equal(a.hits.length,1);assert.equal(a.hits[0].amount,6);a.run(.35);assert.equal(a.sim.projectiles.length,0);a.run(.1);assert.equal(a.sim.projectiles.length,1);
 a.sim.reset();a.host.pet=()=>null;a.run(1);assert.equal(a.hits.length,1);
});

test('stolen life is capped at 6% of max HP per second over every source (2026-10-07 balance patch)',()=>{
 const a=arena(),target=a.add(1e5,1e5);target.z=1;a.host.stats=()=>({attack:10,maxHp:100,critChance:0,lifesteal:1});
 assert.equal(a.sim.basic(target),true);assert.ok(Math.abs(a.heals()-.06)<1e-9,'10 HP stolen, 6 healed');
 a.run(.6);a.sim.basic(target);assert.ok(Math.abs(a.heals()-.06)<1e-9,'nothing more within the same second');
 a.run(.6);assert.equal(a.sim.basic(target),true);assert.ok(Math.abs(a.heals()-.12)<1e-9,'the next second heals again');
});
test('pets and summons never heal their owner, even with life steal',()=>{
 const pet=arena(),target=pet.add(1e5,1e5);target.z=5;pet.host.stats=()=>({attack:10,maxHp:100,critChance:0,lifesteal:.5});pet.host.pet=()=>({x:0,z:0,dmg:.6,cd:1,shot:'fire'});
 pet.run(2);assert.ok(pet.hits.length>0,'the pet hit');assert.equal(pet.heals(),0);
 const garden=arena(),t2=garden.add(1e5,1e5);t2.z=7;garden.host.stats=()=>({attack:10,maxHp:100,critChance:0,lifesteal:.5});garden.sim.disguise('dz_fairy',3);garden.p.z=-20;/* away from its healing ring */
 garden.run(3);assert.ok(garden.hits.length>0,'the sunflowers hit');assert.equal(garden.heals(),0);
 const light=arena(),t3=light.add(1e5,1e5);t3.z=4;light.host.stats=()=>({attack:10,maxHp:100,critChance:0,lifesteal:.5});light.sim.disguise('dz_navy',3);
 light.run(3);assert.ok(light.hits.length>0,'the lighthouse hit');assert.equal(light.heals(),0);
});
test('lifesteal heals only accepted damage, not rejected or overkill damage',()=>{
 for(const dealt of [0,3]){const a=arena(),target=a.add();target.z=1;a.host.stats=()=>({attack:10,maxHp:100,critChance:0,lifesteal:.5});a.host.hit=()=>dealt;assert.equal(a.sim.basic(target),true);assert.equal(a.heals(),dealt*.5/100);}
});
