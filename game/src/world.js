// SUNROOT's rules: the garden state, and everything a player can do to it.
// The world knows nothing about pixels; render.js draws what it returns.
import {
  CROPS, CROP_ORDER, GARDEN, SEASON_DAYS, STAR_CROP, START_COINS,
  TARGET_COINS, WEATHER, WEATHER_DRY, marketMultiplier,
} from './config.js';import { makeRng } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_ERROR = 8;
export const EVENT_DAY = 16;
export const EVENT_OVER = 32;
export const EVENT_PEST = 64;
export const EVENT_TILL = 128;
export const EVENT_BUY = 256;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function emptyPlot() {
  return { tilled: false, crop: null, grown: 0, moisture: 0, dryStreak: 0, pest: false, wilted: false };
}

export function createWorld(seed) {
  const world = {
    seed: seed ?? 1,
    screen: SCREEN_TITLE,
    day: 1,
    coins: START_COINS,
    seeds: { sproutlet: 6, sunberry: 3, embercarrot: 1, moonmelon: 0 },
    harvested: { sproutlet: 0, sunberry: 0, embercarrot: 0, moonmelon: 0 },
    plots: Array.from({ length: GARDEN.cols * GARDEN.rows }, emptyPlot),
    market: {},
    log: ['Welcome to Sunroot! Till a plot, plant a seed, water it.'],
    popups: [],
    splash: null, // {x, y, t} watering splash animation, seconds left
    stats: { planted: 0, watered: 0, harvestedCount: 0, earned: 0, pestsCleared: 0 },
    best: 0,
    paused: false,
    daySummary: null,
    rng: makeRng(seed ?? 1),
  };
  computeMarket(world);
  return world;
}

/** Fresh season, same seed. */
export function resetWorld(world, seed) {
  const fresh = createWorld(seed ?? world.seed);
  fresh.best = world.best;
  Object.assign(world, fresh);
  world.screen = SCREEN_PLAY;
}

/** Today's sell multiplier for each crop (star crop pays double). */
export function computeMarket(world) {
  const rng = makeRng((world.seed * 1000 + world.day) >>> 0);
  for (const crop of CROP_ORDER) world.market[crop] = marketMultiplier(crop, world.day, rng);
}

export function sellPrice(world, crop) {
  return Math.round(CROPS[crop].sell * world.market[crop]);
}

export function weatherToday(world) { return WEATHER[Math.min(world.day, SEASON_DAYS)]; }
export function starToday(world) { return STAR_CROP[Math.min(world.day, SEASON_DAYS)]; }
export function isMature(plot) {
  return plot.crop !== null && plot.grown >= CROPS[plot.crop].days;
}
export function plotIndexAt(x, y) {
  const { cols, rows, plot, gap, x: gx, y: gy } = GARDEN;
  const col = Math.floor((x - gx) / (plot + gap));
  const row = Math.floor((y - gy) / (plot + gap));
  if (col < 0 || col >= cols || row < 0 || row >= rows) return -1;
  const px = gx + col * (plot + gap);
  const py = gy + row * (plot + gap);
  if (x < px || x > px + plot || y < py || y > py + plot) return -1;
  return row * cols + col;
}
export function plotRect(index) {
  const { cols, plot, gap, x: gx, y: gy } = GARDEN;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return { x: gx + col * (plot + gap), y: gy + row * (plot + gap), w: plot, h: plot };
}

function say(world, text) {
  world.log.push(text);
  if (world.log.length > 3) world.log.shift();
}

function popup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color: color || '#3b2f2f', life: 1.2 });
}

/** Clear a pest with any tool: the plot comes first, the crop waits. */
function clearPest(world, index) {
  const plot = world.plots[index];
  plot.pest = false;
  world.stats.pestsCleared += 1;
  const rect = plotRect(index);
  popup(world, rect.x + rect.w / 2, rect.y, 'Pests cleared!', '#d64545');
  say(world, 'Aphids chased off — the crop can grow again.');
  return EVENT_PEST;
}

/**
 * Use `tool` on plot `index` with the currently picked `seed`.
 * Returns an event bitmask for sound and feedback.
 */
export function useTool(world, index, tool, seed) {
  if (index < 0 || index >= world.plots.length) return EVENT_NONE;
  const plot = world.plots[index];
  const rect = plotRect(index);
  const cx = rect.x + rect.w / 2;
  if (plot.pest) return clearPest(world, index);
  if (tool === 'hoe') {
    if (plot.tilled) return EVENT_ERROR;
    plot.tilled = true;
    plot.moisture = 0;
    return EVENT_TILL;
  }
  if (tool === 'seed') {
    if (!plot.tilled || plot.crop !== null) return EVENT_ERROR;
    if (world.seeds[seed] <= 0) {
      say(world, `No ${CROPS[seed].name} seeds left — buy more in the shop.`);
      return EVENT_ERROR;
    }
    world.seeds[seed] -= 1;
    plot.crop = seed;
    plot.grown = 0;
    plot.dryStreak = 0;
    plot.wilted = false;
    world.stats.planted += 1;
    popup(world, cx, rect.y, CROPS[seed].name, '#588157');
    return EVENT_PLANT;
  }
  if (tool === 'water') {
    if (!plot.tilled) return EVENT_ERROR;
    if (plot.moisture >= 2) return EVENT_ERROR;
    plot.moisture = Math.min(2, plot.moisture + 1);
    plot.dryStreak = 0;
    world.stats.watered += 1;
    world.splash = { x: cx, y: rect.y + 20, t: 0.45 };
    return EVENT_WATER;
  }
  if (tool === 'harvest') {
    if (!isMature(plot)) return EVENT_ERROR;
    const crop = plot.crop;
    const price = sellPrice(world, crop);
    world.coins += price;
    world.harvested[crop] += 1;
    world.stats.harvestedCount += 1;
    world.stats.earned += price;
    popup(world, cx, rect.y, `+${price}c`, '#b8860b');
    say(world, `Harvested ${CROPS[crop].name} for ${price} coins.`);
    Object.assign(plot, emptyPlot());
    return EVENT_HARVEST;
  }
  return EVENT_NONE;
}

/** Buy one seed of `crop` from the shop. */
export function buySeed(world, crop) {
  const cost = CROPS[crop].seedCost;
  if (world.coins < cost) {
    say(world, `Not enough coins for ${CROPS[crop].name} seeds (${cost}c).`);
    return EVENT_ERROR;
  }
  world.coins -= cost;
  world.seeds[crop] += 1;
  say(world, `Bought a ${CROPS[crop].name} seed for ${cost}c.`);
  return EVENT_BUY;
}

/** Advance one day: growth, drying, weather, pests, market. Returns events. */
export function endDay(world) {
  if (world.screen !== SCREEN_PLAY) return EVENT_NONE;
  let events = EVENT_DAY;
  const weather = weatherToday(world);
  const dry = WEATHER_DRY[weather];
  let grew = 0;
  let wilted = 0;
  for (const plot of world.plots) {
    if (plot.crop === null) continue;
    if (plot.pest) continue;
    if (weather === 'rain') plot.moisture = Math.min(2, plot.moisture + 1);
    if (plot.moisture > 0) {
      plot.grown = Math.min(CROPS[plot.crop].days, plot.grown + 1);
      plot.moisture = Math.max(0, plot.moisture - dry);
      plot.dryStreak = 0;
      grew += 1;
    } else {
      plot.dryStreak += 1;
      if (plot.dryStreak >= 2 && plot.crop === 'embercarrot' && !plot.wilted) {
        plot.wilted = true;
        wilted += 1;
      }
    }
  }
  // Aphids visit one random planted plot, some days.
  if (world.rng() < 0.35) {
    const planted = world.plots.map((p, i) => (p.crop !== null && !p.pest ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const target = planted[Math.floor(world.rng() * planted.length)];
      world.plots[target].pest = true;
      events |= EVENT_PEST;
    }
  }
  const summary = [];
  if (grew > 0) summary.push(`${grew} crop${grew === 1 ? '' : 's'} grew`);
  if (wilted > 0) summary.push(`${wilted} Ember Carrot wilted — too dry!`);
  if (weather === 'rain') summary.push('Rain watered every plot');
  if (events & EVENT_PEST) summary.push('Aphids appeared on a crop!');
  world.daySummary = summary.length > 0 ? summary.join(' · ') : 'A quiet night in the garden.';
  world.day += 1;
  if (world.day > SEASON_DAYS) {
    world.screen = SCREEN_OVER;
    world.best = Math.max(world.best, world.coins);
    return events | EVENT_OVER;
  }
  computeMarket(world);
  say(world, `Day ${world.day} — ${weatherToday(world) === 'sunny' ? 'Sunny' : weatherToday(world) === 'rain' ? 'Rain' : 'Cloudy'}. ${starToday(world) ? `${CROPS[starToday(world)].name} is the season star today (double price)!` : ''}`);
  return events;
}

/** Stars earned at season end: 1 under 250, 2 under the target, 3 at the target. */
export function seasonStars(world) {
  if (world.coins >= TARGET_COINS) return 3;
  if (world.coins >= 250) return 2;
  return 1;
}

/** Advance splash and popup timers. */
export function tickFx(world, dt) {
  if (world.splash) {
    world.splash.t -= dt;
    if (world.splash.t <= 0) world.splash = null;
  }
  for (const p of world.popups) p.life -= dt;
  world.popups = world.popups.filter((p) => p.life > 0);
}
