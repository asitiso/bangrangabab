export function stepMovement(player, input, terrain, elapsed) {
  const p = structuredClone(player),
    dt = Math.min(Math.max(Number.isFinite(elapsed) ? elapsed : 0, 0), 0.05);
  let mx = input.moveX || 0,
    mz = input.moveZ || 0;
  const len = Math.hypot(mx, mz);
  if (len > 1) {
    mx /= len;
    mz /= len;
  }
  const moving = len > 0.08;
  const ground = terrain.heightAt(p.pos.x, p.pos.z);
  p.dodgeTime = Math.max(0, (p.dodgeTime || 0) - dt);
  if (input.dodge && p.stamina >= 25 && p.dodgeTime === 0) {
    p.dodgeTime = 0.55;
    p.stamina -= 25;
  }
  if (input.jump && p.mode === 'ground') {
    p.velocity.y = 5;
    p.mode = 'jump';
  }
  if (input.glide && p.glider && p.mode !== 'ground' && p.stamina > 0)
    p.mode = p.mode === 'glide' ? 'fall' : 'glide';
  let speed = input.sprint && p.stamina > 0 ? 5 : 2.5;
  if (p.dodgeTime > 0) speed = 8;
  const proposed = { ...p.pos, x: p.pos.x + mx * speed * dt, z: p.pos.z + mz * speed * dt };
  const next = terrain.sweep(p.pos, proposed, 0.35),
    h = terrain.heightAt(next.x, next.z);
  const rise = h - ground;
  const horizontal = Math.hypot(next.x - p.pos.x, next.z - p.pos.z),
    steep = horizontal > 0 && rise / horizontal > 0.7;
  if (steep && p.mode === 'ground' && moving) {
    if (input.climb && terrain.climbSurface(p.pos) && p.stamina > 1) {
      p.mode = 'climb';
    } else {
      next.x = p.pos.x;
      next.z = p.pos.z;
    }
  }
  if (p.mode === 'climb') {
    p.stamina -= 18 * dt;
    if (!input.climb || p.stamina <= 0) p.mode = 'fall';
    else p.pos.y = h;
  }
  p.pos.x = next.x;
  p.pos.z = next.z;
  if (p.mode !== 'ground' && p.mode !== 'climb') {
    p.velocity.y -= 14 * dt;
    if (p.mode === 'glide' && p.stamina > 0) {
      p.velocity.y = Math.max(-1.8, p.velocity.y);
      p.stamina -= 10 * dt;
    }
    p.pos.y += p.velocity.y * dt;
    if (p.pos.y <= h) {
      if (p.velocity.y < -12) p.hp = Math.max(0, p.hp - 20);
      p.pos.y = h;
      p.velocity.y = 0;
      p.mode = 'ground';
    }
  } else if (p.mode === 'ground') {
    const actualHeight = terrain.heightAt(p.pos.x, p.pos.z);
    if (p.pos.y - actualHeight > 1) p.mode = 'fall';
    else p.pos.y = actualHeight;
  }
  if (p.mode === 'ground') {
    p.stamina += moving && input.sprint ? -12 * dt : 20 * dt;
  }
  p.stamina = Math.max(0, Math.min(100, p.stamina));
  if (p.stamina === 0 && p.mode === 'glide') p.mode = 'fall';
  if (moving) p.yaw = Math.atan2(mx, mz);
  if (Math.abs(p.pos.x) > 64 || p.pos.z > 42 || p.pos.z < -76 || p.pos.y < -10 || p.hp <= 0) {
    p.pos = { ...p.checkpoint };
    p.velocity = { x: 0, y: 0, z: 0 };
    p.hp = 100;
    p.stamina = 100;
    p.mode = 'ground';
  }
  return p;
}
