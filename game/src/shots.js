// shots.js - deterministic screenshot scenes for SUNPATCH GARDEN
import { createWorld, STAGE } from './world.js';
import { CROPS } from './config.js';

function growthDaysFor(cropId) {
  const c = CROPS[cropId];
  return c && c.growthDays ? c.growthDays : 4;
}

export function setupShot(world, search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (!shot) return null;

  if (shot === 'start') {
    return { shot, pointerBed: null };
  }

  if (shot === 'play') {
    world.day = 6;
    world.seasonIndex = 0;
    world.seasonDay = 6;
    world.coins = 64;
    world.selectedTool = 'can';
    world.selectedSeed = 'sunmelon';
    world.seeds = { sunmelon: 1, moonberry: 2, starcarrot: 3 };
    world.produce = { sunmelon: 2, moonberry: 1, starcarrot: 0 };
    world.message = 'Water the leafy beds before the day turns.';

    const beds = world.beds;
    function setBed(i, cropId, growth, water, withered) {
      const b = beds[i];
      b.crop = cropId;
      b.growth = growth;
      b.water = water;
      b.withered = !!withered;
      b.stage = withered
        ? STAGE.WITHERED
        : growth >= growthDaysFor(cropId)
          ? STAGE.RIPE
          : growth > 0
            ? STAGE.LEAFY
            : STAGE.SEED;
    }

    setBed(0, 'sunmelon', growthDaysFor('sunmelon'), 1);
    setBed(5, 'sunmelon', growthDaysFor('sunmelon'), 1);
    setBed(1, 'moonberry', growthDaysFor('moonberry') * 0.7, 1);
    setBed(6, 'moonberry', growthDaysFor('moonberry') * 0.7, 1);
    setBed(2, 'starcarrot', 0.5, 1);
    setBed(7, 'starcarrot', 0.5, 1);
    setBed(3, 'sunmelon', 0, 1);
    setBed(4, 'moonberry', growthDaysFor('moonberry'), 1);
    setBed(8, 'sunmelon', growthDaysFor('sunmelon') * 0.7, 0);
    setBed(9, 'sunmelon', growthDaysFor('sunmelon'), 0, true);
    beds[10].crop = null;
    beds[10].growth = 0;
    beds[10].water = 0;
    beds[10].withered = false;
    beds[10].stage = STAGE.EMPTY;
    beds[11].crop = null;
    beds[11].growth = 0;
    beds[11].water = 0;
    beds[11].withered = false;
    beds[11].stage = STAGE.EMPTY;

    return { shot, pointerBed: 5 };
  }

  if (shot === 'end') {
    world.day = 9;
    world.seasonIndex = 1;
    world.coins = 172;
    world.seasonSummary = { earned: 132, harvested: 14 };
    return { shot, pointerBed: null };
  }

  return null;
}

export function shotPointer(layout, pointerBed) {
  if (pointerBed == null || !layout || !layout.beds) return null;
  const r = layout.beds[pointerBed];
  if (!r) return null;
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
}
