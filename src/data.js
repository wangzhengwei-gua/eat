/* 食物数据：每个时段对应一组食物，附带 emoji 配色 */
export const MEALS = {
  breakfast: {
    label: '早餐',
    foods: [
      { name: '豆浆油条', emoji: '🥟' },
      { name: '小笼包', emoji: '🥟' },
      { name: '煎饼果子', emoji: '🥞' },
      { name: '白米粥', emoji: '🍚' },
      { name: '三明治', emoji: '🥪' },
      { name: '牛奶麦片', emoji: '🥣' },
      { name: '肠粉', emoji: '🍜' },
      { name: '鸡蛋灌饼', emoji: '🥚' },
      { name: '馄饨', emoji: '🥟' },
      { name: '烧饼', emoji: '🥯' }
    ]
  },
  lunch: {
    label: '午餐',
    foods: [
      { name: '黄焖鸡米饭', emoji: '🍛' },
      { name: '兰州拉面', emoji: '🍜' },
      { name: '麻辣烫', emoji: '🍲' },
      { name: '盖浇饭', emoji: '🍱' },
      { name: '汉堡薯条', emoji: '🍔' },
      { name: '寿司拼盘', emoji: '🍣' },
      { name: '咖喱饭', emoji: '🍛' },
      { name: '披萨', emoji: '🍕' },
      { name: '炒河粉', emoji: '🍝' },
      { name: '酸菜鱼', emoji: '🐟' },
      { name: '口水鸡', emoji: '🍗' },
      { name: '卤肉饭', emoji: '🍚' }
    ]
  },
  dinner: {
    label: '晚餐',
    foods: [
      { name: '火锅', emoji: '🍲' },
      { name: '烧烤', emoji: '🍢' },
      { name: '烤鱼', emoji: '🐟' },
      { name: '牛排', emoji: '🥩' },
      { name: '饺子', emoji: '🥟' },
      { name: '家常小炒', emoji: '🍳' },
      { name: '寿喜烧', emoji: '🍱' },
      { name: '韩式炸鸡', emoji: '🍗' },
      { name: '小龙虾', emoji: '🦞' },
      { name: '日式拉面', emoji: '🍜' },
      { name: '串串香', emoji: '🍢' },
      { name: '螺蛳粉', emoji: '🍜' }
    ]
  }
}

/* 卡片配色（循环使用），用于 CanvasTexture 绘制 */
export const CARD_PALETTES = [
  { from: '#ff5f9e', to: '#a24bff', glow: '#ff5f9e' },
  { from: '#00d4ff', to: '#0066ff', glow: '#00d4ff' },
  { from: '#ffb800', to: '#ff6a00', glow: '#ffb800' },
  { from: '#00ff9d', to: '#00b377', glow: '#00ff9d' },
  { from: '#c77dff', to: '#7b2ff7', glow: '#c77dff' },
  { from: '#ff6b6b', to: '#c92a2a', glow: '#ff6b6b' }
]
