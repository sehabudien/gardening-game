// Everything SUNROOT draws: the beds and their crops, the watering can in hand,
// the seed and harvest inventories, the season calendar, and the title and
// season-end screens. Canvas 2D only, no images, no fonts from the network.
import {
  CANVAS, CROPS, CROP_ORDER, GARDEN, PALETTE, SEASON_DAYS, STAR_CROP,
  TARGET_COINS, TOOL_LABEL, WEATHER, WEATHER_LABEL,
} from './config.js';
import { isMature, plotRect, sellPrice, seasonStars, starToday, weatherToday } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// Layout: beds on the left, the side panel on the right, the day bar at the bottom.
const PANEL = { x: 756, y: 84, w: 488, h: 436 };
const BOTTOM = { x: 36, y: 540, w: 1208, h: 160 };
const TOPBAR = { x: 0, y: 0, w: 1280, h: 72 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '600'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function sun(ctx, x, y, r) {
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4a261';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4));
    ctx.lineTo(x + Math.cos(a) * (r + 14), y + Math.sin(a) * (r + 14));
    ctx.stroke();
  }
}

function cloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x, y, 12 * s, 0, Math.PI * 2);
  ctx.arc(x + 14 * s, y - 6 * s, 10 * s, 0, Math.PI * 2);
  ctx.arc(x + 28 * s, y, 12 * s, 0, Math.PI * 2);
  ctx.fill();
}

function rainDrop(ctx, x, y, s) {
  ctx.fillStyle = '#4a90d9';
  ctx.beginPath();
  ctx.ellipse(x, y, 3 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function smallWeatherIcon(ctx, kind, x, y) {
  if (kind === 'sunny') {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f4a261';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
      ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      ctx.stroke();
    }
  } else if (kind === 'cloudy') {
    cloud(ctx, x - 8, y, 0.55);
  } else {
    cloud(ctx, x - 8, y - 4, 0.5);
    rainDrop(ctx, x - 5, y + 7, 0.7);
    rainDrop(ctx, x + 5, y + 7, 0.7);
  }
}

function weatherIcon(ctx, kind, x, y) {
  if (kind === 'sunny') sun(ctx, x, y, 9);
  else if (kind === 'cloudy') cloud(ctx, x, y, 0.8);
  else { cloud(ctx, x, y - 4, 0.7); rainDrop(ctx, x - 6, y + 8, 1); rainDrop(ctx, x + 6, y + 8, 1); }
}

function cropDot(ctx, crop, x, y, r) {
  ctx.fillStyle = CROPS[crop].stages[3];
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#588157';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.5, y - r * 0.7, r * 0.45, r * 0.25, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.5, y - r * 0.7, r * 0.45, r * 0.25, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A plant at visual stage 0..3, drawn inside `rect`. Stage 3 is the ripe fruit. */
function drawPlant(ctx, crop, stage, rect, mature) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 14;
  const color = CROPS[crop].stages[stage];
  ctx.strokeStyle = '#588157';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (stage === 0) {
    // Just sown: two tiny leaves poking out of the soil.
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx - 6, base - 10);
    ctx.moveTo(cx, base);
    ctx.lineTo(cx + 6, base - 10);
    ctx.stroke();
    ctx.fillStyle = '#8ac926';
    ctx.beginPath();
    ctx.ellipse(cx - 7, base - 12, 7, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, base - 12, 7, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const height = stage === 1 ? 26 : stage === 2 ? 40 : 52;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx - 4, base - height / 2, cx, base - height);
  ctx.stroke();
  // Leaves, more of them as it grows.
  ctx.fillStyle = '#6a994e';
  const leaves = stage + 2;
  for (let i = 0; i < leaves; i += 1) {
    const a = -0.9 + (i / Math.max(1, leaves - 1)) * 1.8;
    const lx = cx + Math.sin(a) * 16;
    const ly = base - height * (0.35 + (i % 2) * 0.25);
    ctx.beginPath();
    ctx.ellipse(lx, ly, 13, 6, a, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    // Buds, then fruit.
    ctx.fillStyle = color;
    const fruit = stage === 2 ? 2 : 3;
    for (let i = 0; i < fruit; i += 1) {
      const fx = cx + (i - 1) * 14;
      const fy = base - height + 4 + (i % 2) * 10;
      ctx.beginPath();
      ctx.arc(fx, fy, stage === 2 ? 5 : 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (mature) {
    // Ripe: a soft golden glow so the eye finds it at a glance.
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, base - height / 2, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlot(ctx, world, index) {
  const plot = world.plots[index];
  const rect = plotRect(index);
  const wet = plot.moisture > 0;
  ctx.fillStyle = plot.tilled ? (wet ? PALETTE.soilWet : PALETTE.soil) : '#b08954';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.plotEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!plot.tilled) {
    // Untilled grass with a few blades.
    ctx.strokeStyle = '#6a994e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const bx = rect.x + 16 + i * 22;
      ctx.beginPath();
      ctx.moveTo(bx, rect.y + rect.h - 12);
      ctx.lineTo(bx + 3, rect.y + rect.h - 26);
      ctx.stroke();
    }
    return;
  }
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const fy = rect.y + (rect.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, fy);
    ctx.lineTo(rect.x + rect.w - 10, fy);
    ctx.stroke();
  }
  if (plot.crop !== null) {
    if (plot.wilted) {
      const cx = rect.x + rect.w / 2;
      const base = rect.y + rect.h - 14;
      ctx.strokeStyle = '#9c9c9c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx - 10, base - 20, cx - 14, base - 8);
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + 10, base - 18, cx + 14, base - 6);
      ctx.stroke();
      text(ctx, 'wilted', cx, rect.y + 14, 11, '#e8e8e8', 'center');
    } else {
      const progress = plot.grown / CROPS[plot.crop].days;
      const stage = Math.min(3, Math.floor(progress * 4));
      drawPlant(ctx, plot.crop, stage, rect, isMature(plot));
    }
  }
  // Moisture drops, top-left; pest badge, top-right.
  for (let i = 0; i < plot.moisture; i += 1) {
    ctx.fillStyle = '#4a90d9';
    ctx.beginPath();
    ctx.arc(rect.x + 14 + i * 12, rect.y + 14, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.pest) {
    ctx.fillStyle = '#3b2f2f';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 16, rect.y + 16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2f2f';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.w - 24, rect.y + 10 + i * 6);
      ctx.lineTo(rect.x + rect.w - 30, rect.y + 8 + i * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 16, rect.y + 16, 3, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', rect.x + rect.w - 16, rect.y + 34, 14, '#d64545', 'center', '800');
  }
  if (isMature(plot) && !plot.pest) {
    text(ctx, 'READY', rect.x + rect.w / 2, rect.y + rect.h - 4, 11, '#ffd23f', 'center', '800');
  }
}

function drawBedFrames(ctx) {
  const { cols, rows, plot, gap, x: gx, y: gy } = GARDEN;
  for (let row = 0; row < rows; row += 1) {
    const bx = gx - 12;
    const by = gy + row * (plot + gap) - 6;
    const bw = cols * plot + (cols - 1) * gap + 24;
    const bh = plot + 12;
    ctx.fillStyle = PALETTE.bedWood;
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.bedWoodDark;
    roundRect(ctx, bx, by, bw, 6, 6);
    ctx.fill();
  }
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(TOPBAR.x, TOPBAR.y, TOPBAR.w, TOPBAR.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, TOPBAR.h - 4, TOPBAR.w, 4);
  sun(ctx, 40, 34, 16);
  text(ctx, 'SUNROOT', 66, 30, 26, PALETTE.ink, 'left', '800');
  text(ctx, 'a ten-day garden', 66, 52, 12, PALETTE.inkSoft, 'left');
  // Coins and the goal.
  text(ctx, '🪙', 300, 36, 22, PALETTE.ink, 'left');
  text(ctx, `${world.coins} coins`, 326, 36, 20, PALETTE.ink, 'left', '800');
  text(ctx, `goal ${TARGET_COINS}`, 326, 54, 11, PALETTE.inkSoft, 'left');
  // Day and weather.
  const day = Math.min(world.day, SEASON_DAYS);
  text(ctx, `Day ${day} / ${SEASON_DAYS}`, 520, 30, 20, PALETTE.ink, 'left', '800');
  weatherIcon(ctx, weatherToday(world), 534, 54);
  text(ctx, WEATHER_LABEL[weatherToday(world)], 556, 54, 13, PALETTE.inkSoft, 'left');
  // The season calendar: ten days, each with its weather and its star crop.
  const calX = 700;
  text(ctx, 'SEASON   ● = star day (double price)', calX, 16, 10, PALETTE.inkSoft, 'left', '800');
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const cx = calX + (d - 1) * 56;
    const current = d === day;
    ctx.fillStyle = current ? '#ffd23f' : '#f3e3c0';
    roundRect(ctx, cx, 24, 50, 38, 8);
    ctx.fill();
    ctx.strokeStyle = current ? PALETTE.ink : '#d9c49a';
    ctx.lineWidth = current ? 2 : 1;
    ctx.stroke();
    text(ctx, `${d}`, cx + 8, 36, 12, PALETTE.ink, 'left', '800');
    smallWeatherIcon(ctx, WEATHER[d], cx + 36, 43);
    if (STAR_CROP[d]) {
      ctx.fillStyle = '#e36414';
      ctx.beginPath();
      ctx.arc(cx + 44, 30, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The right panel: tools, seeds, harvest, market. Returns the clickable rects. */
function drawSidePanel(ctx, world, input) {
  const rects = { tools: {}, seeds: {}, buy: {}, endDay: null };
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  let y = PANEL.y + 14;
  text(ctx, 'TOOLS  (keys 1–4)', PANEL.x + 16, y + 8, 12, PALETTE.inkSoft, 'left', '800');
  y += 30;
  const tools = ['hoe', 'seed', 'water', 'harvest'];
  const toolIcons = { hoe: '⛏', seed: '🌱', water: '🚿', harvest: '🧺' };
  tools.forEach((tool, i) => {
    const bx = PANEL.x + 16 + i * 118;
    const selected = input.tool === tool;
    ctx.fillStyle = selected ? '#ffd23f' : '#f3e3c0';
    roundRect(ctx, bx, y, 110, 52, 10);
    ctx.fill();
    if (selected) { ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, toolIcons[tool], bx + 55, y + 16, 20, PALETTE.ink, 'center');
    text(ctx, TOOL_LABEL[tool], bx + 55, y + 38, 12, PALETTE.ink, 'center', '700');
    rects.tools[tool] = { x: bx, y, w: 110, h: 52 };
  });
  y += 66;
  text(ctx, 'SEEDS — click a crop, then a tilled plot', PANEL.x + 16, y + 8, 12, PALETTE.inkSoft, 'left', '800');
  y += 28;
  for (const crop of CROP_ORDER) {
    const picked = input.tool === 'seed' && input.seed === crop;
    ctx.fillStyle = picked ? '#e6f4d7' : '#fdf6e3';
    roundRect(ctx, PANEL.x + 16, y, PANEL.w - 32, 40, 8);
    ctx.fill();
    if (picked) { ctx.strokeStyle = '#588157'; ctx.lineWidth = 2; ctx.stroke(); }
    cropDot(ctx, crop, PANEL.x + 38, y + 20, 10);
    text(ctx, CROPS[crop].name, PANEL.x + 56, y + 12, 14, PALETTE.ink, 'left', '700');
    text(ctx, `${CROPS[crop].days} days · sells ${sellPrice(world, crop)}c`, PANEL.x + 56, y + 28, 11, PALETTE.inkSoft, 'left');
    text(ctx, `× ${world.seeds[crop]}`, PANEL.x + 300, y + 20, 15, PALETTE.ink, 'left', '800');
    const buy = { x: PANEL.x + 360, y: y + 6, w: 96, h: 28 };
    ctx.fillStyle = '#8ac926';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 7);
    ctx.fill();
    text(ctx, `Buy ${CROPS[crop].seedCost}c`, buy.x + 48, buy.y + 14, 12, '#fff', 'center', '800');
    rects.seeds[crop] = { x: PANEL.x + 16, y, w: PANEL.w - 32, h: 40 };
    rects.buy[crop] = buy;
    y += 46;
  }
  y += 6;
  text(ctx, 'HARVEST — what the season has paid so far', PANEL.x + 16, y + 8, 12, PALETTE.inkSoft, 'left', '800');
  y += 28;
  let hx = PANEL.x + 16;
  for (const crop of CROP_ORDER) {
    cropDot(ctx, crop, hx + 10, y + 10, 8);
    text(ctx, `${world.harvested[crop]}`, hx + 24, y + 10, 14, PALETTE.ink, 'left', '800');
    hx += 80;
  }
  text(ctx, `earned ${world.stats.earned}c`, PANEL.x + PANEL.w - 16, y + 10, 13, PALETTE.ink, 'right', '700');
  y += 30;
  const star = starToday(world);
  ctx.fillStyle = '#fff3d6';
  roundRect(ctx, PANEL.x + 16, y, PANEL.w - 32, 34, 8);
  ctx.fill();
  text(ctx, `★ Today ${CROPS[star].name} pays double (${sellPrice(world, star)}c each)`, PANEL.x + 28, y + 17, 13, '#b8860b', 'left', '700');
  return rects;
}

function drawBottomBar(ctx, world, input) {
  const rects = { endDay: null };
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  const tool = input.tool;
  const toolTips = {
    hoe: 'Hoe — click an untilled plot to till its soil.',
    seed: `Seeds — plant ${CROPS[input.seed].name} in a tilled plot. ${CROPS[input.seed].blurb}`,
    water: 'Watering can — click a plot to soak it. Wet soil grows crops overnight.',
    harvest: 'Harvest — click a golden READY crop to pick it and sell it.',
  };
  text(ctx, 'IN HAND', BOTTOM.x + 20, BOTTOM.y + 22, 12, PALETTE.inkSoft, 'left', '800');
  text(ctx, `${TOOL_LABEL[tool]}`, BOTTOM.x + 20, BOTTOM.y + 48, 22, PALETTE.ink, 'left', '800');
  text(ctx, toolTips[tool], BOTTOM.x + 20, BOTTOM.y + 78, 14, PALETTE.inkSoft, 'left');
  // The garden log.
  text(ctx, 'GARDEN LOG', BOTTOM.x + 20, BOTTOM.y + 108, 12, PALETTE.inkSoft, 'left', '800');
  world.log.slice(-2).forEach((line, i) => {
    text(ctx, line, BOTTOM.x + 20, BOTTOM.y + 128 + i * 18, 13, PALETTE.ink, 'left');
  });
  // End Day button.
  const btn = { x: BOTTOM.x + BOTTOM.w - 240, y: BOTTOM.y + 28, w: 216, h: 64 };
  ctx.fillStyle = '#588157';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  text(ctx, '☀  End Day', btn.x + 108, btn.y + 26, 22, '#fff', 'center', '800');
  text(ctx, 'or press Space', btn.x + 108, btn.y + 48, 12, '#e6f4d7', 'center');
  rects.endDay = btn;
  text(ctx, 'R restart · M mute · P pause · H help', btn.x + 108, BOTTOM.y + 116, 12, PALETTE.inkSoft, 'center');
  if (world.daySummary) {
    text(ctx, world.daySummary, BOTTOM.x + BOTTOM.w - 240, BOTTOM.y + 140, 12, PALETTE.ink, 'right');
  }
  return rects;
}

/** The watering can (and other tools) drawn at the pointer, in hand. */
function drawCursorTool(ctx, world, input) {
  const { mouseX: x, mouseY: y } = input;
  if (x < 0 || y < 0 || x > CANVAS.width || y > CANVAS.height) return;
  if (world.screen !== SCREEN_PLAY) return;
  const plotIndex = (() => {
    const { cols, rows, plot, gap, x: gx, y: gy } = GARDEN;
    const col = Math.floor((x - gx) / (plot + gap));
    const row = Math.floor((y - gy) / (plot + gap));
    if (col < 0 || col >= cols || row < 0 || row >= rows) return -1;
    return row * cols + col;
  })();
  if (plotIndex >= 0) {
    const rect = plotRect(plotIndex);
    ctx.strokeStyle = input.tool === 'water' ? '#4a90d9' : '#ffd23f';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 12);
    ctx.stroke();
  }
  if (input.tool === 'water') {
    // A watering can, tilted over the plot, drops falling.
    ctx.fillStyle = '#4a90d9';
    roundRect(ctx, x - 16, y - 34, 30, 20, 6);
    ctx.fill();
    ctx.strokeStyle = '#4a90d9';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 14, y - 28);
    ctx.lineTo(x + 30, y - 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 30);
    ctx.quadraticCurveTo(x - 30, y - 34, x - 28, y - 20);
    ctx.stroke();
    ctx.fillStyle = '#7fb8ec';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 26 + i * 4, y - 4 + i * 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'watering can', x + 34, y - 30, 11, PALETTE.inkSoft, 'left', '700');
  } else if (input.tool === 'hoe') {
    text(ctx, '⛏', x + 12, y - 12, 18, PALETTE.ink, 'left');
  } else if (input.tool === 'seed') {
    cropDot(ctx, input.seed, x + 14, y - 14, 9);
  } else {
    text(ctx, '🧺', x + 12, y - 12, 18, PALETTE.ink, 'left');
  }
}

function drawPopups(ctx, world) {
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    text(ctx, p.text, p.x, p.y - (1.2 - p.life) * 24, 16, p.color, 'center', '800');
  }
  ctx.globalAlpha = 1;
}

function drawSplash(ctx, world) {
  if (!world.splash) return;
  const { x, y, t } = world.splash;
  const a = Math.max(0, t / 0.45);
  ctx.fillStyle = `rgba(74, 144, 217, ${0.7 * a})`;
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(ang) * 22 * (1 - a * 0.4), y + Math.sin(ang) * 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTitle(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  sun(ctx, 1080, 130, 54);
  cloud(ctx, 180, 110, 1.4);
  cloud(ctx, 620, 70, 1);
  // A little garden strip along the bottom.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 560, CANVAS.width, 160);
  for (let i = 0; i < 8; i += 1) {
    const px = 90 + i * 150;
    ctx.fillStyle = PALETTE.soil;
    roundRect(ctx, px, 590, 90, 60, 10);
    ctx.fill();
    drawPlant(ctx, CROP_ORDER[i % 4], i % 4, { x: px, y: 590, w: 90, h: 60 }, i % 4 === 3);
  }
  text(ctx, 'SUNROOT', 640, 200, 84, PALETTE.ink, 'center', '800');
  text(ctx, 'Ten days. Four beds. One golden season.', 640, 270, 24, PALETTE.inkSoft, 'center');
  text(ctx, 'Till · Plant · Water · Harvest — and mind the weather.', 640, 310, 18, PALETTE.ink, 'center');
  text(ctx, 'Click or press Space to start  ·  1–4 pick a tool  ·  R restarts', 640, 380, 16, PALETTE.inkSoft, 'center');
  if (world.best > 0) text(ctx, `Best season: ${world.best} coins`, 640, 420, 16, '#b8860b', 'center', '700');
  text(ctx, 'Reach 500 coins by Day 10 to earn the Golden Trowel.', 640, 450, 15, PALETTE.ink, 'center', '700');
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(59, 47, 47, 0.55)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 110, 600, 470, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  const stars = seasonStars(world);
  text(ctx, 'Season Complete!', 640, 170, 40, PALETTE.ink, 'center', '800');
  let starStr = '';
  for (let i = 0; i < 3; i += 1) starStr += i < stars ? '★' : '☆';
  text(ctx, starStr, 640, 225, 44, '#ffb703', 'center');
  text(ctx, stars === 3 ? 'Golden Trowel — a master gardener!' : stars === 2 ? 'Silver Spade — a fine season.' : 'A first season — the soil remembers.', 640, 268, 17, PALETTE.inkSoft, 'center');
  text(ctx, `Final coins: ${world.coins}`, 640, 320, 24, PALETTE.ink, 'center', '800');
  text(ctx, `Harvests: ${world.stats.harvestedCount}  ·  Planted: ${world.stats.planted}  ·  Watered: ${world.stats.watered}`, 640, 356, 16, PALETTE.ink, 'center');
  text(ctx, `Coins earned: ${world.stats.earned}  ·  Pests cleared: ${world.stats.pestsCleared}`, 640, 384, 16, PALETTE.ink, 'center');
  text(ctx, `Best season: ${world.best} coins`, 640, 420, 16, '#b8860b', 'center', '700');
  text(ctx, 'Press R or click to play another season', 640, 500, 16, PALETTE.inkSoft, 'center');
  text(ctx, 'The garden keeps what you learned — water carries between days,', 640, 532, 14, PALETTE.inkSoft, 'center');
  text(ctx, 'and the season star pays double on its day.', 640, 552, 14, PALETTE.inkSoft, 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(59, 47, 47, 0.5)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  text(ctx, 'Paused — press P to keep gardening', 640, 360, 30, '#fff', 'center', '800');
}

/** Draw the whole frame. Returns the clickable rects for the play screen. */
export function render(ctx, world, input) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, '#f3e3c0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
    return { tools: {}, seeds: {}, buy: {}, endDay: null };
  }
  drawTopBar(ctx, world);
  drawBedFrames(ctx);
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i);
  const side = drawSidePanel(ctx, world, input);
  const bottom = drawBottomBar(ctx, world, input);
  drawSplash(ctx, world);
  drawPopups(ctx, world);
  drawCursorTool(ctx, world, input);
  if (world.screen === SCREEN_OVER) drawOver(ctx, world);
  if (world.paused) drawPaused(ctx);
  return { ...side, endDay: bottom.endDay };
}

export function pointInRect(x, y, rect) {
  return rect !== null && rect !== undefined && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
