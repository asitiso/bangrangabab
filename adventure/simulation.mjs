import { stepMovement } from './movement.mjs';
import { stepCompanions } from './companions.mjs';
import { stepEncounters } from './encounters.mjs';
export function stepGame(state, controls, terrain, dt = 1 / 60) {
  state.time += dt;
  if (state.interior) {
    state.interiorPos ??= { x: 0, z: 3 };
    state.interiorPos.x = Math.max(-4.7, Math.min(4.7, state.interiorPos.x + controls.moveX * 2.5 * dt));
    state.interiorPos.z = Math.max(-0.5, Math.min(5.6, state.interiorPos.z + controls.moveZ * 2.5 * dt));
    if (Math.hypot(controls.moveX, controls.moveZ) > 0.1)
      state.player.yaw = Math.atan2(controls.moveX, controls.moveZ);
    return [];
  }
  terrain.setProgress(state.puzzles);
  const input = { ...controls };
  if (input.jump && state.player.mode !== 'ground') {
    input.jump = false;
    input.glide = true;
  }
  const stamina = state.player.stamina;
  state.player = stepMovement(state.player, input, terrain, dt);
  const spent = Math.max(0, stamina - state.player.stamina);
  if (state.effects.travel?.until > state.time) state.player.stamina += spent * state.effects.travel.strength;
  if (state.upgrades.includes('boots')) state.player.stamina += spent * 0.1;
  if (state.effects.recovery?.until > state.time && state.player.dodgeTime > 0)
    state.player.stamina = Math.min(100, state.player.stamina + 20 * state.effects.recovery.strength * dt);
  return [...stepCompanions(state, terrain, dt).events, ...stepEncounters(state, terrain, dt).events];
}
