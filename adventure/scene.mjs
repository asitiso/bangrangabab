import { createInterior } from './interiors.mjs';
import * as T from '../vendor/three.module.js';
import { WORLD, distance } from './content.mjs';
import { createTerrain } from './terrain.mjs';
import { human, wolf, slime, boar, part, mat } from './actors.mjs';
export async function createScene(canvas, options = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const indoor = createInterior();
  const scene = new T.Scene();
  scene.background = new T.Color(0xb4d4d5);
  scene.fog = new T.FogExp2(0xb4d4d5, 0.008);
  const camera = new T.PerspectiveCamera(58, 1, 0.1, 220);
  const terrain = createTerrain();
  scene.add(new T.HemisphereLight(0xd9f5ff, 0x5e7145, 2.3));
  const sun = new T.DirectionalLight(0xffdc9b, 3.2);
  sun.position.set(-25, 55, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 65, bottom: -65, near: 1, far: 150 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const ground = new T.PlaneGeometry(150, 150, 120, 120);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position,
    colors = [];
  const color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setY(i, terrain.heightAt(x, z));
    const path = Math.abs(x + z * 0.3) < 2.4 || (Math.abs(z + 18) < 2.5 && x < 0);
    const cave = z < -46 && Math.abs(x - 10) < 14;
    color.setHex(cave ? 0x789087 : path ? 0xbcab7b : 0x86a55b);
    color.multiplyScalar(0.93 + 0.07 * Math.sin(x * 1.6 + z * 0.9));
    colors.push(color.r, color.g, color.b);
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const floor = new T.Mesh(ground, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  floor.receiveShadow = true;
  scene.add(floor);
  const box = new T.BoxGeometry(1, 1, 1),
    sphere = new T.IcosahedronGeometry(1, 1),
    cylinder = new T.CylinderGeometry(1, 1, 1, 7);
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const trees = [];
  function tree(x, z, scale = 1) {
    const g = new T.Group();
    g.position.set(x, terrain.heightAt(x, z), z);
    g.scale.setScalar(scale);
    part(g, cylinder, 0x6f6343, 0, 1.8, 0, 0.24, 3.6, 0.24);
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4;
      part(
        g,
        sphere,
        [0x648b45, 0x7b9c50, 0x527941, 0x8da55c][i],
        Math.sin(a) * 1.1,
        3.7 + i * 0.45,
        Math.cos(a) * 1.1,
        1.9,
        1.6,
        1.8,
      );
    }
    trees.push(g);
  }
  for (let i = 0; i < 85; i++) {
    const x = rand() * 110 - 55,
      z = rand() * 95 - 65;
    if (
      WORLD.places.some((p) => distance(p.pos, { x, z }) < 8) ||
      WORLD.buildings.some((b) => distance(b.pos, { x, z }) < 7) ||
      Math.abs(x + z * 0.3) < 4 ||
      (Math.abs(z + 18) < 4 && x < 0) ||
      (z < -42 && Math.abs(x - 10) < 18)
    )
      continue;
    tree(x, z, 0.7 + rand() * 0.8);
  }
  const batches = new Map();
  for (const tree of trees) {
    tree.updateMatrixWorld(true);
    tree.traverse((m) => {
      if (!m.isMesh) return;
      const key = m.geometry.uuid + m.material.uuid;
      if (!batches.has(key)) batches.set(key, { geometry: m.geometry, material: m.material, matrices: [] });
      batches.get(key).matrices.push(m.matrixWorld.clone());
    });
  }
  for (const b of batches.values()) {
    const mesh = new T.InstancedMesh(b.geometry, b.material, b.matrices.length);
    b.matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const grassGeo = new T.ConeGeometry(0.12, 0.6, 3),
    grass = new T.InstancedMesh(grassGeo, mat(0x7c9b4d), 750);
  const dummy = new T.Object3D();
  for (let i = 0; i < 750; i++) {
    const x = rand() * 105 - 52,
      z = rand() * 90 - 58;
    dummy.position.set(x, terrain.heightAt(x, z) + 0.2, z);
    dummy.scale.setScalar(0.5 + rand());
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  scene.add(grass);
  const flowers = new T.InstancedMesh(new T.IcosahedronGeometry(0.07, 0), mat(0xf3dcad), 350);
  for (let i = 0; i < 350; i++) {
    const x = rand() * 65 - 32,
      z = rand() * 50 - 27;
    dummy.position.set(x, terrain.heightAt(x, z) + 0.25, z);
    dummy.scale.set(0.8, 0.45, 0.8);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
  }
  scene.add(flowers);
  for (let i = 0; i < 35; i++) {
    const x = rand() * 100 - 50,
      z = rand() * 95 - 58;
    if (Math.abs(x + z * 0.3) < 4) continue;
    part(scene, sphere, 0x999b82, x, terrain.heightAt(x, z), z, 0.6 + rand(), 0.5 + rand(), 0.6 + rand());
  }
  const river = new T.Mesh(
    new T.PlaneGeometry(10, 110, 1, 1),
    new T.MeshPhysicalMaterial({
      color: 0x4b9ea5,
      roughness: 0.2,
      metalness: 0.35,
      transparent: true,
      opacity: 0.77,
    }),
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(-42, 0.08, -12);
  scene.add(river);
  for (let i = 0; i < 15; i++)
    part(scene, box, 0xc7e7d4, -43 + rand() * 5, 0.1, -60 + i * 7, 2 + rand() * 3, 0.012, 0.12);
  const labels = [];
  function label(text, x, y, z, color = '#fff0c8') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(24,48,39,.78)';
    ctx.roundRect(0, 0, 512, 96, 35);
    ctx.fill();
    ctx.font = 'bold 35px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(text, 256, 62);
    const tex = new T.CanvasTexture(c),
      m = new T.SpriteMaterial({ map: tex, depthTest: true });
    const s = new T.Sprite(m);
    s.position.set(x, y, z);
    s.scale.set(4.7, 0.88, 1);
    scene.add(s);
    labels.push(s);
    return s;
  }
  for (const b of WORLD.buildings) {
    const g = new T.Group();
    g.position.set(b.pos.x, terrain.heightAt(b.pos.x, b.pos.z), b.pos.z);
    part(g, box, 0xe6d5ad, 0, 2, -1.4, 5.4, 4, 4.5);
    for (const x of [-2.5, 0, 2.5]) part(g, box, 0x776044, x, 2, 0.88, 0.17, 4.2, 0.15);
    part(g, box, 0x66523c, 0, 3.8, 0.92, 5.6, 0.2, 0.15);
    const roof = part(g, new T.ConeGeometry(4.1, 2.5, 4), b.color, 0, 5, -1.4, 1, 1, 0.88);
    roof.rotation.y = Math.PI / 4;
    part(g, box, 0x4b5342, 0, 1.15, 0.97, 1.45, 2.3, 0.12);
    part(g, box, 0xcbad64, 0, 1.9, 1.03, 1.7, 0.15, 0.12);
    for (const x of [-1.8, 1.8]) {
      part(g, box, 0x6eafb0, x, 2.3, 0.99, 0.7, 0.9, 0.1);
      part(g, box, 0xe4c98b, x, 2.3, 1.06, 0.06, 0.9, 0.08);
    }
    part(g, box, 0x857c67, 1.5, 5.4, -2, 0.7, 2, 0.8);
    scene.add(g);
    label(b.name, b.pos.x, 6.8, b.pos.z);
    const npc = human(true);
    npc.position.set(b.pos.x - 2, terrain.heightAt(b.pos.x, b.pos.z + 3), b.pos.z + 3);
    npc.rotation.y = 0.4;
    scene.add(npc);
  }
  const camp = new T.Group();
  camp.position.set(-3, terrain.heightAt(-3, 5), 5);
  part(camp, new T.ConeGeometry(2.4, 2.5, 3), 0xcaa578, -3, 1.1, 1, 1, 1, 1.2).rotation.y = 0.5;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    part(camp, sphere, 0x777560, Math.cos(a) * 0.8, 0.15, Math.sin(a) * 0.8, 0.3, 0.2, 0.3);
  }
  const flame = part(
    camp,
    new T.ConeGeometry(0.45, 1.2, 7),
    new T.MeshBasicMaterial({ color: 0xffab45 }),
    0,
    0.65,
    0,
  );
  part(camp, new T.SphereGeometry(0.65, 16, 8), 0x353a37, 0, 1.3, 0, 1, 0.55, 1);
  for (const x of [-0.8, 0.8]) part(camp, cylinder, 0x594b39, x, 0.9, 0, 0.06, 1.8, 0.06);
  part(camp, box, 0x554939, 0, 1.9, 0, 1.9, 0.08, 0.08);
  scene.add(camp);
  const nodes = new Map();
  for (const n of WORLD.nodes) {
    const g = new T.Group();
    g.position.set(n.pos.x, terrain.heightAt(n.pos.x, n.pos.z), n.pos.z);
    for (let j = 0; j < 4; j++) {
      part(g, cylinder, 0xe6d7a5, (j % 2) * 0.3, 0.2, Math.floor(j / 2) * 0.3, 0.07, 0.4, 0.07);
      part(
        g,
        new T.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        n.item === 'rare' ? 0xe5e6bc : n.item === 'herb' ? 0x599866 : 0xb8773f,
        (j % 2) * 0.3,
        0.4,
        Math.floor(j / 2) * 0.3,
      );
    }
    scene.add(g);
    nodes.set(n.id, g);
  }
  const chests = new Map();
  for (const c of WORLD.chests) {
    const g = new T.Group();
    g.position.set(c.pos.x, terrain.heightAt(c.pos.x, c.pos.z), c.pos.z);
    part(g, box, 0x855b36, 0, 0.35, 0, 0.9, 0.6, 0.6);
    part(
      g,
      new T.CylinderGeometry(0.46, 0.46, 0.95, 10, 1, false, 0, Math.PI),
      0xb38448,
      0,
      0.65,
      0,
      1,
      1,
      0.65,
    ).rotation.z = Math.PI / 2;
    for (const x of [-0.32, 0.32]) part(g, box, 0xe3c36e, x, 0.37, 0.31, 0.08, 0.64, 0.03);
    part(g, box, 0xf4da85, 0, 0.43, 0.33, 0.14, 0.18, 0.06);
    scene.add(g);
    chests.set(c.id, g);
  }
  const channelMeshes = [];
  for (const c of WORLD.channels) {
    const g = new T.Group();
    g.position.set(c.pos.x, 0.3, c.pos.z);
    part(g, cylinder, 0x929782, 0, 0, 0, 1, 0.4, 1);
    part(g, box, 0x4caab0, 0, 0.3, 0, 1.7, 0.12, 0.3);
    part(g, box, 0xc5a964, 0.6, 0.6, 0, 0.2, 0.7, 0.2);
    const arrow = part(g, new T.ConeGeometry(0.28, 0.6, 3), 0xf5d787, 0, 0.42, -0.9);
    arrow.rotation.x = -Math.PI / 2;
    scene.add(g);
    channelMeshes.push(g);
  }
  part(scene, box, 0xc9a869, 4, 0.14, -40, 2, 0.16, 0.5);
  for (const x of [3.1, 4.9])
    part(scene, new T.TorusGeometry(0.25, 0.07, 6, 18), 0xffdf89, x, 0.32, -40).rotation.x = Math.PI / 2;
  const stream = part(
    scene,
    box,
    new T.MeshBasicMaterial({ color: 0x8bdddc, transparent: true, opacity: 0.8 }),
    4,
    0.26,
    -40,
    2,
    0.04,
    0.17,
  );
  const streamDrops = [];
  for (let i = 0; i < 8; i++)
    streamDrops.push(part(scene, new T.SphereGeometry(0.07, 6, 4), 0xb6f0e9, 3 + i * 0.25, 0.45, -40));
  // A real stone passage with two walkable entrances, not an image backdrop.
  for (const x of [-2, 22])
    for (let i = 0; i < 7; i++) part(scene, sphere, 0x7b8982, x, 2.4, -47 - i * 3, 2.8, 3.5, 2.6);
  for (let i = 0; i < 8; i++) part(scene, sphere, 0x6b807b, -1 + i * 3.2, 5.9, -47, 2, 1.9, 2.1);
  const waterGate = part(
    scene,
    box,
    new T.MeshPhysicalMaterial({ color: 0x58aab5, transparent: true, opacity: 0.75, roughness: 0.2 }),
    6,
    0.5,
    -44,
    14,
    1.2,
    2,
  );
  part(scene, new T.TorusGeometry(0.6, 0.1, 8, 20), 0xe2c274, 18, 2.5, -59);
  const gliderPickup = part(scene, new T.ConeGeometry(1.2, 0.2, 3), 0xe3c483, 34, 13, -36);
  for (let x = -1; x < 24; x += 3)
    if (x < 7 || x > 13) part(scene, sphere, 0x758780, x, 2.5, -69, 2.2, 3.8, 2);
  const shortcut = part(scene, box, 0x738e82, 10, 2.5, -69, 6, 5, 1.5);
  const door = part(scene, box, 0x719c96, 10, 1.6, -55, 24, 3.2, 0.65);
  const plate = part(scene, cylinder, 0xd1b567, 8, 0.15, -52, 1, 0.18, 1);
  part(scene, box, 0x5fc6c1, 11, 0.65, -54, 0.6, 1.2, 0.6);
  label('물소리 동굴', 10, 9, -47);
  label('바람의 전망대', 34, 16, -36);
  const actors = { player: human(), fel: wolf(), sui: slime() };
  Object.values(actors).forEach((a) => scene.add(a));
  const enemies = new Map();
  for (const e of WORLD.enemies) {
    const g = boar(e.boss);
    scene.add(g);
    const ring = new T.Mesh(
      new T.RingGeometry(0.9, e.boss ? 4.5 : 2.4, 40),
      new T.MeshBasicMaterial({ color: 0xee784c, transparent: true, opacity: 0.45, side: T.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    enemies.set(e.id, { g, ring });
  }
  const boltMeshes = new Map();
  const fx = [];
  let cameraYaw = 0.1,
    quality = '',
    lastPos = { x: 0, z: 8 };
  function emit(event) {
    if (!event.position) return;
    const mesh = new T.Mesh(
      event.type === 'bolt'
        ? new T.SphereGeometry(0.17, 8, 8)
        : new T.TorusGeometry(event.type === 'burst' ? 3 : 1, 0.09, 5, 36),
      new T.MeshBasicMaterial({
        color: event.actor === 'sui' ? 0x93f5ff : 0xffd66f,
        transparent: true,
        opacity: 1,
      }),
    );
    mesh.position.set(event.position.x, event.position.y + 1, event.position.z);
    mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
    fx.push({ mesh, t: 0.5, event });
  }
  function render(state, dt, { yaw = 0, title = false, aim = false, focus = null } = {}) {
    cameraYaw = yaw;
    terrain.setProgress(state.puzzles);
    if (state.interior) {
      indoor.render(renderer, state, canvas.clientWidth / canvas.clientHeight);
      return;
    }
    if (quality !== state.settings.quality) {
      quality = state.settings.quality;
      renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'low' ? 1.1 : 1.5));
      renderer.shadowMap.enabled = quality !== 'low';
      grass.count = quality === 'low' ? 375 : 750;
    }
    const p = state.player;
    const moving = distance(p.pos, lastPos) > 0.002;
    lastPos = { ...p.pos };
    for (const [key, g] of Object.entries(actors)) {
      const data = key === 'player' ? p : state.companions[key];
      g.position.set(data.pos.x, data.pos.y, data.pos.z);
      g.rotation.y = data.yaw || 0;
      const t = state.time * 8;
      if (g.userData.limbs)
        g.userData.limbs.forEach(
          (l, i) => (l.rotation.x = moving ? Math.sin(t + (i % 2) * Math.PI) * 0.38 : 0),
        );
      if (g.userData.wing) g.userData.wing.visible = p.mode === 'glide';
      if (g.userData.legs) g.userData.legs.forEach((l, i) => (l.rotation.x = Math.sin(t + i * 2) * 0.15));
      if (g.userData.tail) g.userData.tail.rotation.y = Math.sin(t * 0.4) * 0.15;
      if (key === 'sui') g.scale.set(1 + Math.sin(t) * 0.07, 1 - Math.sin(t) * 0.09, 1 + Math.sin(t) * 0.07);
    }
    for (const sign of labels)
      sign.visible = distance(p.pos, sign.position) > 10 && distance(p.pos, sign.position) < 70;
    for (const e of state.encounters) {
      const item = enemies.get(e.id);
      if (!item) continue;
      item.g.visible = e.hp > 0;
      item.g.position.set(e.pos.x, terrain.heightAt(e.pos.x, e.pos.z), e.pos.z);
      item.g.rotation.y = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
      item.ring.visible = e.phase === 'telegraph' && e.hp > 0;
      item.ring.position.set(e.pos.x, e.pos.y + 0.06, e.pos.z);
      item.ring.material.color.setHex(e.boss && e.pattern % 2 === 1 ? 0xffbc66 : 0xee784c);
      item.ring.scale.set(e.boss && e.pattern % 2 === 1 ? 0.65 : 1, 1, 1);
    }
    for (const [id, mesh] of boltMeshes)
      if (!state.projectiles?.some((b) => b.id === id)) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
        boltMeshes.delete(id);
      }
    for (const b of state.projectiles || []) {
      if (!boltMeshes.has(b.id)) {
        const mesh = new T.Mesh(
          new T.SphereGeometry(0.18, 8, 8),
          new T.MeshBasicMaterial({ color: 0x97f4ff }),
        );
        scene.add(mesh);
        boltMeshes.set(b.id, mesh);
      }
      boltMeshes.get(b.id).position.set(b.pos.x, b.pos.y, b.pos.z);
    }
    nodes.forEach((g, id) => (g.visible = !state.gathered[id] || state.time - state.gathered[id] >= 120));
    chests.forEach((g, id) => (g.rotation.z = state.openedChests.includes(id) ? -0.2 : 0));
    channelMeshes.forEach((g, i) => (g.rotation.y = (state.puzzles.channels[i] * Math.PI) / 2));
    door.position.y = state.puzzles.door ? -3 : 1.6;
    waterGate.position.y = state.puzzles.water ? -1 : 0.5;
    stream.material.color.setHex(state.puzzles.water ? 0xb7f8e7 : 0x587e78);
    streamDrops.forEach((drop, i) => {
      drop.visible = state.puzzles.water;
      drop.position.x = 3 + ((state.time + i * 0.17) % 1) * 2;
    });
    shortcut.position.y = state.puzzles.boss ? -6 : 2.5;
    gliderPickup.visible = !p.glider;
    gliderPickup.rotation.y = state.time * 0.5;
    plate.material = mat(state.puzzles.door ? 0x63b7a9 : 0xd1b567);
    flame.scale.y = 1 + Math.sin(state.time * 11) * 0.12;
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      f.t -= dt;
      f.mesh.scale.multiplyScalar(1 + dt * 3);
      f.mesh.material.opacity = Math.max(0, f.t * 2);
      if (f.t <= 0) {
        scene.remove(f.mesh);
        f.mesh.geometry.dispose();
        f.mesh.material.dispose();
        fx.splice(i, 1);
      }
    }
    const viewpoint = focus || p.pos;
    const target = new T.Vector3(viewpoint.x, viewpoint.y + 1.4, viewpoint.z),
      radius = title ? 10 : aim ? 6.5 : 10;
    const desired = new T.Vector3(
      target.x + Math.sin(cameraYaw) * radius,
      target.y + (title ? 4.3 : 3.8),
      target.z + Math.cos(cameraYaw) * radius,
    );
    desired.y = Math.max(desired.y, terrain.heightAt(desired.x, desired.z) + 1.2);
    if (!terrain.lineClear(target, desired)) {
      for (let i = 1; i <= 12; i++) {
        const close = target.clone().lerp(desired, i / 12);
        if (!terrain.lineClear(target, close)) {
          desired.copy(target.clone().lerp(desired, Math.max(0.2, (i - 1) / 12)));
          break;
        }
      }
    }
    camera.position.lerp(desired, 1 - Math.exp(-dt * 6));
    camera.lookAt(target);
    renderer.render(scene, camera);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  camera.position.set(5, 7, 18);
  return {
    render,
    resize,
    emit,
    pick(x, y) {
      const ray = new T.Raycaster();
      const bounds = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          ((x - bounds.left) / bounds.width) * 2 - 1,
          (-(y - bounds.top) / bounds.height) * 2 + 1,
        ),
        camera,
      );
      const hit = ray.intersectObject(floor)[0];
      if (!hit || hit.distance > 55) return null;
      emit({ type: 'prepare', position: hit.point });
      return { x: hit.point.x, y: hit.point.y, z: hit.point.z };
    },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
      });
      renderer.dispose();
    },
  };
}
