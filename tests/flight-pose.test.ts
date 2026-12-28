import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {World} from '../src/world.ts';
import * as M from '../src/model.ts';
import {planePose,clearPlanePose} from '../src/flight-pose.ts';
function avatar(){const m=new T.Group(),body=new T.Group();m.add(body);for(const name of ['arm-left','arm-right','leg-left','leg-right','head']){const p=new T.Group();p.name=name;body.add(p);}return m;}
test('on the paper plane the explorer lies along the facing in every direction with both arms ahead and no marching legs',()=>{
 for(const facing of [0,Math.PI/2,Math.PI,-Math.PI/2]){const m=avatar();m.rotation.y=facing;planePose(m);const up=new T.Vector3(0,1,0).applyQuaternion(m.quaternion);assert.ok(up.x*Math.sin(facing)+up.z*Math.cos(facing)>.9);assert.equal(m.getObjectByName('leg-left')!.rotation.x,m.getObjectByName('leg-right')!.rotation.x);assert.ok(m.getObjectByName('arm-right')!.rotation.x<-2.8);clearPlanePose(m);assert.equal(m.rotation.x,0);assert.equal(m.rotation.y,facing);assert.equal(m.rotation.order,'XYZ');}
});
test('the plane carries the avatar only while the superhero dashes; the walk comes back after it',()=>{
 const w=Object.create(World.prototype) as World;Object.assign(w,{state:M.newGame(),player:avatar(),moving:true,weaponKind:'fist',time:0,facing:1,walkClock:0});w.state.gear.disguise='dz_superhero';
 w.position=new T.Vector3();
 const tick=()=>{if(w.moving)w.position.x+=.6;w.player.position.set(0,0,0);w.player.scale.setScalar(1);(w as any).animatePlayer(.05);};
 (w as any).pose={kind:'dash',t:0,duration:.7};tick();const leg=w.player.getObjectByName('leg-left')!;assert.equal(w.player.rotation.x,1.2);const angle=leg.rotation.x;assert.ok(w.player.position.y>.3,'up on the wings');
 (w as any).pose=null;for(let i=0;i<20;i++)tick();assert.equal(w.player.rotation.order,'XYZ');assert.ok(Math.abs(w.player.rotation.x)<.3);assert.notEqual(leg.rotation.x,angle);
 w.state.gear.disguise='dz_navy';(w as any).pose={kind:'dash',t:0,duration:.7};tick();assert.notEqual(w.player.rotation.x,1.2,'only the superhero has a paper plane');
});
