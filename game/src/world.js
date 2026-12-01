// Pure game logic for Sunpatch Garden.
import {
  CROPS, CROP_BY_ID, SEASONS, STARTING_COINS, STARTING_SEEDS,
  BED_COUNT, WITHER_AFTER_DAYS, MESSAGES
} from './config.js';
import { makeRng } from './random.js';

export const STAGE = { EMPTY: 0, SEED: 1, SPROUT: 2, LEAFY: 3, RIPE: 4, WITHERED: 5 };

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) {
    beds.push({ crop: null, growth: 0, water: 0, ripeDays: 0, withered: false, sway: rng.range(0, Math.PI * 2) });
  }
  return {
    rng,
    beds,
    coins: STARTING_COINS,
    seeds: { ...STARTING_SEEDS },
    produce: { sunmelon: 0, moonberry: 0, starcarrot: 0 },
    day: 1,
    seasonIndex: 0,
    seasonDay: 1,
    year: 1,
    selectedTool: 'seed',
    selectedSeed: 'sunmelon',
    message: MESSAGES.welcome,
    seasonSummary: null,
    stats: { harvested: 0, earned: 0, planted: 0 }
  };
}

export function season(world) {
  return SEASONS[world.seasonIndex];
}

export function seasonProgress(world) {
  return (world.seasonDay - 1) / season(world).days;
}

export function gardenValue(world) {
  let v = 0;
  for (const b of world.beds) {
    if (!b.crop || b.withered) continue;
    const c = CROP_BY_ID[b.crop];
    if (!c) continue;
    v += Math.round(c.sellPrice * (b.growth / c.growthDays) * 0.6);
  }
  return v;
}

export function score(world) {
  return world.coins + gardenValue(world);
}

export function setMessage(world, msg) {
  world.message = msg;
}

export function selectTool(world, tool) {
  world.selectedTool = tool;
}

export function selectSeed(world, cropId) {
  world.selectedSeed = cropId;
  world.selectedTool = 'seed';
}

export function plant(world, index) {
  const bed = world.beds[index];
  if (!bed) return false;
  if (bed.withered) { clearBed(world, index); return false; }
  if (bed.crop) { setMessage(world, MESSAGES.empty); return false; }
  const cropId = world.selectedSeed;
  if (!world.seeds[cropId] || world.seeds[cropId] <= 0) {
    setMessage(world, MESSAGES.noSeeds);
    return false;
  }
  world.seeds[cropId]--;
  bed.crop = cropId;
  bed.growth = 0;
  bed.water = 0;
  bed.ripeDays = 0;
  bed.withered = false;
  world.stats.planted++;
  setMessage(world, MESSAGES.plant);
  return true;
}

export function water(world, index) {
  const bed = world.beds[index];
  if (!bed) return false;
  if (!bed.crop || bed.withered) { setMessage(world, MESSAGES.empty); return false; }
  if (bed.water > 0) { setMessage(world, MESSAGES.noWater); return false; }
  bed.water = 1;
  setMessage(world, MESSAGES.water);
  return true;
}

export function harvest(world, index) {
  const bed = world.beds[index];
  if (!bed || !bed.crop) { setMessage(world, MESSAGES.empty); return false; }
  if (bed.withered) { clearBed(world, index); setMessage(world, MESSAGES.withered); return false; }
  const c = CROP_BY_ID[bed.crop];
  if (bed.growth < c.growthDays) { setMessage(world, MESSAGES.needWater); return false; }
  world.produce[bed.crop] = (world.produce[bed.crop] || 0) + 1;
  world.stats.harvested++;
  bed.crop = null;
  bed.growth = 0;
  bed.water = 0;
  bed.ripeDays = 0;
  bed.withered = false;
  setMessage(world, MESSAGES.harvest);
  return true;
}

export function clearBed(world, index) {
  const bed = world.beds[index];
  if (!bed) return;
  bed.crop = null;
  bed.growth = 0;
  bed.water = 0;
  bed.ripeDays = 0;
  bed.withered = false;
}

export function sellAll(world) {
  let total = 0;
  for (const c of CROPS) {
    const n = world.produce[c.id] || 0;
    if (n > 0) {
      total += n * c.sellPrice;
      world.produce[c.id] = 0;
    }
  }
  if (total > 0) {
    world.coins += total;
    world.stats.earned += total;
    setMessage(world, `${MESSAGES.sell} +${total} coins`);
  } else {
    setMessage(world, 'Nothing to sell yet.');
  }
  return total;
}

export function buySeed(world, cropId) {
  const c = CROP_BY_ID[cropId];
  if (!c) return false;
  if (world.coins < c.seedPrice) { setMessage(world, MESSAGES.noCoins); return false; }
  world.coins -= c.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  setMessage(world, `${MESSAGES.bought} ${c.name} seed.`);
  return true;
}

export function applyTool(world, index) {
  const tool = world.selectedTool;
  if (tool === 'can') return water(world, index);
  if (tool === 'harvest') return harvest(world, index);
  if (tool === 'sell') return sellAll(world);
  return plant(world, index);
}

export function nextDay(world) {
  // Growth pass.
  const ripened = [];
  for (const bed of world.beds) {
    if (!bed.crop || bed.withered) continue;
    const c = CROP_BY_ID[bed.crop];
    if (bed.water > 0 && bed.growth < c.growthDays) {
      bed.growth++;
      bed.water = 0;
      if (bed.growth >= c.growthDays) ripened.push(c.name);
    } else if (bed.water > 0) {
      bed.water = 0;
    }
    if (bed.growth >= c.growthDays) {
      bed.ripeDays++;
      if (bed.ripeDays >= WITHER_AFTER_DAYS) bed.withered = true;
    }
  }

  world.day++;
  world.seasonDay++;
  const s = season(world);
  if (world.seasonDay > s.days) {
    const summary = {
      season: s.name,
      ripened: ripened.length,
      earned: world.stats.earned,
      harvested: world.stats.harvested
    };
    world.seasonSummary = summary;
    world.seasonIndex = (world.seasonIndex + 1) % SEASONS.length;
    if (world.seasonIndex === 0) world.year++;
    world.seasonDay = 1;
    world.stats.earned = 0;
    world.stats.harvested = 0;
    setMessage(world, MESSAGES.seasonEnd);
  } else {
    setMessage(world, MESSAGES.nextDay);
  }
  return world;
}

export function dismissSummary(world) {
  world.seasonSummary = null;
}
