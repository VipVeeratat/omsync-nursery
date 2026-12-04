// The new brand scene: a placeholder strip of dune grass on pale sand, ready to be grown into a full scene.
import { hash, rect, scatter, sortPlants, wind } from "../kit/pixel.js";
import { runCast } from "../kit/runner.js";

const MATURE = { tuft: 1.5 };

// No animals yet: an empty cast, run through the kit like every other scene's.
const extras = runCast([]);

const LIGHT = {
  grass: ["#b9d98a", "#8fbf6a"],
  soil: ["#f3e3c6", "#ead5b0", "#dcc39a"],
  line: "rgba(255, 255, 255, 0.34)",
  wet: "#6a4a2a",
  water: ["#46aae6", "#8fd3f6", "#ffffff"],
  haze: "#ffffff",
};

const DARK = {
  grass: ["#6e9a5a", "#527d45"],
  soil: ["#4c4234", "#41382c", "#352d23"],
  line: "rgba(255, 255, 255, 0.1)",
  wet: "#1c140a",
  water: ["#5cc0f2", "#a7defa", "#ffffff"],
  haze: "#0b0b0b",
};

// A clump of three or four grass blades whose tips sway in the wind.
function tuft(g, p, s, base) {
  const { pal } = g;
  const tall = Math.max(1, Math.round((3 + (p.seed % 4)) * p.scale * s));
  const sway = wind(g.time, p.x);
  const blades = 3 + (p.seed & 1);
  for (let i = 0; i < blades; i += 1) {
    const h = Math.max(1, tall - (i % 2));
    const x = p.x + i - 1;
    if (h > 1) rect(g, pal.grass[1], x, base - h + 1, 1, h - 1);
    rect(g, pal.grass[0], x + (h > 1 ? sway : 0), base - h, 1, 1);
  }
}

function generate(ctx) {
  const { cols } = ctx;
  const plants = [];
  scatter(plants, ctx, { kind: "tuft", count: Math.round(cols / 8), born: [0, 3], scale: [0.8, 1.2], layer: 0 });
  scatter(plants, ctx, { kind: "tuft", count: Math.round(cols / 4), born: [0, 3], scale: [0.8, 1.2], depth: [0, 15] });
  sortPlants(plants);
  return plants;
}

function soil(pal, x, y, depth) {
  const n = hash(x, y, 11);
  if (n < 0.1 + depth * 0.25) return pal.soil[2];
  if (n > 0.9 - (1 - depth) * 0.1) return pal.soil[0];
  return pal.soil[1];
}

export const META = {
  id: "newbrand",
  label: "New Brand",
  group: "coastal",
  tint: ["#bfe0d8", "rgb(90 150 150)"],
  backdrop: {
    light: {
      green: "#c4e2b0",
      "green-soft": "#dcefd0",
      peach: "#fbe3c8",
      blush: "#fdeceb",
      bloom: "#d2ecc0",
    },
    dark: {
      green: "rgb(96 160 84 / 0.4)",
      "green-soft": "rgb(96 160 84 / 0.2)",
      peach: "rgb(206 128 84 / 0.22)",
      blush: "rgb(196 96 120 / 0.14)",
      bloom: "rgb(110 178 92 / 0.34)",
    },
  },
};

export default {
  ...META,
  cast: extras.cast,
  sprites: {},
  plantFamilies: {},
  palettes: { light: LIGHT, dark: DARK },
  fade: { light: [0.5], dark: [0.55] },
  mature: MATURE,
  paint: { tuft },
  generate,
  soil,
  extras,
  icon: {
    grid: [
      "............",
      "............",
      "....g..g....",
      "..g.gg.g..g.",
      "..gg.g.gg.g.",
      "...g.g..g.g.",
      "...g.g..g.g.",
      "ssssssssssss",
      "sSssssSsssss",
      "ssssSsssssSs",
      "sssssssSssss",
      "............",
    ],
    colours: { g: "#8fbf6a", s: "#ead5b0", S: "#dcc39a" },
  },
};
