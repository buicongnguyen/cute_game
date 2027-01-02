import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createAccountStore} from '../server/account-store.mjs';
import {createCombatAuthority} from '../server/combat-authority.mjs';
import * as Game from '../src/model.ts';
import {enemyRoster} from '../src/enemy-roster.ts';
import {zoneAt} from '../src/environments.ts';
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
