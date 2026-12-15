import { WORLD, ITEMS, RECIPES, QUESTS, distance } from './content.mjs';
export function createUI(getState, act, onClose) {
  const panel = document.querySelector('#panel'),
    body = document.querySelector('#panel-body');
  let view = '',
    timer = null,
    cookScores = [];
  const clear = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };
  const close = () => {
    clear();
    panel.close();
    onClose();
  };
  document.querySelector('#close').onclick = close;
  panel.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  const heading = (tag, title, desc = '') =>
    `<span class="eyebrow">${tag}</span><h2>${title}</h2><p>${desc}</p>`;
  const button = (label, type, data = {}, disabled = false) =>
    `<button data-type="${type}" data-args='${JSON.stringify(data)}' ${disabled ? 'disabled' : ''}>${label}</button>`;
  const row = (name, desc, buttons, art = '') =>
    `<div class="row">${art}<div><b>${name}</b><small>${desc}</small></div>${buttons}</div>`;
  const food = (r) => `<span class="food food-${r.art}"></span>`;
  function open(name) {
    clear();
    view = name;
    const s = getState();
    let html = '';
    if (name === 'super' || name === 'market') {
      html =
        heading(
          'THE LITTLE MARKET',
          name === 'super' ? '인터넷 슈퍼' : '식재료 상점',
          `보유 ${s.gold} G · 필요한 만큼만 준비해요.`,
        ) + '<div class="rows">';
      for (const [id, item] of Object.entries(ITEMS)) {
        if (id === 'rare' || (name === 'market' && !['meat', 'mushroom', 'herb'].includes(id))) continue;
        html += row(
          item.name,
          `${item.price} G · 보유 ${s.bag[id]}`,
          button('구입', 'buy', { item: id, count: 1 }, s.gold < item.price),
        );
      }
      html += '</div>';
    } else if (name === 'cook') {
      html = heading(
        'A WARM MEAL',
        s.cooking ? '만들던 요리가 있어요' : '오늘은 무엇을 먹을까?',
        '처음에는 직접, 익숙한 요리는 빠르게. 식사는 여행에 10분 동안 도움을 줍니다.',
      );
      if (s.cooking) {
        html += button('이어서 조리', 'resume');
      } else {
        html += '<div class="rows">';
        for (const r of RECIPES) {
          const known = s.knownRecipes.includes(r.id),
            ready = Object.entries(r.ingredients).every(([k, n]) => s.bag[k] >= n);
          html += row(
            known ? r.name : '아직 모르는 요리',
            known
              ? Object.entries(r.ingredients)
                  .map(([k, n]) => `${ITEMS[k].name} ${s.bag[k]}/${n}`)
                  .join(' · ')
              : '보물 상자에서 조리법을 발견하세요.',
            known
              ? button('조리', 'startCook', { recipe: r.id }, !ready) +
                  (s.cooked.includes(r.id) ? button('빠르게', 'quickCook', { recipe: r.id }, !ready) : '') +
                  (!ready ? button('재료 찾기', 'open', { view: 'missing:' + r.id }) : '')
              : '',
            food(r),
          );
        }
        html += '</div>' + button('조미료 구매', 'open', { view: 'super' });
      }
      html +=
        '<div class="tabs">' +
        button('완성한 음식', 'open', { view: 'dishes' }) +
        button('쉬기', 'rest') +
        '</div>';
    } else if (name.startsWith('missing:')) {
      const recipe = RECIPES.find((r) => r.id === name.slice(8));
      html =
        heading('A LITTLE PREPARATION', recipe.name + ' 준비', '부족한 재료만 확인하고 여행을 이어 가세요.') +
        '<div class="rows">';
      for (const [id, count] of Object.entries(recipe.ingredients)) {
        const missing = Math.max(0, count - s.bag[id]);
        const wild = ['mushroom', 'herb', 'rare'].includes(id);
        html += row(
          ITEMS[id].name,
          missing
            ? `${missing}개 부족 · ${wild ? '향기로운 숲에서 채집' : id === 'meat' ? '숲의 멧돼지 또는 상점' : '인터넷 슈퍼에서 구입'}`
            : `${s.bag[id]}/${count} 준비 완료`,
          missing
            ? (id !== 'rare' ? button('구입처', 'open', { view: 'super' }) : '') +
                (wild && s.discovered.includes('forest')
                  ? button('숲 방향', 'track', { target: 'forest' })
                  : '')
            : '',
        );
      }
      html += '</div>' + button('요리로 돌아가기', 'open', { view: 'cook' });
    } else if (name === 'dishes') {
      html = heading('SHARING THE TABLE', '함께 먹는 한 끼', '같은 종류의 음식 효과는 새 효과로 바뀝니다.');
      html += '<div class="rows">';
      for (const d of s.dishes) {
        const r = RECIPES.find((r) => r.id === d.recipe);
        html += row(
          r.name,
          `${'★'.repeat(d.quality)} · ${effectName(r.effect)} ${Math.round(r.strength * 100)}% · 10분`,
          button('페르', 'feed', { dish: d.id, friend: 'fel' }) +
            button('스이', 'feed', { dish: d.id, friend: 'sui' }),
          food(r),
        );
      }
      html += '</div>';
      if (!s.dishes.length) html += '<p>아직 완성한 음식이 없어요. 야영지에서 만들어 보세요.</p>';
    } else if (name === 'bag') {
      html = heading(
        'TRAVEL BAG',
        '여행 가방',
        `${s.gold} G · 함께 나눈 식사 ${s.reactions.fel + s.reactions.sui}회`,
      );
      html += '<div class="rows">';
      for (const [id, n] of Object.entries(s.bag)) if (n > 0) html += row(ITEMS[id].name, `보유 ${n}개`, '');
      html +=
        '</div><div class="tabs">' +
        button('완성한 음식', 'open', { view: 'dishes' }) +
        button('인터넷 슈퍼', 'open', { view: 'super' }) +
        '</div>';
    } else if (name === 'guild' || name === 'merchant') {
      const title = name === 'guild' ? '모험가 길드' : '상인 길드';
      html = heading(
        'A NEW JOURNEY',
        title,
        name === 'guild' ? '접수원 · 가 본 곳부터 이야기해 주세요.' : '상인 · 숲에서 좋은 재료를 찾으셨나요?',
      );
      if (!s.guilds.includes(name)) html += button('무료로 가입하기', 'joinGuild', { guild: name });
      else {
        html += '<div class="rows">';
        for (const q of QUESTS.filter((q) => q.guild === name)) {
          const ready = q.item
            ? s.bag[q.item] >= q.count
            : q.place
              ? s.discovered.includes(q.place)
              : s.puzzles.boss;
          html += row(
            q.name,
            `${q.desc} · 보상 ${q.gold} G`,
            s.quests[q.id] === 'done'
              ? '<small>보고 완료 ✓</small>'
              : s.quests[q.id]
                ? button('보고', 'claimQuest', { quest: q.id }, !ready)
                : button('수락', 'acceptQuest', { quest: q.id }),
          );
        }
        html += '</div>';
      }
    } else if (name === 'gear') {
      html = heading('READY FOR THE ROAD', '여행 장비점', '장인 · 싸우는 힘보다, 편하게 여행할 준비를.');
      html +=
        '<div class="rows">' +
        row(
          '채집 배낭',
          '60 G · 채집량 +1',
          button(
            s.upgrades.includes('pack') ? '보유 중' : '구입',
            'upgrade',
            { target: 'pack' },
            s.upgrades.includes('pack'),
          ),
        ) +
        row(
          '튼튼한 여행화',
          '90 G · 이동 기력 소모 10% 감소',
          button(
            s.upgrades.includes('boots') ? '보유 중' : '구입',
            'upgrade',
            { target: 'boots' },
            s.upgrades.includes('boots'),
          ),
        ) +
        '</div>';
    } else if (name === 'inn') {
      html =
        heading(
          'A QUIET REST',
          '강변 여관',
          '여관 주인 · 잠깐 쉬었다 가세요. 능선 위에는 옛 여행자가 남긴 장비가 있답니다.',
        ) + button('무료로 쉬기', 'rest');
    } else if (name === 'journal') {
      html = heading(
        'OUR LITTLE JOURNEY',
        '여행 수첩',
        '눈에 들어오는 곳으로 가 보세요. 정해진 순서는 없어요.',
      );
      html += `<div class="stats"><div class="stat">발견한 장소<b>${s.discovered.length} / 5</b></div><div class="stat">찾은 보물<b>${s.openedChests.length} / 8</b></div></div><div class="rows">`;
      for (const p of WORLD.places.filter((p) => s.discovered.includes(p.id)))
        html += row(
          p.name,
          `${Math.round(distance(s.player.pos, p.pos))} m`,
          button('방향 보기', 'track', { target: p.id }),
        );
      html += '</div><h3>진행 중인 의뢰</h3><div class="rows">';
      const active = QUESTS.filter((q) => s.quests[q.id] === 'active');
      for (const q of active) {
        const ready = q.item
          ? s.bag[q.item] >= q.count
          : q.place
            ? s.discovered.includes(q.place)
            : s.puzzles.boss;
        const progress = q.item
          ? `${Math.min(s.bag[q.item], q.count)}/${q.count}`
          : ready
            ? '목표 달성'
            : '탐험 중';
        html += row(
          q.name,
          `${q.desc} · ${progress} · ${ready ? '길드에 돌아가 보고하세요' : q.item ? '향기로운 숲에서 찾아보세요' : '풍경 속 랜드마크를 찾아보세요'}`,
          '',
        );
      }
      if (!active.length) html += '<p>진행 중인 의뢰가 없어요. 마을 길드에서 새 의뢰를 만날 수 있어요.</p>';
      html +=
        '</div><div class="tabs">' +
        button('가방', 'open', { view: 'bag' }) +
        button('설정', 'open', { view: 'settings' }) +
        '</div>';
    } else if (name === 'settings') {
      html = heading('AT YOUR PACE', '여행 설정', '낮은 화질은 그림자와 풀의 밀도를 낮춥니다.');
      html +=
        '<div class="rows">' +
        row(
          '화질',
          s.settings.quality === 'high' ? '높음' : '낮음',
          button('변경', 'setSetting', {
            key: 'quality',
            value: s.settings.quality === 'high' ? 'low' : 'high',
          }),
        ) +
        row(
          '효과음',
          s.settings.sound ? '켜짐' : '꺼짐',
          button('변경', 'setSetting', { key: 'sound', value: !s.settings.sound }),
        ) +
        '</div><p>PC: WASD 이동 · Ctrl 달리기 · C 등반<br>Space 점프/활공 · Shift 회피 · E 상호작용 · Q 페르 · R 스이</p><p>추가 이동 장비와 퍼즐은 게임용 각색입니다.</p>';
    }
    body.innerHTML = html;
    bind();
    if (!panel.open) panel.showModal();
  }
  function effectName(k) {
    return { companion: '동료 기술 준비', travel: '이동 기력 효율', recovery: '회피 후 회복' }[k];
  }
  function bind() {
    body.querySelectorAll('[data-type]').forEach(
      (b) =>
        (b.onclick = () => {
          const type = b.dataset.type,
            args = JSON.parse(b.dataset.args || '{}');
          if (type === 'open') return open(args.view);
          if (type === 'resume') return cooking();
          if (type === 'track') {
            act(type, args);
            return close();
          }
          const result = act(type, args);
          if (!result) return;
          if (type === 'startCook') return cooking();
          if (type === 'feed') {
            const s = getState();
            body.innerHTML =
              heading(
                'A HAPPY COMPANION',
                args.friend === 'fel' ? '페르가 만족스럽게 웃어요' : '스이가 기쁘게 뛰어요',
                args.friend === 'fel' ? '“음! 역시 네 요리는 훌륭하구나.”' : '“주인님~ 한 번 더 먹고 싶어~!”',
              ) +
              `<div class="portrait ${args.friend}" style="width:160px;height:160px;margin:25px auto"></div><p>함께한 식사 ${s.reactions[args.friend]}회 · 음식 효과가 적용됐어요.</p>`;
            return;
          }
          open(view);
        }),
    );
  }
  function cooking() {
    cookScores = [];
    let phase = 0;
    const r = RECIPES.find((r) => r.id === getState().cooking.recipe);
    function step() {
      clear();
      body.innerHTML =
        heading(
          'CAMPFIRE COOKING',
          r.steps[phase],
          '초록 영역에 닿으면 눌러 주세요. 실패해도 맛있는 음식은 완성됩니다.',
        ) +
        `<div class="food food-${r.art} food-large"></div><div class="meter"><i></i></div><button class="primary" id="cook-hit">${phase + 1} / 3 · 지금!</button>`;
      let v = 0;
      const started = performance.now();
      timer = setInterval(() => {
        v = (Math.sin((performance.now() - started) / 450) + 1) / 2;
        body.querySelector('.meter i').style.left = `${v * 98}%`;
      }, 16);
      body.querySelector('#cook-hit').onclick = () => {
        cookScores.push(Math.max(0, 1 - Math.abs(v - 0.5) * 2));
        phase++;
        if (phase < 3) step();
        else {
          clear();
          if (act('finishCook', { scores: cookScores })) open('dishes');
        }
      };
    }
    step();
  }
  return { open, close, isOpen: () => panel.open };
}
