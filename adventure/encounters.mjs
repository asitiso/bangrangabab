import { distance } from './content.mjs';
export function attackHits(e, p) {
  const d = distance(e.pos, p),
    radius = e.boss ? 5 : 2.4;
  if (d > radius) return false;
  if (!e.boss || e.pattern % 2 === 0) return true;
  const dot =
    ((p.x - e.pos.x) * Math.sin(e.attackYaw) + (p.z - e.pos.z) * Math.cos(e.attackYaw)) / Math.max(0.001, d);
  return dot > 0.35;
}
export function stepEncounters(s, terrain, dt) {
  const events = [];
  for (const e of s.encounters) {
    if (e.hp <= 0 || (e.boss && !s.puzzles.door)) continue;
    e.timer = Math.max(0, e.timer - dt);
    const d = distance(e.pos, s.player.pos);
    if (e.phase === 'telegraph' && e.timer === 0) {
      e.phase = 'recover';
      e.timer = e.boss ? 1.7 : 1.3;
      events.push({ type: e.pattern % 2 === 0 ? 'shock' : 'hit', position: { ...e.pos } });
      if (attackHits(e, s.player.pos) && !(s.player.dodgeTime > 0.2 && s.player.dodgeTime < 0.43)) {
        s.player.hp -= e.boss ? 22 : 12;
        events.push({ type: 'hurt', position: { ...s.player.pos } });
      }
    } else if (e.phase === 'recover') {
      if (e.timer === 0) e.phase = 'idle';
    } else if (e.phase !== 'telegraph' && d < 12) {
      if (d < (e.boss ? 4.5 : 2)) {
        e.phase = 'telegraph';
        e.timer = e.boss ? 1.2 : 0.85;
        e.pattern = (e.pattern || 0) + 1;
        e.attackYaw = Math.atan2(s.player.pos.x - e.pos.x, s.player.pos.z - e.pos.z);
      } else {
        e.phase = 'chase';
        e.pos = terrain.sweep(
          e.pos,
          {
            x: e.pos.x + ((s.player.pos.x - e.pos.x) / d) * dt * (e.boss ? 1.8 : 2.2),
            y: e.pos.y,
            z: e.pos.z + ((s.player.pos.z - e.pos.z) / d) * dt * (e.boss ? 1.8 : 2.2),
          },
          0.5,
        );
        e.pos.y = terrain.heightAt(e.pos.x, e.pos.z);
      }
    }
  }
  return { state: s, events };
}
