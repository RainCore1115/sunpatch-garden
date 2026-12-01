// main.js - entry point for SUNPATCH GARDEN
import { DAY_SECONDS } from './config.js';
import { createWorld, nextDay, dismissSummary, selectTool, selectSeed, applyTool, sellAll } from './world.js';
import { layout, draw } from './render.js';
import { attachInput } from './input.js';
import { setupShot, shotPointer } from './shots.js';

const LOGICAL_W = 1280;
const LOGICAL_H = 800;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function seedFromUrl() {
  const params = new URLSearchParams(location.search);
  const s = params.get('seed');
  const n = s ? parseInt(s, 10) : 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

const world = createWorld(seedFromUrl());
const ui = { phase: 'title', pointer: { x: -1, y: -1, inside: false } };

const shotInfo = setupShot(world, location.search);
const isShot = !!shotInfo;
if (isShot) {
  if (shotInfo.shot === 'start') ui.phase = 'title';
  else if (shotInfo.shot === 'play') ui.phase = 'play';
  else if (shotInfo.shot === 'end') ui.phase = 'summary';
}

let layoutCache = null;
function getLayout() {
  if (!layoutCache) layoutCache = layout(LOGICAL_W, LOGICAL_H);
  return layoutCache;
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
}

function applyTransform() {
  const sx = canvas.width / LOGICAL_W;
  const sy = canvas.height / LOGICAL_H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
}

window.addEventListener('resize', () => {
  resize();
  applyTransform();
});
resize();
applyTransform();

// Position pointer for shot scenes
if (isShot && shotInfo.pointerBed != null) {
  const p = shotPointer(getLayout(), shotInfo.pointerBed);
  if (p) {
    ui.pointer.x = p.x;
    ui.pointer.y = p.y;
    ui.pointer.inside = true;
  }
}

const sr = document.getElementById('sr');
function announce(msg) {
  if (sr) sr.textContent = msg;
}

// Day timer
let dayAccum = 0;
let lastTs = 0;

function advanceDay() {
  nextDay(world);
  dayAccum = 0;
  if (world.seasonSummary) {
    ui.phase = 'summary';
    announce('Season summary. Click to continue.');
  } else {
    announce('Day ' + world.day + '.');
  }
}

function handleAnyClick() {
  if (ui.phase === 'title') {
    ui.phase = 'play';
    dayAccum = 0;
    announce('Day ' + world.day + '.');
  } else if (ui.phase === 'summary') {
    dismissSummary(world);
    ui.phase = 'play';
    dayAccum = 0;
    announce('Day ' + world.day + '.');
  }
}

attachInput(canvas, {
  pointer: ui.pointer,
  getLayout,
  onAnyClick: handleAnyClick,
  onBed(i) {
    if (ui.phase !== 'play') return;
    applyTool(world, i);
    if (world.message) announce(world.message);
  },
  onTool(tool) {
    if (ui.phase !== 'play') return;
    if (tool === 'sell') {
      sellAll(world);
    } else {
      selectTool(world, tool);
    }
    if (world.message) announce(world.message);
  },
  onSeed(cropId) {
    if (ui.phase !== 'play') return;
    selectSeed(world, cropId);
    selectTool(world, 'seed');
    if (world.message) announce(world.message);
  },
  onNextDay() {
    if (ui.phase === 'play') advanceDay();
    else if (ui.phase === 'title') handleAnyClick();
    else if (ui.phase === 'summary') handleAnyClick();
  }
});

function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;

  if (!isShot && ui.phase === 'play') {
    dayAccum += dt;
    if (dayAccum >= DAY_SECONDS) advanceDay();
  }

  applyTransform();
  const timeMs = isShot ? 1200 : ts;
  draw(ctx, world, ui, timeMs);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
