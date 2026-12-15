export const MAPS={
 town:{name:'카레리나 · 모험가의 마을',subtitle:'분수 광장',width:1536,height:1024,art:'town',spawn:{x:745,y:685},obstacles:[{x:170,y:25,w:390,h:275},{x:910,y:65,w:350,h:235},{x:130,y:490,w:400,h:250},{x:910,y:490,w:370,h:250},{x:670,y:372,w:115,h:100},{x:24,y:875,w:635,h:150},{x:825,y:875,w:680,h:150}],portals:[{id:'guild',name:'모험가 길드',x:365,y:350,to:'guild',tx:384,ty:430,icon:'guild'},{id:'market',name:'인터넷 슈퍼 · 잡화점',x:1070,y:350,to:'market',tx:384,ty:430,icon:'shop'},{id:'inn',name:'여행자의 여관',x:350,y:790,to:'inn',tx:384,ty:430,icon:'bed'},{id:'smith',name:'장인의 대장간',x:1080,y:790,to:'smith',tx:384,ty:430,icon:'sword'},{id:'forest',name:'햇살 드는 숲',x:1450,y:440,to:'forest',tx:120,ty:520,icon:'leaf'},{id:'camp',name:'야영지 · 요리',x:745,y:944,to:'camp',icon:'pot'}]},
 forest:{name:'햇살 드는 숲',subtitle:'자유 탐험 지역',width:1536,height:1024,art:'forest',spawn:{x:120,y:520},obstacles:[{x:300,y:80,w:205,h:135},{x:660,y:110,w:155,h:110},{x:805,y:660,w:140,h:130},{x:1070,y:50,w:170,h:110},{x:200,y:725,w:180,h:110}],portals:[{id:'town',name:'카레리나로 돌아가기',x:70,y:520,to:'town',tx:1360,ty:440,icon:'town'},{id:'camp',name:'숲속 야영지 · 요리',x:540,y:900,to:'camp',icon:'pot'}]},
 guild:{name:'모험가 길드',subtitle:'접수처와 의뢰 게시판',width:768,height:512,art:'interiors',cell:0,spawn:{x:384,y:430},obstacles:[{x:85,y:80,w:580,h:110}],portals:[{id:'exit',name:'마을로 나가기',x:384,y:478,to:'town',tx:365,ty:415,icon:'exit'}],service:{x:385,y:240,name:'길드 접수원 · 미라',type:'guild'}},
 market:{name:'인터넷 슈퍼 · 잡화점',subtitle:'모험을 위한 작은 장보기',width:768,height:512,art:'interiors',cell:1,spawn:{x:384,y:430},obstacles:[{x:80,y:80,w:600,h:100}],portals:[{id:'exit',name:'마을로 나가기',x:384,y:478,to:'town',tx:1165,ty:420,icon:'exit'}],service:{x:385,y:240,name:'상인 · 식재료와 조미료',type:'market'}},
 inn:{name:'여행자의 여관',subtitle:'잠깐 쉬어가도 괜찮아',width:768,height:512,art:'interiors',cell:2,spawn:{x:384,y:430},obstacles:[{x:70,y:70,w:200,h:130},{x:500,y:70,w:200,h:130}],portals:[{id:'exit',name:'마을로 나가기',x:384,y:478,to:'town',tx:390,ty:830,icon:'exit'}],service:{x:385,y:240,name:'여관 주인 · 무료 휴식',type:'inn'}},
 smith:{name:'장인의 대장간',subtitle:'한 번 더 단단하게',width:768,height:512,art:'interiors',cell:3,spawn:{x:384,y:430},obstacles:[{x:80,y:65,w:610,h:125}],portals:[{id:'exit',name:'마을로 나가기',x:384,y:478,to:'town',tx:1170,ty:830,icon:'exit'}],service:{x:385,y:240,name:'대장장이 · 장비 강화',type:'smith'}},
};
export const FIELD_NODES=[{id:'mush1',x:440,y:365,item:'mushroom',name:'숲 버섯'},{id:'mush2',x:535,y:725,item:'mushroom',name:'숲 버섯'},{id:'herb1',x:630,y:420,item:'herb',name:'향긋한 허브'},{id:'herb2',x:1100,y:820,item:'herb',name:'향긋한 허브'}];
export const ENEMY_SPAWNS=[{id:'boar1',type:'boar',x:750,y:510,hp:65},{id:'boar2',type:'boar',x:1030,y:355,hp:65},{id:'boar3',type:'boar',x:1110,y:620,hp:65},{id:'boss',type:'boss',x:1320,y:760,hp:240}];
export const GUILD_QUESTS=[
 {id:'gathering',name:'숲에서 온 선물',description:'숲 버섯 2곳 채집',type:'gather',target:2,gold:55,xp:25,icon:'leaf'},
 {id:'boars',name:'거리의 안전을 위해',description:'와일드 보어 2마리 토벌',type:'boar',target:2,gold:100,xp:45,icon:'sword'},
 {id:'guardian',name:'숲의 수호자',description:'킹 보어 1마리 토벌',type:'boss',target:1,gold:180,xp:80,icon:'star'},
];
export function collides(scene,x,y){const m=MAPS[scene];return !m||x<24||y<24||x>m.width-24||y>m.height-24||m.obstacles.some(o=>x>o.x-14&&x<o.x+o.w+14&&y>o.y-10&&y<o.y+o.h+10)}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
