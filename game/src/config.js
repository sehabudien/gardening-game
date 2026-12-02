// SUNROOT — tuning, crops, weather and the season. One place holds every number
// the rules use, so balancing is editing data, never code.
export const CANVAS = { width: 1280, height: 720 };

// The garden: 4 beds of 6 plots.
export const GARDEN = { cols: 6, rows: 4, plot: 96, gap: 14, x: 36, y: 96 };
export const SEASON_DAYS = 10;
export const TARGET_COINS = 500;
export const START_COINS = 120;

// A crop: how many watered days it needs, what its seed costs, what one fruit
// sells for at base price, and the colour story of its four growth stages.
export const CROPS = {
  sproutlet: {
    name: 'Sproutlet', days: 2, seedCost: 10, sell: 25,
    blurb: 'Quick and cheerful. Pays back in two watered days.',
    stages: ['#7fb069', '#8ac926', '#a7c957', '#ffd23f'],
  },
  sunberry: {
    name: 'Sunberry', days: 3, seedCost: 20, sell: 55,
    blurb: 'Golden berries that love a sunny week.',
    stages: ['#7fb069', '#6a994e', '#e07a5f', '#f4a261'],
  },
  embercarrot: {
    name: 'Ember Carrot', days: 4, seedCost: 35, sell: 110,
    blurb: 'Slow, rich, and thirsty: two dry days in a row wilts it.',
    stages: ['#7fb069', '#588157', '#bc6c25', '#e36414'],
  },
  moonmelon: {
    name: 'Moonmelon', days: 5, seedCost: 60, sell: 200,
    blurb: 'The season prize. Five watered days for a fat payout.',
    stages: ['#7fb069', '#588157', '#386641', '#6d6875'],
  },
};
export const CROP_ORDER = ['sproutlet', 'sunberry', 'embercarrot', 'moonmelon'];

// Which crop the season rewards on each day: its harvest sells double that day.
export const STAR_CROP = {
  1: 'sproutlet', 2: 'sproutlet', 3: 'sunberry', 4: 'sunberry', 5: 'embercarrot',
  6: 'embercarrot', 7: 'moonmelon', 8: 'moonmelon', 9: 'sunberry', 10: 'moonmelon',
};

// The season's weather, one day at a time. Sunny dries soil fast, cloudy is
// gentle, rain waters every plot for free.
export const WEATHER = {
  1: 'sunny', 2: 'sunny', 3: 'cloudy', 4: 'rain', 5: 'sunny',
  6: 'cloudy', 7: 'sunny', 8: 'rain', 9: 'cloudy', 10: 'sunny',
};
export const WEATHER_DRY = { sunny: 2, cloudy: 1, rain: 0 };
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain' };

// Tools, in the order the toolbar shows them.
export const TOOLS = ['hoe', 'seed', 'water', 'harvest'];
export const TOOL_LABEL = { hoe: 'Hoe', seed: 'Seeds', water: 'Water', harvest: 'Harvest' };
export const TOOL_KEY = { hoe: '1', seed: '2', water: '3', harvest: '4' };

export const PALETTE = {
  skyTop: '#fde9c8', skyBottom: '#f7d9a0', grass: '#8ac926', grassDark: '#6a994e',
  soil: '#7a4a2b', soilDark: '#5d3620', soilWet: '#4a2c17', plotEdge: '#3e2723',
  bedWood: '#a9713f', bedWoodDark: '#8a5a2e', panel: '#fff8e7', panelEdge: '#d9a441',
  ink: '#3b2f2f', inkSoft: '#6d5c4d', gold: '#ffb703', green: '#588157',
  red: '#d64545', blue: '#4a90d9', white: '#fffdf5',
};

// Daily market multipliers, seeded per day: some days a crop is hot, some cold.
export function marketMultiplier(crop, day, rng) {
  const r = rng();
  if (crop === STAR_CROP[day]) return 2;
  return 0.8 + Math.floor(r * 6) / 10;
}
