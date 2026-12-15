import { ITEMS as BASE, RECIPES as BASE_RECIPES } from '../data.mjs';
export const ITEMS = { ...BASE, rare: { name: '은빛 송이버섯', price: 30, icon: '✦' } };
export const RECIPES = BASE_RECIPES.map((r, i) => ({
  ...r,
  effect: ['companion', 'companion', 'recovery', 'travel', 'travel', 'recovery'][i],
  strength: [0.15, 0.2, 0.15, 0.2, 0.15, 0.2][i],
  art: i,
}));
export const point = (x, z, y = 0) => ({ x, y, z });
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const WORLD = {
  camp: point(0, 8),
  places: [
    { id: 'camp', name: '햇살 야영지', pos: point(0, 8), symbol: '♨' },
    { id: 'village', name: '강변 마을', pos: point(-23, -20), symbol: '⌂' },
    { id: 'forest', name: '향기로운 숲', pos: point(25, -7), symbol: '♧' },
    { id: 'ridge', name: '바람의 전망대', pos: point(34, -36, 12), symbol: '△' },
    { id: 'dungeon', name: '물소리 동굴', pos: point(6, -49), symbol: '◇' },
  ],
  buildings: [
    { id: 'guild', name: '모험가 길드', pos: point(-22, -23), color: 0x9b4c37 },
    { id: 'market', name: '식재료 상점', pos: point(-32, -16), color: 0xd7974d },
    { id: 'merchant', name: '상인 길드', pos: point(-13, -25), color: 0x497b70 },
    { id: 'inn', name: '강변 여관', pos: point(-31, -29), color: 0x586e8b },
    { id: 'gear', name: '여행 장비점', pos: point(-13, -13), color: 0x79633c },
  ],
  nodes: [
    ...[
      [12, 4],
      [20, -6],
      [29, -14],
      [-7, 1],
    ].map(([x, z], i) => ({ id: 'm' + i, pos: point(x, z), item: 'mushroom', count: 2 })),
    ...[
      [15, 0],
      [24, -20],
      [-9, -8],
    ].map(([x, z], i) => ({ id: 'h' + i, pos: point(x, z), item: 'herb', count: 2 })),
    { id: 'rare', pos: point(30, -15), item: 'rare', count: 3 },
  ],
  chests: [
    [4, 14],
    [-20, -9],
    [34, -36],
    [29, -30],
    [8, -43],
    [11, -63],
    [-8, -36],
    [19, -57],
  ].map(([x, z], i) => ({
    id: 'chest' + i,
    pos: point(x, z, i === 2 ? 12 : 0),
    gold: 25 + i * 5,
    gate: i === 4 ? 'water' : i === 5 ? 'boss' : null,
  })),
  channels: [{ pos: point(2, -40) }, { pos: point(6, -40) }],
  plate: point(8, -52),
  switch: point(11, -54),
  glider: point(34, -36, 12),
  enemies: [
    { id: 'boar1', pos: point(21, -5), hp: 70 },
    { id: 'boar2', pos: point(28, -12), hp: 70 },
    { id: 'boar3', pos: point(26, -18), hp: 70 },
    { id: 'guardian', pos: point(10, -60), hp: 720, boss: true },
  ],
};
export const QUESTS = [
  {
    id: 'mushrooms',
    name: '숲의 향을 식탁으로',
    desc: '숲 버섯 3개 납품',
    item: 'mushroom',
    count: 3,
    gold: 40,
    guild: 'merchant',
  },
  {
    id: 'rare',
    name: '은빛 버섯을 찾아서',
    desc: '은빛 송이버섯 1개 납품',
    item: 'rare',
    count: 1,
    gold: 60,
    guild: 'merchant',
  },
  {
    id: 'view',
    name: '능선 너머의 풍경',
    desc: '바람의 전망대 발견',
    place: 'ridge',
    gold: 50,
    guild: 'guild',
  },
  {
    id: 'cave',
    name: '물소리의 비밀',
    desc: '동굴 수호 마수와 보물 발견',
    boss: true,
    gold: 100,
    guild: 'guild',
  },
];
