import { createState } from './state.mjs';
import { loadState, commitState } from './storage.mjs';
import { transition } from './rules.mjs';
import { WORLD, ITEMS, distance } from './content.mjs';
import { createTerrain } from './terrain.mjs';
import { stepGame } from './simulation.mjs';
import { createScene } from './scene.mjs';
import { createInput } from './input.mjs';
import { createUI } from './ui.mjs';
const $ = (selector) => document.querySelector(selector);
let state,
  scene,
  playing = false,
  input,
  tracked = null,
  toastTimer,
  nearest = null,
  discoveryTimer,
  storageBlocked = false,
  walkTarget = null;
let cinematic = null;
function finishScene() {
  cinematic = null;
  $('#cinematic').hidden = true;
  $('#hud').inert = false;
  input.reset();
}
function showScene(id, pos, title) {
  if (state.storySeen.includes(id)) return;
  state.storySeen.push(id);
  cinematic = { pos, remaining: 2.6 };
  input.reset();
  walkTarget = null;
  $('#cinematic').hidden = false;
  $('#cinematic-title').textContent = title;
  $('#hud').inert = true;
}
const terrain = createTerrain();
let store;
try {
  store = localStorage;
} catch {
  store = {
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  };
}
const loaded = loadState(store);
state = loaded.state || createState();
storageBlocked = loaded.status === 'corrupt';
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('#toast').style.opacity = 0), 2800);
}
function save() {
  if (storageBlocked) return;
  const result = commitState(store, state);
  $('#save-warning').hidden = result.ok;
  if (!result.ok) $('#save-warning').textContent = result.error + ' 진행은 현재 화면에 유지됩니다.';
}
function sound() {
  if (!state.settings.sound) return;
  try {
    const audio = sound.ctx || (sound.ctx = new AudioContext());
    audio.resume();
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.setValueAtTime(660, audio.currentTime);
    o.frequency.exponentialRampToValueAtTime(880, audio.currentTime + 0.1);
    g.gain.setValueAtTime(0.035, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.2);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.2);
  } catch {}
}
function events(items) {
  for (const e of items) {
    if (e.type === 'message') toast(e.text);
    else scene?.emit(e);
  }
}
function act(type, args = {}) {
  if (type === 'track') {
    tracked = args.target;
    return true;
  }
  const id =
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${performance.now()}-${Math.random().toString(36).slice(2)}`;
  const result = transition(state, { id, type, ...args });
  if (result.error) {
    toast(result.error);
    return false;
  }
  state = result.state;
  if (type === 'equipGlider') showScene('glider', WORLD.glider, '바람을 타는 새로운 길');
  if (type === 'rotateChannel' && state.puzzles.water)
    showScene('sluice', { x: 6, y: 0, z: -44 }, '물길 너머, 새로운 발견');
  if (type === 'activatePlate' && state.puzzles.door)
    showScene('door', { x: 10, y: 0, z: -55 }, '함께 열어 낸 길');
  if (type === 'openChest' && args.target === 'chest5') showScene('home', WORLD.camp, '다음 한 끼를 향해');
  events(result.events);
  save();
  if (playing) updateHUD();
  sound();
  return true;
}
const ui = createUI(
  () => state,
  act,
  () => input.reset(),
);
function openPanel(name) {
  walkTarget = null;
  input.reset();
  ui.open(name);
}
function interact() {
  if (!nearest) return;
  const n = nearest;
  walkTarget = null;
  if (n.type === 'camp') openPanel('cook');
  else if (n.type === 'enter') {
    if (act('enter', { target: n.id })) {
      toast('접수원에게 다가가 말을 걸어보세요.');
      input.reset();
    }
  } else if (n.type === 'service') openPanel(state.interior);
  else act(n.type, n.args || { target: n.id });
}
function command(id, options = { long: true }) {
  if (!playing || ui.isOpen()) return;
  if (id === 'interact') return interact();
  if (id === 'walk') {
    if (!state.interior) walkTarget = scene.pick(options.x, options.y);
    return;
  }
  if (state.interior) return;
  const yaw = input.sample().yaw;
  if (!options.long && id === 'fel') {
    state.companions.fel.mode = 'protect';
    toast('페르가 가까이서 지켜줍니다. 길게 눌러 돌파 방향을 정하세요.');
    return;
  }
  if (id === 'sui' && distance(state.player.pos, WORLD.switch) < 9 && !state.puzzles.switch)
    return act('command', { companion: 'sui', mode: 'investigate' });
  act('command', {
    companion: id,
    mode: id === 'fel' ? 'burst' : 'aim',
    target: {
      x: state.player.pos.x - Math.sin(yaw) * 8,
      y: state.player.pos.y,
      z: state.player.pos.z - Math.cos(yaw) * 8,
    },
  });
}
input = createInput(document.body, command);
$('#interact').onclick = interact;
$('#menu').onclick = () => openPanel('journal');
$('#super').onclick = () => openPanel('super');
$('#bag').onclick = () => openPanel('bag');
$('#skip-scene').onclick = finishScene;
function updateHUD() {
  const p = state.player;
  $('#hp').style.width = p.hp + '%';
  $('#stamina').style.width = p.stamina + '%';
  $('#gold').textContent = state.gold + ' G';
  $('#fel-ready').textContent =
    state.companions.fel.skillCooldown > 0
      ? Math.ceil(state.companions.fel.skillCooldown) + '초'
      : '보호 / 길게 돌파';
  $('#sui-ready').textContent =
    state.companions.sui.skillCooldown > 0
      ? Math.ceil(state.companions.sui.skillCooldown) + '초'
      : '정밀 사격';
  if (state.interior) {
    $('#place b').textContent = WORLD.buildings.find((b) => b.id === state.interior).name;
    const ip = state.interiorPos || { x: 0, z: 3 };
    nearest =
      ip.z < 1
        ? { type: 'service', label: '접수원과 이야기하기' }
        : ip.z > 4
          ? { type: 'leave', label: '밖으로 나가기' }
          : null;
    $('#interact').hidden = !nearest;
    if (nearest) $('#interact').textContent = nearest.label;
    $('#objective').textContent = '접수원에게 다가가거나 뒤쪽 문으로 나갈 수 있어요.';
    return;
  }
  const place = [...WORLD.places].sort((a, b) => distance(p.pos, a.pos) - distance(p.pos, b.pos))[0];
  $('#place b').textContent = state.discovered.includes(place.id) ? place.name : '아직 가보지 않은 길';
  const active = Object.keys(state.effects).filter((k) => state.effects[k].until > state.time);
  $('#objective').textContent = tracked
    ? `${WORLD.places.find((x) => x.id === tracked).name} · ${Math.round(distance(p.pos, WORLD.places.find((x) => x.id === tracked).pos))} m`
    : active.length
      ? '♨ 음식의 힘과 함께 여행 중'
      : '길을 따라 마을로 · 숲에서 재료를 찾아보세요';
  const options = [
    { type: 'camp', pos: WORLD.camp, label: '♨ 요리와 휴식' },
    ...WORLD.buildings.map((b) => ({
      type: 'enter',
      id: b.id,
      pos: { x: b.pos.x, z: b.pos.z + 3 },
      label: b.name + ' 들어가기',
    })),
    ...WORLD.nodes
      .filter((n) => !state.gathered[n.id] || state.time - state.gathered[n.id] >= 120)
      .map((n) => ({ type: 'gather', id: n.id, pos: n.pos, label: ITEMS[n.item].name + ' 채집' })),
    ...WORLD.chests
      .filter((c) => !state.openedChests.includes(c.id))
      .map((c) => ({ type: 'openChest', id: c.id, pos: c.pos, label: '보물 상자 열기' })),
    ...WORLD.channels.map((c, i) => ({
      type: 'rotateChannel',
      args: { index: i },
      pos: c.pos,
      label: `수로 ${i + 1} 회전 · ${['북', '동', '남', '서'][state.puzzles.channels[i]]}`,
    })),
    ...(!state.puzzles.door ? [{ type: 'activatePlate', pos: WORLD.plate, label: '발판 누르기' }] : []),
    ...(!p.glider ? [{ type: 'equipGlider', pos: WORLD.glider, label: '활공천 살펴보기' }] : []),
  ];
  nearest = options
    .filter((n) => distance(p.pos, n.pos) < 3.5)
    .sort((a, b) => distance(p.pos, a.pos) - distance(p.pos, b.pos))[0];
  $('#interact').hidden = !nearest;
  if (nearest) $('#interact').textContent = nearest.label;
  const enemy = state.encounters.find((e) => e.hp > 0 && distance(e.pos, p.pos) < 10);
  $('#target').textContent = enemy
    ? `${enemy.boss ? '동굴 수호 마수' : '와일드 보어'} · ${Math.ceil(enemy.hp)} / ${enemy.maxHp}`
    : '';
  for (const location of WORLD.places)
    if (!state.discovered.includes(location.id) && distance(location.pos, p.pos) < 5) {
      act('discover', { target: location.id });
      $('#discovery').textContent = location.name;
      clearTimeout(discoveryTimer);
      discoveryTimer = setTimeout(() => ($('#discovery').textContent = ''), 3500);
    }
}
async function boot() {
  try {
    for (const [i, file] of ['atlas.png', 'food.png'].entries()) {
      $('#start').textContent = `여행 준비 · 이미지 ${i + 1}/2`;
      const img = new Image();
      img.src = '/assets/adventure/' + file;
      await img.decode();
    }
    scene = await createScene($('#world'));
    $('#start').disabled = false;
    $('#start').textContent = loaded.status === 'ready' ? '여행 이어가기 →' : '여행 시작하기 →';
    if (storageBlocked) {
      $('#start').textContent = '기존 저장 백업 후 새 여행 시작';
      toast('손상된 저장은 백업한 뒤 새 여행을 시작합니다.');
    }
    $('#start').onclick = () => {
      if (storageBlocked) {
        try {
          store.setItem('adventure.save.backup.' + Date.now(), loaded.raw);
          storageBlocked = false;
        } catch {
          toast('백업할 공간이 부족해요. 기존 저장은 보존했습니다.');
          return;
        }
      }
      playing = true;
      $('#opening').hidden = true;
      $('#hud').hidden = false;
      input.reset();
      sound();
    };
    window.addEventListener('resize', () => scene.resize());
    let last = performance.now(),
      acc = 0,
      hudTime = 0,
      saveTime = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const controls = input.sample();
      if (cinematic) {
        cinematic.remaining -= dt;
        if (cinematic.remaining <= 0) finishScene();
      }
      const paused = !playing || ui.isOpen() || document.hidden || cinematic;
      if (!paused) {
        if (Math.hypot(controls.moveX, controls.moveZ) > 0.1) walkTarget = null;
        if (walkTarget) {
          const d = distance(state.player.pos, walkTarget);
          if (d < 0.4) walkTarget = null;
          else {
            controls.moveX = (walkTarget.x - state.player.pos.x) / d;
            controls.moveZ = (walkTarget.z - state.player.pos.z) / d;
          }
        }
        acc += dt * (controls.aim?.length ? 0.25 : 1);
        let steps = 0;
        while (acc >= 1 / 60 && steps++ < 5) {
          const before = { ...state.player.pos };
          events(stepGame(state, controls, terrain));
          if (walkTarget && distance(before, state.player.pos) < 0.001) walkTarget = null;
          controls.jump = false;
          controls.dodge = false;
          input.consume();
          acc -= 1 / 60;
        }
        hudTime += dt;
        saveTime += dt;
        if (hudTime > 0.12) {
          updateHUD();
          hudTime = 0;
        }
        if (saveTime > 3) {
          save();
          saveTime = 0;
        }
      } else acc = 0;
      $('#crosshair').hidden = !controls.aim;
      scene.render(state, dt, {
        yaw: controls.yaw,
        title: !playing,
        aim: !!controls.aim,
        focus: cinematic?.pos,
      });
    }
    requestAnimationFrame(frame);
  } catch (e) {
    $('#start').disabled = false;
    $('#start').textContent = '불러오기 다시 시도';
    $('#start').onclick = () => location.reload();
    toast('화면을 준비하지 못했어요. WebGL 설정과 연결을 확인해 주세요.');
    console.error(e);
  }
}
window.addEventListener('pagehide', () => {
  if (playing) save();
});
boot();
