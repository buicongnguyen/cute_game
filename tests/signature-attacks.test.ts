import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {World,type Enemy} from '../src/world.ts';
import {newGame} from '../src/model.ts';
import {EnvironmentSimulation,createEnvironmentLayout} from '../src/environments.ts';
import {BOSS_SKILLS,BOSS_WINDUPS,knowsSkill} from '../src/boss-patterns.ts';
import {creatureFile,moverOf} from '../src/creature-art.ts';
import {terrainHeight} from '../src/environments.ts';
import {fillCreatureKit} from './support/creature-kit.ts';
import {STAGGER,staggerGain} from '../src/boss-stagger.ts';
import {BOUNCE,RAM,ROOTS,SIGNATURES,signatureMarks,signatureOpen,type SignatureSkill} from '../src/signature-rules.ts';
import {AMBUSH,SIGNATURE_OPEN,SIGNATURE_POWER,beginSignature,mergeSignature,sanitizeSignature,signatureHeight,stepSignature} from '../src/signature-attacks.ts';
import {Signatures} from '../src/signature-world.ts';
import vi from '../src/features-vi/signatures.ts';

// The home guardians' own attacks: what each promises the player (a warning, a way out, an opening) and no more harm than the attack it replaced.
const ALL=Object.keys(SIGNATURES) as SignatureSkill[],DT=.025;
type P={x:number;z:number};
/** The attack alone: its guardian at 0,0 walks where it asks to, nobody in its way; `move` walks the player before each step. */
function run(skill:SignatureSkill,player:P,{phase=1,seed=1,move,blocked}:{phase?:number;seed?:number;move?:(p:P,a:ReturnType<typeof beginSignature>)=>void;blocked?:(at:P)=>boolean}={}){
  const at={x:0,z:0},p={...player},a=beginSignature(skill,at,signatureMarks(skill,at,p,phase,seed),1),hits:{time:number;multiplier:number}[]=[],stages:string[]=[a.stage];let time=0;
  for(let i=0;i<800;i++){move?.(p,a);const r=stepSignature(a,DT,at,[{id:'me',...p}],{blocked:blocked?.(at)});time+=DT;if(r.go){at.x+=r.go.x;at.z+=r.go.z;}if(r.at)Object.assign(at,r.at);if(r.into)stages.push(r.into);for(const h of r.hits)hits.push({time,multiplier:h.multiplier});if(r.done)return{a,at,hits,stages,time,total:hits.reduce((s,h)=>s+h.multiplier,0)};}
  throw new Error('it never ended');
}
const away=(p:P,m:P,far:number)=>{const d=Math.hypot(p.x-m.x,p.z-m.z)||1;if(d<far){p.x+=(p.x-m.x||.01)/d*3.5*DT;p.z+=(p.z-m.z)/d*3.5*DT;}};

test('each of the four has one attack of its own, in the place of one shared attack, announced at least as long',()=>{
  for(const skill of ALL){const s=SIGNATURES[skill];assert.equal(BOSS_SKILLS[s.boss].filter(k=>k===skill).length,1,skill);assert.ok(!BOSS_SKILLS[s.boss].includes(s.replaces));assert.ok(BOSS_WINDUPS[skill]>=BOSS_WINDUPS[s.replaces],skill);
    for(const [type,skills] of Object.entries(BOSS_SKILLS))if(type!==s.boss)assert.ok(!skills.includes(skill),type);
    assert.ok(knowsSkill(s.boss,skill)&&knowsSkill(s.boss,s.replaces),'an older host still sends the shared one');}
  assert.ok(AMBUSH.warn>=BOSS_WINDUPS.spin);assert.ok(BOUNCE.squat+BOUNCE.air>=BOSS_WINDUPS.spin);
});

test('standing still costs no more than the replaced attack did, and every blow falls on a mark already shown',()=>{
  const before:Record<SignatureSkill,number>={roots:1,ram:1.3,ambush:.5*Math.floor(2.4/.35),bounce:.5*Math.floor(2.4/.35)};
  for(const skill of ALL)for(const d of [1.5,3,5,8]){const r=run(skill,{x:0,z:d});assert.ok(r.total<=before[skill]+1e-9,`${skill} from ${d} m: ${r.total}`);assert.ok(r.hits.length<=(skill==='bounce'?3:1));}
  assert.equal(run('roots',{x:0,z:3}).total,SIGNATURE_POWER.roots);assert.equal(run('ram',{x:0,z:5}).total,SIGNATURE_POWER.ram);assert.equal(run('ambush',{x:0,z:5}).total,SIGNATURE_POWER.ambush);
  assert.ok(run('ambush',{x:0,z:5}).hits[0].time>=AMBUSH.dive+AMBUSH.follow+AMBUSH.warn-DT);
});

test('roots: between two lines there is room to stand, near the trunk and far from it, and then its arms are stuck',()=>{
  assert.ok(ROOTS.apart-ROOTS.r*2>=1.2);
  for(const phase of [1,2])for(const seed of [1,2,3,4])for(const d of [2.5,4,7,10])for(const turn of [0,1,2.5,4]){
    const f={x:Math.sin(turn),z:Math.cos(turn)},player={x:f.x*d,z:f.z*d},marks=signatureMarks('roots',{x:0,z:0},player,phase,seed);assert.equal(marks.length,ROOTS.count*(phase===1?2:3));
    // Half the distance between two lines to the side: less than a walk of half a second.
    for(const side of phase===1?[seed%4<2?1:-1]:[1,-1]){const s=ROOTS.apart/2*side,p={x:player.x+f.z*s,z:player.z-f.x*s};assert.ok(marks.every(m=>Math.hypot(m.x-p.x,m.z-p.z)>m.r+.5));}
  }
  const r=run('roots',{x:0,z:4},{move:p=>{p.x=ROOTS.apart/2;}});assert.equal(r.hits.length,0);assert.deepEqual(r.stages,['run','open']);
});

test('the headlong run: a step aside is enough, and it ends dizzy, at the end of its lane or at the rock that stops it; who stands in it is hit once, without an opening',()=>{
  for(const d of [1.5,4,8]){const r=run('ram',{x:0,z:d},{move:p=>{p.x=RAM.r+.1;}});assert.equal(r.hits.length,0,`${d} m`);assert.deepEqual(r.stages,['run','open']);assert.ok(Math.abs(r.at.z-RAM.length)<.1);}
  const rock=run('ram',{x:0,z:8},{blocked:at=>at.z>4,move:p=>{p.x=3;}});assert.equal(rock.stages.at(-1),'open');assert.ok(rock.at.z<5);
  const hit=run('ram',{x:0,z:5});assert.equal(hit.hits.length,1);assert.deepEqual(hit.stages,['run','rest']);
  assert.equal(run('ram',{x:0,z:-1}).hits.length,1,'aimed at whoever is behind');
  // The server sees the bear in jumps: nobody in the lane is jumped over.
  const a=beginSignature('ram',{x:0,z:0},signatureMarks('ram',{x:0,z:0},{x:0,z:5}),1);stepSignature(a,.05,{x:0,z:0},[]);assert.equal(stepSignature(a,.05,{x:0,z:6},[{id:'me',x:0,z:4}]).hits.length,1);
});

test('the dive: it follows slower than a walk, its ring stays where it stopped, and a walk out of it in time is always enough; then it lies on its belly',()=>{
  for(const angle of [0,1,2,3,4,5])for(const d of [1,4,8]){
    const r=run('ambush',{x:Math.sin(angle)*d,z:Math.cos(angle)*d},{move:(p,a)=>{if(a.stage==='lurk')away(p,a.marks[0],AMBUSH.r+.3);}});assert.equal(r.hits.length,0,`${angle} ${d}`);assert.deepEqual(r.stages,['dive','follow','lurk','leap','open']);
  }
  assert.ok(3.5*AMBUSH.warn>AMBUSH.r+.3,'from its very middle');
});

test('the bounces: three rings, each smaller, each left at a walk; then it sits squashed',()=>{
  assert.ok(BOUNCE.r[0]>BOUNCE.r[1]&&BOUNCE.r[1]>BOUNCE.r[2]);
  for(const d of [2,5,9]){let begun=false;const r=run('bounce',{x:0,z:d},{move:(p,a)=>{if(!begun){begun=true;p.z+=BOUNCE.r[0]+.3;}const m=a.marks[a.next];if(m)away(p,m,m.r+.2);}});assert.equal(r.hits.length,0,`${d} m`);assert.deepEqual(r.stages,['air','squat','air','squat','air','open']);}
  // It never lands where it could not stand.
  const a=beginSignature('bounce',{x:0,z:0},signatureMarks('bounce',{x:0,z:0},{x:0,z:3}),1);for(let i=0;i<40&&a.stage==='air';i++)stepSignature(a,DT,{x:0,z:0},[{id:'me',x:0,z:20}],{walk:p=>p.z<5});assert.equal(a.stage,'squat');assert.ok(a.marks[1].z<5);
});

test('an opening: about two seconds, and every blow fills the stagger meter a little more',()=>{
  for(const skill of ALL){const r=run(skill,{x:30,z:30},{move:p=>{p.x=p.z=60;}});assert.equal(r.stages.at(-1),'open',skill);assert.ok(SIGNATURE_OPEN[skill]>=1.5&&SIGNATURE_OPEN[skill]<=2.5);}
  assert.equal(staggerGain({}),0);assert.equal(staggerGain({open:true}),STAGGER.open);assert.ok(staggerGain({knock:2.2,open:true})>staggerGain({knock:2.2}));assert.ok(staggerGain({critical:true,knock:2.2,open:true})<STAGGER.need);
});

test('from the net: only a whole, known attack is taken; a report a moment old does not set the clock back',()=>{
  const a=beginSignature('bounce',{x:1,z:2},signatureMarks('bounce',{x:1,z:2},{x:4,z:2}),7);assert.deepEqual(sanitizeSignature(JSON.parse(JSON.stringify(a))),a);
  for(const bad of [null,1,'roots',{},{...a,skill:'later'},{...a,skill:'toString'},{...a,stage:'dive'},{...a,age:NaN},{...a,x:1e9},{...a,marks:null},{...a,skill:'ambush',stage:'lurk',marks:[]}])assert.equal(sanitizeSignature(bad),undefined);
  assert.equal(sanitizeSignature({...a,marks:Array(999).fill(a.marks[0]),next:60})!.marks.length,32);
  const own=structuredClone(a),theirs=structuredClone(a);own.age=own.total=.3;theirs.age=theirs.total=.15;theirs.marks[0].x=3;assert.equal(mergeSignature(own,theirs,true),own);assert.equal(own.marks[0].x,3);assert.equal(own.age,.3);
  assert.equal(mergeSignature(own,{...theirs,id:8},true)!.id,8);assert.equal(mergeSignature(own,undefined,true),own);assert.equal(mergeSignature(own,undefined,false),undefined);
});

// The real world code; only WebGL is left out.
function world(){
  const w=Object.assign(Object.create(World.prototype),{
    state:newGame(),scene:new T.Scene(),camera:new T.OrthographicCamera(-3,3,3,-3,.1,20),root:new T.Group(),player:new T.Group(),companion:new T.Group(),position:new T.Vector3(),
    destination:null,route:[],selected:null,obstacles:[],entities:[],enemies:[],plotMeshes:[],cropSignatures:[],particles:[],keys:new Set<string>(),facing:0,time:0,planet:'home',hazardTimer:0,
    marker:new T.Mesh(),ring:new T.Mesh(),cameraTarget:new T.Vector3(),sun:new T.DirectionalLight(),raycaster:new T.Raycaster(),onInteract(){},onAttackEnemy(){},onDamage(){},onZone(){},
  }) as World;w.environment=new EnvironmentSimulation(createEnvironmentLayout('home'));return w;
}
/** The guardian at the turn of its own attack. */
function fight(skill:SignatureSkill,own=true){
  const w=world(),s=SIGNATURES[skill];if(own)w.signatures=new Signatures(w);w.position.set(33,0,0);const e=w.spawnSpecies(s.boss,30,0,0)! as Enemy;e.cooldown=0;e.skillCount=BOSS_SKILLS[s.boss].indexOf(skill);
  for(let i=0;i<200;i++){const at=e.skillCount;w.update(DT,true,false);if(e.phase==='windup'&&(e.skill===skill||e.skill===s.replaces))break;if(at!==e.skillCount)e.skillCount=BOSS_SKILLS[s.boss].indexOf(skill);if(e.phase==='recover'){e.cooldown=0;}}
  return{w,e};
}
test('in the world: wind-up, attack, opening without an attack, and back to the chase; and without this chunk the shared attack',()=>{
  for(const skill of ALL){
    const {w,e}=fight(skill);assert.equal(e.skill,skill);let hurt=0,early=0,open=0;w.onDamage=()=>{hurt++;if(e.phase==='windup')early++;if(signatureOpen(e.signature)&&e.signature!.age>0)open++;};const seen=new Set<string>();
    for(let i=0;i<400&&(e.phase==='windup'||e.signature||!seen.size);i++){w.update(DT,true,false);if(e.signature){seen.add(e.signature.stage);if(skill==='ram'||skill==='ambush')w.position.set(33,0,9);}assert.ok(Number.isFinite(e.x+e.z));}
    assert.equal(early,0,skill);assert.equal(open,0,skill);assert.ok(seen.has('open'),`${skill}: ${[...seen]}`);assert.equal(e.signature,undefined);assert.ok(hurt<=(skill==='bounce'?3:1),skill);
    assert.equal(fight(skill,false).e.skill,SIGNATURES[skill].replaces);
  }
});
test('a stagger and a defeat end the attack at once',()=>{
  const {w,e}=fight('roots');for(let i=0;i<200&&!e.signature;i++)w.update(DT,true,false);assert.ok(e.signature);w.damageEnemy(e,1e9);assert.equal(e.signature,undefined);assert.equal(e.hp,0);w.update(DT,true,false);
});

test('only the dive goes under the ground: there the crocodile is out of sight, in every other moment the trunks stay above',async()=>{
  await fillCreatureKit([creatureFile('treant')!]);const v=new T.Vector3(),bone=new T.Matrix4();
  for(const skill of ALL){
    const {w,e}=fight(skill),mover=moverOf(e.mesh)!;assert.ok(mover,skill);const {corners,low}=mover.rig.shape;let deep=0,frames=0;const seen=new Set<string>();
    for(let i=0;i<400&&(e.phase==='windup'||e.signature);i++){
      w.update(DT,true,false);const a=e.signature;if(!a)continue;if(skill==='ram'||skill==='ambush')w.position.set(33,0,9);seen.add(a.stage);frames++;
      e.mesh.updateMatrix();let top=-Infinity,under=Infinity;for(let c=0;c<corners.length;c+=4){v.set(corners[c+1],corners[c+2],corners[c+3]).applyMatrix4(mover.rig.matrixOf(corners[c],bone)).applyMatrix4(e.mesh.matrix);top=Math.max(top,v.y);under=Math.min(under,v.y);}
      const ground=terrainHeight(w.environment.layout,e);
      if(a.stage==='follow'&&a.age>DT||a.stage==='lurk'&&a.age>DT){deep++;assert.ok(top<ground,`${(top-ground).toFixed(2)} m of it shows`);}
      else if(a.stage!=='dive'&&a.stage!=='leap'&&a.stage!=='follow'&&a.stage!=='lurk')assert.ok(under>ground+low*e.mesh.scale.y-.08,`${skill} ${a.stage}: ${(ground-under).toFixed(2)} m in the ground`);
    }
    assert.ok(seen.has('open')&&frames>60,skill);assert.equal(deep>40,skill==='ambush',skill);assert.ok(Math.abs(e.mesh.position.y-terrainHeight(w.environment.layout,e))<.35,`${skill}: back on the ground`);
  }
});

test('every new word is there in Vietnamese',()=>{for(const s of Object.values(SIGNATURES))for(const text of [s.callout,s.word])assert.ok((vi as Record<string,string>)[text],text);});

test('a run that was broken off does not stop the next one',()=>{
  const {w,e}=fight('ram');w.position.set(33,0,12);for(let i=0;i<300&&!(e.signature?.stage==='run'&&e.signature.age>.1);i++)w.update(DT,true,false);assert.ok(e.signatureGo);const marks=structuredClone(e.signature!.marks);
  w.staggerBreak(e);assert.equal(e.signature,undefined);e.attackCount=(e.attackCount??0)+1;e.skill='ram';e.x-=1;e.z-=1;e.telegraphs=marks;w.signatures!.cast(e);const at={x:e.x,z:e.z};w.signatures!.step(e,DT);assert.equal(e.signature!.stage,'run');assert.ok(Math.hypot(e.x-at.x,e.z-at.z)>.1);
});
test('the crocodile beaten under the ground comes up for its last moment; the mushroom in the air stays where it is seen',()=>{
  const {w,e}=fight('ambush');for(let i=0;i<300&&e.signature?.stage!=='lurk';i++)w.update(DT,true,false);w.update(DT,true,false);const ground=Math.max(-.7,terrainHeight(w.environment.layout,e));assert.ok(e.mesh.position.y<ground-3);
  w.damageEnemy(e,1e9);assert.equal(e.hp,0);assert.ok(Math.abs(e.mesh.position.y-ground)<.01);w.update(DT,true,false);assert.ok(e.mesh.position.y>ground-.2);assert.equal(e.mesh.visible,true);
});
test('an explorer nobody can see is not followed by the dive nor by the next bounce, and a decoy near by is gone for first',()=>{
  const {w,e}=fight('ambush'),aim=()=>(w.signatures as unknown as {targets(e:Enemy):{id:string;hidden?:boolean;lure?:boolean}[]}).targets(e);w.playerStealth=true;assert.equal(aim()[0].hidden,true);
  for(let i=0;i<300&&e.signature?.stage!=='follow';i++)w.update(DT,true,false);const at={x:e.x,z:e.z};w.playerStealth=true;for(let i=0;i<20;i++)w.signatures!.step(e,DT);assert.ok(Math.hypot(e.x-at.x,e.z-at.z)<.2);
  w.playerStealth=false;w.decoyList=[{id:1,kind:'doll',x:e.x,z:e.z+7,r:.45,hp:5,maxHp:5,taunt:true,life:5,owner:null}];assert.deepEqual(aim().map(t=>!!t.lure),[false,true]);
  const a=beginSignature('bounce',{x:0,z:0},signatureMarks('bounce',{x:0,z:0},{x:0,z:1}),1);for(let i=0;i<40&&a.stage==='air';i++)stepSignature(a,DT,{x:0,z:0},[{id:'me',x:5,z:1,hidden:true}]);assert.deepEqual([a.marks[1].x,a.marks[1].z],[0,1],'on the spot');
});
