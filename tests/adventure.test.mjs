import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,validateState} from '../adventure/state.mjs';
import {loadState,commitState} from '../adventure/storage.mjs';
import {transition} from '../adventure/rules.mjs';
import {createTerrain} from '../adventure/terrain.mjs';
import {stepMovement} from '../adventure/movement.mjs';
import {stepCompanions} from '../adventure/companions.mjs';
import {WORLD} from '../adventure/content.mjs';
test('valid initial state',()=>assert.equal(validateState(createState()).ok,true));
test('corrupt save preserved',()=>{let writes=0;const st={getItem:()=>'{bad',setItem:()=>writes++};assert.equal(loadState(st).status,'corrupt');assert.equal(writes,0)});
test('quota explicit',()=>assert.equal(commitState({setItem(){throw Error()}},createState()).ok,false));
test('roundtrip progress',()=>{const s=createState();s.discovered=['ridge'];s.puzzles.channels=[1,3];const m=new Map();const st={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};commitState(st,s);assert.deepEqual(loadState(st).state,s)});
test('duplicate purchase',()=>{const s=createState();const a={id:'b',type:'buy',item:'sauce',count:1};const n=transition(s,a).state;assert.equal(s.gold-n.gold,12);assert.deepEqual(transition(n,a).state,n)});
test('negative or huge purchases rejected',()=>{for(const count of [-1,NaN,100]){const s=createState();assert.ok(transition(s,{id:'x',type:'buy',item:'sauce',count}).error)}});
test('dt clamp and no infinite jump',()=>{const t=createTerrain();const p=createState().player;assert.ok(Math.abs(stepMovement(p,{moveX:1},t,30).pos.x-p.pos.x)<1);p.mode='fall';p.velocity.y=-2;p.pos.y=10;assert.ok(stepMovement(p,{jump:true},t,1/60).velocity.y<=0)});
test('Fel auto protects',()=>{let s=createState();s.encounters=[{id:'near',pos:{...s.player.pos,x:s.player.pos.x+2},hp:40,maxHp:40,phase:'idle',timer:0,rewarded:false}];for(let i=0;i<240;i++)s=stepCompanions(s,createTerrain(),1/60).state;assert.equal(s.encounters[0].hp,0)});
test('chest one reward',()=>{let s=createState();const c=WORLD.chests[0];s.player.pos={...c.pos};s=transition(s,{id:'a',type:'openChest',target:c.id}).state;const gold=s.gold;s=transition(s,{id:'b',type:'openChest',target:c.id}).state;assert.equal(s.gold,gold);assert.equal(s.openedChests.length,1)});
test('cook reserves once and feed cannot repeat',()=>{let s=createState();s.player.pos={...WORLD.camp};s=transition(s,{id:'c',type:'startCook',recipe:'ginger'}).state;const meat=s.bag.meat;s=transition(s,{id:'d',type:'finishCook',scores:[1,1,1]}).state;assert.equal(s.bag.meat,meat);const id=s.dishes[0].id;s=transition(s,{id:'e',type:'feed',dish:id,friend:'fel'}).state;assert.ok(s.effects.companion.until>0);assert.ok(transition(s,{id:'f',type:'feed',dish:id,friend:'fel'}).error)});
test('channel puzzle persistent solution',()=>{let s=createState();s.player.pos={...WORLD.channels[0].pos};s=transition(s,{id:'r0',type:'rotateChannel',index:0}).state;s.player.pos={...WORLD.channels[1].pos};for(let i=0;i<3;i++)s=transition(s,{id:'r'+(i+1),type:'rotateChannel',index:1}).state;assert.equal(s.puzzles.water,true)});
test('backpack increases gathering',()=>{let s=createState();s.upgrades.push('pack');s.player.pos={...WORLD.nodes[0].pos};const before=s.bag.mushroom;s=transition(s,{id:'pack',type:'gather',target:WORLD.nodes[0].id}).state;assert.equal(s.bag.mushroom-before,3)});
test('companion food speeds skill recovery',()=>{const s=createState();s.companions.fel.cooldown=6;s.effects.companion={until:600,strength:.2};stepCompanions(s,createTerrain(),1);assert.ok(s.companions.fel.cooldown<5)});
test('locked cave door blocks traversal',()=>{const t=createTerrain();const a={x:10,y:0,z:-54};const b=t.sweep(a,{x:10,y:0,z:-56},.35);assert.ok(b.z>-55);t.setProgress({door:true,water:false});assert.equal(t.sweep(a,{x:10,y:0,z:-56},.35).z,-56)});
import {stepEncounters,attackHits} from '../adventure/encounters.mjs';
test('boss cone and radial attacks differ',()=>{const e={pos:{x:0,y:0,z:0},attackYaw:0,boss:true,pattern:1};assert.equal(attackHits(e,{x:0,y:0,z:-2}),false);assert.equal(attackHits(e,{x:0,y:0,z:2}),true);e.pattern=2;assert.equal(attackHits(e,{x:0,y:0,z:-2}),true)});
test('Sui projectiles take time to hit',()=>{const s=createState();s.companions.sui.pos={x:0,y:0,z:0};s.companions.fel.pos={x:50,y:0,z:0};s.player.pos={x:0,y:0,z:0};s.encounters=[{id:'far',pos:{x:0,y:0,z:5},hp:100,maxHp:100,phase:'idle',timer:0}];stepCompanions(s,createTerrain(),1/60);assert.equal(s.encounters[0].hp,100);assert.ok(s.projectiles.length>0);for(let i=0;i<60;i++)stepCompanions(s,createTerrain(),1/60);assert.ok(s.encounters[0].hp<100)});
test('steep face needs climbing but gentle route does not',()=>{const terrain={heightAt:(x,z)=>x,sweep:(a,b)=>b,climbSurface:()=>true};const p=createState().player;p.pos={x:0,y:0,z:0};assert.equal(stepMovement(p,{moveX:1},terrain,1/60).pos.x,0);assert.ok(stepMovement(p,{moveX:1,climb:true},terrain,1/60).pos.x>0)});
test('bad effect data rejected',()=>{const s=createState();s.effects.companion={until:'bad',strength:500};assert.equal(validateState(s).ok,false)});
test('unknown recipe and invalid interior rejected',()=>{let s=createState();s.dishes=[{id:1,recipe:'missing',quality:2}];assert.equal(validateState(s).ok,false);s=createState();s.interior='missing';assert.equal(validateState(s).ok,false)});
import {stepGame} from '../adventure/simulation.mjs';
test('recovery meal replenishes stamina during dodge',()=>{const a=createState(),b=createState();b.effects.recovery={until:600,strength:.2};const c={moveX:0,moveZ:0,dodge:true};stepGame(a,c,createTerrain());stepGame(b,c,createTerrain());assert.ok(b.player.stamina>a.player.stamina)});
test('closed cave cannot be bypassed around rear wall',()=>{const t=createTerrain();const p=t.sweep({x:10,y:0,z:-72},{x:10,y:0,z:-66});assert.ok(p.z<-68)});
test('automatic attacks do not block manual skills',()=>{let s=createState();s.companions.fel.cooldown=.9;assert.equal(transition(s,{id:'manual',type:'command',companion:'fel',mode:'burst',target:{x:3,y:0,z:0}}).error,null)});
import {createInput} from '../adventure/input.mjs';
test('one-shot input retained until simulation consumes it',()=>{const oldWindow=globalThis.window,oldDocument=globalThis.document;const win=new EventTarget(),doc=new EventTarget();doc.querySelector=selector=>selector==='#stick'?{style:{}}:null;globalThis.window=win;globalThis.document=doc;try{const input=createInput(new EventTarget(),()=>{});const event=new Event('keydown');Object.defineProperty(event,'code',{value:'Space'});win.dispatchEvent(event);assert.equal(input.sample().jump,true);assert.equal(input.sample().jump,true);input.consume();assert.equal(input.sample().jump,false);input.dispose();}finally{globalThis.window=oldWindow;globalThis.document=oldDocument;}});
import {RECIPES,QUESTS} from '../adventure/content.mjs';
test('complete cooking, guild, dungeon and save loop',()=>{
 let s=createState(),seq=0;const run=(type,args={})=>{const r=transition(s,{id:'flow-'+seq++,type,...args});assert.equal(r.error,null,type+': '+r.error);s=r.state;};
 for(const q of QUESTS){s.interior=q.guild;if(!s.guilds.includes(q.guild))run('joinGuild',{guild:q.guild});run('acceptQuest',{quest:q.id});}
 for(const n of WORLD.nodes){s.player.pos={...n.pos};run('gather',{target:n.id});}
 for(const p of WORLD.places){s.player.pos={...p.pos};run('discover',{target:p.id});}
 s.player.pos={...WORLD.channels[0].pos};run('rotateChannel',{index:0});s.player.pos={...WORLD.channels[1].pos};for(let i=0;i<3;i++)run('rotateChannel',{index:1});
 s.player.pos={...WORLD.switch};run('command',{companion:'sui',mode:'investigate'});s.player.pos={...WORLD.plate};run('activatePlate');
 s.player.pos={x:10,y:0,z:-59};s.interior=null;const terrain=createTerrain();terrain.setProgress(s.puzzles);for(let i=0;i<1800&&!s.puzzles.boss;i++){stepCompanions(s,terrain,1/60);s.time+=1/60;}assert.equal(s.puzzles.boss,true);
 for(const c of WORLD.chests){s.player.pos={...c.pos};run('openChest',{target:c.id});}
 for(const q of QUESTS){s.interior=q.guild;run('claimQuest',{quest:q.id});assert.equal(s.quests[q.id],'done');}
 s.interior=null;s.player.pos={...WORLD.camp};for(const r of RECIPES){for(const [item,count]of Object.entries(r.ingredients)){if(s.bag[item]<count)run('buy',{item,count:count-s.bag[item]});}run('startCook',{recipe:r.id});run('finishCook',{scores:[.5,.8,.7]});run('feed',{dish:s.dishes.at(-1).id,friend:r.favorite});}
 assert.equal(s.cooked.length,6);assert.equal(s.openedChests.length,8);assert.equal(validateState(s).ok,true);const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};commitState(storage,s);assert.deepEqual(loadState(storage).state,s);
});
test('real terrain has walkable route to village forest and ridge',()=>{let p=createState().player;const terrain=createTerrain();for(const target of [{x:-23,z:-17},{x:0,z:-8},{x:25,z:-7},{x:35,z:-18},{x:35,z:-35}]){let steps=0;while(Math.hypot(p.pos.x-target.x,p.pos.z-target.z)>.2&&steps++<3000){const d=Math.hypot(target.x-p.pos.x,target.z-p.pos.z);p=stepMovement(p,{moveX:(target.x-p.pos.x)/d,moveZ:(target.z-p.pos.z)/d},terrain,1/60);}assert.ok(steps<3000,JSON.stringify(target));}assert.ok(p.pos.y>11)});
test('boss opens a different rear exit',()=>{const t=createTerrain();t.setProgress({boss:true,door:true,water:true});const p=t.sweep({x:10,y:0,z:-66},{x:10,y:0,z:-72});assert.equal(p.z,-72)});
