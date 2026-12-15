import * as T from '../vendor/three.module.js';
import { part, human, mat } from './actors.mjs';
export function createInterior() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x38443c);
  scene.fog = new T.Fog(0x38443c, 15, 28);
  scene.add(new T.HemisphereLight(0xffe8be, 0x604c35, 2));
  const light = new T.PointLight(0xffc979, 55, 18);
  light.position.set(0, 4, 0);
  scene.add(light);
  const box = new T.BoxGeometry(1, 1, 1);
  part(scene, box, 0x967957, 0, -0.12, 0, 12, 0.2, 13);
  part(scene, box, 0xb5a180, 0, 2.6, -6, 12, 5.5, 0.35);
  for (const x of [-6, 6]) part(scene, box, 0x927b58, x, 2, 0, 0.35, 4, 13);
  for (let i = -5; i <= 5; i++) part(scene, box, 0x775c43, i, 0, 0, 0.025, 0.02, 13);
  for (const x of [-4, 0, 4]) part(scene, box, 0x564831, x, 2.6, -5.75, 0.22, 5.2, 0.22);
  part(scene, box, 0x6f5639, 0, 0.55, -2.3, 6, 1.1, 1.2);
  part(scene, box, 0xb49b6a, 0, 1.15, -2.3, 6.3, 0.15, 1.4);
  const tapestry = part(scene, box, 0x779479, 0, 3.6, -5.72, 2.8, 2.3, 0.06);
  part(scene, new T.TorusGeometry(0.6, 0.08, 6, 24), 0xe1c078, 0, 3.6, -5.64);
  for (const x of [-4, 4]) {
    part(scene, box, 0x75afbb, x, 3.6, -5.7, 1.25, 1.65, 0.06);
    part(scene, box, 0xd4bd82, x, 3.6, -5.64, 0.05, 1.7, 0.06);
  }
  const clerk = human(true);
  clerk.position.set(0, 0, -3.7);
  scene.add(clerk);
  for (const x of [-4, 4]) {
    part(scene, box, 0x644f37, x, 1.3, -4.5, 1.9, 2.7, 1);
    for (let i = 0; i < 3; i++) {
      part(scene, box, 0xb59c67, x, 0.3 + i * 0.85, -4.2, 1.9, 0.08, 1);
      for (let j = 0; j < 4; j++)
        part(
          scene,
          new T.CylinderGeometry(0.13, 0.17, 0.35, 8),
          [0xaeb07c, 0xcba175, 0x6d9592][i],
          x - 0.6 + j * 0.4,
          0.5 + i * 0.85,
          -4.2,
        );
    }
  }
  const player = human();
  scene.add(player);
  const door = part(scene, box, 0xddca8f, 0, 0.04, 5.3, 2, 0.04, 1);
  const camera = new T.PerspectiveCamera(58, 1, 0.1, 60);
  return {
    scene,
    camera,
    render(renderer, state, aspect) {
      const p = state.interiorPos || { x: 0, z: 3 };
      player.position.set(p.x, 0, p.z);
      player.rotation.y = state.player.yaw;
      tapestry.material = mat(
        { guild: 0x9c6751, merchant: 0x638b79, market: 0x9ca562, gear: 0x788799, inn: 0x936d89 }[
          state.interior
        ] || 0x638b79,
      );
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      camera.position.set(p.x * 0.4, 6, p.z + 8);
      camera.lookAt(p.x, 1, p.z - 2);
      renderer.render(scene, camera);
    },
  };
}
