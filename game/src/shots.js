// The screenshot scenes behind ?shot=start|play|action|end. Each one sets the
// real world to a real state — tilled beds, crops at several growth stages, a
// watering can in hand, a full seed and harvest inventory, the calendar mid-season
// — so every frame is what the game itself looks like, and the same seed always
// gives the same frame.
import { CROP_ORDER, GARDEN, SEASON_DAYS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, endDay, plotRect } from './world.js';

function setPlot(world, index, crop, grown, moisture, pest) {
  const plot = world.plots[index];
  plot.tilled = true;
  plot.crop = crop;
  plot.grown = grown;
  plot.moisture = moisture;
  plot.dryStreak = 0;
  plot.pest = pest === true;
  plot.wilted = false;
}

function tillRow(world, row) {
  for (let col = 0; col < GARDEN.cols; col += 1) world.plots[row * GARDEN.cols + col].tilled = true;
}

/** Put the mouse over a plot, so the watering can shows in hand. */
function hoverPlot(world, index) {
  const rect = plotRect(index);
  world.shotMouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. `input` is the shared input state (tool, seed, mouse).
 */
export function stageShot(name, world, input) {
  if (name === 'play' || name === 'action') {
    world.screen = SCREEN_PLAY;
    world.day = name === 'play' ? 5 : 7;
    world.coins = name === 'play' ? 342 : 418;
    world.seeds = { sproutlet: 4, sunberry: 3, embercarrot: 2, moonmelon: 1 };
    world.harvested = { sproutlet: 6, sunberry: 4, embercarrot: 2, moonmelon: 1 };
    world.stats = { planted: 21, watered: 34, harvestedCount: 13, earned: 486, pestsCleared: 2 };
    for (let row = 0; row < GARDEN.rows; row += 1) tillRow(world, row);
    // Bed 1: sproutlets at every stage, one ripe.
    setPlot(world, 0, 'sproutlet', 0, 2, false);
    setPlot(world, 1, 'sproutlet', 1, 1, false);
    setPlot(world, 2, 'sproutlet', 2, 2, false);
    setPlot(world, 3, 'sproutlet', 1, 0, false);
    setPlot(world, 4, 'sproutlet', 2, 1, false);
    // Bed 2: sunberries mid-growth, one with aphids.
    setPlot(world, 6, 'sunberry', 1, 2, false);
    setPlot(world, 7, 'sunberry', 2, 1, false);
    setPlot(world, 8, 'sunberry', 3, 2, false);
    setPlot(world, 9, 'sunberry', 2, 0, true);
    setPlot(world, 10, 'sunberry', 1, 2, false);
    // Bed 3: ember carrots, one ripe and glowing.
    setPlot(world, 12, 'embercarrot', 2, 1, false);
    setPlot(world, 13, 'embercarrot', 3, 2, false);
    setPlot(world, 14, 'embercarrot', 4, 1, false);
    setPlot(world, 15, 'embercarrot', 1, 2, false);
    // Bed 4: moonmelons climbing, one ripe.
    setPlot(world, 18, 'moonmelon', 2, 2, false);
    setPlot(world, 19, 'moonmelon', 4, 1, false);
    setPlot(world, 20, 'moonmelon', 5, 2, false);
    setPlot(world, 21, 'moonmelon', 3, 0, false);
    input.tool = 'water';
    input.seed = 'sunberry';
    if (name === 'action') {
      hoverPlot(world, 14);
      world.splash = { x: plotRect(14).x + 48, y: plotRect(14).y + 20, t: 0.45 };
      world.popups.push({ x: plotRect(14).x + 48, y: plotRect(14).y - 6, text: '+110c', color: '#b8860b', life: 1.2 });
      world.log = ['Harvested Ember Carrot for 110 coins.', 'Day 7 — Sunny. Moonmelon is the season star today (double price)!'];
    } else {
      hoverPlot(world, 8);
      world.log = ['Day 5 — Sunny. Ember Carrot is the season star today (double price)!', 'Water carries between days — a wet plot grows overnight.'];
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    world.screen = SCREEN_OVER;
    world.day = SEASON_DAYS;
    world.coins = 612;
    world.harvested = { sproutlet: 9, sunberry: 7, embercarrot: 4, moonmelon: 2 };
    world.stats = { planted: 34, watered: 61, harvestedCount: 22, earned: 892, pestsCleared: 3 };
    world.best = 612;
    // A full garden behind the dimmed overlay, so the last frame still shows one.
    for (let row = 0; row < GARDEN.rows; row += 1) tillRow(world, row);
    setPlot(world, 0, 'sproutlet', 2, 1, false);
    setPlot(world, 1, 'sproutlet', 1, 2, false);
    setPlot(world, 6, 'sunberry', 3, 1, false);
    setPlot(world, 7, 'sunberry', 2, 2, false);
    setPlot(world, 12, 'embercarrot', 4, 1, false);
    setPlot(world, 13, 'embercarrot', 3, 2, false);
    setPlot(world, 18, 'moonmelon', 5, 2, false);
    setPlot(world, 19, 'moonmelon', 4, 1, false);
    return { screen: SCREEN_OVER, best: 612 };
  }
  // start: day one, fresh beds, a few seeds sown, can in hand.
  world.screen = SCREEN_PLAY;
  world.day = 1;
  world.coins = 120;
  tillRow(world, 0);
  tillRow(world, 1);
  setPlot(world, 0, 'sproutlet', 0, 1, false);
  setPlot(world, 1, 'sproutlet', 0, 2, false);
  setPlot(world, 6, 'sunberry', 0, 1, false);
  world.seeds = { sproutlet: 4, sunberry: 2, embercarrot: 1, moonmelon: 0 };
  input.tool = 'water';
  input.seed = 'sproutlet';
  hoverPlot(world, 1);
  world.log = ['Welcome to Sunroot! Till a plot, plant a seed, water it.'];
  return { screen: SCREEN_TITLE, best: 0 };
}

/** Play a few real days forward (used by the playtest, not the shots). */
export function autoPlay(world, days) {
  for (let d = 0; d < days; d += 1) {
    if (world.screen !== SCREEN_PLAY) break;
    endDay(world);
  }
}
