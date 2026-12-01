// Sunpatch Garden — configuration constants.

export const CROPS = [
  {
    id: 'sunmelon',
    name: 'Sunmelon',
    seedPrice: 6,
    sellPrice: 24,
    growthDays: 3,
    colors: {
      seed: '#8a5a2b',
      sprout: '#6fbf4a',
      leafy: '#4f9e3a',
      flower: '#ffd94a',
      ripe: '#ff7a3c',
      ripeAccent: '#ffe066',
      leaf: '#3f8a30'
    }
  },
  {
    id: 'moonberry',
    name: 'Moonberry',
    seedPrice: 4,
    sellPrice: 15,
    growthDays: 2,
    colors: {
      seed: '#5a4a7a',
      sprout: '#7fc0a0',
      leafy: '#4a8f7a',
      flower: '#c9b6ff',
      ripe: '#8a5cff',
      ripeAccent: '#d9ccff',
      leaf: '#3d7a66'
    }
  },
  {
    id: 'starcarrot',
    name: 'Starcarrot',
    seedPrice: 3,
    sellPrice: 11,
    growthDays: 2,
    colors: {
      seed: '#8a6a2b',
      sprout: '#a0d060',
      leafy: '#7ab040',
      flower: '#ffe9a0',
      ripe: '#ff9a3c',
      ripeAccent: '#fff0b0',
      leaf: '#5f9a30'
    }
  }
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map(c => [c.id, c]));

export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: 'blossom', days: 8, sky: ['#bfe6f5', '#e8f6d8'], tint: '#f7c8d8' },
  { id: 'summer', name: 'Summer', icon: 'sun', days: 8, sky: ['#8fd3f0', '#fdf3c0'], tint: '#ffe08a' },
  { id: 'autumn', name: 'Autumn', icon: 'leaf', days: 8, sky: ['#f3c98a', '#f7e2b8'], tint: '#e8a05a' },
  { id: 'winter', name: 'Winter', icon: 'snowflake', days: 8, sky: ['#c8d8e8', '#eef2f7'], tint: '#bcd0e0' }
];

export const STARTING_COINS = 40;
export const STARTING_SEEDS = { sunmelon: 2, moonberry: 3, starcarrot: 4 };

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

export const DAY_SECONDS = 20;
export const WITHER_AFTER_DAYS = 3;

export const TOOLS = ['can', 'harvest', 'sell', 'seed'];

export const MESSAGES = {
  welcome: 'Welcome to Sunpatch Garden. Pick a seed packet, then click a bed to plant.',
  plant: 'Planted! Water it so it can grow.',
  water: 'Watered. It will grow when the day turns.',
  harvest: 'Harvested into your basket.',
  sell: 'Sold your produce for coins.',
  noSeeds: 'No seeds of that kind left. Buy more below.',
  noWater: 'That bed is already watered.',
  needWater: 'It is dry — water it first.',
  ripe: 'Ripe and ready! Click to harvest.',
  withered: 'It withered. Click to clear the bed.',
  empty: 'Empty bed. Select a seed to plant.',
  nextDay: 'A new day dawns.',
  bought: 'Seeds bought.',
  noCoins: 'Not enough coins.',
  seasonEnd: 'The season turns.'
};
