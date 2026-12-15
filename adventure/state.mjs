import { WORLD, ITEMS, RECIPES, QUESTS } from './content.mjs';
export function createState() {
  return {
    version: 2,
    time: 0,
    projectiles: [],
    player: {
      pos: { ...WORLD.camp },
      velocity: { x: 0, y: 0, z: 0 },
      hp: 100,
      stamina: 100,
      mode: 'ground',
      checkpoint: { ...WORLD.camp },
      yaw: Math.PI,
      dodgeTime: 0,
      glider: false,
    },
    companions: Object.fromEntries(
      ['fel', 'sui'].map((id, i) => [
        id,
        { pos: { x: i ? 1.6 : -2, y: 0, z: 10 }, mode: 'protect', cooldown: 0, stuckTime: 0 },
      ]),
    ),
    encounters: WORLD.enemies.map((e) => ({
      ...structuredClone(e),
      maxHp: e.hp,
      phase: 'idle',
      timer: 0,
      rewarded: false,
    })),
    bag: Object.fromEntries(
      Object.keys(ITEMS).map((k) => [
        k,
        { meat: 6, mushroom: 2, herb: 1, sauce: 2, butter: 1, flour: 1, rice: 1, curry: 1, egg: 2, milk: 1 }[
          k
        ] || 0,
      ]),
    ),
    gold: 180,
    dishes: [],
    effects: {},
    discovered: ['camp'],
    openedChests: [],
    gathered: {},
    puzzles: { channels: [0, 0], water: false, switch: false, door: false },
    guilds: [],
    quests: {},
    knownRecipes: ['ginger', 'mushroom'],
    cooked: [],
    reactions: { fel: 0, sui: 0 },
    settings: { sound: false, quality: 'high' },
    appliedActions: [],
    nextId: 1,
    cooking: null,
    storySeen: [],
    upgrades: [],
    interior: null,
  };
}
const finite = (n) => typeof n === 'number' && Number.isFinite(n);
const pos = (p) => p && ['x', 'y', 'z'].every((k) => finite(p[k]) && Math.abs(p[k]) < 10000);
export function validateState(s) {
  try {
    const valid =
      s?.version === 2 &&
      finite(s.time) &&
      s.time >= 0 &&
      (s.interior === null || WORLD.buildings.some((b) => b.id === s.interior)) &&
      (!s.interiorPos || (finite(s.interiorPos.x) && finite(s.interiorPos.z))) &&
      Number.isSafeInteger(s.gold) &&
      s.gold >= 0 &&
      pos(s.player.pos) &&
      pos(s.player.checkpoint) &&
      pos(s.player.velocity) &&
      finite(s.player.hp) &&
      finite(s.player.stamina) &&
      ['ground', 'jump', 'fall', 'climb', 'glide', 'dodge'].includes(s.player.mode) &&
      Object.keys(ITEMS).every((k) => Number.isSafeInteger(s.bag[k]) && s.bag[k] >= 0) &&
      ['fel', 'sui'].every((k) => pos(s.companions[k].pos) && finite(s.companions[k].cooldown)) &&
      Array.isArray(s.encounters) &&
      s.encounters.every((e) => pos(e.pos) && finite(e.hp)) &&
      [
        'discovered',
        'openedChests',
        'guilds',
        'knownRecipes',
        'cooked',
        'appliedActions',
        'storySeen',
        'upgrades',
      ].every((k) => Array.isArray(s[k]) && s[k].every((x) => typeof x === 'string')) &&
      Array.isArray(s.dishes) &&
      s.dishes.every(
        (d) =>
          Number.isSafeInteger(d.id) &&
          d.id > 0 &&
          RECIPES.some((r) => r.id === d.recipe) &&
          [1, 2, 3].includes(d.quality),
      ) &&
      s.puzzles.channels.length === 2 &&
      s.puzzles.channels.every((n) => Number.isInteger(n) && n >= 0 && n < 4) &&
      s.effects &&
      Object.entries(s.effects).every(
        ([k, v]) =>
          ['travel', 'recovery', 'companion'].includes(k) &&
          finite(v.until) &&
          finite(v.strength) &&
          v.strength >= 0 &&
          v.strength < 1,
      ) &&
      s.quests &&
      Object.entries(s.quests).every(
        ([id, status]) => QUESTS.some((q) => q.id === id) && ['active', 'done'].includes(status),
      ) &&
      s.gathered &&
      Object.values(s.gathered).every(finite) &&
      s.reactions &&
      ['fel', 'sui'].every((id) => Number.isSafeInteger(s.reactions[id]) && s.reactions[id] >= 0) &&
      (s.cooking === null || RECIPES.some((r) => r.id === s.cooking?.recipe)) &&
      (s.projectiles === undefined ||
        (Array.isArray(s.projectiles) &&
          s.projectiles.every(
            (b) => pos(b.pos) && finite(b.vx) && finite(b.vz) && finite(b.life) && finite(b.damage),
          ))) &&
      ['low', 'high'].includes(s.settings.quality) &&
      Number.isSafeInteger(s.nextId);
    return { ok: !!valid, reason: valid ? null : '저장 데이터가 올바르지 않습니다.' };
  } catch {
    return { ok: false, reason: '저장 데이터가 손상되었습니다.' };
  }
}
