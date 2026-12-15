import {ITEMS,RECIPES,REGIONS,QUESTS} from './data.mjs';
const requireThat=(condition,message)=>{if(!condition)throw new Error(message)};
export const recipe=id=>RECIPES.find(r=>r.id===id);
export const level=s=>1+Math.floor(s.xp/100);
export function createGame(){return {version:1,gold:180,xp:0,day:1,bag:{meat:6,mushroom:4,herb:3,sauce:3,butter:1,flour:1,rice:1,curry:1,egg:2,milk:1},dishes:[],friends:{fel:{affinity:0,buff:0},sui:{affinity:0,buff:0}},stats:{cooks:0,feeds:0,trips:0,gathers:0},unlocked:0,discovered:[],claimed:[],cooking:null,trip:null,nextId:1,lastResult:null,sound:false,worldRewardIds:[]};}
export function available(s,r){return r.unlock<=s.unlocked&&Object.entries(r.ingredients).every(([k,n])=>s.bag[k]>=n)}
export function buy(s,id,count){requireThat(Object.hasOwn(ITEMS,id)&&Number.isInteger(count)&&count>0&&count<=99,'수량을 확인해 주세요.');const cost=ITEMS[id].price*count;requireThat(s.gold>=cost,'골드가 부족해요. 탐험이나 의뢰로 모아보세요.');s.gold-=cost;s.bag[id]+=count;return cost;}
export function startCooking(s,id){const r=recipe(id);requireThat(!s.cooking,'진행 중인 요리를 먼저 완성해 주세요.');requireThat(r&&available(s,r),'레시피가 잠겨 있거나 재료가 부족해요.');for(const [k,n] of Object.entries(r.ingredients))s.bag[k]-=n;s.cooking={recipe:id};}
export function finishCooking(s,scores){requireThat(s.cooking,'진행 중인 요리가 없어요.');requireThat(Array.isArray(scores)&&scores.length===3&&scores.every(n=>Number.isFinite(n)&&n>=0&&n<=1),'요리 점수를 확인해 주세요.');const quality=scores.reduce((a,b)=>a+b,0)>=2.3?3:scores.reduce((a,b)=>a+b,0)>=1.2?2:1;const dish={id:s.nextId++,recipe:s.cooking.recipe,quality};s.dishes.push(dish);s.stats.cooks++;s.xp+=quality*12;if(!s.discovered.includes(dish.recipe))s.discovered.push(dish.recipe);s.cooking=null;return dish;}
export function feed(s,id,friend){requireThat(Object.hasOwn(s.friends,friend),'동료를 선택해 주세요.');const i=s.dishes.findIndex(d=>d.id===id);requireThat(i>=0,'먹일 요리가 없어요.');const d=s.dishes[i],r=recipe(d.recipe),favorite=r.favorite===friend;const gain=d.quality*8+(favorite?8:0);s.friends[friend].affinity+=gain;s.friends[friend].buff=Math.max(s.friends[friend].buff,r.buff+d.quality*4);s.dishes.splice(i,1);s.stats.feeds++;s.xp+=10;return {gain,favorite};}
export function gather(s){requireThat(!s.trip,'탐험을 마친 뒤 채집해 주세요.');s.bag.mushroom+=2;s.bag.herb++;s.stats.gathers++;return '숲 버섯 2개와 허브 1개를 모았어요.';}
export function startTrip(s,region){requireThat(!s.trip,'이미 탐험 중이에요.');requireThat(Number.isInteger(region)&&region>=0&&region<REGIONS.length&&region<=s.unlocked,'아직 갈 수 없는 지역이에요.');s.trip={region,step:0,bonus:0,loot:0,log:[]};}
export function choose(s,choice){requireThat(s.trip,'진행 중인 탐험이 없어요.');requireThat(['safe','bold','gather'].includes(choice),'길을 선택해 주세요.');const t=s.trip;const power=level(s)*5+s.friends.fel.buff+s.friends.sui.buff+Math.floor((s.friends.fel.affinity+s.friends.sui.affinity)/10);const threshold=20+t.region*20;
 let message;
 if(choice==='safe'){t.bonus+=8;message='차근차근 안전한 길로! 골드 +8';}
 if(choice==='gather'){t.loot+=2;message='스이가 재료를 찾았어요! 추가 재료 +2';}
 if(choice==='bold'){if(power>=threshold){t.bonus+=24;message='동료들과 멋지게 돌파! 골드 +24';}else{t.bonus+=2;message='조금 버거웠지만 무사히 지나갔어요. 골드 +2';}}
 t.log.push(message);t.step++;if(t.step<3)return {message,done:false};
 const region=REGIONS[t.region],gold=region.reward+t.bonus,meat=3+t.region,loot=1+t.loot;s.gold+=gold;s.bag.meat+=meat;s.bag[region.loot]+=loot;s.bag.sauce++;s.xp+=35+t.region*15;s.stats.trips++;s.day++;s.unlocked=Math.max(s.unlocked,Math.min(2,t.region+1));for(const f of Object.values(s.friends))f.buff=0;
 s.lastResult={region:t.region,gold,meat,loot,item:region.loot,log:[...t.log]};s.trip=null;return {message,done:true,result:s.lastResult};
}
export function claim(s,id){const q=QUESTS.find(q=>q.id===id);requireThat(q&&!s.claimed.includes(id)&&s.stats[q.stat]>=q.goal,'아직 받을 수 없는 보상이에요.');s.gold+=q.reward;s.claimed.push(id);return q.reward;}
const integer=(n,max=1e9)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function parseSave(raw){requireThat(typeof raw==='string'&&raw.length<1000000,'저장 파일이 너무 커요.');let s;try{s=JSON.parse(raw)}catch{throw new Error('올바른 저장 파일이 아니에요.')}
 const valid=s&&s.version===1&&integer(s.gold)&&integer(s.xp)&&integer(s.day)&&s.day>=1&&integer(s.unlocked,2)&&integer(s.nextId)&&s.nextId>0&&typeof s.sound==='boolean'&&s.bag&&Object.keys(ITEMS).every(k=>integer(s.bag[k]))&&s.friends&&['fel','sui'].every(k=>s.friends[k]&&integer(s.friends[k].affinity)&&integer(s.friends[k].buff))&&s.stats&&['cooks','feeds','trips','gathers'].every(k=>integer(s.stats[k]))&&Array.isArray(s.dishes)&&s.dishes.length<10000&&s.dishes.every(d=>d&&integer(d.id)&&d.id>0&&d.id<s.nextId&&recipe(d.recipe)&&[1,2,3].includes(d.quality))&&new Set(s.dishes.map(d=>d.id)).size===s.dishes.length&&Array.isArray(s.discovered)&&s.discovered.every(id=>recipe(id))&&Array.isArray(s.claimed)&&s.claimed.every(id=>QUESTS.some(q=>q.id===id))&&(s.cooking===null||(s.cooking&&recipe(s.cooking.recipe)))&&(s.trip===null||(s.trip&&integer(s.trip.region,2)&&s.trip.region<=s.unlocked&&integer(s.trip.step,2)&&integer(s.trip.bonus)&&integer(s.trip.loot)&&Array.isArray(s.trip.log)&&s.trip.log.length===s.trip.step&&s.trip.log.every(x=>typeof x==='string'&&x.length<200)));
 requireThat(valid,'저장 데이터가 손상되었거나 지원하지 않는 버전이에요.');
 // Copy only known fields; imported display content never becomes markup.
 const base=createGame();for(const key of Object.keys(base))if(key!=='lastResult'&&key!=='worldRewardIds')base[key]=s[key];base.lastResult=null;base.worldRewardIds=Array.isArray(s.worldRewardIds)?s.worldRewardIds.filter(id=>typeof id==='string'&&id.length<100).slice(-10000):[];return base;
}
export function applyWorldRewards(s,rewards){
 const accepted=[];for(const r of rewards){if(!r||typeof r.id!=='string'||r.id.length>99)continue;if(s.worldRewardIds.includes(r.id)){accepted.push(r.id);continue;}
 if(!integer(r.gold??0,10000)||!integer(r.xp??0,10000)||Object.entries(r.items||{}).some(([id,n])=>!Object.hasOwn(ITEMS,id)||!integer(n,100)))continue;
 s.gold+=r.gold||0;s.xp+=r.xp||0;for(const[id,n]of Object.entries(r.items||{}))s.bag[id]+=n;if(typeof r.quest==='string'){s.stats.trips++;s.day++;}s.worldRewardIds.push(r.id);accepted.push(r.id);
 // New world experience opens the same cooking progression without the old choice adventure.
 s.unlocked=Math.max(s.unlocked,s.xp>=180?2:s.xp>=50?1:0);
 }s.worldRewardIds=s.worldRewardIds.slice(-10000);return accepted;
}
