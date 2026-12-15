import * as T from '../vendor/three.module.js';
const materials = new Map();
export const mat = (color, roughness = 0.85) => {
  const key = color + ':' + roughness;
  if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, roughness }));
  return materials.get(key);
};
export function part(parent, geo, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new T.Mesh(geo, typeof color === 'object' ? color : mat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const sphere = new T.SphereGeometry(1, 12, 8),
  box = new T.BoxGeometry(1, 1, 1),
  cone = new T.ConeGeometry(1, 1, 6);
export function human(npc = false) {
  const g = new T.Group(),
    skin = 0xe9ba8e,
    shirt = npc ? 0x8baaa0 : 0xeee0b9,
    hair = 0x252b2c;
  part(g, sphere, 0x544138, 0, 0.9, 0, 0.29, 0.25, 0.19);
  const torso = new T.CylinderGeometry(0.46, 0.5, 1, 12);
  part(g, torso, shirt, 0, 1.22, 0, 0.65, 0.55, 0.4);
  part(g, torso, 0x795744, 0, 1.23, -0.06, 0.69, 0.55, 0.35);
  part(g, box, shirt, 0, 1.24, 0.15, 0.27, 0.52, 0.11);
  part(g, sphere, skin, 0, 1.77, 0, 0.29, 0.35, 0.26);
  part(g, sphere, hair, 0, 1.98, -0.04, 0.31, 0.22, 0.28);
  for (let i = 0; i < 7; i++) {
    const bang = part(g, cone, hair, -0.25 + i * 0.085, 1.92, 0.21, 0.1, 0.25, 0.08);
    bang.rotation.z = Math.PI + (i - 3) * 0.1;
  }
  for (const x of [-0.105, 0.105]) {
    part(g, sphere, 0xeee9da, x, 1.79, 0.241, 0.057, 0.065, 0.022);
    part(g, sphere, 0x382820, x, 1.79, 0.26, 0.027, 0.042, 0.015);
    part(g, box, hair, x, 1.875, 0.24, 0.11, 0.025, 0.018);
  }
  part(g, sphere, skin, 0, 1.7, 0.26, 0.035, 0.04, 0.045);
  part(g, box, 0x865642, 0, 1.63, 0.239, 0.085, 0.016, 0.016);
  const limbs = [];
  for (const side of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(side * 0.41, 1.4, 0);
    part(arm, sphere, shirt, 0, -0.2, 0, 0.13, 0.25, 0.15);
    part(arm, sphere, skin, 0, -0.48, 0.015, 0.115, 0.18, 0.12);
    g.add(arm);
    const leg = new T.Group();
    leg.position.set(side * 0.19, 0.75, 0);
    part(leg, sphere, 0x4c4942, 0, -0.23, 0, 0.14, 0.32, 0.16);
    part(leg, sphere, 0x45362b, 0, -0.62, 0.075, 0.15, 0.18, 0.25);
    g.add(leg);
    limbs.push(arm, leg);
  }
  part(g, box, 0x836645, 0, 1.24, -0.35, 0.6, 0.63, 0.24);
  part(g, box, 0xb8a17b, 0, 1.5, -0.37, 0.65, 0.13, 0.29);
  part(g, box, 0xbca175, 0.31, 1.25, -0.02, 0.05, 0.65, 0.45);
  part(g, box, 0xbca175, -0.31, 1.25, -0.02, 0.05, 0.65, 0.45);
  const wing = new T.Group();
  part(wing, new T.ConeGeometry(2.2, 0.2, 3), 0xc8aa6a, 0, 2.6, 0, 1, 1, 1);
  wing.visible = false;
  g.add(wing);
  g.userData = { limbs, wing };
  return g;
}
export function wolf() {
  const g = new T.Group(),
    fur = 0xe1e4d8,
    dark = 0x777e91;
  part(g, sphere, fur, 0, 1.35, -0.25, 0.65, 0.77, 1.22);
  part(g, sphere, 0xf2eddb, 0, 1.65, 0.56, 0.78, 0.95, 0.74);
  part(g, sphere, fur, 0, 2.23, 1.12, 0.48, 0.57, 0.52);
  part(g, sphere, 0xf4efde, 0, 2, 1.54, 0.34, 0.28, 0.48);
  part(g, sphere, 0x303645, 0, 2.05, 1.94, 0.17, 0.12, 0.1);
  for (const side of [-1, 1]) {
    const ear = part(g, cone, fur, side * 0.35, 2.85, 1, 0.25, 0.63, 0.25);
    ear.rotation.z = -side * 0.17;
    part(g, cone, 0x9695a1, side * 0.35, 2.86, 1.12, 0.13, 0.39, 0.08);
    part(g, sphere, 0xe5b642, side * 0.29, 2.3, 1.48, 0.11, 0.075, 0.04);
    part(g, sphere, 0x212f38, side * 0.29, 2.3, 1.515, 0.034, 0.07, 0.018);
    for (let i = 0; i < 4; i++) {
      const tuft = part(
        g,
        cone,
        fur,
        side * (0.55 + i * 0.035),
        1.8 - i * 0.2,
        0.8 - i * 0.09,
        0.24,
        0.55,
        0.27,
      );
      tuft.rotation.z = side * 2.2;
    }
  }
  part(g, cone, dark, 0, 2.6, 1.57, 0.16, 0.39, 0.025).rotation.z = Math.PI;
  for (const side of [-1, 1])
    part(g, cone, dark, side * 0.17, 2.5, 1.55, 0.1, 0.28, 0.025).rotation.z = side * 0.65;
  const legs = [];
  for (const z of [-0.95, 0.65])
    for (const x of [-0.46, 0.46]) {
      const leg = new T.Group();
      leg.position.set(x, 1.15, z);
      part(leg, sphere, fur, 0, -0.38, 0, 0.21, 0.62, 0.23);
      part(leg, sphere, fur, 0, -0.98, 0.12, 0.24, 0.18, 0.35);
      g.add(leg);
      legs.push(leg);
    }
  const tail = new T.Group();
  tail.position.set(0, 1.4, -1.2);
  part(tail, sphere, dark, 0, 0.15, -0.6, 0.33, 0.37, 0.88);
  part(tail, sphere, fur, 0, 0.13, -1.16, 0.24, 0.29, 0.37);
  tail.rotation.x = -0.2;
  g.add(tail);
  g.userData = { legs, tail };
  g.scale.setScalar(0.82);
  return g;
}
export function slime() {
  const g = new T.Group();
  const body = part(
    g,
    new T.SphereGeometry(1, 24, 16),
    new T.MeshPhysicalMaterial({
      color: 0x50c5e2,
      transparent: true,
      opacity: 0.83,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 1,
    }),
    0,
    0.42,
    0,
    0.6,
    0.48,
    0.56,
  );
  for (const x of [-0.15, 0.15]) part(g, sphere, 0x183742, x, 0.47, 0.52, 0.055, 0.07, 0.027);
  part(g, sphere, 0xe6ffff, -0.21, 0.65, 0.42, 0.095, 0.06, 0.02);
  g.userData = { body };
  return g;
}
export function boar(boss = false) {
  const g = new T.Group();
  part(g, sphere, boss ? 0x697d78 : 0x746052, 0, 0.65, 0, 0.55, 0.65, 0.9);
  part(g, sphere, 0x9a7c61, 0, 0.65, 0.82, 0.43, 0.39, 0.47);
  part(g, sphere, 0x5d4940, 0, 0.63, 1.17, 0.3, 0.19, 0.1);
  for (const x of [-0.29, 0.29]) {
    part(g, sphere, 0xe75b3b, x, 0.89, 0.99, 0.06, 0.07, 0.04);
    part(g, cone, 0xf0ddb3, x, 0.45, 1.12, 0.09, 0.45, 0.09).rotation.x = 0.4;
  }
  for (const x of [-0.37, 0.37])
    for (const z of [-0.5, 0.5]) part(g, box, 0x403d37, x, 0.18, z, 0.2, 0.4, 0.2);
  for (let i = 0; i < 6; i++)
    part(g, cone, boss ? 0x96cec0 : 0x4b4038, 0, 1.3, -0.6 + i * 0.23, 0.16, 0.27, 0.17);
  if (boss) g.scale.setScalar(2.2);
  return g;
}
