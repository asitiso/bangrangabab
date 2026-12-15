import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, buy, startCooking, finishCooking, feed, startTrip, choose, gather, claim, parseSave,applyWorldRewards} from '../engine.mjs';

test('unaffordable and invalid purchases cannot alter wallet or inventory', () => {
  const s=createGame(); s.gold=0; const before=JSON.stringify(s);
  assert.throws(()=>buy(s,'sauce',1)); assert.throws(()=>buy(s,'sauce',-1));
  assert.equal(JSON.stringify(s),before);
});
test('purchase charges once for all items',()=>{
  const s=createGame(); s.gold=100; s.bag.sauce=0; buy(s,'sauce',2);
  assert.equal(s.gold,76); assert.equal(s.bag.sauce,2);
});
test('pending cooking survives save and cannot consume twice or reward twice',()=>{
  const s=createGame(); const meat=s.bag.meat; startCooking(s,'ginger');
  assert.equal(s.bag.meat,meat-2); assert.throws(()=>startCooking(s,'ginger'));
  const saved=parseSave(JSON.stringify(s)); finishCooking(saved,[1,1,1]);
  assert.equal(saved.dishes.length,1); assert.equal(saved.dishes[0].quality,3);
  assert.throws(()=>finishCooking(saved,[1,1,1]));
});
test('missing ingredients and locked recipe do not spend ingredients',()=>{
  const s=createGame();s.bag.sauce=0;const before=JSON.stringify(s);
  assert.throws(()=>startCooking(s,'ginger'));assert.throws(()=>startCooking(s,'pudding'));
  assert.equal(JSON.stringify(s),before);
});
test('feeding consumes a cooked meal and boosts correct companion only',()=>{
  const s=createGame();startCooking(s,'ginger');finishCooking(s,[1,1,1]);
  const id=s.dishes[0].id;feed(s,id,'fel');assert.equal(s.dishes.length,0);
  assert.ok(s.friends.fel.affinity>0);assert.equal(s.friends.sui.affinity,0);
  assert.throws(()=>feed(s,id,'fel'));
});
test('locked area rejects entry and a trip pays once after three decisions',()=>{
  const s=createGame();assert.throws(()=>startTrip(s,2));startTrip(s,0);
  assert.throws(()=>startTrip(s,0));const gold=s.gold;
  choose(s,'safe');choose(s,'safe');assert.equal(s.gold,gold);choose(s,'safe');
  assert.ok(s.gold>gold);assert.equal(s.stats.trips,1);assert.equal(s.unlocked,1);
  const paid=s.gold;assert.throws(()=>choose(s,'safe'));assert.equal(s.gold,paid);
});
test('quest claims are earned and idempotent',()=>{
  const s=createGame();assert.throws(()=>claim(s,'first-cook'));
  startCooking(s,'ginger');finishCooking(s,[1,1,1]);claim(s,'first-cook');
  const paid=s.gold;assert.throws(()=>claim(s,'first-cook'));assert.equal(s.gold,paid);
});
test('free gathering restores a playable recipe even with an empty wallet and pantry',()=>{
  const s=createGame();s.gold=0;for(const k in s.bag)s.bag[k]=0;
  gather(s);startCooking(s,'mushroom');finishCooking(s,[0,0,0]);assert.equal(s.dishes.length,1);
});
test('save roundtrip retains progress and malformed state is rejected',()=>{
  const s=createGame();assert.deepEqual(parseSave(JSON.stringify(s)),s);
  for(const v of ['{}','null','broken',JSON.stringify({...s,gold:-1}),JSON.stringify({...s,bag:{}}),JSON.stringify({...s,trip:{region:99}})]){
    assert.throws(()=>parseSave(v));
  }
});

test('world rewards survive reload and retry without duplicate gold or items',()=>{
 const s=createGame(),gold=s.gold,meat=s.bag.meat;const reward={id:'reward-one',gold:15,xp:10,items:{meat:1}};
 applyWorldRewards(s,[reward]);const reloaded=parseSave(JSON.stringify(s));applyWorldRewards(reloaded,[reward]);
 assert.equal(reloaded.gold,gold+15);assert.equal(reloaded.bag.meat,meat+1);assert.equal(reloaded.xp,10);
});
