import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createAccountStore} from '../server/account-store.mjs';
import {createCombatAuthority} from '../server/combat-authority.mjs';
import * as T from 'three';
import * as Game from '../src/model.ts';
import {World} from '../src/world.ts';
import {Signatures} from '../src/signature-world.ts';
import {enemyRoster} from '../src/enemy-roster.ts';
import {EnvironmentSimulation,createEnvironmentLayout,zoneAt} from '../src/environments.ts';
import {SIGNATURES,signatureMarks} from '../src/signature-rules.ts';
import {beginSignature,stepSignature} from '../src/signature-attacks.ts';

/** A spot in each guardian's own country. */
const PLACE=Object.fromEntries(enemyRoster('home').filter(e=>e.boss).map(e=>{for(let r=30;r<140;r+=4)for(let a=0;a<6.3;a+=.1){const p={x:Math.cos(a)*r,z:Math.sin(a)*r};if(zoneAt(p)===e.zone&&zoneAt({x:p.x,z:p.z+8})===e.zone)return[e.type,[p.x,p.z]];}return[e.type,[0,0]];}));
// The guardians' own attacks with the server as the judge (combat-authority.mjs): the same steps and blows as solo.
async function fixture(t){
  t.mock.timers.enable({apis:['Date','setInterval'],now:1800000000000});
  const dataDir=await mkdtemp(path.join(tmpdir(),'cute-signature-')),store=await createAccountStore({dataDir,databaseUrl:''}),profile=Game.newGame();profile.level=9;profile.hp=Game.maxHp(profile);
  const account=await store.create({id:'actor',username:'actor',hash:'fixture-hash',salt:'fixture-salt',profile,friends:[],requests:[],profileRevision:0});
  const peer={account,active:true,visit:null,planet:'home',room:'public:home',pose:{x:30,z:4,facing:0,moving:false},socket:{}},peers=new Map([['actor',peer]]),room={id:peer.room,members:new Set(['actor']),host:'actor',enemies:[],killed:new Set()},rooms=new Map([[room.id,room]]),messages=[],emit=v=>messages.push(structuredClone(v));
  const authority=createCombatAuthority({store,peers,rooms,remember:v=>Object.assign(account,v),onError:e=>t.diagnostic(e.stack),send:(_,v)=>emit(v),broadcast:(_,v)=>emit(v),onDeath(){}});t.after(async()=>{await authority.close();await store.close();});
  return{authority,peer,room,messages,engine:()=>authority.engineFor(peer)};
}
/** One attack: the host's reports carry the guardian as the solo steps walk it; the player stands or walks as `move` says. */
function play(t,f,type,skill,move=()=>{}){
  const [x,z]=PLACE[type];Object.assign(f.peer.pose,{x,z:z+4});const d=enemyRoster('home').find(e=>e.type===type),report=extra=>f.authority.acceptSnapshots(f.room,[{id:d.id,type,x,z,facing:0,attackCount:2,skill,...extra}]);report({phase:'chase'});const enemy=f.authority.state(f.room).enemies.get(d.id);
  enemy.damage=1;report({phase:'windup'});assert.ok(enemy.cast,`${skill} accepted`);const stages=[],start=Date.now();let first=0,hits=0;const events=f.engine().healthEvents,push=events.push;events.push=function(...list){hits+=list.filter(h=>h.amount<0).length;return push.apply(this,list);};
  for(let i=0;i<160&&!(first&&!enemy.signature);i++){
    t.mock.timers.tick(50);f.authority.snapshots?.(f.room);const own=enemy.combatAttacks.find(c=>c.signature)?.signature;enemy.signature=own?structuredClone(own):undefined;move(f.peer.pose,own);
    if(own){first||=Date.now()-start;if(stages.at(-1)!==own.stage)stages.push(own.stage);if(skill==='ram'&&own.stage==='run')report({phase:'charge',z:enemy.z+.9,signature:own});if(own.stage==='follow'&&f.peer.pose.z-enemy.z>.3)report({phase:'signature',z:enemy.z+.18,signature:own});}
  }
  return{enemy,stages,first,hits};
}
const solo=skill=>{const at={x:0,z:0},a=beginSignature(skill,at,signatureMarks(skill,at,{x:0,z:4}),2),stages=[a.stage];let hits=0;for(let i=0;i<200;i++){const r=stepSignature(a,.05,at,[{id:'me',x:0,z:4}]);if(r.go){at.x+=r.go.x;at.z+=r.go.z;}if(r.at)Object.assign(at,r.at);if(r.into)stages.push(r.into);hits+=r.hits.length;if(r.done)break;}return{stages,hits};};

for(const [skill,s] of Object.entries(SIGNATURES))test(`${skill}: the server warns as long and strikes as often as solo play`,async t=>{
  const f=await fixture(t),r=play(t,f,s.boss,skill);assert.ok(r.first>=s.windup*1000-1,`${r.first} ms of warning`);t.diagnostic(`${r.stages} hits ${r.hits}`);
  const alone=solo(skill);assert.deepEqual(r.stages,alone.stages);assert.equal(r.hits,alone.hits);
});
test('the server too leaves whoever stepped aside alone, and then the guardian is open: blows fill its stagger meter faster',async t=>{
  const f=await fixture(t),{enemy,stages,hits}=play(t,f,'treant','roots',p=>{p.x=PLACE.treant[0]+1.45;});assert.equal(hits,0);assert.deepEqual(stages,['run','open']);
  const blow=open=>{t.mock.timers.tick(1500);if(enemy.stagger)enemy.stagger.fill=0;enemy.signature=open?{...beginSignature('roots',enemy,[],9),stage:'open'}:undefined;f.engine().sim.random=()=>.99;f.engine().nextBasic=0;f.peer.pose.x=enemy.x;f.peer.pose.z=enemy.z+1.5;f.authority.basic(f.peer,enemy.id);return enemy.stagger.fill;};
  blow(false);t.mock.timers.tick(4000); // a fight's first seconds fill nothing
  const shut=blow(false);assert.ok(blow(true)>shut);
});
test('an older host still sends the shared attack, a newer one something unknown: the first is played, the second left alone',async t=>{
  const f=await fixture(t),d=enemyRoster('home').find(e=>e.type==='bear'),[x,z]=PLACE.bear;Object.assign(f.peer.pose,{x,z:z+4});const send=(skill,attackCount,signature)=>f.authority.acceptSnapshots(f.room,[{id:d.id,type:'bear',x,z,facing:0,phase:'windup',skill,attackCount,signature}]);
  send('something-new',2,{skill:'something-new'});const bear=f.authority.state(f.room).enemies.get(d.id);assert.equal(bear.cast,undefined);for(let i=0;i<40;i++)t.mock.timers.tick(50);send('charge',3);assert.equal(bear.cast.skill,'charge');for(let i=0;i<60;i++)t.mock.timers.tick(50);assert.ok(bear.hp>0);
});

// The host's own browser with the real world code, and its reports coming back from the server late, as they do online.
function hostWorld(e){
  const w=Object.assign(Object.create(World.prototype),{state:Game.newGame(),scene:new T.Scene(),camera:new T.OrthographicCamera(-3,3,3,-3,.1,20),root:new T.Group(),player:new T.Group(),companion:new T.Group(),position:new T.Vector3(),destination:null,route:[],selected:null,obstacles:[],entities:[],enemies:[],plotMeshes:[],cropSignatures:[],particles:[],keys:new Set(),facing:0,time:0,planet:'home',hazardTimer:0,
    marker:new T.Mesh(),ring:new T.Mesh(),cameraTarget:new T.Vector3(),sun:new T.DirectionalLight(),raycaster:new T.Raycaster(),onInteract(){},onAttackEnemy(){},onDamage(){},onZone(){},networkRole:'host',localPlayerId:'actor'});
  w.environment=new EnvironmentSimulation(createEnvironmentLayout('home'));w.signatures=new Signatures(w);const [x,z]=PLACE.bear,bear=w.spawnSpecies('bear',x,z,0);bear.id=e.id;return{w,bear};
}
for(const trip of [0,40,100,200,400])for(const ahead of [7,0])test(`online, ${trip} ms there and back: the bear's run ${ahead?'reaches whoever stands in its lane':'goes its whole length when nobody does'}`,async t=>{
  const f=await fixture(t),d=enemyRoster('home').find(e=>e.type==='bear'),{w,bear}=hostWorld(d),[x,z]=PLACE.bear,post=[];let hurt=0,clock=0,told=0,read=0;w.onDamage=()=>{hurt++;};
  w.position.set(x,0,z+7);Object.assign(f.peer.pose,{x,z:z+7});
  const step=(ms=16)=>{t.mock.timers.tick(ms);clock+=ms;f.messages.slice(read).forEach(m=>{if(m.type==='enemies')post.push([clock+trip/2,()=>w.applyEnemySnapshots(m.enemies)]);});read=f.messages.length;
    if(clock-told>=150){told=clock;const report=structuredClone(w.enemySnapshots());post.push([clock+trip/2,()=>{const back=structuredClone(f.authority.acceptSnapshots(f.room,report));post.push([clock+trip/2,()=>w.applyEnemySnapshots(back)]);}]);}
    for(let i=0;i<post.length;i++)if(post[i][0]<=clock)post.splice(i--,1)[0][1]();};
  // The wind-up, both sides agreed on it; then the run as the host's browser plays it.
  for(let i=0;i<20;i++)step();bear.attackCount=2;bear.skill='ram';bear.telegraphs=signatureMarks('ram',bear,w.position,1,2);bear.phase='windup';bear.phaseTime=SIGNATURES.ram.windup;for(let i=0;i<74;i++)step();
  const from={x:bear.x,z:bear.z};bear.skill='ram';bear.attackCount=2;bear.telegraphs=signatureMarks('ram',bear,w.position,1,2);w.signatures.cast(bear);assert.equal(bear.signature?.skill,'ram');if(!ahead){w.position.x+=6;f.peer.pose.x+=6;}
  let end='';for(let i=0;i<60&&!end;i++){w.signatures.step(bear,.016);if(bear.signature?.stage!=='run')end=bear.signature?.stage??'gone';step();}
  const far=Math.hypot(bear.x-from.x,bear.z-from.z);assert.equal(end,ahead?'rest':'open',`after ${far.toFixed(1)} m`);assert.ok(ahead?far>4.5:far>8,`${far.toFixed(1)} m`);if(ahead)assert.ok(hurt<=1);
  // And there it stays while it can not fight, however late the reports come back.
  for(let i=0;i<35;i++){w.signatures.step(bear,.016);step();assert.ok(Math.hypot(bear.x-from.x,bear.z-from.z)>far-.05,`pulled back after ${i} steps`);}
});
test('the server too: an unseen explorer is not followed under the ground, a decoy is gone for first',async t=>{
  const walk=(stealth,decoys)=>{let at=null;const a=beginSignature('ambush',{x:0,z:0},[],1);a.stage='follow';const points=[{id:'actor',x:5,z:0,hidden:stealth},...decoys];at=stepSignature(a,.05,{x:0,z:0},points).go;return at;};
  assert.ok(walk(false,[]).x>0);assert.equal(walk(true,[]),undefined);assert.ok(walk(false,[{id:'decoy a 1',x:0,z:7,lure:true}]).z>0);assert.ok(walk(false,[{id:'decoy a 1',x:0,z:7,lure:false}]).x>0);
  const f=await fixture(t);f.engine().sim.statuses.stealth=9;const r=play(t,f,'croc','ambush');assert.ok(r.stages.includes('lurk'),'and the attack runs to its end');
});
