# 동료와 함께하는 3D 탐험 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 무코다의 탐험·요리와 페르·스이의 전투를 연결한, 화면과 내용이 완결된 모바일 3D 여행 구간을 만든다.

**Architecture:** 기존 2D 월드를 보존하고 adventure/에 새 게임을 구현한다. 렌더링과 별개인 순수 상태 전이 규칙을 단일 게임 상태에 적용하고, 로컬 저장 성공 후 화면에 결과를 반영한다. 지형 높이와 충돌 데이터는 화면·이동·동료가 함께 사용한다.

**Tech Stack:** ES modules, Three.js 로컬 배포본, WebGL, Node HTTP 서버, node:test, CSS, 생성 PNG 자산. 설치 단계에서 공식 배포 버전을 확인해 정확한 버전·라이선스·파일 해시를 vendor/README.md에 기록한다. 런타임 CDN은 사용하지 않는다.

**Spec:** ../specs/2026-09-19-windbound-redesign.md (사용자 승인: 설계 확정)

## Global Constraints

- 모바일에서 무코다를 직접 움직여 장소와 재료를 발견하고, 페르·스이와 협력해 모험한 뒤 요리하는 3인칭 3D 액션 어드벤처다.
- 검술 콤보와 패링은 없다.
- 젤다의 캐릭터·맵·아이템·아트·이야기는 사용하지 않는다.
- 새 3D 핵심 구간은 먼저 싱글 플레이로 검증한다는 제안이다. 기존 2D 공유 월드는 보존한다.
- 새 저장 네임스페이스를 사용하고 기존 저장과 bob.zip을 수정하지 않는다.
- 버튼 최소 터치 영역은 48 CSS px, 화면 가장자리 안전 영역을 반영한다.
- 미발견 장소를 처음부터 지도에 전부 표시하지 않는다.
- 실기기 터치·성능 미검증은 별도로 기록한다.

## Review Focus

1. 탭 전환 후 큰 dt와 끊긴 터치가 무코다를 절벽 밖으로 이동시키지 않아야 한다: Task 2.
2. 저장 공간 부족과 손상 데이터가 기존 진행을 조용히 덮어쓰지 않아야 한다: Task 1.
3. 동료가 강 반대편·문 뒤에 끼어 진행이 막히지 않아야 한다: Task 3.
4. 급식·구매·의뢰 보고 버튼을 두 번 눌러도 재료/돈/보상이 중복 처리되지 않아야 한다: Task 4.
5. 던전 지붕 입구 선진입과 특별 재료 손상으로 필수 진행이 막히지 않아야 한다: Task 5.

## 파일과 공통 인터페이스

모든 위치 단위는 meter, 시간은 second. pos={x,y,z}, y는 높이. ID는 고정 문자열, 저장에 DOM·Three 객체를 넣지 않는다.

```js
// adventure/state.mjs
export function createState() {} // GameState
export function validateState(value) {} // {ok:boolean, reason?:string}
// adventure/rules.mjs: 부작용 없는 상태 전이, 전달 state를 변경하지 않는다.
export function transition(state, action) {} // {state, events, error:null|string}
// adventure/storage.mjs
export function loadState(storage) {} // {status:'new'|'ready'|'corrupt'|'unavailable', state, raw}
export function commitState(storage, state) {} // {ok:boolean, error:null|string}
// adventure/terrain.mjs
export function createTerrain() {} // Terrain
// Terrain: heightAt(x,z), sweep(from,to,radius), climbSurface(pos), safePoint(pos)
// adventure/movement.mjs
export function stepMovement(player, input, terrain, dt) {} // new Player
// adventure/companions.mjs
export function stepCompanions(state, terrain, dt) {} // {state,events}
// adventure/encounters.mjs
export function stepEncounters(state, terrain, dt) {} // {state,events}
// adventure/scene.mjs
export async function createScene(canvas, options) {} // {render(state,dt), resize(), dispose()}
// adventure/input.mjs
export function createInput(element, onAction) {} // {sample(), reset(), dispose()}
```

GameState 필수 필드: version=2, player={pos,velocity,hp,stamina,mode,checkpoint}, companions={fel,sui}, bag, gold, dishes, effects, discovered, openedChests, puzzles, guilds, quests, encounters, knownRecipes, reactions, settings, appliedActions, nextId, time. createState()가 모든 초기값을 제공하고 validateState()가 각 필드를 검증한다. 제품 화면은 한국어로 작성한다.

정확한 행동 이름: buy, gather, startCook, finishCook, quickCook, feed, joinGuild, acceptQuest, claimQuest, openChest, discover, rotateChannel, command, activatePlate, equipGlider, upgrade, rest, setSetting. 모든 행동은 고유 action.id를 가진다. 연속 이동은 action 영수증을 쌓지 않고 고정 시간 스텝에서만 처리한다. 실패 행동은 ID를 소비하지 않는다. 금전/보상 행동의 ID는 현재 저장에 유지한다.

## Task 1: 저장 가능한 실제 3D 시작 장면

**Files:** Create adventure/index.html, adventure/main.mjs, adventure/state.mjs, adventure/rules.mjs, adventure/storage.mjs, adventure/scene.mjs, adventure/actors.mjs, adventure/terrain.mjs, adventure/styles.css, adventure/content.mjs, vendor/README.md, vendor/three.module.js, vendor/three.core.js, assets/adventure/manifest.json, assets/adventure/PROMPTS.md. Modify server.mjs. Test tests/adventure-state.test.mjs, tests/adventure-http.test.mjs.

**Interfaces:** createState/validateState/loadState/commitState/createScene/createTerrain를 위 계약대로 제공한다. scene.render는 상태를 변경하지 않는다. content.mjs는 이후 단계가 사용할 ITEMS, RECIPES, WORLD, QUESTS를 내보낸다. 초기에는 시작 캠프와 세 지역 좌표를 정의한다.

- [ ] 아래 테스트를 작성하고 node --test tests/adventure-state.test.mjs로 미구현 실패를 확인한다.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,validateState} from '../adventure/state.mjs';
import {loadState,commitState} from '../adventure/storage.mjs';
test('corrupt saves remain intact',()=>{
 const raw='{broken'; let writes=0;
 const storage={getItem:()=>raw,setItem:()=>{writes++}};
 assert.equal(loadState(storage).status,'corrupt');
 assert.equal(writes,0);
});
test('quota failure is explicit',()=>{
 const storage={setItem(){throw new Error('quota')}};
 assert.equal(commitState(storage,createState()).ok,false);
});
test('new game is valid',()=>assert.equal(validateState(createState()).ok,true));
```

- [ ] 원본을 읽어 정수·enum·좌표 유효성을 검사하고 adventure.save.v2 키로만 저장한다. 무효한 save에는 새 상태를 자동 저장하지 않는다. 저장 실패 시 메모리 진행 유지, 화면에 저장 재시도 제공, 영속화 성공으로 표시하지 않는다.

```js
export function commitState(storage,state){
 const check=validateState(state);
 if(!check.ok)return {ok:false,error:check.reason};
 try{storage.setItem('adventure.save.v2',JSON.stringify(state));return {ok:true,error:null};}
 catch{return {ok:false,error:'저장 공간을 확인하고 다시 시도해 주세요.'};}
}
```

- [ ] imagegen 스킬을 읽고 캠프 키 아트, 무코다·페르·스이 초상, 음식 6종, 간판/재질을 제작한다. 프롬프트와 실제 파일 경로를 기록한다. 같은 인물의 일관성을 위해 승인된 출력에 대한 편집을 사용한다. 파일 생성 실패 시 자리 표시자를 최종 자산으로 보고하지 않는다.
- [ ] 공식 Three 배포를 확인하고 모듈 의존성과 라이선스를 함께 vendor/에 저장한다. 재실행 가능한 vendor 검증 명령과 버전을 README에 남긴다.
- [ ] 배우 모델은 얼굴/머리/옷/손발/털/꼬리/슬라임 외피를 구분한 형태와 관절 계층으로 구성한다. 화면에 단순 기본 도형만 남는 경우 이 작업을 완료로 처리하지 않는다. 생성 초상은 HUD·식사 클로즈업에 사용하고 3D 배우를 대신하는 평면 판으로 쓰지 않는다.
- [ ] 시작 캠프, 강, 마을 원경, 절벽을 실제 지형으로 배치한다. 타이틀→카메라 전환→동일 공간 조작을 연결한다. asset manifest의 항목별 성공/실패를 집계해 로딩 및 재시도 UI를 구현한다.
- [ ] server.mjs 기존 라우트/API를 보존하고 명시한 새 파일과 검증된 assets/adventure 항목만 허용한다. .world-state.json, bob.zip, 임의 경로는 계속 404다. 브라우저 MIME과 /adventure/ 진입을 HTTP 테스트로 확인한다.
- [ ] 테스트 재실행 후 시작 장면 실제 스크린샷을 검토한다. 자산 실패 재시도와 WebGL 불가 안내를 확인한다. 관련 파일만 git add 후 feat: add 3d adventure opening으로 커밋한다.

## Task 2: 지형·터치·자유 이동

**Files:** Create adventure/movement.mjs, adventure/input.mjs, tests/adventure-movement.test.mjs. Modify adventure/terrain.mjs, adventure/scene.mjs, adventure/main.mjs, adventure/styles.css.

**Interfaces:** Player의 mode는 ground/jump/fall/climb/glide/dodge. input={moveX,moveZ,jump,sprint,climb,glide,dodge,yaw}. createInput은 각 pointerId를 이동/카메라/버튼에 따로 배정한다.

- [ ] 아래 경계 테스트를 먼저 작성하고 실행한다.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../adventure/state.mjs';
import {createTerrain} from '../adventure/terrain.mjs';
import {stepMovement} from '../adventure/movement.mjs';
test('background dt cannot teleport',()=>{
 const p=createState().player;
 const next=stepMovement(p,{moveX:1,moveZ:0},createTerrain(),30);
 assert.ok(Math.hypot(next.pos.x-p.pos.x,next.pos.z-p.pos.z)<1);
});
test('airborne jump cannot add upward speed',()=>{
 const p={...createState().player,mode:'fall',velocity:{x:0,y:-2,z:0}};
 const next=stepMovement(p,{jump:true},createTerrain(),1/60);
 assert.ok(next.velocity.y<=0);
});
```

- [ ] fixed dt=1/60로 최대 5회만 따라잡고 숨김 탭의 누적 시간을 버린다. 이동 규칙 dt 상한은 0.05다. 걷기 2.5m/s, 달리기 5m/s, 점프 초기 수직속도 5, 중력 14, 활공 낙하 상한 1.8을 초기 조정값으로 사용한다.

```js
const dt=Math.min(Math.max(Number.isFinite(elapsed)?elapsed:0,0),0.05);
const next=terrain.sweep(player.pos,desiredPosition,0.35);
// render와 충돌 모두 terrain.heightAt을 사용한다.
```

- [ ] 기력 소모 달리기 12/s, 등반 18/s, 활공 10/s, 회복 20/s부터 조정한다. 등반 면과 활공 장비가 없으면 행동을 시작하지 않는다. 낙차 5m 초과 시 피해, 경계 밖 또는 hp 0이면 checkpoint 복귀를 구현한다.
- [ ] 카메라 지형 교차 검사를 사용해 가림 시 거리를 줄인다. visibilitychange/blur/pointercancel에 input.reset을 호출한다. 메뉴 개방 시 이동 입력을 해제한다.
- [ ] 실제 UI에서 390×844 및 844×390 이동·카메라·점프·회피를 검증한다. 산길/등반으로 동일 지점에 도착하고 활공으로 귀환한다. 고갈·벽 충돌 테스트를 추가하고 실행한 뒤 feat: add terrain traversal로 커밋한다.

## Task 3: 동료의 자동 전투와 직접 지시

**Files:** Create adventure/companions.mjs, adventure/encounters.mjs, adventure/effects.mjs, tests/adventure-combat.test.mjs. Modify adventure/rules.mjs, adventure/state.mjs, adventure/actors.mjs, adventure/main.mjs.

**Interfaces:** companions의 fel/sui는 {pos,mode,target,cooldown,stuckTime}; encounters는 {id,pos,hp,phase,timer,telegraph,rewarded} 배열. command 행동은 {id,type:'command',companion:'fel'|'sui',mode:'protect'|'burst'|'aim'|'investigate',target:{x,y,z}}. events는 {type,position,actor,value} 표시용 기록이며 저장된 보상을 UI에서 다시 지급하지 않는다.

- [ ] 자동 보호와 일반 적 제압 테스트를 먼저 작성한다.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../adventure/state.mjs';
import {createTerrain} from '../adventure/terrain.mjs';
import {stepCompanions} from '../adventure/companions.mjs';
test('Fel acts without a manual command',()=>{
 let s=createState(); const p=s.player.pos;
 s.encounters=[{id:'near',pos:{...p,x:p.x+2},hp:40,phase:'idle',timer:0,rewarded:false}];
 for(let i=0;i<240;i++)s=stepCompanions(s,createTerrain(),1/60).state;
 assert.equal(s.encounters[0].hp,0);
});
```

- [ ] 페르의 보호 반경 8m, 기본 타격 60, 자동 공격 간격 1s부터 시작한다. 스이 발사체는 지형과 적에 충돌하며 벽을 통과하지 않는다. 페르의 수동 돌파는 강력하지만 특별 채집 구역 하나에서만 추가 수확량에 영향을 준다.
- [ ] 적 상태 idle/chase/telegraph/attack/recover/dead를 구현한다. 예고 0.8s 이상, 피해는 타격 프레임에 판정하며 접촉 피해를 제거한다. 회피 무적은 시작 후 0.12~0.35s로 두고 시작과 종료를 테스트한다.
- [ ] 목표 이동이 3초 동안 막히면 경로 재탐색, 6초 이상 이탈 시 카메라 밖의 충돌 없는 합류 지점으로 복귀시킨다. 문을 통과하거나 눈앞 순간이동하지 않는다. 갇힌 동료 복귀 테스트를 추가한다.
- [ ] 길게 누름 조준에 싱글 시간 배율 0.25, 취소 시 1을 적용한다. 페르 돌파·스이 정밀탄의 서로 다른 애니메이션과 충돌 효과를 실제 화면에서 확인한다.
- [ ] 자동 전투, 수동 조준, 회피 성공/실패, 중복 사망 보상 방지 테스트와 브라우저 검증 후 feat: add companion combat로 커밋한다.

## Task 4: 마을·인터넷 슈퍼·요리·급식·길드

**Files:** Create adventure/progression.mjs, adventure/ui.mjs, adventure/audio.mjs, tests/adventure-progression.test.mjs. Modify adventure/content.mjs, adventure/rules.mjs, adventure/state.mjs, adventure/scene.mjs, adventure/styles.css.

**Interfaces:** rules.transition이 action 영수증과 검증을 관리하고 progression.applyProgression(state,action)이 성공한 새 상태를 반환한다. 실패는 {state:original,events:[],error:KoreanMessage}. content.RECIPES는 기존 6 ID와 재료를 유지하되 새 효과를 명시한다. 동료 반응 텍스트는 짧은 말풍선, storySeen은 일회 장면 ID 집합이다.

- [ ] 중복 구매 테스트를 작성하고 실패를 확인한다.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../adventure/state.mjs';
import {transition} from '../adventure/rules.mjs';
test('purchase retry charges only once',()=>{
 const start=createState();
 const action={id:'buy-1',type:'buy',item:'sauce',count:1};
 const once=transition(start,action).state;
 const twice=transition(once,action).state;
 assert.equal(start.gold-once.gold,12);
 assert.deepEqual(twice,once);
});
```

- [ ] 행동마다 새 상태를 완성하고 commitState 결과를 확인한다. 실패 시 저장 경고를 유지한다. 동일 ID는 효과 없이 반환한다. 돈·재료 수량은 안전한 비음수 정수이며 구매 count는 1~99다.

```js
if(state.appliedActions.includes(action.id))return {state,events:[],error:null};
const next=structuredClone(state);
// 가격/보유량/거리/가입/요리 상태를 검증한 뒤 한 번만 변경한다.
next.appliedActions.push(action.id);
```

- [ ] 마을 5개 내부를 거리 판정으로 출입시킨다. 식재료 상점은 현지 재료, 인터넷 슈퍼는 조미료·쌀·달걀·우유를 판매한다. 여관 무료 회복, 길드 가입 무료, 장비점 배낭 60G/기력 장비 90G로 초기 설정한다. 서로 다른 4명 NPC가 서비스와 단서를 제공한다.
- [ ] 첫 조리는 3단계 타이밍 입력으로 품질 1~3을 부여하고 어느 품질도 완성된다. startCook에서 재료 예약, finishCook에서 완성품 추가, 재접속 시 예약된 조리를 이어가며 중복 차감하지 않는다. quickCook은 완성 이력이 있는 레시피만 허용하고 품질 2다.
- [ ] 음식 효과는 ginger/steak: 동료 수동 기술 대기 15%/20% 감소, karaage/pudding: 회피 후 기력 회복 15%/20% 증가, mushroom/curry: 이동 기력 소모 15%/20% 감소. 600초의 실제 활성 플레이 시간 동안 유지하고 같은 계열은 교체한다. 숫자와 교체 결과를 급식 전에 표시한다.
- [ ] 부족 재료 선택 시 발견한 채집지 추적 또는 판매 품목으로 연결한다. 품목 없는 곳으로 유도하지 않는다. 친밀도 1/3/6회 급식에서 반응·탐색 알림·캠프 행동을 순서대로 연다.
- [ ] 의뢰 4개는 버섯 3개 납품(40G), 특별 재료 1개 납품(60G), 전망대 조사(50G), 던전 탐사(100G). 선행 채집/발견을 인정하고 납품만 재료를 차감한다. 이미 보고한 의뢰는 보상 불가다.
- [ ] 저장 재시작을 사이에 둔 조리·급식·납품 중복 테스트, 효과 만료 테스트, 첫 요리와 빠른 재조리 UI를 확인한 뒤 feat: connect food and village progression으로 커밋한다.

## Task 5: 탐험 밀도·두 퍼즐·완결된 던전

**Files:** Create adventure/puzzles.mjs, adventure/cinematics.mjs, tests/adventure-exploration.test.mjs. Modify adventure/content.mjs, adventure/terrain.mjs, adventure/rules.mjs, adventure/encounters.mjs, adventure/scene.mjs.

**Interfaces:** content.WORLD는 캠프/마을/숲/능선/던전 배치, 등반면, 상자, 채집지, 포탈, 안전 지점을 제공한다. puzzles.applyPuzzle(state,action)은 rotateChannel/activatePlate/command(investigate) 결과를 반환한다. discovered와 openedChests는 중복 없는 ID 배열이다.

- [ ] 보상 한 번 지급과 역순 입장 테스트를 먼저 작성한다.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../adventure/state.mjs';
import {transition} from '../adventure/rules.mjs';
import {WORLD} from '../adventure/content.mjs';
test('chest cannot pay twice with different action ids',()=>{
 let s=createState(); const chest=WORLD.chests[0]; s.player.pos={...chest.pos};
 s=transition(s,{id:'a',type:'openChest',target:chest.id}).state;
 const gold=s.gold;
 s=transition(s,{id:'b',type:'openChest',target:chest.id}).state;
 assert.equal(s.gold,gold);
 assert.equal(s.openedChests.filter(id=>id===chest.id).length,1);
});
```

- [ ] 강변 숲에 버섯·허브·고기와 특별 버섯, 적 무리 2곳을 배치한다. 마을/숲/능선은 도보 연결하고 8개 상자를 명시 ID로 배치한다. 최소 고지대/강변/던전 세 보물에 대체 접근 경로를 둔다.
- [ ] 수로 두 장치의 회전 0~3, 정답 [1,3]에서 수위 하강과 통로 충돌 해제를 동시에 적용한다. 동료 퍼즐은 스이 내부 스위치+무코다 외부 발판을 함께 활성화하면 영구 문 개방이다. 초기화 행동은 플레이어/동료를 안전 지점으로 옮기며 이미 지급된 보상을 복구하지 않는다.
- [ ] 던전 정문과 지붕 입구가 같은 puzzle/boss 상태를 사용한다. 보스는 전방 부채꼴 공격/지면 충격 두 패턴과 회복 구간을 가진다. 일반 적 체력의 단순 배수로만 난도를 만들지 않고 높은 표적 장치를 스이로 맞히는 보너스 통로를 제공한다. 보스 처치가 출구와 조리법 보상을 연다.
- [ ] 특별 재료는 광역 공격 후에도 필수 1개를 남긴다. 던전 우선 방문→조사 의뢰 나중 수락, 상자 개방 중 재접속, 퍼즐 초기화 후 재시도 시나리오를 테스트한다.
- [ ] 활공 장비 발견·새 장소·음식 완성·던전 귀환의 짧은 카메라 장면을 구현한다. 스킵 시 최종 상태를 동일하게 적용하고 storySeen으로 반복을 막는다.
- [ ] 모든 접근 경로·2퍼즐·던전 입장부터 다른 출구 귀환까지 실제 조작으로 확인하고 feat: complete exploration region으로 커밋한다.

## Task 6: 모바일 품질과 전체 연결 검증

**Files:** Modify adventure/scene.mjs, adventure/styles.css, adventure/input.mjs, adventure/main.mjs, index.html, README.md. Create docs/ADVENTURE-VERIFICATION.md, tests/adventure-flow.test.mjs.

**Interfaces:** scene 옵션 quality='low'|'high'. low는 pixelRatio<=1.25, 그림자 비활성, 식생 밀도 50%; high는 pixelRatio<=1.75. 설정 변경은 새로고침 없이 반영하며 dispose에서 리소스를 해제한다.

- [ ] 상태 흐름 테스트에서 4번 의뢰, 6종 요리, 모든 보상 ID의 재적용과 저장 복원을 검사한다. 브라우저에서 실제로 수행할 항목은 규칙 테스트 통과만으로 완료 표시하지 않는다.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,validateState} from '../adventure/state.mjs';
import {loadState,commitState} from '../adventure/storage.mjs';
test('save round trip preserves discovery and puzzle progress',()=>{
 const s=createState();s.discovered=['ridge'];s.puzzles.channels=[1,3];
 const data=new Map();const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(commitState(storage,s).ok,true);
 const restored=loadState(storage).state;
 assert.equal(validateState(restored).ok,true);
 assert.deepEqual(restored.puzzles,s.puzzles);
 assert.deepEqual(restored.discovered,['ridge']);
});
```

- [ ] 프레임 시간과 draw calls를 개발용 표시로 측정하고 사용자 HUD에는 넣지 않는다. 카메라 밖 오브젝트 렌더링 제외, 반복 식생 instancing, 재질 공유를 적용한다. 중간급 모바일 목표 30fps는 기기 측정 전 달성으로 기록하지 않는다.
- [ ] 390×844 및 844×390에서 시작, 필드, 상점, 요리, 전투, 던전 스크린샷을 남겨 텍스트 대비·손가락 영역·장면 깊이·동료 식별성을 검토한다. 키보드 포커스와 설정 화면 접근을 확인한다.
- [ ] 실제 브라우저 조작으로 시작→채집→구매→요리→급식 효과→길드→던전→귀환→재접속을 수행한다. 네트워크 실패로 자산 로딩이 멈출 때 재시도와 기존 저장 보존도 확인한다.
- [ ] 새 버전 검증 후에만 index.html 기본 진입을 /adventure/로 연결하고 기존 게임 링크를 남긴다. 기존 API와 24개 기존 테스트가 유지되는지 전체 node --test tests/*.test.mjs를 실행한다.
- [ ] README에 실행 주소·조작·실제 구현 범위·싱글/기존 공유 월드 구분을 기록한다. ADVENTURE-VERIFICATION에는 테스트 명령/결과/스크린샷/미검증 실기기를 명시한다. docs: document verified adventure로 커밋한다.

## 자체 검토 결과

설계 1~2는 Task 1/6, 3은 Task 2/3, 4~5는 Task 4/5, 6은 Task 4, 7은 Task 1~6의 단일 상태·모듈, 8은 각 테스트와 Task 6, 9는 이 순서로 대응한다. 화면 구현을 Task 1부터 시작하며 마지막에 컨셉 아트만 붙이는 순서는 사용하지 않는다. 기존 폴더 전체 스테이징·삭제 금지, bob.zip 및 개인 저장 파일 커밋 금지.

## 실행 방식 제안

직접 순차 구현을 권장한다. 지형·이동·동료·퍼즐이 같은 상태와 좌표를 사용하므로 제가 연결 흐름을 유지하며 작업하고 마지막에 독립 검토를 받는 방식이 적합하다. 대안은 각 작업마다 새 구현 에이전트와 검토 에이전트를 쓰는 방식으로, 중간 독립 검토가 늘지만 문맥 전달 비용도 늘어난다.

이 문서는 구현 계획이며 코드/이미지 제작 완료를 뜻하지 않는다. 사용자가 계획을 검토하고 실행 방식을 선택한 뒤 구현을 시작한다.

