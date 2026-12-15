export const ITEMS = {
 meat:{name:'마수 고기',icon:'🥩',price:18,kind:'식재료',desc:'페르가 가장 좋아하는 신선한 고기'},
 mushroom:{name:'숲 버섯',icon:'🍄',price:8,kind:'식재료',desc:'숲의 향이 가득한 제철 버섯'},
 herb:{name:'향긋한 허브',icon:'🌿',price:5,kind:'식재료',desc:'어떤 요리에도 잘 어울리는 향'},
 sauce:{name:'생강 간장 소스',icon:'🍶',price:12,kind:'조미료',desc:'익숙한 세계에서 온 감칠맛'},
 butter:{name:'고소한 버터',icon:'🧈',price:14,kind:'조미료',desc:'노릇한 풍미를 더하는 한 조각'},
 flour:{name:'튀김 가루',icon:'🌾',price:10,kind:'조미료',desc:'바삭한 튀김의 작은 비밀'},
 rice:{name:'따끈한 쌀',icon:'🍚',price:10,kind:'식재료',desc:'갓 지은 밥만 있어도 든든해'},
 curry:{name:'카레 루',icon:'🍛',price:16,kind:'조미료',desc:'냄새만으로 동료들을 부르는 맛'},
 egg:{name:'신선한 달걀',icon:'🥚',price:8,kind:'식재료',desc:'디저트에도 빠질 수 없는 재료'},
 milk:{name:'목장 우유',icon:'🥛',price:10,kind:'식재료',desc:'스이가 좋아하는 부드러운 맛'},
};
export const RECIPES=[
 {id:'ginger',name:'생강 돼지고기 구이',sub:'달콤 짭조름한 모험의 시작',art:0,ingredients:{meat:2,sauce:1},unlock:0,favorite:'fel',buff:18,tag:'페르의 최애',steps:['고기를 썰어요','노릇하게 구워요','소스를 입혀요']},
 {id:'steak',name:'마수 스테이크',sub:'육즙 가득, 두툼한 한 입',art:1,ingredients:{meat:3,butter:1},unlock:1,favorite:'fel',buff:25,tag:'공격력 든든하게',steps:['팬을 달궈요','고기를 뒤집어요','버터를 끼얹어요']},
 {id:'karaage',name:'바삭바삭 가라아게',sub:'숲속까지 퍼지는 고소한 냄새',art:2,ingredients:{meat:2,flour:1,sauce:1},unlock:1,favorite:'fel',buff:22,tag:'바삭함 최고',steps:['밑간을 해요','튀김옷을 입혀요','노릇하게 튀겨요']},
 {id:'curry',name:'야영지 카레라이스',sub:'한 냄비에 담긴 따뜻한 행복',art:3,ingredients:{meat:1,rice:1,curry:1},unlock:2,favorite:'fel',buff:30,tag:'든든한 한 끼',steps:['재료를 볶아요','카레를 저어요','밥 위에 담아요']},
 {id:'mushroom',name:'향긋한 숲 버섯볶음',sub:'오늘 숲에서 만난 작은 선물',art:4,ingredients:{mushroom:2,herb:1},unlock:0,favorite:'sui',buff:12,tag:'채집만으로 완성',steps:['버섯을 손질해요','살짝 볶아요','허브를 뿌려요']},
 {id:'pudding',name:'탱글탱글 우유 푸딩',sub:'스이도 춤추게 하는 달콤함',art:5,ingredients:{egg:2,milk:1},unlock:2,favorite:'sui',buff:28,tag:'스이의 최애',steps:['달걀을 풀어요','우유를 섞어요','부드럽게 익혀요']},
];
export const REGIONS=[
 {name:'햇살 드는 숲',sub:'바람을 따라, 첫 번째 한 걸음',icon:'🌳',difficulty:0,reward:45,loot:'meat',events:[['풀숲에서 바스락 소리가 난다.','작은 마수가 고개를 내밀었다. 페르가 꼬리를 흔든다.'],['향긋한 버섯을 발견했다!','스이가 나무 밑을 폴짝폴짝 뛰어다닌다.'],['숲의 끝, 갈림길에 도착했다.','익숙한 길과 마수의 발자국이 남은 길. 어디로 갈까?']]},
 {name:'안개 낀 계곡',sub:'물소리 너머, 새로운 식재료',icon:'🏞️',difficulty:1,reward:70,loot:'butter',events:[['거센 물살이 앞을 막는다.','스이는 물속을, 페르는 바위 위를 살펴본다.'],['빛나는 동굴을 발견했다.','입구에는 신선한 식재료가 흩어져 있다.'],['계곡의 주인이 나타났다!','커다란 마수가 길을 막았다. 동료들과 힘을 합치자.']]},
 {name:'고대 용의 산맥',sub:'구름 위에서 즐기는 특별한 만찬',icon:'🏔️',difficulty:2,reward:100,loot:'egg',events:[['산길에서 상인의 짐을 발견했다.','도와주면 좋은 재료를 얻을 수 있을 것 같다.'],['폭풍이 몰려온다.','페르가 바람의 흐름을 읽으며 앞장선다.'],['고대의 수호자가 눈을 떴다.','함께 먹었던 따뜻한 밥의 힘으로 마지막 모험을!']]},
];
export const QUESTS=[
 {id:'first-cook',name:'따뜻한 첫 끼',desc:'요리 1회 완성하기',stat:'cooks',goal:1,reward:40},
 {id:'first-feed',name:'맛있으면 친구',desc:'동료에게 요리 1번 먹이기',stat:'feeds',goal:1,reward:40},
 {id:'first-trip',name:'숲 너머의 세상',desc:'길드 의뢰 1회 보고하기',stat:'trips',goal:1,reward:60},
 {id:'chef',name:'우리 야영지의 셰프',desc:'요리 6회 완성하기',stat:'cooks',goal:6,reward:100},
 {id:'friends',name:'든든한 동행',desc:'동료에게 요리 5번 먹이기',stat:'feeds',goal:5,reward:100},
 {id:'journey',name:'끝나지 않는 맛있는 여행',desc:'길드 의뢰 3회 보고하기',stat:'trips',goal:3,reward:150},
];

