// SUNROOT's boot and loop: one animation frame, one screen, one set of clicks.
// ?shot=start|play|action|end&seed=N stages a screenshot scene instead of the
// title screen, and sets window.__shotReady once it is drawn.
import { CANVAS } from './config.js';
import { attachInput, consumePresses, createInput } from './input.js';
import { sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';
import {
  EVENT_BUY, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OVER, EVENT_PEST,
  EVENT_PLANT, EVENT_TILL, EVENT_WATER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE,
  buySeed, createWorld, endDay, plotIndexAt, resetWorld, tickFx, useTool,
} from './world.js';
import { pointInRect, render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 7;
const shotName = params.get('shot');

const world = createWorld(seed);
const input = createInput();
attachInput(input, canvas);
let rects = { tools: {}, seeds: {}, buy: {}, endDay: null };
let shotReady = false;

if (shotName) {
  const staged = stageShot(shotName, world, input);
  world.best = staged.best;
  if (world.shotMouse) {
    input.mouseX = world.shotMouse.x;
    input.mouseY = world.shotMouse.y;
  }
  if (shotName === 'end') world.screen = SCREEN_OVER;
  else if (shotName === 'start') world.screen = SCREEN_TITLE;
  else world.screen = SCREEN_PLAY;
}

try {
  const saved = Number(window.localStorage.getItem('sunroot-best'));
  if (Number.isFinite(saved) && saved > 0) world.best = saved;
} catch {
  // Storage may be unavailable; the game plays on without it.
}

function playEvents(events) {
  if (events & EVENT_TILL) sfx.till();
  if (events & EVENT_PLANT) sfx.plant();
  if (events & EVENT_WATER) sfx.water();
  if (events & EVENT_HARVEST) { sfx.harvest(); sfx.coin(); }
  if (events & EVENT_BUY) sfx.coin();
  if (events & EVENT_DAY) sfx.day();
  if (events & EVENT_OVER) sfx.season();
  if (events & EVENT_PEST) sfx.pest();
  if (events & EVENT_ERROR) sfx.error();
}

function handleClick(x, y) {
  if (world.screen === SCREEN_TITLE) {
    resetWorld(world, seed);
    sfx.click();
    return;
  }
  if (world.screen === SCREEN_OVER) {
    resetWorld(world, seed);
    sfx.click();
    return;
  }
  // Side panel: tools, seed rows, buy buttons.
  for (const tool of Object.keys(rects.tools)) {
    if (pointInRect(x, y, rects.tools[tool])) {
      input.tool = tool;
      sfx.click();
      return;
    }
  }
  for (const crop of Object.keys(rects.buy)) {
    if (pointInRect(x, y, rects.buy[crop])) {
      playEvents(buySeed(world, crop));
      return;
    }
  }
  for (const crop of Object.keys(rects.seeds)) {
    if (pointInRect(x, y, rects.seeds[crop])) {
      input.tool = 'seed';
      input.seed = crop;
      sfx.click();
      return;
    }
  }
  if (pointInRect(x, y, rects.endDay)) {
    playEvents(endDay(world));
    return;
  }
  const index = plotIndexAt(x, y);
  if (index >= 0) playEvents(useTool(world, index, input.tool, input.seed));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (input.mutePressed) toggleMute();
  if (input.pausePressed && world.screen === SCREEN_PLAY) world.paused = !world.paused;
  if (input.restartPressed) {
    resetWorld(world, seed);
    sfx.click();
  }
  if (!world.paused) {
    if (input.endDayPressed && world.screen === SCREEN_PLAY) playEvents(endDay(world));
    if (input.clicked) handleClick(input.clicked.x, input.clicked.y);
    // A staged screenshot must not tick its splash and popups away before the
    // camera fires: freeze the effects while a shot scene is up.
    if (!shotName) tickFx(world, dt);
  }
  consumePresses(input);
  rects = render(ctx, world, input);
  if (world.screen === SCREEN_OVER) {
    try { window.localStorage.setItem('sunroot-best', String(world.best)); } catch { /* no storage */ }
  }
  if (shotName && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
