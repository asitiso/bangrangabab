import { ITEMS, RECIPES, WORLD, QUESTS, distance } from './content.mjs';
const requireThat = (condition, text) => {
  if (!condition) throw Error(text);
};
export function transition(state, a) {
  if (!a || typeof a.id !== 'string') return { state, events: [], error: '행동을 확인해 주세요.' };
  if (state.appliedActions.includes(a.id)) return { state, events: [], error: null };
  const s = structuredClone(state),
    events = [];
  const say = (text) => events.push({ type: 'message', text });
  const near = (p, r = 4) => requireThat(distance(s.player.pos, p) < r, '조금 더 가까이 다가가세요.');
  try {
    switch (a.type) {
      case 'buy': {
        const item = ITEMS[a.item];
        requireThat(
          item && Number.isInteger(a.count) && a.count > 0 && a.count <= 99,
          '수량을 확인해 주세요.',
        );
        requireThat(s.gold >= item.price * a.count, '골드가 부족해요.');
        s.gold -= item.price * a.count;
        s.bag[a.item] += a.count;
        say(`${item.name} ${a.count}개 구입`);
        break;
      }
      case 'gather': {
        const n = WORLD.nodes.find((n) => n.id === a.target);
        requireThat(n, '재료를 찾지 못했어요.');
        near(n.pos);
        requireThat(!s.gathered[n.id] || s.time - s.gathered[n.id] >= 120, '다시 자라는 중이에요.');
        s.bag[n.item] +=
          (n.item === 'rare' && s.puzzles.spoiled ? 1 : n.count) + (s.upgrades.includes('pack') ? 1 : 0);
        s.gathered[n.id] = Math.max(0.001, s.time);
        say(`${ITEMS[n.item].name} 획득`);
        break;
      }
      case 'startCook':
      case 'quickCook': {
        near(WORLD.camp, 6);
        requireThat(!s.cooking, '만들고 있는 요리를 먼저 완성해 주세요.');
        const r = RECIPES.find((r) => r.id === a.recipe);
        requireThat(r && s.knownRecipes.includes(r.id), '아직 배우지 않은 요리예요.');
        if (a.type === 'quickCook') requireThat(s.cooked.includes(r.id), '첫 요리는 직접 만들어 주세요.');
        requireThat(
          Object.entries(r.ingredients).every(([k, n]) => s.bag[k] >= n),
          '재료가 부족해요.',
        );
        for (const [k, n] of Object.entries(r.ingredients)) s.bag[k] -= n;
        if (a.type === 'quickCook') s.dishes.push({ id: s.nextId++, recipe: r.id, quality: 2 });
        else s.cooking = { recipe: r.id };
        break;
      }
      case 'finishCook': {
        requireThat(
          s.cooking &&
            Array.isArray(a.scores) &&
            a.scores.length === 3 &&
            a.scores.every((n) => Number.isFinite(n) && n >= 0 && n <= 1),
          '요리 순서를 확인해 주세요.',
        );
        const quality = a.scores.reduce((x, y) => x + y, 0) > 2.2 ? 3 : 2;
        const recipe = s.cooking.recipe;
        s.dishes.push({ id: s.nextId++, recipe, quality });
        if (!s.cooked.includes(recipe)) s.cooked.push(recipe);
        s.cooking = null;
        say('따뜻한 한 끼가 완성됐어요!');
        break;
      }
      case 'feed': {
        requireThat(['fel', 'sui'].includes(a.friend), '동료를 선택해 주세요.');
        const i = s.dishes.findIndex((d) => d.id === a.dish);
        requireThat(i >= 0, '이미 먹은 음식이에요.');
        const dish = s.dishes.splice(i, 1)[0],
          r = RECIPES.find((r) => r.id === dish.recipe);
        s.effects[r.effect] = { strength: r.strength, until: s.time + 600 };
        s.reactions[a.friend]++;
        s.player.hp = Math.min(100, s.player.hp + 30);
        say(a.friend === 'fel' ? '페르: 음! 한 그릇 더 내오거라.' : '스이: 주인님~ 맛있어~!');
        break;
      }
      case 'joinGuild':
        requireThat(['guild', 'merchant'].includes(a.guild), '길드를 확인해 주세요.');
        requireThat(s.interior === a.guild, '길드 접수처에서 등록해 주세요.');
        requireThat(!s.guilds.includes(a.guild), '이미 등록했어요.');
        s.guilds.push(a.guild);
        say('길드 등록 완료 · 새로운 여행이 시작됩니다');
        break;
      case 'acceptQuest': {
        const q = QUESTS.find((q) => q.id === a.quest);
        requireThat(q && s.guilds.includes(q.guild), '먼저 길드에 등록하세요.');
        requireThat(!s.quests[q.id], '이미 받은 의뢰예요.');
        s.quests[q.id] = 'active';
        say('의뢰를 받았어요. 자유롭게 여행하세요.');
        break;
      }
      case 'claimQuest': {
        const q = QUESTS.find((q) => q.id === a.quest);
        requireThat(
          q && s.quests[q.id] === 'active' && s.interior === q.guild,
          '길드에서 의뢰를 보고하세요.',
        );
        requireThat(
          q.item ? s.bag[q.item] >= q.count : q.place ? s.discovered.includes(q.place) : s.puzzles.boss,
          '아직 목표를 달성하지 못했어요.',
        );
        if (q.item) s.bag[q.item] -= q.count;
        s.quests[q.id] = 'done';
        s.gold += q.gold;
        say(`의뢰 완료 · ${q.gold} G`);
        break;
      }
      case 'openChest': {
        const c = WORLD.chests.find((c) => c.id === a.target);
        requireThat(c, '상자를 찾지 못했어요.');
        near(c.pos);
        requireThat(!s.openedChests.includes(c.id), '이미 연 상자예요.');
        requireThat(!c.gate || s.puzzles[c.gate], '주변 장치를 먼저 살펴보세요.');
        s.openedChests.push(c.id);
        s.gold += c.gold;
        s.bag.meat += 2;
        if (s.openedChests.length >= 2)
          s.knownRecipes = [...new Set([...s.knownRecipes, 'steak', 'karaage'])];
        if (c.gate === 'boss') s.knownRecipes = RECIPES.map((r) => r.id);
        say(`보물 발견 · ${c.gold} G · 마수 고기 2`);
        break;
      }
      case 'discover': {
        const p = WORLD.places.find((p) => p.id === a.target);
        requireThat(p, '장소를 확인하세요.');
        near(p.pos, 7);
        if (!s.discovered.includes(p.id)) {
          s.discovered.push(p.id);
          say(p.name + ' 발견');
        }
        if (['camp', 'village', 'ridge'].includes(p.id)) s.player.checkpoint = { ...s.player.pos };
        break;
      }
      case 'rotateChannel': {
        requireThat(a.index === 0 || a.index === 1, '장치를 확인하세요.');
        near(WORLD.channels[a.index].pos);
        s.puzzles.channels[a.index] = (s.puzzles.channels[a.index] + 1) % 4;
        if (s.puzzles.channels[0] === 1 && s.puzzles.channels[1] === 3) {
          s.puzzles.water = true;
          say('물이 흐르며 낮은 통로가 드러났어요.');
        }
        break;
      }
      case 'activatePlate':
        near(WORLD.plate);
        requireThat(s.puzzles.switch, '스이가 안쪽 장치를 조사할 수 있어요.');
        s.puzzles.door = true;
        say('동굴 안쪽 문이 열렸어요.');
        break;
      case 'equipGlider':
        near(WORLD.glider, 4);
        s.player.glider = true;
        say('탐험용 활공천 획득 · 공중에서 점프 버튼');
        break;
      case 'command': {
        requireThat(['fel', 'sui'].includes(a.companion), '동료를 선택하세요.');
        const c = s.companions[a.companion];
        if (a.mode === 'investigate') {
          near(WORLD.switch, 9);
          s.puzzles.switch = true;
          c.target = { ...WORLD.switch };
          say('스이가 작은 틈으로 들어가 장치를 움직였어요.');
          break;
        }
        requireThat(
          !(c.skillCooldown > 0) && !(c.preparing > 0) && !c.pending,
          '동료가 다시 준비하는 중이에요.',
        );
        c.mode = a.mode;
        c.target = a.target || {
          x: s.player.pos.x + Math.sin(s.player.yaw) * 8,
          y: s.player.pos.y,
          z: s.player.pos.z + Math.cos(s.player.yaw) * 8,
        };
        c.pending = true;
        break;
      }
      case 'enter': {
        const b = WORLD.buildings.find((b) => b.id === a.target);
        requireThat(b, '건물을 확인해 주세요.');
        near({ x: b.pos.x, z: b.pos.z + 3 }, 5);
        if (!s.discovered.includes('village')) s.discovered.push('village');
        s.interior = b.id;
        s.interiorPos = { x: 0, z: 3 };
        break;
      }
      case 'leave':
        s.interior = null;
        break;
      case 'rest':
        requireThat(
          s.interior === 'inn' || distance(s.player.pos, WORLD.camp) < 6,
          '캠프나 여관에서 쉬세요.',
        );
        s.player.hp = 100;
        s.player.stamina = 100;
        say('푹 쉬었어요. 다시 출발할까요?');
        break;
      case 'upgrade':
        requireThat(s.interior === 'gear' && ['pack', 'boots'].includes(a.target), '장비점에서 골라 주세요.');
        requireThat(!s.upgrades.includes(a.target), '이미 갖고 있어요.');
        {
          const price = a.target === 'pack' ? 60 : 90;
          requireThat(s.gold >= price, '골드가 부족해요.');
          s.gold -= price;
          s.upgrades.push(a.target);
          say('여행 장비를 마련했어요.');
        }
        break;
      case 'setSetting':
        requireThat(['quality', 'sound'].includes(a.key), '설정을 확인하세요.');
        requireThat(
          a.key === 'quality' ? ['low', 'high'].includes(a.value) : typeof a.value === 'boolean',
          '설정 값이 올바르지 않아요.',
        );
        s.settings[a.key] = a.value;
        break;
      default:
        throw Error('지원하지 않는 행동이에요.');
    }
    s.appliedActions.push(a.id);
    return { state: s, events, error: null };
  } catch (e) {
    return { state, events: [], error: e.message };
  }
}
