import { WORLD, distance } from './content.mjs';
export function createTerrain() {
  let progress = { door: false, water: false };
  const heightAt = (x, z) => {
    const ridge = Math.max(0, 1 - Math.abs(x - 35) / 13) * Math.max(0, 1 - Math.abs(z + 35) / 19) * 12;
    return ridge > 0 ? ridge : Math.sin(x * 0.13) * Math.sin(z * 0.11) * 0.28;
  };
  const blocked = (p, r) =>
    WORLD.buildings.some(
      (b) => p.y < 5 && Math.abs(p.x - b.pos.x) < 2.7 + r && p.z < b.pos.z + 1 && p.z > b.pos.z - 4.5,
    ) ||
    (p.y < 5.8 &&
      p.z < -47 &&
      p.z > -68 &&
      (Math.abs(p.x + 2) < 1.5 + r || Math.abs(p.x - 22) < 1.5 + r) &&
      !(p.x > 20 && p.z > -53 && p.z < -49)) ||
    (p.y < 6 &&
      Math.abs(p.z + 69) < 1 + r &&
      p.x > -4 &&
      p.x < 24 &&
      !(progress.boss && p.x > 7 + r && p.x < 13 - r)) ||
    (!progress.door && p.y < 3.5 && Math.abs(p.z + 55) < 0.5 + r && p.x > -1 && p.x < 23) ||
    (!progress.water && p.y < 2 && Math.abs(p.z + 44) < 1 + r && p.x > -1 && p.x < 13);
  const sweep = (a, b, r = 0.35) => {
    let p = { ...a };
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2));
    for (let i = 1; i <= steps; i++) {
      const next = { x: a.x + ((b.x - a.x) * i) / steps, y: b.y, z: a.z + ((b.z - a.z) * i) / steps };
      if (blocked(next, r)) {
        const xOnly = { ...p, x: next.x },
          zOnly = { ...p, z: next.z };
        p = !blocked(xOnly, r) ? xOnly : !blocked(zOnly, r) ? zOnly : p;
        break;
      } else p = next;
    }
    return p;
  };
  return {
    heightAt,
    sweep,
    setProgress: (value) => {
      progress = value;
    },
    climbSurface: (p) => p.x > 22 && p.x < 48 && p.z < -22 && p.z > -47,
    safePoint: (p) => ({ ...p, y: heightAt(p.x, p.z) }),
    lineClear: (a, b) => {
      for (let i = 1; i < 20; i++) {
        const p = {
          x: a.x + ((b.x - a.x) * i) / 20,
          y: a.y + ((b.y - a.y) * i) / 20,
          z: a.z + ((b.z - a.z) * i) / 20,
        };
        if (blocked(p, 0) || p.y + 0.8 < heightAt(p.x, p.z)) return false;
      }
      return true;
    },
  };
}
