import {randomBytes,randomUUID} from 'node:crypto';
import {MAPS,FIELD_NODES,ENEMY_SPAWNS,GUILD_QUESTS,collides,distance} from './world-data.mjs';

// Sessions can be exported for private server-side persistence; tokens never enter public snapshots.
export function createWorld({now=Date.now}={}){
 const sessions=new Map();
 const enemies=ENEMY_SPAWNS.map(e=>({...e,maxHp:e.hp,alive:true,respawnAt:0,lastHit:0,contributors:new Set()}));
 const nodes=FIELD_NODES.map(n=>({...n,readyAt:0}));
 let lastTick=now();
 const fail=text=>{throw new Error(text);};
 function player(token){const p=sessions.get(token);if(!p){const e=new Error('다시 접속해 주세요.');e.status=401;throw e;}return p;}
 function join(token,name){if(token&&sessions.has(token)){const p=player(token);p.seen=now();return {token,id:p.id,snapshot:snapshot(token)};}if(sessions.size>=1000)fail('접속 인원이 가득 찼어요.');token=randomBytes(32).toString('hex');const p={id:randomUUID(),name:String(name||'방랑 요리사').replace(/[<>\x00-\x1f]/g,'').trim().slice(0,20)||'방랑 요리사',scene:'town',...MAPS.town.spawn,hp:100,maxHp:100,stamina:100,guild:false,rank:'F',quests:[],weapon:0,credits:0,lastAttack:-10000,lastSkill:-10000,lastDodge:-10000,invulnerableUntil:0,lastMove:now(),seen:now(),rewards:[]};sessions.set(token,p);return {token,id:p.id,snapshot:snapshot(token)};}
 function publicPlayer(p){return {id:p.id,name:p.name,scene:p.scene,x:p.x,y:p.y,hp:p.hp,maxHp:p.maxHp,guild:p.guild,weapon:p.weapon,lastAttack:p.lastAttack};}
 function snapshot(token){const p=player(token);p.seen=now();return {self:{...publicPlayer(p),stamina:p.stamina,rank:p.rank,quests:p.quests.map(q=>({...q})),credits:p.credits,lastSkill:p.lastSkill,lastDodge:p.lastDodge},players:[...sessions.values()].filter(q=>now()-q.seen<30000).map(publicPlayer),enemies:enemies.map(({contributors,respawnAt,lastHit,...e})=>({...e})),nodes:nodes.map(({readyAt,...n})=>({...n,ready:now()>=readyAt})),online:[...sessions.values()].filter(q=>now()-q.seen<30000).length,rewards:p.rewards.map(r=>({...r,items:r.items?{...r.items}:undefined})),time:now()};}
 function move(p,dx,dy,length){const norm=Math.hypot(dx,dy);if(!norm)return;dx=dx/norm*length;dy=dy/norm*length;const steps=Math.max(1,Math.ceil(length/5));for(let i=0;i<steps;i++){if(!collides(p.scene,p.x+dx/steps,p.y))p.x+=dx/steps;if(!collides(p.scene,p.x,p.y+dy/steps))p.y+=dy/steps;}}
 function reward(p,r){p.rewards.push({id:randomUUID(),...r});p.credits+=r.gold||0;}
 function progress(p,type){for(const q of p.quests){const def=GUILD_QUESTS.find(d=>d.id===q.id);if(!q.claimed&&def.type===type)q.progress=Math.min(def.target,q.progress+1);}}
 function service(p,type){const s=MAPS[p.scene]?.service;if(s?.type!==type||distance(p,s)>120)fail('가까이 다가가 주세요.');}
 function action(token,a){const p=player(token);p.seen=now();if(!a||typeof a!=='object')fail('올바른 행동이 아니에요.');let event;const t=now();
  switch(a.type){
   case 'move':{const dx=Number(a.dx),dy=Number(a.dy),dt=Number(a.dt);if(![dx,dy,dt].every(Number.isFinite))fail('이동 값이 올바르지 않아요.');const elapsed=Math.min(250,Math.max(0,t-p.lastMove),Math.max(0,dt));p.lastMove=t;move(p,dx,dy,230*elapsed/1000);break;}
   case 'attack':case 'skill':{if(p.scene!=='forest')break;const skill=a.type==='skill',key=skill?'lastSkill':'lastAttack';if(t-p[key]<(skill?5000:450))break;p[key]=t;for(const e of enemies){if(!e.alive||distance(p,e)>(skill?200:110))continue;e.contributors.add(p.id);e.hp=Math.max(0,e.hp-(skill?55:25)-p.weapon*5);if(e.hp===0){e.alive=false;e.respawnAt=t+20000;for(const q of sessions.values()){if(q.scene==='forest'&&t-q.seen<30000&&e.contributors.has(q.id)&&distance(q,e)<500){reward(q,{gold:e.type==='boss'?60:15,xp:e.type==='boss'?35:10,items:{meat:e.type==='boss'?3:1}});progress(q,e.type);}}event={type:'kill',text:e.type==='boss'?'킹 보어를 쓰러뜨렸어요!':'와일드 보어를 쓰러뜨렸어요!'};}}break;}
   case 'dodge':{if(p.stamina<25||t-p.lastDodge<650)break;const dx=Number(a.dx),dy=Number(a.dy);if(![dx,dy].every(Number.isFinite))fail('이동 값이 올바르지 않아요.');p.stamina-=25;p.lastDodge=t;p.invulnerableUntil=t+350;move(p,dx,dy,95);break;}
   case 'enter':{const portal=MAPS[p.scene].portals.find(e=>e.id===a.id);if(!portal||distance(p,portal)>105)fail('입구 가까이 다가가 주세요.');if(portal.to==='camp'){event={type:'camp',text:'야영지에 도착했어요.'};break;}p.scene=portal.to;p.x=portal.tx??MAPS[p.scene].spawn.x;p.y=portal.ty??MAPS[p.scene].spawn.y;p.lastMove=t;break;}
   case 'guild-join':service(p,'guild');p.guild=true;event={type:'guild',text:'모험가 길드에 등록했어요!'};break;
   case 'accept':{service(p,'guild');if(!p.guild)fail('먼저 길드에 등록해 주세요.');const q=GUILD_QUESTS.find(q=>q.id===a.id);if(!q)fail('없는 의뢰예요.');if(!p.quests.some(q=>q.id===a.id))p.quests.push({id:a.id,progress:0,claimed:false});break;}
   case 'claim':{service(p,'guild');const q=p.quests.find(q=>q.id===a.id),def=GUILD_QUESTS.find(q=>q.id===a.id);if(!q||q.claimed||q.progress<def.target)fail('아직 받을 보상이 없어요.');q.claimed=true;reward(p,{gold:def.gold,xp:def.xp,quest:def.id});p.rank=p.quests.filter(q=>q.claimed).length>=3?'E':'F';event={type:'quest',text:'의뢰 보상을 받았어요!'};break;}
   case 'gather':{const n=nodes.find(n=>n.id===a.id);if(p.scene!=='forest'||!n||distance(p,n)>95)fail('채집물 가까이 다가가 주세요.');if(t<n.readyAt)fail('다시 자라는 중이에요.');n.readyAt=t+30000;reward(p,{items:{[n.item]:1},xp:2});if(n.item==='mushroom')progress(p,'gather');event={type:'gather',text:`${n.name} 채집!`};break;}
   case 'rest':service(p,'inn');p.hp=p.maxHp;p.stamina=100;event={type:'rest',text:'푹 쉬었어요. 체력이 회복됐어요!'};break;
   case 'upgrade':service(p,'smith');if(p.credits<80)fail('모험 증표 80개가 필요해요.');if(p.weapon>=5)fail('최대 강화에 도달했어요.');p.credits-=80;p.weapon++;event={type:'upgrade',text:'무기가 한 단계 강해졌어요!'};break;
   case 'ack':{if(!Array.isArray(a.ids)||a.ids.length>200)fail('보상 확인 값이 올바르지 않아요.');const ids=new Set(a.ids);p.rewards=p.rewards.filter(r=>!ids.has(r.id));break;}
   default:fail('알 수 없는 행동이에요.');
  }return {snapshot:snapshot(token),rewards:p.rewards.map(r=>({...r})),...(event?{event}:{})};
 }
 function tick(){const t=now(),dt=Math.min(0.25,Math.max(0,(t-lastTick)/1000));lastTick=t;const active=[...sessions.values()].filter(p=>t-p.seen<30000);for(const p of active)p.stamina=Math.min(100,p.stamina+dt*15);for(const e of enemies){if(!e.alive){if(t>=e.respawnAt){const spawn=ENEMY_SPAWNS.find(s=>s.id===e.id);Object.assign(e,{x:spawn.x,y:spawn.y,hp:e.maxHp,alive:true});e.contributors.clear();}continue;}const candidates=active.filter(p=>p.scene==='forest'&&distance(p,e)<260).sort((a,b)=>distance(a,e)-distance(b,e));const p=candidates[0];if(!p)continue;const d=distance(p,e);if(d>35){const body={scene:'forest',x:e.x,y:e.y};move(body,p.x-e.x,p.y-e.y,Math.min(d-35,dt*70));e.x=body.x;e.y=body.y;}if(distance(p,e)<48&&t-e.lastHit>=1000&&t>=p.invulnerableUntil){e.lastHit=t;p.hp=Math.max(0,p.hp-(e.type==='boss'?20:9));if(!p.hp){p.scene='town';Object.assign(p,MAPS.town.spawn);p.hp=p.maxHp;p.stamina=100;p.invulnerableUntil=t+2000;}}}}
 function exportState(){return JSON.parse(JSON.stringify({version:1,sessions:[...sessions].map(([token,p])=>({token,player:p})),enemies:enemies.map(e=>({...e,contributors:[...e.contributors]})),nodes}));}
 function restore(state){
  if(state?.version!==1||!Array.isArray(state.sessions)||state.sessions.length>1000||!Array.isArray(state.nodes)||!Array.isArray(state.enemies))fail('저장된 월드 형식이 올바르지 않아요.');
  const clean=JSON.parse(JSON.stringify(state));
  for(const {token,player:p} of clean.sessions){if(!/^[a-f0-9]{64}$/.test(token)||!p||typeof p.id!=='string'||typeof p.name!=='string'||!MAPS[p.scene]||![p.x,p.y,p.hp,p.maxHp,p.stamina,p.credits,p.weapon].every(Number.isFinite)||!Array.isArray(p.quests)||!Array.isArray(p.rewards)||p.quests.some(q=>!GUILD_QUESTS.some(d=>d.id===q.id)||!Number.isFinite(q.progress))||p.rewards.some(r=>typeof r.id!=='string'))fail('저장된 플레이어 정보가 올바르지 않아요.');}
  for(const e of clean.enemies)if(!enemies.some(d=>d.id===e.id)||![e.x,e.y,e.hp,e.maxHp,e.respawnAt,e.lastHit].every(Number.isFinite)||!Array.isArray(e.contributors))fail('저장된 적 정보가 올바르지 않아요.');
  for(const n of clean.nodes)if(!nodes.some(d=>d.id===n.id)||!Number.isFinite(n.readyAt))fail('저장된 채집물 정보가 올바르지 않아요.');
  sessions.clear();for(const {token,player:p} of clean.sessions){p.seen=now()-60000;p.lastMove=now();sessions.set(token,p);}
  for(const e of clean.enemies)Object.assign(enemies.find(d=>d.id===e.id),e,{contributors:new Set(e.contributors)});
  for(const n of clean.nodes)nodes.find(d=>d.id===n.id).readyAt=n.readyAt;
 }
 return {join,player,snapshot,action,tick,exportState,restore};
}


