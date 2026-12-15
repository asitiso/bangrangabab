export function createInput(element, onAction) {
  const keys = new Set(),
    once = {},
    holds = {},
    pointers = new Map();
  let joy = { x: 0, z: 0 },
    yaw = 0.1,
    aim = null;
  const stick = document.querySelector('#stick');
  const reset = () => {
    keys.clear();
    for (const k of Object.keys(holds)) delete holds[k];
    for (const k of Object.keys(once)) delete once[k];
    pointers.clear();
    joy = { x: 0, z: 0 };
    stick.style.transform = '';
    aim = null;
  };
  const keydown = (e) => {
    if (document.querySelector('dialog[open]')) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) {
      if (e.code === 'Space') once.jump = true;
      if (e.code === 'ShiftLeft') once.dodge = true;
      if (e.code === 'KeyE') onAction('interact');
      if (e.code === 'KeyQ') onAction('fel');
      if (e.code === 'KeyR') onAction('sui');
    }
    keys.add(e.code);
  };
  const keyup = (e) => keys.delete(e.code);
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  element.addEventListener('pointerdown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const button = e.target.closest('button');
    const joystick = e.target.closest('#joystick');
    if (button) {
      if (button.dataset.hold) {
        holds[button.dataset.hold] = true;
        pointers.set(e.pointerId, { type: 'hold', key: button.dataset.hold });
      } else if (button.dataset.action) {
        once[button.dataset.action] = true;
      } else if (button.dataset.companion) {
        const name = button.dataset.companion;
        pointers.set(e.pointerId, { type: 'companion', name, time: performance.now() });
      } else return;
    } else if (joystick) {
      pointers.set(e.pointerId, { type: 'joy', x: e.clientX, y: e.clientY });
    } else {
      pointers.set(e.pointerId, {
        type: 'camera',
        x: e.clientX,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
      });
    }
    e.target.setPointerCapture?.(e.pointerId);
  });
  element.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (p.type === 'joy') {
      const x = e.clientX - p.x,
        z = e.clientY - p.y,
        d = Math.max(40, Math.hypot(x, z));
      joy = { x: x / d, z: z / d };
      stick.style.transform = `translate(${joy.x * 35}px,${joy.z * 35}px)`;
    } else if (p.type === 'camera') {
      if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) > 8) p.moved = true;
      yaw -= (e.clientX - p.x) * 0.006;
      p.x = e.clientX;
    }
  });
  const release = (e) => {
    const p = pointers.get(e.pointerId);
    if (p?.type === 'joy') {
      joy = { x: 0, z: 0 };
      stick.style.transform = '';
    }
    if (p?.type === 'hold') holds[p.key] = false;
    if (p?.type === 'companion' && e.type !== 'pointercancel')
      onAction(p.name, { long: performance.now() - p.time > 250 });
    if (p?.type === 'camera' && !p.moved && e.type !== 'pointercancel')
      onAction('walk', { x: e.clientX, y: e.clientY });
    if (p?.type === 'companion') aim = null;
    pointers.delete(e.pointerId);
  };
  element.addEventListener('pointerup', release);
  element.addEventListener('pointercancel', release);
  return {
    sample() {
      aim =
        [...pointers.values()].find((p) => p.type === 'companion' && performance.now() - p.time > 250)
          ?.name || null;
      let x =
          joy.x +
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
          (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
        z =
          joy.z +
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      const result = {
        moveX: x * Math.cos(yaw) + z * Math.sin(yaw),
        moveZ: -x * Math.sin(yaw) + z * Math.cos(yaw),
        sprint: holds.sprint || keys.has('ControlLeft'),
        climb: holds.climb || keys.has('KeyC'),
        jump: !!once.jump,
        dodge: !!once.dodge,
        yaw,
        aim,
      };
      return result;
    },
    consume() {
      for (const k of Object.keys(once)) delete once[k];
    },
    reset,
    dispose() {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', reset);
    },
  };
}
