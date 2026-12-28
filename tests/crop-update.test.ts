import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.ts';
const fruits = [
  ['apple',3,6,410,620],['grape',5,7,470,720],['mango',7,9,580,930],['pineapple',9,10,760,1220],
  ['coconut',11,11,830,1320],['durian',13,13,1050,1680],['lychee',15,15,1220,1990],['peach',17,16,1650,2600],
] as const;
test('eight long fruits take real hours, pay a little more the longer they grow, need no seed and matching cooked catalog entries',()=>{
  assert.equal(M.LEGACY_CROP_IDS.length,19);assert.equal(Object.keys(M.CROPS).length,27);
  for(const [id,level,hours,xp,sell] of fruits){
    assert.deepEqual([M.CROPS[id].level,M.CROPS[id].duration,M.CROPS[id].xp,M.ITEMS[id].sell],[level,hours*3600_000,xp,sell]);
    assert.equal(M.CROPS[id].seed,undefined);assert.equal(M.ITEMS['cooked_'+id].base,id);
  }
  // The slower tree is never the worse one: energy an hour stays level or rises from one unlock to the next (within 3%).
  for(let i=1;i<fruits.length;i++)assert.ok(fruits[i][4]/fruits[i][2]>fruits[i-1][4]/fruits[i-1][2]*.97||fruits[i][4]>fruits[i-1][4]*1.2,fruits[i][0]);
  assert.equal(M.ITEMS.apple.heal,150);assert.equal(M.ITEMS.coconut.heal,420);assert.equal(M.ITEMS.peach.heal,9999);
  assert.equal(M.ITEMS.grape.heal,728,'a fruit without its own healing uses its sale energy');
  assert.deepEqual(M.ITEMS.peach.buff,{atk:.2,def:15,regen:5,xp:.5,time:360});
});
test('the first two crops; reloading never multiplies inventory or EXP',()=>{
  assert.deepEqual([M.CROPS.carrot.duration,M.CROPS.carrot.xp,M.ITEMS.carrot.sell],[80_000,10,8]);
  assert.deepEqual([M.CROPS.radish.duration,M.CROPS.radish.xp,M.ITEMS.radish.sell],[180_000,24,18]);
  assert.equal(M.ITEMS.carrot.heal,12);assert.equal(M.ITEMS.cooked_carrot.heal,24);
  const s=M.newGame();s.bag.carrot=4;s.xp=3;s.energy=27;
  const r=M.parseSave(JSON.stringify(M.parseSave(JSON.stringify(s))))!;
  assert.equal(r.bag.carrot,4);assert.equal(r.xp,3);assert.equal(r.energy,27);
});
test('new fruit crops remain single harvests, accept capped fertilizer and remain single harvests',()=>{
  for(const [id,level] of fruits){
    const s=M.newGame();s.level=level;s.bag.manure=2;const at=1_000_000;
    assert.ok(M.plant(s,0,id,at));assert.equal(M.cropProgress(s.plots[0],at+M.CROPS[id].duration-1)<1,true);
    assert.equal(M.fertilize(s,0,at,'manure'),true);assert.equal(s.bag.manure,1);assert.equal(at-s.plots[0].plantedAt,2*3600_000);
    const ripeAt=s.plots[0].plantedAt+M.cropDuration(s.plots[0]);assert.equal(M.harvest(s,0,ripeAt-1),null);
    assert.equal(M.harvest(s,0,ripeAt),id);assert.equal(s.bag[id],1);assert.equal(s.plots[0].crop,null);
    assert.equal(M.harvest(s,0,ripeAt),null);assert.equal(s.bag[id],1);
  }
});
