import { distance, WORLD } from './content.mjs';
export function stepCompanions(state, terrain, dt) {
  const s = state,
    events = [];
  s.projectiles ??= [];
  const launch = (from, to, damage) => {
    const d = Math.max(0.01, distance(from, to));
    s.projectiles.push({
      id: s.nextId++,
      pos: { x: from.x, y: from.y + 0.7, z: from.z },
      vx: ((to.x - from.x) / d) * 17,
      vz: ((to.z - from.z) / d) * 17,
      life: 1.4,
      damage,
    });
  };
  for (const [id, c] of Object.entries(s.companions)) {
    c.skillCooldown = Math.max(
      0,
      (c.skillCooldown || 0) -
        dt / (s.effects.companion?.until > s.time ? 1 - s.effects.companion.strength : 1),
    );
    c.cooldown = Math.max(
      0,
      c.cooldown - dt / (s.effects.companion?.until > s.time ? 1 - s.effects.companion.strength : 1),
    );
    const enemies = s.encounters.filter((e) => e.hp > 0 && (!e.boss || s.puzzles.door));
    const enemy = enemies
      .filter((e) => distance(e.pos, s.player.pos) < (c.mode === 'protect' ? 8 : 11))
      .sort((a, b) => distance(a.pos, c.pos) - distance(b.pos, c.pos))[0];
    const follow = {
      x: s.player.pos.x + (id === 'fel' ? -1.6 : 1.4),
      z: s.player.pos.z + 1,
      y: s.player.pos.y,
    };
    let target = enemy ? enemy.pos : follow;
    if (c.pending) {
      c.pending = false;
      c.preparing = 0.3;
      events.push({ type: 'prepare', position: { ...c.pos }, actor: id });
    }
    if (c.preparing > 0) {
      c.preparing -= dt;
      if (c.preparing <= 0) {
        target = c.target;
        if (id === 'sui') launch(c.pos, target, 100);
        else {
          events.push({ type: 'burst', position: { ...target }, actor: id });
          for (const e of enemies)
            if (distance(e.pos, target) < 6 && terrain.lineClear(c.pos, e.pos)) {
              e.hp = Math.max(0, e.hp - 260);
              e.phase = 'recover';
              e.timer = 1.2;
            }
          if (distance(target, WORLD.nodes.at(-1).pos) < 6) s.puzzles.spoiled = true;
        }
        c.skillCooldown = id === 'fel' ? 6 : 3;
      }
    }
    const d = distance(c.pos, target);
    if (d > 1.5 && !(c.preparing > 0)) {
      const before = { ...c.pos },
        speed = enemy ? 7 : 4.5;
      const dest = {
        x: c.pos.x + ((target.x - c.pos.x) / d) * speed * dt,
        y: c.pos.y,
        z: c.pos.z + ((target.z - c.pos.z) / d) * speed * dt,
      };
      c.pos = terrain.sweep(c.pos, dest, 0.3);
      c.yaw = Math.atan2(target.x - c.pos.x, target.z - c.pos.z);
      c.stuckTime = distance(before, c.pos) < 0.01 ? c.stuckTime + dt : 0;
    } else c.stuckTime = 0;
    if (c.stuckTime > 6 || distance(c.pos, s.player.pos) > 22) {
      c.pos = terrain.safePoint(follow);
      c.stuckTime = 0;
    }
    c.pos.y = terrain.heightAt(c.pos.x, c.pos.z);
    if (
      enemy &&
      distance(enemy.pos, c.pos) < (id === 'fel' ? 3 : 7) &&
      c.cooldown <= 0 &&
      !(c.preparing > 0) &&
      terrain.lineClear(c.pos, enemy.pos)
    ) {
      if (id === 'fel') {
        enemy.hp = Math.max(0, enemy.hp - 60);
        events.push({ type: 'hit', position: { ...enemy.pos }, actor: id });
      } else launch(c.pos, enemy.pos, 28);
      c.cooldown = id === 'fel' ? 1 : 1.4;
    }
  }
  for (const bolt of s.projectiles) {
    const before = { ...bolt.pos };
    bolt.pos.x += bolt.vx * dt;
    bolt.pos.z += bolt.vz * dt;
    bolt.life -= dt;
    if (!terrain.lineClear(before, bolt.pos)) {
      bolt.life = 0;
      continue;
    }
    const enemy = s.encounters.find(
      (e) => e.hp > 0 && (!e.boss || s.puzzles.door) && distance(e.pos, bolt.pos) < (e.boss ? 1.8 : 0.8),
    );
    if (enemy) {
      enemy.hp = Math.max(0, enemy.hp - bolt.damage);
      bolt.life = 0;
      events.push({ type: 'hit', position: { ...enemy.pos }, actor: 'sui' });
    }
    if (distance(bolt.pos, { x: 18, z: -59 }) < 1.2 && s.puzzles.door) {
      s.puzzles.bonus = true;
      events.push({ type: 'message', text: '높은 표적이 빛나며 숨은 보물길이 열렸어요.' });
    }
  }
  s.projectiles = s.projectiles.filter((b) => b.life > 0);
  for (const e of s.encounters)
    if (e.hp <= 0 && !e.rewarded) {
      e.rewarded = true;
      s.bag.meat += e.boss ? 8 : 2;
      s.gold += e.boss ? 80 : 10;
      events.push({
        type: 'message',
        text: e.boss ? '수호 마수를 물리쳤어요! 안쪽 보물을 살펴보세요.' : '마수 고기 +2 · 10 G',
      });
      if (e.boss) s.puzzles.boss = true;
    }
  return { state: s, events };
}
