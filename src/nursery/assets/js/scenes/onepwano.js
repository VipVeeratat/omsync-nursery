// one_p_wano: a fun scene inspired by a flower-capital of old Japan, our own pixel art. A tall white
// castle with red trim stands on a dark rock cliff; twin waterfalls pour out of a shrine in the cliff
// face; a giant pine climbs behind the castle's right side and arches over it to the left; red
// arched bridges run out to red torii. Behind: a pale needle peak, a red pagoda, green karst hills
// crowned with sakura and big puffy clouds. In front, an old town of tiled town houses (machiya) in
// blue, teal, green and purple, thatched farm houses (minka), stone lanterns, sakura, red maples,
// cloud-pruned black pines and bamboo. By day a storm of sakura petals blows across; at night the
// pine and the town turn violet, every window glows, paper lanterns float up into the sky and,
// once the town is full grown, fireworks burst near and far. Now and then a straw hat with a red
// band tumbles across on the wind.
// Every piece is its own plant kind, so each shows, and can be edited, on its own in the studio.
// Townsfolk of old Japan walk and rest in the town (kit/townsfolk.js); by night only two are out,
// and now and then a kunoichi in pink flees over the roofs and the sakura with ninjas on her heels.
// Once in a while by day the temple bell beside the cliff shrine rings three times and an oiran
// procession crosses the town while the townsfolk step aside to watch.

import { canidAt, settleCanid } from "../kit/canid.js";
import { doing, fidget, isNight, percher, wander } from "../kit/critters.js";
import { cervidAt } from "../kit/deer.js";
import { flyerAt, owlFlyAt } from "../kit/flyers.js";
import {
  CLEARING,
  clamp,
  clearing,
  fade,
  hash,
  makePlant,
  mix,
  rect,
  scatter,
  smooth,
  sprite,
  still,
  stillPaint,
  wind,
} from "../kit/pixel.js";
import { bird, walk } from "../kit/poses.js";
import { macaqueAt } from "../kit/primate.js";
import { crossingActor, drawStep, followerActor, runCast, tickTimer, walkerActor } from "../kit/runner.js";
import {
  blendPose,
  footOf,
  groundOf,
  movePose,
  perchedSmall,
  SPECIES as SMALL,
  SMALL_MOVES,
} from "../kit/smallbird.js";
import { ninjaAt, processionAt, TOWNSFOLK_CYCLE, TOWNSFOLK_STRIDE, townsfolkAt } from "../kit/townsfolk.js";

const CLIFF_ROWS = 34; // the dark cliff under the castle
const SHRINE_ROWS = 18; // the shrine's floor, above the cliff's foot
const HAT_SPEED = 20; // art pixels a second: the hat is a medium-fast mover on the wind
const ROOFS = ["tile", "tileTeal", "tileGreen", "tilePurple"];

// How many town houses are sown for every 100 columns of page width. Raise it for a busier town,
// lower it for a quieter one. The middle of the page stays sparse whatever the number, so the
// sign-in card is never covered: houses only stand where the page is free.
const TOWN_DENSITY = 5;

const LIGHT = {
  soil: ["#d9b98a", "#cdaa78", "#b48f5e"],
  street: ["#d9b98a", "#cdaa78", "#b48f5e"],
  gravel: ["#f0e2c6", "#9a7a52"],
  slab: ["#c4beb2", "#b0aa9e", "#9a958a", "#dcd8ce"],
  joint: "#7a7468",
  earth: ["#8a6444", "#74523a", "#5e4230"],
  line: "rgba(255, 255, 255, 0.34)",
  wet: "#6a4a2a",
  water: ["#46aae6", "#8fd3f6", "#ffffff"],
  haze: "#eaf5fb",
  grass: ["#9fd07a", "#6fae5a"],
  // The landmark.
  rock: ["#7d7a86", "#615e6c", "#4a4756", "#35323f"],
  moss: ["#7cc46a", "#55a24f", "#3c7d42"],
  falls: ["#ffffff", "#d6f1fc", "#92d2f2"],
  spire: ["#b4b2c0", "#9290a2", "#727084", "#56546a"],
  roof: ["#6f88d8", "#4a62b4", "#33468c", "#222f66"],
  wall: ["#fbf7ee", "#e2dccd"],
  band: ["#4a4fa0", "#363a7e"],
  lattice: "#e8cf86",
  window: "#3a3f6a",
  ashlar: ["#a8a2b4", "#8a8498", "#6c667c"],
  balcony: ["#a77ad8", "#7c52b4", "#583688"],
  gold: "#ffd75a",
  goldShade: "#d9a530",
  red: ["#ec4b3c", "#c0322a", "#84211d"],
  paper: ["#ff6450", "#c8302a"],
  pad: ["#c4f59a", "#7fd96a", "#45b45a", "#2b8a4c", "#1c6640"],
  padBloom: ["#ffe6f0", "#ffc2d9", "#f49ac0", "#d6739f", "#a8527a"],
  trunk: ["#8c6a54", "#664a3c", "#47322a", "#2e201c"],
  peak: ["#d4e4f4", "#a9c6e6", "#ffffff"],
  pagoda: ["#e0533f", "#a8352a", "#f6eee0"],
  hill: ["#8fd46e", "#5cb35a", "#3e8f4c", "#2c6c3e"],
  range: ["#d2e0ef", "#bccfe4", "#a6bcd6", "#ffffff"],
  foot: ["#a8de84", "#7cc466", "#58a454", "#3c8444"],
  blossom: ["#ffe1ec", "#ffbcd6", "#f290bd"],
  cloudWhite: ["#ffffff", "#eef4fb", "#cddcee", "#b8cbe4"],
  cloudCream: ["#fffaf0", "#f6ecd2", "#ead9b0", "#e9b860"],
  cloudPink: ["#fff6f9", "#fbe4ec", "#f0c8d8", "#e4aac0"],
  cloudBlue: ["#f2f6fb", "#dbe4ef", "#bccadb", "#a2b2c8"],
  // The town.
  tile: ["#6f84a8", "#4f6488", "#36486a"],
  tileTeal: ["#5fb8b0", "#3f9690", "#2a706c"],
  tileGreen: ["#7cbf6a", "#58a050", "#3c7a3c"],
  tilePurple: ["#a08cd0", "#7c68b0", "#5a4a8a"],
  thatch: ["#e0c483", "#c3a364", "#9a7c48"],
  wood: ["#9c6b45", "#74492e", "#4f3020"],
  plaster: ["#f6f0e2", "#ddd4c0"],
  noren: ["#3d4f8f", "#f6f0e2"],
  stone: ["#c4c0b6", "#9d998f", "#76736b"],
  sakura: ["#ffe1ec", "#ffc2d9", "#f49ac0", "#d6739f"],
  momiji: ["#ffb35c", "#f07a3a", "#d24a2c", "#9e2f24"],
  pine: ["#8fcf72", "#5daa55", "#3b8446", "#285f37"],
  bamboo: ["#b9e08a", "#7cbf5a", "#4f9446"],
  bark: ["#8a6a52", "#634a38", "#43322a"],
  // The sky effects.
  petal: ["#ffd3e4", "#f7a8c8"],
  lantern: ["#ffd987", "#ffa94d", "#b2442e"],
  // Hanabi shells: [core, tip] for gold, red, pink, white, then the rarer blue and green.
  hanabi: [
    ["#ffd46a", "#ff9a3c"],
    ["#ff6a5a", "#d8392b"],
    ["#ff9ccc", "#f06aa8"],
    ["#ffffff", "#ffe6b8"],
    ["#8ab8ff", "#4a7ae0"],
    ["#9af0a0", "#3cc070"],
  ],
  hat: { y: "#f2d27a", Y: "#d2a948", r: "#d8392b", b: "#e9c062", d: "#b88a3a" },
  // The townsfolk.
  skin: ["#ffe2c6", "#f4c9a0", "#d8a47c"],
  hair: ["#3a3040", "#241c2c"],
  kimono: ["#f48aa8", "#e0607e", "#b8405e"],
  obi: ["#ffd76a", "#e2b040"],
  parasol: ["#ff7a6a", "#e04a40", "#a82e2e"],
  indigo: ["#6f8cd0", "#4e6aac", "#36508a"],
  samurai: ["#5a5478", "#433e5e", "#2e2a44"],
  hakama: ["#9a98a8", "#77758a", "#56546a"],
  child: ["#ff6a5a", "#e04a40", "#b0302e"],
  armour: ["#f0584a", "#c8302c", "#8a1e22"],
  kabuto: ["#5a5a68", "#3e3e4c", "#2a2a36"],
  lacing: ["#ffd76a", "#c8962e"],
  straw: ["#f2d890", "#d8b866", "#a8884a"],
  cloth: ["#fbf6ea", "#e2dccc"],
  steel: ["#d4d8e2", "#9ea4b4"],
  ninja: ["#4a4862", "#2e2c3e", "#1a1926"],
  sash: ["#4a62b4", "#33468c"],
  glint: "#ffffff",
  kunoichi: ["#ffb0d4", "#f06aa8", "#b83c78"],
  kunoichiSash: ["#fff0f6", "#e0c0d8"],
  oiran: ["#ffd0dc", "#f7a3b8", "#d97894"],
  oiranHem: ["#f4dcff", "#b07ad8", "#7c4aa8"],
  oiranRobe: ["#f0645c", "#d23c3c", "#9e2632"],
  oiranLining: ["#7a3c9c", "#4e2470"],
  bell: ["#8c8f6a", "#5e6a4c", "#3c4632"],
  oiranGloss: "#6a6080",
  oiranCloud: ["#ffe680", "#f0c040"],
  oiranObi: ["#a8e07a", "#62b04a", "#3c7e34", "#4a78d8"],
  // The animals: a red fox, sika deer and Japanese macaques.
  fox: ["#e0742e", "#2b2420", "#fbf3e6", "#2b2420", "#fbf3e6"],
  canid: { R: "#6e2c2c", howl: "#5f6f84", dark: false },
  sika: ["#a8683e", "#5e3a22", "#f6ecda", "#d9c0a0"],
  monkey: ["#a89a88", "#857664", "#e8857a"],
  primate: { R: "#8c3b3b", f: "#fff6e6", song: "#7a5a3a", dark: false },
  tanuki: ["#8a7a62", "#2a2420", "#e2d6be", "#1e1a18", "#2e2620"],
  sparrow: {
    C: "#8a8680",
    H: "#8a5a36",
    E: "#1a1a1a",
    K: "#3a3430",
    T: "#5a3e28",
    b: "#6a4a30",
    B: "#8a6040",
    l: "#d8d0c2",
    t: "#a07048",
    p: "#f0e8dc",
    d: "#7a5a3c",
  },
  swallow: {
    C: "#22305a",
    H: "#b8482a",
    E: "#141414",
    K: "#141414",
    T: "#1c2648",
    b: "#1c2648",
    B: "#2a3a6a",
    l: "#efe4d0",
    t: "#22305a",
    p: "#22305a",
    d: "#141c38",
  },
  whiteeye: {
    C: "#8aa83a",
    H: "#e8d040",
    E: "#141414",
    K: "#3a3a30",
    T: "#5e7a2a",
    b: "#6a8a30",
    B: "#7e9c36",
    l: "#e6e2d0",
    t: "#9ab84a",
    p: "#a8c45a",
    d: "#5a7428",
    W: "#ffffff",
  },
  owl: ["#b4a894", "#7c6e5e", "#efe8dc", "#2a221c", "#e0b040"],
  glow: null,
};

const DARK = {
  soil: ["#4a4256", "#40394c", "#353042"],
  street: ["#4a4256", "#40394c", "#353042"],
  gravel: ["#625a72", "#2a2434"],
  slab: ["#5e5a7a", "#534f6e", "#47435f", "#7c78a2"],
  joint: "#29253a",
  earth: ["#2e2836", "#262030", "#1e1a28"],
  line: "rgba(255, 255, 255, 0.1)",
  wet: "#1c140a",
  water: ["#5cc0f2", "#a7defa", "#ffffff"],
  haze: "#17152e",
  grass: ["#4f7a6a", "#3c6258"],
  rock: ["#4a4670", "#3a365c", "#2c2948", "#1f1c36"],
  moss: ["#3f5f70", "#334e62", "#283e52"],
  falls: ["#e8f2ff", "#a9c8f0", "#6f8fd0"],
  spire: ["#5a5888", "#48467a", "#383666", "#2a2852"],
  roof: ["#5058a8", "#3c4288", "#2a2e68", "#1c1e4a"],
  wall: ["#b9b0d8", "#958cbb"],
  band: ["#2c2e66", "#202250"],
  lattice: "#ffd27a",
  window: "#ffd27a",
  ashlar: ["#5e5880", "#4a4468", "#383252"],
  balcony: ["#8a58c4", "#6a3ea2", "#4a2a78"],
  gold: "#ffcf5a",
  goldShade: "#c9962c",
  red: ["#d0443f", "#9a2f34", "#5e1d2a"],
  paper: ["#ff9a66", "#e0583e"],
  pad: ["#ffc8f0", "#ef9fe0", "#cc74cc", "#9a55ae", "#6c3a8a"],
  padBloom: ["#ffe0f6", "#ffb8ea", "#f08cd8", "#c064bc", "#8a4498"],
  trunk: ["#6e5872", "#52405a", "#3a2c44", "#281e32"],
  peak: ["#56588e", "#44467a", "#b6b4e0"],
  pagoda: ["#a84150", "#7a2e44", "#a49cc8"],
  hill: ["#4a6a82", "#3a5872", "#2c465e", "#22384e"],
  range: ["#4a4880", "#3e3c72", "#343264", "#8a86c4"],
  foot: ["#3e6070", "#335262", "#2a4554", "#203846"],
  blossom: ["#f0c4ec", "#d39ade", "#a974c8"],
  cloudWhite: ["#8a88c4", "#5c5aa0", "#4a4888", "#3a3870"],
  cloudCream: ["#a49ac8", "#6a5a9a", "#584a88", "#b8a070"],
  cloudPink: ["#b496cc", "#7a5a98", "#62487e", "#4e3a68"],
  cloudBlue: ["#8696b8", "#4e5a7a", "#3e4866", "#303852"],
  tile: ["#3e4478", "#2e3262", "#20234a"],
  tileTeal: ["#2f5f6a", "#244c58", "#1a3846"],
  tileGreen: ["#3a5a5a", "#2c4848", "#203838"],
  tilePurple: ["#5a4888", "#463870", "#342858"],
  thatch: ["#8a7a6a", "#6e5f54", "#4f4440"],
  wood: ["#5a4250", "#42303e", "#2c2030"],
  plaster: ["#a49cc8", "#857ead"],
  noren: ["#2c3266", "#a49cc8"],
  stone: ["#6a6690", "#55517a", "#3e3b5e"],
  sakura: ["#f0c4e8", "#d89ad8", "#b273c0", "#8a52a0"],
  momiji: ["#c97a8a", "#a85068", "#843a58", "#5e2a48"],
  pine: ["#4f7a7a", "#3c6268", "#2c4a56", "#203846"],
  bamboo: ["#5f8a7a", "#46706a", "#335454"],
  bark: ["#5a4656", "#443444", "#302434"],
  petal: ["#e8b4dc", "#c890c8"],
  lantern: ["#ffe2a0", "#ffb35a", "#a8442e"],
  hanabi: [
    ["#ffe08a", "#ffa040"],
    ["#ff7a68", "#e8402e"],
    ["#ffb0d8", "#f478b4"],
    ["#ffffff", "#fff0c8"],
    ["#a0c8ff", "#5a8cff"],
    ["#a8ffb0", "#48d880"],
  ],
  hat: { y: "#c8b070", Y: "#a08850", r: "#a83040", b: "#b89a60", d: "#7a6448" },
  skin: ["#d6bcc8", "#b89aac", "#93788e"],
  hair: ["#241c30", "#18121f"],
  kimono: ["#b4608a", "#94466e", "#6e3254"],
  obi: ["#c8a050", "#a07c38"],
  parasol: ["#b8505a", "#963c48", "#6a2a38"],
  indigo: ["#4a5a98", "#3a4880", "#2a3462"],
  samurai: ["#3e3a5e", "#2e2a48", "#201d36"],
  hakama: ["#6a6888", "#545270", "#3e3c58"],
  child: ["#b84a5a", "#963a4a", "#6e2a3a"],
  armour: ["#b8424a", "#8e2c38", "#5e1c2a"],
  kabuto: ["#3e3c58", "#2e2c44", "#201e32"],
  lacing: ["#d8b060", "#a07c38"],
  straw: ["#a8987a", "#8a7a62", "#68584a"],
  cloth: ["#b0a8c8", "#9088a8"],
  steel: ["#9a9cc0", "#74769a"],
  ninja: ["#5c5a88", "#26243a", "#151424"],
  sash: ["#4656b0", "#2e3880"],
  glint: "#eaf6ff",
  kunoichi: ["#ffa8d2", "#e05ea2", "#a03676"],
  kunoichiSash: ["#fbe0f0", "#d0a8c8"],
  oiran: ["#d8a8c0", "#b8809c", "#94607e"],
  oiranHem: ["#c8b0e0", "#8a64b0", "#62448a"],
  oiranRobe: ["#b84a4c", "#963036", "#6c2028"],
  oiranLining: ["#5c3078", "#3a1c54"],
  bell: ["#70766a", "#525a4c", "#383e36"],
  oiranGloss: "#4e4664",
  oiranCloud: ["#d8c070", "#b89838"],
  oiranObi: ["#86b868", "#4e8c40", "#30642c", "#3c5ea8"],
  fox: ["#c8683a", "#241c1e", "#ddd4c8", "#241c1e", "#ddd4c8"],
  canid: { R: "#3a2226", howl: "#e4ecf8", dark: true },
  sika: ["#8a5a3a", "#4a3022", "#d8ccba", "#bca88a"],
  monkey: ["#9a8c7c", "#7a6c5c", "#c87870"],
  primate: { R: "#4a2a30", f: "#c8c0b4", song: "#e8d4a8", dark: true },
  tanuki: ["#7a6e5c", "#1c1816", "#c4b8a2", "#141010", "#221c18"],
  sparrow: {
    C: "#5a5860",
    H: "#5a4232",
    E: "#141414",
    K: "#2a2628",
    T: "#3e2e24",
    b: "#4a382c",
    B: "#5e4a3a",
    l: "#8a8690",
    t: "#6a5442",
    p: "#9a96a0",
    d: "#4e3e30",
  },
  swallow: {
    C: "#1c2440",
    H: "#6e3a30",
    E: "#101010",
    K: "#101010",
    T: "#181e36",
    b: "#181e36",
    B: "#222c4c",
    l: "#8a8690",
    t: "#1c2440",
    p: "#1c2440",
    d: "#10162a",
  },
  whiteeye: {
    C: "#5a7040",
    H: "#a89a48",
    E: "#101010",
    K: "#2a2a24",
    T: "#3e5030",
    b: "#465a32",
    B: "#526a38",
    l: "#9a96a4",
    t: "#647e44",
    p: "#6e8a4a",
    d: "#3a4a2a",
    W: "#c8c4d8",
  },
  owl: ["#9a8e80", "#6a5e52", "#d8d0c4", "#141010", "#c09a40"],
  glow: "#ffb84d",
};

// Draws only at night: a soft warm patch round a light. It keeps the plant's own fade-in.
function halo(g, x, y, w, h, a = 0.3) {
  if (!g.pal.glow) return;
  const was = g.ctx.globalAlpha;
  g.ctx.globalAlpha = was * a;
  rect(g, g.pal.glow, x, y, w, h);
  g.ctx.globalAlpha = was;
}

// Draws a plant at opacity s, so it fades in as it grows.
function grown(g, s, draw) {
  g.ctx.globalAlpha = s;
  draw();
  g.ctx.globalAlpha = 1;
}

// ---- The sky and the far layer ---------------------------------------------------------------

// The clouds drift across the page in three layers, each wrapping round past the edges: far ones
// small, slow and pale; middle ones medium; near ones big and faster. Each has its own colour: by
// day white, cream with a warm gold edge, pink-tinged or blue-grey; at night indigo, violet or
// slate with a pale moonlit top. Under reduced motion they stand still.
const CLOUD_TINTS = ["cloudWhite", "cloudCream", "cloudPink", "cloudBlue"];
const CLOUDS = {
  cloudFar: { w: [10, 18], speed: 0.8, lift: [74, 104] },
  cloudMid: { w: [18, 30], speed: 1.6, lift: [56, 92] },
  cloudNear: { w: [28, 46], speed: 2.6, lift: [42, 80] },
};

// A puffy cloud: round heaps on a flat base, lit on top, shaded underneath, with a rim row in the
// tint's fourth tone (gold on the cream clouds). Soft over the page's middle. Its shape never
// changes, so it is kept as a bitmap and only slid along (still()).
function puffCloud(g, p, s, base, kind) {
  const spec = CLOUDS[kind];
  const w = Math.round(spec.w[0] + (spec.w[1] - spec.w[0]) * p.scale);
  const speed = spec.speed * (0.8 + (p.seed % 5) / 10);
  const span = g.cols + w * 2 + 20;
  const x = Math.round(wrap(p.x + g.time * speed, span)) - w - 10;
  const lift = spec.lift[0] + (p.seed % (spec.lift[1] - spec.lift[0]));
  const y = base - Math.min(lift, base - 16); // never so high that its heaps are cut off
  const soft = 0.6 + 0.4 * clearing(x + w / 2, g.cols);
  g.ctx.globalAlpha = s * soft;
  still(g, p, `${kind}:${y}`, (h, dx) => cloudShape(h, p, w, y, dx), x);
  g.ctx.globalAlpha = 1;
}

function cloudShape(g, p, w, y, x) {
  const c = g.pal[p.species ?? "cloudWhite"];
  const heaps = Math.max(2, Math.round(w / 8));
  for (let i = 0; i < heaps; i += 1) {
    const cx = x + Math.round(((i + 0.5) * w) / heaps);
    const mid = Math.abs(i - (heaps - 1) / 2) < 0.6;
    const r = Math.max(2, Math.round((w / 40) * (5 + hash(i, p.seed, 2) * 3 + (mid ? 5 : 0))));
    for (let dy = -r; dy <= 0; dy += 1) {
      const half = Math.round(Math.sqrt(r * r - dy * dy) * 1.1);
      for (let dx = -half; dx <= half; dx += 1) {
        const shade = dy > -2 ? 2 : dx > half * 0.45 && dy > -r * 0.6 ? 1 : 0;
        rect(g, c[shade], cx + dx, y + dy, 1, 1);
      }
    }
  }
  rect(g, c[2], x - 2, y, w + 4, 1);
  rect(g, c[3], x, y + 1, w, 1);
}

function cloudFar(g, p, s, base) {
  puffCloud(g, p, s, base, "cloudFar");
}

function cloudMid(g, p, s, base) {
  puffCloud(g, p, s, base, "cloudMid");
}

function cloudNear(g, p, s, base) {
  puffCloud(g, p, s, base, "cloudNear");
}

// ---- The mountains -----------------------------------------------------------------------------

// Four bands of mountains, from far to near, each its own element. Every band is placed by the
// page width alone, so the layout is the same on every load, and each is lower toward the middle
// of the page, so the sign-in card has open sky above it.
//   rangeFar  the farthest: tall, pale, jagged peaks, some with snow, deep in the haze.
//   ridge     steep blue-grey ridges with mossy ledges and small pines on their tops.
//   hillMid   rounded forested hills, green with darker tree tops and a few sakura.
//   foothill  low green foothills just behind the town; at night a few farm lights glow on them.
const BANDS = {
  rangeFar: { layer: -1, z: -2.5, step: 52, start: 0.1, tall: [58, 84], half: [30, 44] },
  ridge: { layer: -1, z: -1.5, step: 44, start: 0.45, tall: [38, 58], half: [16, 24] },
  hillMid: { layer: 0, z: -2.5, step: 38, start: 0.2, tall: [24, 36], half: [20, 30] },
  foothill: { layer: 0, z: -0.5, step: 30, start: 0.7, tall: [10, 18], half: [18, 26] },
};

// Smooth noise along a ridge: random heights every `span` px, eased between, so the outline rolls
// instead of jittering from one column to the next.
function rolling(x, span, seed) {
  const i = Math.floor(x / span);
  const t = x / span - i;
  const e = t * t * (3 - 2 * t);
  return hash(i, 11, seed) * (1 - e) + hash(i + 1, 11, seed) * e - 0.5;
}

// A mountain's height at `u` (-1 to 1 across it), as a share of its full height. A `sharp` one is a
// main peak with a lower shoulder peak on each side; a round one is a dome. Both roll a little.
function ridgeline(u, sharp, x, seed) {
  if (sharp) {
    const peak = (c, w, h) => h * Math.max(0, 1 - Math.abs(u - c) / w) ** 1.2;
    const side = (hash(seed, 2, 5) - 0.5) * 0.3;
    const shape = Math.max(peak(side, 1, 1), peak(-0.5, 0.55, 0.62), peak(0.52, 0.5, 0.56));
    return Math.max(0, shape + 0.12 * rolling(x, 5, seed) + 0.05 * rolling(x, 2, seed + 3));
  }
  return Math.max(0, Math.sqrt(Math.max(0, 1 - u * u)) + 0.08 * rolling(x, 7, seed));
}

// Size of one mountain from the band's ranges, the same on every load: picked by its place.
function mountainSize(g, p, band) {
  const { tall, half } = BANDS[band];
  const n = hash(p.x, 3, 17);
  const low = 0.3 + 0.7 * clearing(p.x, g.cols) ** 1.5;
  return {
    tall: Math.round((tall[0] + (tall[1] - tall[0]) * n) * low),
    half: Math.round(half[0] + (half[1] - half[0]) * hash(p.x, 5, 23)),
  };
}

// Fills one mountain column by column, lit from the left: the face that rises to the right takes
// the light tone, the face that falls takes the shade.
function mountain(g, p, s, base, band, sharp, paintColumn) {
  const { tall, half } = mountainSize(g, p, band);
  const top = Math.max(8, base - tall);
  grown(g, s, () => {
    for (let dx = -half; dx <= half; dx += 1) {
      const x = p.x + dx;
      const h = Math.min(base - top, Math.round(tall * ridgeline(dx / half, sharp, x, p.x)));
      if (h <= 0) continue;
      const next = Math.round(tall * ridgeline((dx + 1) / half, sharp, x + 1, p.x));
      const face = next > h ? 0 : next < h ? 2 : 1;
      paintColumn(x, base - h, h, face, dx / half);
    }
  });
}

// The farthest peaks: pale and jagged, the tallest capped with snow.
function rangeFar(g, p, s, base) {
  const { range } = g.pal;
  const { tall } = mountainSize(g, p, "rangeFar");
  mountain(g, p, s, base, "rangeFar", true, (x, y, h, face) => {
    for (let dy = 0; dy < h; dy += 1) {
      const snow = tall > 50 && h - dy > tall * 0.72 && dy < 6 + (hash(x, 1, 9) < 0.5 ? 1 : 0);
      rect(g, snow ? range[3] : range[face], x, y + dy, 1, 1);
    }
  });
}

// The steep ridges: blue-grey rock with mossy green ledges and small pines along the top.
function ridge(g, p, s, base) {
  const { rock, moss, pine } = g.pal;
  mountain(g, p, s, base, "ridge", true, (x, y, h, face) => {
    for (let dy = 0; dy < h; dy += 1) {
      const n = hash(x, y + dy, 31);
      const ledge = (y + dy) % 7 === 0 && n < 0.55;
      const green = dy < 3 || ledge || (dy < 6 && n < 0.35);
      rect(g, green ? moss[Math.min(2, face)] : rock[face], x, y + dy, 1, 1);
    }
    if (hash(x, 2, 41) < 0.22) {
      rect(g, pine[2], x - 1, y - 1, 3, 1);
      rect(g, pine[1], x, y - 2, 1, 1);
    }
  });
}

// Rounded hills under forest: green slopes dotted with darker tree tops, a sakura here and there.
function hillMid(g, p, s, base) {
  const { hill, sakura } = g.pal;
  mountain(g, p, s, base, "hillMid", false, (x, y, h, face) => {
    for (let dy = 0; dy < h; dy += 1) {
      const n = hash(x, y + dy, 13);
      let tone = face === 0 ? 0 : face === 1 ? 1 : 2;
      if (dy === 0) tone = Math.max(0, tone - 1);
      else if (n < 0.18) tone = Math.min(3, tone + 1);
      rect(g, hill[tone], x, y + dy, 1, 1);
    }
    const t = hash(x, 4, 57);
    if (t < 0.12) rect(g, hill[3], x, y - 1, 1, 1);
    else if (t > 0.965) {
      rect(g, sakura[1], x - 1, y - 1, 3, 1);
      rect(g, sakura[0], x, y - 2, 1, 1);
    }
  });
}

// Low foothills just behind the town; at night a few farm windows glow on their slopes.
function foothill(g, p, s, base) {
  const { foot, glow } = g.pal;
  mountain(g, p, s, base, "foothill", false, (x, y, h, face) => {
    for (let dy = 0; dy < h; dy += 1) {
      const n = hash(x, y + dy, 71);
      const tone = dy === 0 ? 0 : n < 0.15 ? 3 : face === 2 ? 2 : 1;
      rect(g, foot[tone], x, y + dy, 1, 1);
    }
    if (glow && h > 4 && hash(x, 6, 83) < 0.05) {
      halo(g, x - 1, y + 2, 3, 3, 0.35);
      rect(g, glow, x, y + 3, 1, 1);
    }
  });
}

// A small house far away on a hillside, sitting p.lift rows up the slope: a pale wall with one
// window (lit warm at night) under a tiled roof in one of the town's colours, or a farmhouse under
// thatch. p.scale makes the farther ones smaller.
function farHouse(g, p, s, base) {
  const { plaster, wood, thatch, window: win, glow } = g.pal;
  const k = p.scale;
  const w = Math.max(4, Math.round((7 + (p.seed % 3)) * k));
  const wall = Math.max(2, Math.round(3 * k));
  const roofRows = Math.max(2, Math.round((p.species ? 3 : 4) * k));
  const x = p.x - (w >> 1);
  const y = base - p.lift;
  grown(g, s, () => {
    rect(g, plaster[0], x, y - wall, w, wall);
    rect(g, plaster[1], x + w - 1, y - wall, 1, wall);
    rect(g, wood[2], x, y - 1, w, 1);
    const wx = x + 1 + (p.seed % Math.max(1, w - 3));
    if (glow) halo(g, wx - 1, y - wall - 1, 3, 3, 0.4);
    rect(g, glow ?? win, wx, y - wall + (wall > 2 ? 1 : 0), 1, 1);
    const tone = p.species ? g.pal[p.species] : thatch;
    for (let r = 0; r < roofRows; r += 1) {
      const inset = p.species ? r : Math.round(r * 1.4);
      const span = w + 2 - inset * 2;
      if (span <= 0) break;
      rect(g, tone[r === 0 ? 2 : r === roofRows - 1 ? 0 : 1], x - 1 + inset, y - wall - 1 - r, span, 1);
    }
  });
}

// Sows the far houses on the hills: a few on each green hill and foothill toward the sides, one now
// and then up on a far ridge, each set onto its hill's slope. Placed by the page width alone.
function sowFarHouses(plants, rand, cols, hills) {
  const g = { cols };
  for (const { kind, x: hx } of hills) {
    if (clearing(hx, cols) < 0.2) continue;
    const band = BANDS[kind];
    const { tall, half } = mountainSize(g, { x: hx }, kind);
    const sharp = kind === "ridge";
    const count = sharp ? (hash(hx, 1, 61) < 0.4 ? 1 : 0) : 1 + Math.floor(hash(hx, 2, 61) * 3);
    for (let i = 0; i < count; i += 1) {
      const dx = Math.round((hash(hx + i * 37, 3, 67) - 0.5) * half * (sharp ? 0.4 : 1.1));
      const lift = Math.round(tall * ridgeline(dx / half, sharp, hx + dx, hx)) - (sharp ? 2 : 1);
      if (lift < 2) continue;
      plants.push(
        makePlant(rand, "farHouse", hx + dx, {
          layer: band.layer,
          z: band.z + 0.1,
          lift,
          born: 2,
          scale: kind === "foothill" ? 1 : kind === "hillMid" ? 0.8 : 0.6,
          species: hash(hx + i * 37, 5, 71) < 0.35 ? undefined : ROOFS[Math.floor(hash(hx + i * 37, 7, 73) * 4)],
        }),
      );
    }
  }
}

// The thin pale needle peak far behind, with snow on its point.
function needle(g, p, s, base) {
  const { peak } = g.pal;
  const tall = Math.min(Math.round(84 * p.scale), base - 8);
  grown(g, s, () => {
    for (let dy = 0; dy < tall; dy += 1) {
      const u = dy / tall;
      const half = Math.round(6 * (1 - u) ** 0.9);
      for (let dx = -half; dx <= half; dx += 1) {
        const snow = dy > tall - 10 && hash(dx, dy, 3) < 0.85;
        rect(g, snow ? peak[2] : dx < 0 ? peak[0] : peak[1], p.x + dx, base - dy, 1, 1);
      }
    }
  });
}

// A green karst hill: steep sides, a round wooded top, lit from the left. Some are crowned with a
// sakura in flower.
function karst(g, p, s, base) {
  const { hill: c, blossom } = g.pal;
  const tall = Math.round(52 * p.scale * clearing(p.x, g.cols));
  const half = Math.round(8 + 5 * p.scale);
  const x = p.x;
  grown(g, s, () => {
    for (let dy = 0; dy < tall; dy += 1) {
      const u = dy / tall;
      const w = Math.round(half * Math.sqrt(Math.max(0, 1 - u ** 3)) * (1 - 0.2 * u));
      for (let dx = -w; dx <= w; dx += 1) {
        const n = hash(dx, dy, x);
        let tone = dx < -w * 0.3 ? 0 : dx < w * 0.4 ? 1 : 2;
        // Clumps of trees: a darker pixel here and there along the tone edges and on the face.
        if (n < 0.08 || (n < 0.3 && Math.abs(dx + w * 0.3) < 1.5)) tone = Math.min(3, tone + 1);
        rect(g, c[tone], x + dx, base - dy, 1, 1);
      }
    }
    if (p.seed % 3 === 0) {
      for (let dy = 0; dy < 5; dy += 1) {
        const w = [3, 5, 5, 4, 2][dy];
        for (let dx = -w; dx <= w; dx += 1) {
          rect(g, blossom[hash(dx, dy, x) < 0.3 ? 2 : dy < 2 ? 0 : 1], x + dx + 2, base - tall - 4 + dy, 1, 1);
        }
      }
    }
  });
}

// A red five-tier pagoda with a gold spire. Its windows glow at night.
function pagoda(g, p, s, base) {
  const { pagoda: c, gold, roof } = g.pal;
  const x = p.x;
  grown(g, s, () => {
    let y = base - 4;
    for (let tier = 0; tier < 5; tier += 1) {
      const half = 6 - tier;
      rect(g, c[2], x - half + 2, y - 3, half * 2 - 3, 3);
      rect(g, c[1], x - half + 2, y - 3, 1, 3);
      halo(g, x - 1, y - 3, 3, 2);
      if (g.pal.glow) rect(g, g.pal.window, x, y - 2, 1, 1);
      rect(g, roof[2], x - half, y - 4, half * 2 + 1, 1);
      rect(g, c[0], x - half + 1, y - 5, half * 2 - 1, 1);
      rect(g, c[0], x - half - 1, y - 5, 1, 1);
      rect(g, c[0], x + half + 1, y - 5, 1, 1);
      y -= 6;
    }
    rect(g, gold, x, y - 5, 1, 6);
  });
}

// ---- The landmark: the cliff, the castle, the pine, the shrine and falls, the bridges ----------

// A tall grey rock pillar behind the town: a column that tapers a little, split by cracks, lit
// from the left, with ledges where small pines grow.
function spire(g, p, s, base) {
  const { spire: c, pad, trunk } = g.pal;
  const x = p.x;
  const tall = Math.min(Math.round((50 + (p.seed % 40)) * clearing(x, g.cols)), base - 8);
  const half = 5 + (p.seed % 3);
  grown(g, s, () => {
    for (let dy = 0; dy < tall; dy += 1) {
      const w = Math.max(2, Math.round(half * (1 - 0.35 * (dy / tall))));
      const top = dy > tall - 4 ? Math.max(1, Math.round(w * (1 - (dy - (tall - 4)) / 5))) : w;
      for (let dx = -top; dx <= top; dx += 1) {
        const side = dx / top;
        let tone = side < -0.4 ? 0 : side < 0.3 ? 1 : 2;
        if (hash(dx, dy >> 2, x) < 0.12) tone = 3; // a crack
        if (dy % 13 === 7 && side < 0.2) tone = 0; // a ledge catching the light
        rect(g, c[tone], x + dx, base - dy, 1, 1);
      }
    }
    for (const [dy, dir] of [
      [Math.round(tall * 0.55), -1],
      [Math.round(tall * 0.8), 1],
    ]) {
      const w = Math.round(half * (1 - 0.35 * (dy / tall)));
      const lx = x + dir * (w + 1);
      rect(g, trunk[2], lx, base - dy - 2, 1, 3);
      rect(g, pad[1], lx - 3 + dir, base - dy - 4, 6, 1);
      rect(g, pad[0], lx - 2 + dir, base - dy - 5, 4, 1);
      rect(g, pad[3], lx - 2 + dir, base - dy - 3, 4, 1);
    }
  });
}

// The dark rock under the castle: a slim column that flares at its foot, lit from the left, with
// moss on its ledges.
function cliff(g, p, s, base) {
  const { rock, moss } = g.pal;
  const top = base - CLIFF_ROWS;
  grown(g, s, () => {
    for (let y = top; y <= base; y += 1) {
      const u = (y - top) / CLIFF_ROWS;
      const half = Math.round(17 + 4 * u + 9 * u ** 4 + (hash(y >> 1, 0, 9) - 0.5) * 2);
      for (let dx = -half; dx <= half; dx += 1) {
        const side = dx / half;
        let tone = side < -0.5 ? 0 : side < 0.15 ? 1 : side < 0.65 ? 2 : 3;
        if (hash(dx >> 1, y >> 2, 5) < 0.16) tone = Math.min(3, tone + 1);
        let colour = rock[tone];
        if (hash(dx >> 2, y, 7) < 0.08) colour = moss[side < 0 ? 0 : side < 0.5 ? 1 : 2];
        rect(g, colour, p.x + dx, y, 1, 1);
      }
    }
  });
}

// One roof: a dark eave, sloping faces, ends that sweep up to gold tips, small red paper lanterns
// hanging under the eave (they glow at night), and, on some, a gable on the roof face: "kara" is
// the curved bow gable, "chidori" the pointed one.
function roof(g, cx, y, eave, gable) {
  const { roof: r, gold, goldShade, paper, wall } = g.pal;
  rect(g, r[3], cx - eave, y, eave * 2 + 1, 1);
  rect(g, r[2], cx - eave + 1, y - 1, eave * 2 - 1, 1);
  rect(g, r[1], cx - eave + 3, y - 2, eave * 2 - 5, 1);
  rect(g, r[0], cx - eave + 5, y - 3, eave * 2 - 9, 1);
  for (const d of [-1, 1]) {
    rect(g, r[2], cx + d * (eave + 1), y - 1, 1, 1);
    rect(g, r[2], cx + d * (eave + 2), y - 2, 1, 1);
    rect(g, gold, cx + d * (eave + 2), y - 3, 1, 1);
  }
  for (let dx = -eave + 2; dx <= eave - 2; dx += 4) {
    halo(g, cx + dx - 1, y + 1, 3, 3, 0.35);
    rect(g, paper[0], cx + dx, y + 1, 1, 1);
    rect(g, paper[1], cx + dx, y + 2, 1, 1);
  }
  if (gable === "kara") {
    for (const [dy, half, colour] of [
      [4, 5, r[1]],
      [5, 4, r[1]],
      [6, 3, r[2]],
    ]) {
      rect(g, colour, cx - half, y - dy, half * 2 + 1, 1);
      rect(g, goldShade, cx - half, y - dy, 1, 1);
      rect(g, goldShade, cx + half, y - dy, 1, 1);
    }
    rect(g, gold, cx - 1, y - 5, 3, 1);
    rect(g, gold, cx, y - 7, 1, 1);
  } else if (gable === "chidori") {
    for (let i = 0; i < 4; i += 1) {
      const half = 4 - i;
      rect(g, r[2], cx - half, y - 4 - i, half * 2 + 1, 1);
      if (half > 1) rect(g, wall[0], cx - half + 1, y - 4 - i, half * 2 - 1, 1);
    }
    rect(g, gold, cx, y - 8, 1, 1);
  }
}

// One storey: white walls with gold lattice windows, an indigo band below, darker posts at the
// corners and a shaded right side. The windows glow at night.
function storey(g, cx, y, half, rows) {
  const { wall, band, lattice, window: win, glow } = g.pal;
  const top = y - rows + 1;
  rect(g, wall[0], cx - half, top, half * 2 + 1, rows);
  rect(g, wall[1], cx + half - 1, top, 2, rows);
  rect(g, band[0], cx - half, y - 1, half * 2 + 1, 2);
  rect(g, band[1], cx + half - 1, y - 1, 2, 2);
  rect(g, band[1], cx - half, top, 1, rows);
  rect(g, band[1], cx + half, top, 1, rows);
  for (let dx = -half + 2; dx <= half - 3; dx += 4) {
    halo(g, cx + dx - 1, top, 4, 4, 0.35);
    rect(g, lattice, cx + dx, top + 1, 2, 2);
    if (glow) rect(g, win, cx + dx, top + 1, 2, 2);
    else rect(g, win, cx + dx + 1, top + 2, 1, 1);
  }
}

// The castle on the cliff top: a stone base, a purple-railed balcony round the first storey, then
// five storeys, each narrower, under their own roofs and gables, with gold finials on the ridge.
function castle(g, p, s, base) {
  const { ashlar, balcony, gold, goldShade, roof: r } = g.pal;
  const cx = p.x;
  const top = base - CLIFF_ROWS;
  grown(g, s, () => {
    for (let i = 0; i < 5; i += 1) {
      const half = 18 - Math.round(i * 0.6);
      for (let dx = -half; dx <= half; dx += 1) {
        const joint = (dx + (i % 2) * 2) % 4 === 0;
        rect(g, joint ? ashlar[2] : dx < -half * 0.3 ? ashlar[0] : ashlar[1], cx + dx, top - 1 - i, 1, 1);
      }
    }
    const tiers = [
      { half: 15, rows: 7, eave: 18, gable: "kara" },
      { half: 12, rows: 6, eave: 15, gable: "chidori" },
      { half: 10, rows: 6, eave: 13, gable: "kara" },
      { half: 7, rows: 5, eave: 10, gable: null },
      { half: 5, rows: 5, eave: 8, gable: null },
    ];
    let y = top - 6;
    tiers.forEach((tier, i) => {
      storey(g, cx, y, tier.half, tier.rows);
      if (i === 0) {
        const w = tier.half + 3;
        rect(g, balcony[2], cx - w, y + 1, w * 2 + 1, 1);
        rect(g, balcony[0], cx - w, y - 2, w * 2 + 1, 1);
        for (let dx = -w; dx <= w; dx += 2) rect(g, balcony[1], cx + dx, y - 1, 1, 2);
      }
      roof(g, cx, y - tier.rows, tier.eave, tier.gable);
      y -= tier.rows + (tier.gable ? 6 : 4);
    });
    // The top ridge with its two gold finials, curled like leaping fish.
    rect(g, r[3], cx - 6, y + 3, 13, 1);
    for (const d of [-1, 1]) {
      const fx = cx + d * 6;
      rect(g, gold, fx, y + 1, 1, 2);
      rect(g, gold, fx - d, y, 1, 1);
      rect(g, goldShade, fx + d, y + 2, 1, 1);
    }
  });
}

// The pine's trunk, as points (across, up) from its root behind the castle's right side, on the
// cliff top: it rises with a twist, leans over the castle and reaches out to the left, where its
// end droops. Hand-placed, so it reads as an old pine rather than a geometric curve.
const TRUNK = [
  [14, 0],
  [18, -12],
  [14, -25],
  [19, -38],
  [15, -52],
  [5, -63],
  [-10, -70],
  [-27, -70],
  [-41, -64],
  [-51, -54],
];

// Branches off the trunk: where they leave it (an index into TRUNK), the points they run through,
// and the pad of needles at their end: [across, up, width, seed].
const BRANCHES = [
  {
    from: 3,
    path: [
      [27, -46],
      [35, -49],
    ],
    w: 4,
    pad: [38, -54, 28, 3],
  },
  {
    from: 4,
    path: [
      [11, -66],
      [14, -77],
    ],
    w: 4,
    pad: [12, -83, 32, 5],
  },
  {
    from: 6,
    path: [
      [-17, -79],
      [-25, -84],
    ],
    w: 3,
    pad: [-26, -90, 28, 7],
  },
  { from: 7, path: [[-31, -76]], w: 3, pad: [-36, -77, 34, 11] },
  { from: 9, path: [[-55, -50]], w: 2, pad: [-56, -51, 26, 13] },
];

// A run of bark from a to b, w0 to w1 wide: lit on the left, shaded on the right, with grooves that
// spiral round it, so the trunk reads as twisted.
function bark(g, [x0, y0], [x1, y1], w0, w1) {
  const { trunk: k } = g.pal;
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  for (let i = 0; i <= steps; i += 1) {
    const s = i / steps;
    const w = Math.max(2, Math.round(w0 + (w1 - w0) * s));
    const x = Math.round(x0 + (x1 - x0) * s);
    const y = Math.round(y0 + (y1 - y0) * s);
    for (let j = 0; j < w; j += 1) {
      const u = j / (w - 1);
      let tone = u < 0.25 ? 0 : u < 0.7 ? 1 : 2;
      if (w > 3 && (j + Math.floor(y / 3)) % 4 === 0) tone = Math.min(3, tone + 1);
      rect(g, k[tone], x - (w >> 1) + j, y, 1, 1);
    }
  }
}

// A flat, cloud-like pad of needles with ragged edges: a wide lower tier, darker underneath, then
// smaller tiers on top whose upper edges catch the light, with needle tips poking up.
function needlePad(g, cx, cy, w, seed, sway, bloom = 0) {
  const { pad: green, padBloom } = g.pal;
  // As it blossoms, little clusters of the pad turn pink, more of them the further it has bloomed.
  const c = (tone, x, y) => (bloom > 0 && hash(x >> 1, y >> 1, seed + 17) < bloom ? padBloom : green)[tone];
  const tiers = [
    [0, 0, w, Math.max(4, Math.round(w / 4))],
    [Math.round((hash(seed, 1, 3) - 0.5) * w * 0.3), -3, Math.round(w * 0.68), Math.max(3, Math.round(w / 5))],
    [Math.round((hash(seed, 2, 3) - 0.5) * w * 0.3), -5, Math.round(w * 0.36), 3],
  ];
  for (const [ox, oy, size, h] of tiers) {
    for (let y = 0; y < h; y += 1) {
      const ny = (y + 0.5 - h / 2) / (h / 2);
      const ragged = (hash(y, seed, oy + 5) - 0.5) * 3;
      const half = Math.round((size / 2) * Math.sqrt(Math.max(0, 1 - ny * ny * 0.6)) + ragged);
      for (let dx = -half; dx <= half; dx += 1) {
        const n = hash(dx, y + oy, seed);
        if (Math.abs(dx) > half - 2 && n < 0.35) continue; // a ragged edge, sky showing through
        let tone = y === h - 1 ? 4 : y === h - 2 ? 3 : n < 0.3 ? 1 : 2;
        if (y === 0) tone = n < 0.4 ? 0 : 1;
        rect(g, c(tone, dx, y + oy), cx + ox + dx + (y < 2 ? sway : 0), cy + oy + y, 1, 1);
      }
      if (y === 0) {
        for (let dx = -half + 1; dx < half; dx += 1) {
          if (hash(dx, 7, seed + oy) < 0.25) rect(g, c(0, dx, oy - 1), cx + ox + dx + sway, cy + oy - 1, 1, 1);
        }
      }
    }
  }
}

// The giant pine: the twisting trunk, its branches forking off it, and a needle pad at the end of
// each, the trunk's own end drooping on the left. Pads are drawn last, so the branches reach into
// them. p.reach narrows it on a narrow page, so it keeps out of the middle, and on a short page it
// is drawn lower, so its top pads stay on the page instead of being cut off at the top edge.
const PINE_ROWS = 98; // from the cliff top to the top of the highest pad, at full height
// The giant pine blossoms as the garden grows: its needle pads are green until the fourth watering,
// then little clusters of blossom open on them with each watering, until they are all sakura pink
// at the eighth. p.shown eases between waterings, so the blossom opens slowly rather than at once.
const BLOOM_FROM = 3;
const BLOOM_TO = 8;
function bloomOf(p) {
  return smooth(clamp((p.shown - BLOOM_FROM) / (BLOOM_TO - BLOOM_FROM), 0, 1));
}

// How far the giant pine's pads lean in the wind: -1, 0 or 1 pixel.
function pineSway(g) {
  return Math.round(Math.sin(g.time * 1.3) * 0.6);
}

function giantPine(g, p, s, base) {
  const top = base - CLIFF_ROWS;
  const bloom = bloomOf(p);
  const sway = pineSway(g);
  const reach = p.reach ?? 1;
  const squat = clamp((top - 3) / PINE_ROWS, 0.55, 1);
  const at = ([dx, dy]) => [p.x + Math.round(dx * reach), top + Math.round(dy * squat)];
  grown(g, s, () => {
    const n = TRUNK.length - 1;
    for (let i = 0; i < n; i += 1) {
      bark(g, at(TRUNK[i]), at(TRUNK[i + 1]), 10 - 7 * (i / n), 10 - 7 * ((i + 1) / n));
    }
    for (const br of BRANCHES) {
      let from = TRUNK[br.from];
      br.path.forEach((q, i) => {
        bark(g, at(from), at(q), br.w - i, Math.max(2, br.w - i - 1));
        from = q;
      });
    }
    for (const br of BRANCHES) {
      const [dx, dy, w, seed] = br.pad;
      const [x, y] = at([dx, dy]);
      needlePad(g, x, y, Math.round(w * (0.8 + 0.2 * reach)), seed, sway, bloom);
    }
  });
}

// Twin falls pour out from under the shrine's floor, slide down in streaks and foam at the foot.
function falls(g, p, s, base) {
  const { falls: w } = g.pal;
  const from = SHRINE_ROWS - 1;
  const t = g.time;
  grown(g, s, () => {
    for (const sx of [-5, 5]) {
      for (let y = base - from; y <= base; y += 1) {
        const spread = 3 + Math.round(((y - (base - from)) / from) * 3);
        for (let c = 0; c < spread; c += 1) {
          const streak = hash(sx + c, Math.floor(y - t * 10) >> 1, 4);
          const colour = c === 0 || c === spread - 1 ? w[2] : streak < 0.3 ? w[1] : w[0];
          rect(g, colour, p.x + sx + c - (spread >> 1), y, 1, 1);
        }
      }
    }
    for (let dx = -18; dx <= 18; dx += 1) {
      if (hash(dx, Math.floor(t * 4), 6) < 0.75) rect(g, w[0], p.x + dx, base - 1, 1, 1);
      rect(g, w[1], p.x + dx, base, 1, 1);
    }
    // After the temple bell rings, the mist at the foot of the falls glimmers.
    if (p.glimmer > 0) {
      const tick = Math.floor(t * 6);
      for (let i = 0; i < 18; i += 1) {
        if (hash(i, tick, 11) > p.glimmer * 0.7) continue;
        const dx = Math.round((hash(i, 3, 12) - 0.5) * 34);
        const dy = Math.round(hash(i, tick >> 1, 13) * 9);
        rect(g, i % 3 ? g.pal.glint : g.pal.gold, p.x + dx, base - 1 - dy, 1, 1);
      }
    }
  });
}

// The shrine set into the middle of the cliff face, our own design: a red-railed floor over the
// falls, a hall with red pillars and a door that glows at night, under a turned-up roof.
function shrine(g, p, s, base) {
  const { red, wall, gold, glow } = g.pal;
  const cx = p.x;
  const y = base - SHRINE_ROWS;
  grown(g, s, () => {
    rect(g, red[1], cx - 9, y, 19, 1);
    rect(g, red[2], cx - 9, y + 1, 19, 1);
    for (let dx = -9; dx <= 9; dx += 3) rect(g, red[0], cx + dx, y - 1, 1, 1);
    rect(g, red[0], cx - 9, y - 2, 19, 1);
    rect(g, wall[0], cx - 5, y - 6, 11, 4);
    rect(g, wall[1], cx + 3, y - 6, 3, 4);
    rect(g, red[1], cx - 6, y - 6, 1, 5);
    rect(g, red[1], cx + 6, y - 6, 1, 5);
    halo(g, cx - 3, y - 7, 7, 6);
    rect(g, glow ?? red[2], cx - 1, y - 5, 3, 3);
    roof(g, cx, y - 7, 8, null);
    rect(g, gold, cx, y - 10, 1, 1);
    bellTower(g, cx + 12, y, p.bell);
  });
}

// The bell tower (shoro) on a ledge beside the shrine, at the cliff's edge: the shrine's red-railed
// floor runs out to it, and under a small turned-up roof on two red posts hangs a great bronze
// temple bell, green with age. Beside it the striker, a log on two ropes, waits to swing into the
// bell's side. `bell` is { swing, off }: how far the bell's mouth swings (-1 to 1) and how far
// the log hangs back from it (0 as it strikes, 1 at rest, up to 4 drawn back), or null at rest.
function bellTower(g, bx, y, bell) {
  const { red, roof: r, gold, wood, bell: bronze } = g.pal;
  const swing = bell?.swing ?? 0;
  const off = bell?.off ?? 1;
  // The floor and its rail, out from the shrine's.
  rect(g, red[1], bx - 4, y, 12, 1);
  rect(g, red[2], bx - 4, y + 1, 12, 1);
  rect(g, red[0], bx - 4, y - 2, 12, 1);
  for (let dx = -1; dx <= 7; dx += 4) rect(g, red[0], bx + dx, y - 1, 1, 1);
  // The posts and the beam the bell and the log hang from.
  rect(g, red[1], bx - 3, y - 9, 1, 7);
  rect(g, red[2], bx + 7, y - 9, 1, 7);
  rect(g, wood[2], bx - 3, y - 9, 11, 1);
  // The roof: a dark eave, sloping faces, upturned ends with gold tips.
  const rx = bx + 2;
  rect(g, r[3], rx - 6, y - 10, 13, 1);
  rect(g, r[2], rx - 5, y - 11, 11, 1);
  rect(g, r[1], rx - 3, y - 12, 7, 1);
  rect(g, r[0], rx - 1, y - 13, 3, 1);
  for (const d of [-1, 1]) {
    rect(g, r[2], rx + d * 7, y - 11, 1, 1);
    rect(g, gold, rx + d * 8, y - 12, 1, 1);
  }
  // The bell: a rounded crown on its hanger, a tall body lit on the left, its mouth flared, the
  // lower part swinging with the strike.
  rect(g, wood[2], bx, y - 8, 1, 1);
  rect(g, bronze[1], bx - 1, y - 7, 3, 1);
  rect(g, bronze[0], bx - 1, y - 7, 1, 1);
  for (let dy = 6; dy >= 3; dy -= 1) {
    const s = dy <= 4 ? swing : 0;
    rect(g, bronze[0], bx - 2 + s, y - dy, 1, 1);
    rect(g, bronze[1], bx - 1 + s, y - dy, 3, 1);
    rect(g, bronze[2], bx + 2 + s, y - dy, 1, 1);
  }
  rect(g, gold, bx + 1, y - 5, 1, 1); // the boss the log strikes
  rect(g, bronze[2], bx - 3 + swing, y - 3, 1, 1);
  rect(g, bronze[2], bx + 3 + swing, y - 3, 1, 1);
  // The striker: a log on two ropes from the beam, its end toward the bell.
  const front = bx + 3 + off;
  for (const lx of [front, front + 2]) rect(g, wood[1], lx, y - 8, 1, 2);
  rect(g, wood[0], front, y - 6, 3, 1);
  rect(g, wood[2], front, y - 5, 3, 1);
}

// A red arched bridge from the cliff's foot out to a red torii with two lanterns. p.dir is -1 to
// the left, 1 to the right.
function bridge(g, p, s, base) {
  const { red, gold } = g.pal;
  const dir = p.dir;
  const from = p.x + dir * 24;
  const span = 32;
  grown(g, s, () => {
    for (let i = 0; i <= span; i += 1) {
      const x = from + dir * i;
      const lift = Math.round(7 * Math.sin((Math.PI * i) / span));
      const deck = base - 7 - lift;
      rect(g, red[0], x, deck, 1, 1);
      rect(g, red[1], x, deck + 1, 1, 1);
      rect(g, red[2], x, deck + 2, 1, 1);
      rect(g, i % 4 === 0 ? red[2] : red[1], x, deck - 2, 1, i % 4 === 0 ? 2 : 1);
      if (i % 8 === 4) rect(g, red[2], x, deck + 3, 1, base - deck - 3);
    }
    const tx = from + dir * (span + 5);
    rect(g, red[1], tx - 5, base - 17, 2, 17);
    rect(g, red[1], tx + 4, base - 17, 2, 17);
    rect(g, red[0], tx - 6, base - 14, 13, 1);
    rect(g, red[2], tx - 7, base - 19, 15, 2);
    rect(g, red[0], tx - 8, base - 20, 1, 1);
    rect(g, red[0], tx + 8, base - 20, 1, 1);
    rect(g, gold, tx, base - 17, 1, 2);
    for (const lx of [tx - 4, tx + 5]) {
      halo(g, lx - 1, base - 13, 3, 4);
      if (g.pal.glow) rect(g, g.pal.glow, lx, base - 12, 1, 2);
    }
  });
}

// ---- The town ----------------------------------------------------------------------------------

// A tiled roof: eaves that overhang the walls and turn up a little at the ends, and a dark ridge.
// `key` picks the tile colour: the town's roofs are blue, teal, green and purple.
function tiles(g, x0, x1, y, rows, key) {
  const tile = g.pal[key];
  for (let r = 0; r < rows; r += 1) {
    rect(g, r === rows - 1 ? tile[0] : r === 0 ? tile[2] : tile[1], x0 + r, y - r, x1 - x0 + 1 - r * 2, 1);
  }
  rect(g, tile[2], x0 - 1, y - 1, 1, 1);
  rect(g, tile[2], x1 + 1, y - 1, 1, 1);
}

// A two-storey town house (machiya), sized for the townsfolk (an adult is about 13 px): a wooden
// lattice front with a door taller than a person under an indigo noren, a pent roof between the
// storeys, a plaster upper floor with a slatted mushiko window, and a wide tiled roof. About three
// people tall.
function machiya(g, p, s, b) {
  const { wood, plaster, noren, window: win } = g.pal;
  const w = 26 + (p.seed % 3) * 2;
  const x = p.x - (w >> 1);
  const key = p.species ?? "tile";
  const door = x + 4 + (p.seed % 2) * (w - 14);
  grown(g, s, () => {
    // The ground floor: a lattice front, a dark post at each end, and the door.
    rect(g, wood[1], x, b - 15, w, 15);
    for (let dx = 2; dx < w - 1; dx += 2) rect(g, wood[2], x + dx, b - 13, 1, 12);
    rect(g, wood[0], x + 1, b - 14, w - 2, 1);
    rect(g, wood[2], x, b - 15, 1, 15);
    rect(g, wood[2], x + w - 1, b - 15, 1, 15);
    rect(g, wood[2], door, b - 14, 6, 14);
    halo(g, door - 1, b - 12, 8, 12);
    if (g.pal.glow) rect(g, win, door + 1, b - 9, 4, 9);
    rect(g, noren[0], door, b - 14, 6, 5);
    rect(g, noren[1], door + 2, b - 12, 2, 2);
    rect(g, wood[0], x, b - 1, w, 1);
    tiles(g, x - 2, x + w + 1, b - 16, 3, key);
    // The upper floor: plaster, a shaded end, and the slatted window.
    rect(g, plaster[0], x + 1, b - 27, w - 2, 9);
    rect(g, plaster[1], x + w - 4, b - 27, 3, 9);
    rect(g, wood[1], x + 1, b - 19, w - 2, 1);
    const wx = x + Math.round(w / 2) - 5;
    halo(g, wx - 1, b - 26, 12, 7);
    rect(g, win, wx, b - 25, 10, 4);
    for (let dx = 0; dx < 10; dx += 2) rect(g, wood[1], wx + dx, b - 25, 1, 4);
    tiles(g, x - 3, x + w + 2, b - 28, 5, key);
  });
}

// A farm house (minka), sized for the townsfolk: wooden walls with a sliding door taller than a
// person and a lit window, under a tall, steep thatched roof with a smoke hole. About two and a
// half people tall.
function minka(g, p, s, b) {
  const { wood, thatch, window: win } = g.pal;
  const w = 30;
  const x = p.x - (w >> 1);
  const dir = p.seed % 2 ? 1 : -1;
  grown(g, s, () => {
    rect(g, wood[0], x, b - 14, w, 14);
    rect(g, wood[1], x + w - 5, b - 14, 5, 14);
    for (const px of [x, x + 10, x + 20, x + w - 1]) rect(g, wood[2], px, b - 14, 1, 14);
    const door = dir > 0 ? x + w - 10 : x + 3;
    rect(g, wood[2], door, b - 14, 6, 14);
    rect(g, wood[1], door + 3, b - 14, 1, 14);
    const wx = dir > 0 ? x + 3 : x + w - 9;
    halo(g, wx - 1, b - 11, 7, 6);
    rect(g, win, wx, b - 10, 5, 4);
    rect(g, wood[1], wx + 2, b - 10, 1, 4);
    const tall = 16;
    for (let r = 0; r < tall; r += 1) {
      const inset = Math.round((r * (w / 2 - 2)) / tall);
      for (let dx = x - 3 + inset; dx <= x + w + 2 - inset; dx += 1) {
        const n = hash(dx - x, r, 3);
        const tone = r === 0 ? 2 : dx < x + w / 2 ? (n < 0.3 ? 1 : 0) : n < 0.3 ? 2 : 1;
        rect(g, thatch[tone], dx, b - 15 - r, 1, 1);
      }
    }
    rect(g, wood[2], x + Math.round(w / 2) - 2, b - 15 - tall + 3, 4, 2);
    rect(g, wood[1], x + 6, b - 15 - tall + 1, w - 12, 1);
  });
}

// A stone lantern (toro), about chest high to a person: a foot, a post, a fire box that glows at
// night, and a wide cap.
function toro(g, p, s, b) {
  const { stone, glow } = g.pal;
  const x = p.x;
  grown(g, s, () => {
    rect(g, stone[1], x - 2, b - 2, 5, 2);
    rect(g, stone[0], x - 1, b - 6, 2, 4);
    rect(g, stone[1], x - 2, b - 7, 5, 1);
    halo(g, x - 3, b - 10, 7, 4);
    rect(g, stone[1], x - 2, b - 9, 1, 2);
    rect(g, stone[1], x + 2, b - 9, 1, 2);
    rect(g, glow ?? stone[2], x - 1, b - 9, 3, 2);
    rect(g, stone[0], x - 3, b - 10, 7, 1);
    rect(g, stone[1], x - 2, b - 11, 5, 1);
    rect(g, stone[0], x, b - 12, 1, 1);
  });
}

// How tall a town tree stands, in art px: `rows` for a full-size tree next to people (an adult is
// about 13 px), varied by the plant's scale and lowered toward the middle of the page.
function treeRows(g, p, rows) {
  return Math.round(rows * p.scale * (0.55 + 0.45 * clearing(p.x, g.cols)));
}

// A line of pixels from (x0, y0) to (x1, y1), `w` wide: a trunk or a branch.
function limb(g, colour, x0, y0, x1, y1, w = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i += 1) {
    rect(g, colour, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, 1);
  }
}

// One round clump of leaves or blossom, lit from above: `size` wide.
function clump(g, tones, cx, cy, size, seed) {
  const h = Math.max(2, Math.round(size * 0.72));
  for (let yy = 0; yy < h; yy += 1) {
    const ny = (yy + 0.5 - h / 2) / (h / 2);
    const half = Math.round((size / 2) * Math.sqrt(Math.max(0, 1 - ny * ny)));
    for (let xx = -half; xx <= half; xx += 1) {
      const n = hash(xx, yy, seed);
      if (Math.abs(xx) === half && n < 0.35) continue;
      const lit = yy < h * 0.3;
      const low = yy > h * 0.75;
      const tone = lit ? (n < 0.6 ? 0 : 1) : low ? (n < 0.5 ? 3 : 2) : n < 0.2 ? 0 : n < 0.7 ? 1 : 2;
      rect(g, tones[tone], cx + xx, cy - Math.round(h / 2) + yy, 1, 1);
    }
  }
}

// A broad tree: a short thick trunk that forks into spreading branches, each holding a clump, with
// sky between them. `tall` is its height in px; its crown is about as wide as it is tall.
const CROWN = [
  [-0.36, 0.62, 0.36],
  [0.34, 0.66, 0.38],
  [-0.12, 0.84, 0.36],
  [0.16, 0.86, 0.34],
  [0.02, 0.7, 0.4],
  [-0.48, 0.48, 0.26],
  [0.5, 0.5, 0.26],
];

// How far a town tree's crown leans in the wind: -1, 0 or 1 pixel.
function treeSway(g, x) {
  return Math.round(Math.sin(g.time * 1.4 + x) * 0.6);
}

function canopy(g, x, b, tones, seed, tall) {
  const { bark } = g.pal;
  const sway = treeSway(g, x);
  const w = tall >= 30 ? 3 : 2;
  const fork = Math.round(tall * 0.42);
  for (let dy = 0; dy < fork; dy += 1) {
    rect(g, bark[1], x, b - dy, w, 1);
    rect(g, bark[2], x + w - 1, b - dy, 1, 1);
  }
  rect(g, bark[2], x - 1, b, w + 2, 1);
  for (const [fx, fy] of CROWN) {
    limb(g, bark[1], x + (w >> 1), b - fork, x + Math.round(fx * tall * 0.8), b - Math.round(fy * tall * 0.85));
  }
  CROWN.forEach(([fx, fy, fs], i) => {
    const cx = x + Math.round(fx * tall) + (fy > 0.75 ? sway : 0);
    clump(g, tones, cx, b - Math.round(fy * tall), Math.round(fs * tall), seed + i * 7);
  });
}

// A sakura in full flower, three to four people tall.
function sakura(g, p, s, b) {
  grown(g, s, () => canopy(g, p.x, b, g.pal.sakura, p.seed % 97, treeRows(g, p, 52)));
}

// A red maple (momiji) in its autumn colour, about three people tall.
function momiji(g, p, s, b) {
  grown(g, s, () => canopy(g, p.x, b, g.pal.momiji, p.seed % 97, treeRows(g, p, 40)));
}

// A cloud-pruned black pine, three to four people tall: a leaning, twisting trunk with flat pads of
// needles at the tips of its branches.
const PINE_PADS = [
  [-0.32, 0.4, 0.38],
  [0.3, 0.55, 0.42],
  [-0.18, 0.74, 0.4],
  [0.12, 0.92, 0.3],
];

function blackPine(g, p, s, b) {
  const { bark, pine } = g.pal;
  const x = p.x;
  const tall = treeRows(g, p, 48);
  const sway = treeSway(g, x);
  const lean = (dy) => Math.round(Math.sin((dy / tall) * 5) * tall * 0.05);
  grown(g, s, () => {
    for (let dy = 0; dy < tall * 0.9; dy += 1) {
      rect(g, bark[1], x + lean(dy), b - dy, dy < tall * 0.5 ? 3 : 2, 1);
      rect(g, bark[2], x + lean(dy), b - dy, 1, 1);
    }
    for (const [fx, fy, fw] of PINE_PADS) {
      const y = b - Math.round(fy * tall);
      const tip = x + Math.round(fx * tall);
      limb(g, bark[2], x + lean(fy * tall) + 1, y + 2, tip, y + 1);
      const w = Math.round(fw * tall);
      const cx = tip + (fy > 0.8 ? sway : 0);
      const rows = Math.max(3, Math.round(w / 4));
      for (let r = 0; r < rows; r += 1) {
        const inset = r === 0 ? 2 : r === rows - 1 ? 1 : 0;
        const tone = r === 0 ? 0 : r === rows - 1 ? 3 : r < rows / 2 ? 1 : 2;
        for (let dx = -(w >> 1) + inset; dx <= (w >> 1) - inset; dx += 1) {
          if ((r === 0 || r === rows - 1) && hash(dx, r, p.seed % 53) < 0.25) continue;
          rect(g, pine[tone], cx + dx, y - rows + 1 + r, 1, 1);
        }
      }
    }
  });
}

// A clump of bamboo, two and a half to three people tall: green culms with pale joints, and
// leaves at their tops that bend in the wind.
function bamboo(g, p, s, b) {
  const { bamboo: c } = g.pal;
  const top = treeRows(g, p, 38);
  const x = p.x - 6;
  grown(g, s, () => {
    for (const [dx, k] of [
      [0, 0.8],
      [3, 0.95],
      [5, 1],
      [8, 0.75],
      [10, 0.9],
      [13, 0.7],
    ]) {
      const tall = Math.round(top * k);
      const sway = wind(g.time, x + dx);
      for (let dy = 0; dy < tall; dy += 1) {
        const bend = dy > tall * 0.6 ? sway : 0;
        rect(g, dy % 7 === 0 ? c[2] : c[1], x + dx + bend, b - dy, 1, 1);
      }
      for (let k2 = 0; k2 < 4; k2 += 1) {
        const ly = b - tall + 2 + k2 * 4;
        rect(g, c[0], x + dx + sway - 4, ly, 4, 1);
        rect(g, c[0], x + dx + sway + 1, ly + 2, 4, 1);
      }
    }
  });
}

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

// ---- Distance ---------------------------------------------------------------------------------

// The landmark stands far behind the town, so on top of the far layer's own fade it is drawn
// through more of the sky's haze: paler, softer and bluer by day, deeper and dimmer by night, its
// lanterns glowing softly.
const DISTANCE = 0.3;

function distant(paint, amount = DISTANCE) {
  const hazed = new WeakMap();
  return (g, p, s, base) => {
    const near = g.pal;
    if (!hazed.has(near)) hazed.set(near, fade(near, amount));
    g.pal = hazed.get(near);
    paint(g, p, s, base);
    g.pal = near;
  };
}

// ---- Sowing ------------------------------------------------------------------------------------

// The landmark's pieces, drawn back to front: the cliff, the pine behind the castle, the castle,
// the falls and the shrine over them, then the bridges.
const LANDMARK = ["cliff", "giantPine", "castle", "falls", "shrine", "bridge"];

function generate(ctx) {
  const { cols, rand } = ctx;
  const plants = [];
  // The layout is the same on every load: the castle stands on the left, its pine rising behind its
  // right side and arching over it to the left, and the needle peak and the pagoda stand on the
  // right. On a narrower page the pine's arch is drawn narrower, so it keeps out of the middle.
  const ox = clamp(Math.round(cols * 0.2), 50, 96);
  const reach = clamp((cols / 2 - CLEARING + 30 - ox) / 52, 0.6, 1);
  const at = {
    needle: cols - clamp(Math.round(cols * 0.08), 10, 40),
    pagoda: cols - clamp(Math.round(cols * 0.18), 26, 80),
  };
  const open = (x) => Math.abs(x - ox) > 18;

  // The sky and the far layer.
  // The clouds: far and middle ones behind the hills' tops, near ones in front of the hills but
  // behind the landmark and the town.
  for (const [kind, layer, z, per] of [
    ["cloudFar", -1, -3, 25],
    ["cloudMid", -1, -2, 40],
    ["cloudNear", 0, -3, 60],
  ]) {
    const first = plants.length;
    const count = Math.max(2, Math.round(cols / per));
    scatter(plants, ctx, { kind, count, born: [0, 1], layer, species: CLOUD_TINTS });
    for (const p of plants.slice(first)) p.z = z;
  }
  // The mountain bands, far to near, each spaced along the page from its own starting point.
  for (const [kind, band] of Object.entries(BANDS)) {
    for (let x = Math.round(band.step * band.start); x < cols + band.step / 2; x += band.step) {
      if (kind === "foothill" && Math.abs(x - ox) < 30) continue;
      plants.push(makePlant(rand, kind, x, { layer: band.layer, z: band.z, born: kind === "foothill" ? 1 : 0 }));
    }
  }
  sowFarHouses(
    plants,
    rand,
    cols,
    plants.filter((p) => p.kind === "ridge" || p.kind === "hillMid" || p.kind === "foothill"),
  );
  plants.push(makePlant(rand, "needle", at.needle, { layer: -1, born: 1, scale: 0.85 + rand() * 0.2 }));
  scatter(plants, ctx, {
    kind: "karst",
    count: Math.max(2, Math.round(cols / 40)),
    born: [1, 2],
    scale: [0.55, 1],
    layer: -1,
    keep: (x) => clearing(x, cols) > 0.6,
  });
  plants.push(makePlant(rand, "pagoda", at.pagoda, { layer: 0, born: 2 }));
  // Tall grey rock pillars: one behind the castle, a few more toward the right edge.
  plants.push(makePlant(rand, "spire", ox - 36, { layer: 0, born: 1 }));
  scatter(plants, ctx, {
    kind: "spire",
    count: Math.max(1, Math.round(cols / 90)),
    born: [1, 2],
    layer: 0,
    keep: (x) => clearing(x, cols) > 0.85 && x > cols / 2,
  });

  // The landmark, set back in the far layer so it fades into the haze and the town stands in front.
  const born = { cliff: 0, giantPine: 2, castle: 1, falls: 1, shrine: 2, bridge: 2 };
  LANDMARK.forEach((kind, z) => {
    const sides = kind === "bridge" ? [-1, 1] : [1];
    for (const dir of sides) {
      plants.push(makePlant(rand, kind, ox, { layer: 0, depth: 1, z, dir, reach, born: born[kind] }));
    }
  });

  // The town, in front: houses and trees toward the sides, low lanterns and grass in the middle.
  // Everything that stands up is set back behind the street, where the townsfolk and the animals
  // walk (their feet on row 7 below the ground line), so they always pass in front of it and never
  // seem to walk on a wall or a roof. Only grass grows on the street.
  const STREET = 7;
  const side = (low) => (x) => clearing(x, cols) > low && open(x);
  const houses = Math.round((cols * TOWN_DENSITY) / 100);
  scatter(plants, ctx, {
    kind: "machiya",
    count: houses,
    born: [1, 4],
    depth: [1, STREET - 2],
    species: ROOFS,
    keep: side(0.6),
  });
  scatter(plants, ctx, {
    kind: "minka",
    count: Math.round(houses / 3),
    born: [2, 4],
    depth: [1, STREET - 2],
    keep: side(0.6),
  });
  scatter(plants, ctx, {
    kind: "sakura",
    count: Math.round(cols / 40),
    born: [2, 5],
    scale: [0.7, 1],
    depth: [1, STREET - 1],
    keep: side(0.6),
  });
  scatter(plants, ctx, {
    kind: "momiji",
    count: Math.round(cols / 70),
    born: [3, 5],
    scale: [0.8, 1],
    depth: [1, STREET - 1],
    keep: side(0.6),
  });
  scatter(plants, ctx, {
    kind: "blackPine",
    count: Math.round(cols / 70),
    born: [2, 5],
    scale: [0.8, 1.05],
    depth: [1, STREET - 1],
    keep: side(0.6),
  });
  scatter(plants, ctx, {
    kind: "bamboo",
    count: Math.round(cols / 80),
    born: [3, 6],
    scale: [0.8, 1],
    depth: [1, 4],
    keep: side(0.8),
  });
  scatter(plants, ctx, {
    kind: "toro",
    count: Math.round(cols / 30),
    born: [1, 4],
    depth: [2, STREET - 1],
    keep: open,
  });
  scatter(plants, ctx, { kind: "tuft", count: Math.round(cols / 5), born: [0, 3], scale: [0.8, 1.2], depth: [2, 15] });
  plants.sort((a, b) => a.layer - b.layer || a.depth - b.depth || (a.z ?? -1) - (b.z ?? -1) || a.x - b.x);
  return plants;
}

// The ground: an Edo town street. Along its top edge grass and moss, more of it as the garden
// grows (turf). On the castle side, out past the bridge, the street is paved with grey stone slabs
// laid in courses, dark joints between them and moss in the joints; beyond it, packed ochre earth
// with fine gravel and two faint cart ruts. Below the street, layered brown earth with small stones.
const PAVED = 120; // the paving runs from the left edge to about this column
const COURSE = 3; // rows in each course of slabs

function slabAt(pal, x, y, turf) {
  const course = Math.floor((y - 1) / COURSE);
  const row = (y - 1) % COURSE;
  const shift = Math.floor(x + course * 4 + hash(course, 1, 29) * 5);
  const width = 5 + (hash(Math.floor(shift / 6), course, 31) < 0.5 ? 1 : 0);
  const slab = Math.floor(shift / width);
  if (shift % width === 0 || row === COURSE - 1) {
    return hash(x, y, 37) < turf * 0.45 ? pal.moss[2] : pal.joint;
  }
  if (row === 0) return pal.slab[3];
  const n = hash(slab, course, 41);
  return pal.slab[n < 0.35 ? 0 : n < 0.75 ? 1 : 2];
}

function soil(pal, x, y, _depth, turf = 1) {
  const n = hash(x, y, 11);
  if (y === 0) {
    if (n < 0.3 + 0.45 * turf) return pal.grass[hash(x, 0, 13) < 0.5 ? 0 : 1];
    return pal.street[2];
  }
  if (y <= 3 * COURSE && x < PAVED + Math.round(hash(y >> 1, 2, 43) * 6)) return slabAt(pal, x, y, turf);
  if (y <= 9) {
    if (n < 0.07) return pal.gravel[0];
    if (n > 0.94) return pal.gravel[1];
    if ((y === 4 || y === 8) && hash(x >> 2, y, 47) > 0.3) return pal.street[2];
    return n < 0.5 ? pal.street[0] : pal.street[1];
  }
  if (y === 10) return pal.street[2];
  if (n < 0.06) return pal.slab[1];
  const band = y < 12 ? 0 : y < 14 ? 1 : 2;
  return pal.earth[n > 0.85 ? Math.min(2, band + 1) : band];
}

// ---- The sky effects -----------------------------------------------------------------------------

const wrap = (v, m) => ((v % m) + m) % m;

// The sakura storm: petals blown across the page on the wind, fluttering as they go.
function drawPetals(g, f, petals) {
  const t = f.time;
  for (const p of petals) {
    const x = Math.round(wrap(p.x + t * p.vx + Math.sin(t * 1.3 + p.ph) * 3, f.cols + 8) - 4);
    const y = Math.round(wrap(p.y + t * p.vy + Math.sin(t * 2.1 + p.ph) * 2, f.groundY + 4) - 4);
    const flip = Math.sin(t * 3 + p.ph) > 0;
    rect(g, g.pal.petal[flip ? 0 : 1], x, y, flip ? 2 : 1, 1);
  }
}

// The blossom shower: once the giant pine is all pink, at the eighth watering, petals fall from its
// pads without end, drifting down and away on the wind to the ground. It starts thin and thickens
// as the last watering settles in. By night the petals fall softer and dimmer. Each petal is
// { pad, along, off, fall, drift, ph }: which pad it falls from, where along it, when, how long its
// fall takes in seconds, how far the wind carries it and its flutter.
function padSpots(p, groundY) {
  const top = groundY + 1 - CLIFF_ROWS;
  const reach = p.reach ?? 1;
  const squat = clamp((top - 3) / PINE_ROWS, 0.55, 1);
  return BRANCHES.map(({ pad: [dx, dy, w] }) => [p.x + Math.round(dx * reach), top + Math.round(dy * squat), w]);
}

function drawShower(g, f, shower, pine, amount) {
  const t = f.time;
  const spots = padSpots(pine, f.groundY);
  const shown = Math.round(shower.length * amount);
  const night = isNight(f);
  for (let i = 0; i < shown; i += 1) {
    const q = shower[i];
    const [px, py, w] = spots[q.pad % spots.length];
    const life = wrap(t / q.fall + q.off, 1);
    const y = Math.round(py + life * (f.groundY + 3 - py));
    const x = Math.round(px + q.along * w + life * q.drift + Math.sin(t * 1.7 + q.ph) * 2);
    const flip = Math.sin(t * 3.2 + q.ph) > 0;
    g.ctx.globalAlpha = (night ? 0.6 : 1) * clamp((1 - life) * 8, 0, 1);
    rect(g, g.pal.petal[flip ? 0 : 1], x, y, flip ? 2 : 1, 1);
  }
  g.ctx.globalAlpha = 1;
}

// Hanabi: at night, once the town reaches the eighth watering, the sky is full of fireworks, near
// and far. A shell climbs with a faint trail, then bursts into a round chrysanthemum of sparks that
// spread, droop and fade; now and then a second ring bursts inside the first. Three distances:
//   far   small, dim bursts far off, drawn behind the clouds and the mountains through the
//         haze, often;
//   mid   middle-sized bursts higher in the sky, every 2 to 4 s;
//   near  big, bright bursts that light the sky round them, every 3 to 6 s.
// They stay to the sides of the sky, clear of the page centre. The level-8 charged watering's
// finale fires a volley. A shell is { size, at, rise, x, y, from, r, n, tone, inner, spin }: its
// distance, launch time, climb in seconds, where it bursts, where it rises from, its radius, its
// spark count, its colour (an index into the palette's hanabi) and the inner ring's colour, or -1.
const HANABI_LIFE = 2.2; // seconds from the burst until the last spark is gone
const HANABI_GLOW = 0.7; // seconds the burst lights the sky round it
const HANABI_MAX = 20; // at most this many shells in the sky at once, so the sparks stay few
// Per distance: radius (as a share of the sky's height, kept within [min, max] px), sparks, how
// high it bursts (shares of the sky from the top), its opacity, its glow and how often it goes up.
const HANABI = {
  far: { r: [0.04, 4, 7], n: [12, 4], y: [0.28, 0.5], alpha: 0.75, glow: 0.03, every: [0.5, 0.7] },
  mid: { r: [0.11, 7, 13], n: [20, 6], y: [0.12, 0.4], alpha: 1, glow: 0.06, every: [1.8, 1.8] },
  near: { r: [0.17, 11, 21], n: [30, 8], y: [0.08, 0.3], alpha: 1, glow: 0.07, every: [3, 2.5] },
};

const FAR = ["far"];
const NEAR = ["mid", "near"];

function hanabiShell(f, at, size) {
  const { cols, groundY, rand } = f;
  const spec = HANABI[size];
  const r = Math.round(clamp(groundY * spec.r[0], spec.r[1], spec.r[2]) + rand() * 2);
  const side = rand() < 0.5;
  const x = Math.round(cols * (side ? 0.05 + rand() * 0.25 : 0.7 + rand() * 0.25));
  const top = r + 3;
  const y = Math.max(top, Math.round(groundY * (spec.y[0] + rand() * (spec.y[1] - spec.y[0]))));
  const pick = () => (rand() < 0.15 ? 4 + Math.floor(rand() * 2) : Math.floor(rand() * 4));
  return {
    size,
    at,
    rise: (size === "far" ? 0.8 : 1) + rand() * 0.5,
    x: clamp(x, r + 1, cols - r - 2),
    y,
    from: x + Math.round((rand() - 0.5) * 8),
    r,
    n: spec.n[0] + Math.floor(rand() * spec.n[1]),
    tone: pick(),
    inner: rand() < (size === "far" ? 0.15 : 0.4) ? pick() : -1,
    spin: rand() * 6.28,
  };
}

// Launches one shell of the given distance now (or after `delay` s), keeping only the shells still
// in the sky; with the sky full it waits for the next one.
function launchHanabi(f, fw, size, delay = 0) {
  fw.shells = fw.shells.filter((s) => f.time < s.at + s.rise + HANABI_LIFE);
  if (fw.shells.length < HANABI_MAX) fw.shells.push(hanabiShell(f, f.time + delay, size));
}

function hanabiRing(g, s, a, r, n, [core, tip], spin, alpha) {
  const spread = 1 - Math.exp(-4 * a);
  const fadeOut = alpha * clamp(1 - (a / HANABI_LIFE) ** 1.6, 0, 1);
  const droop = (s.size === "far" ? 1.5 : 3) * a * a;
  for (let k = 0; k < n; k += 1) {
    const ang = spin + (k / n) * 6.28;
    const reach = r * (0.85 + hash(k, s.x, s.n) * 0.25);
    const x = s.x + Math.cos(ang) * reach * spread;
    const y = s.y + Math.sin(ang) * reach * spread + droop;
    // A short tail back toward the centre, then the spark.
    g.ctx.globalAlpha = fadeOut * 0.45;
    const back = 0.82;
    rect(g, tip, Math.round(s.x + (x - s.x) * back), Math.round(s.y + (y - s.y - droop) * back + droop), 1, 1);
    g.ctx.globalAlpha = fadeOut * 0.8;
    rect(g, core, Math.round(s.x + (x - s.x) * 0.6), Math.round(s.y + (y - s.y - droop) * 0.6 + droop * 0.6), 1, 1);
    g.ctx.globalAlpha = fadeOut * (hash(k, Math.floor(a * 12)) < 0.12 && a > 1 ? 0.3 : 1);
    rect(g, a < 0.6 ? core : tip, Math.round(x), Math.round(y), 1, 1);
  }
}

// The far shells' colours, pulled toward the night haze, worked out once per palette.
const hazedHanabi = new WeakMap();
function hanabiTones(pal, size) {
  if (size !== "far") return pal.hanabi;
  let tones = hazedHanabi.get(pal);
  if (!tones) {
    tones = pal.hanabi.map((pair) => pair.map((c) => mix(c, pal.haze, 0.25)));
    hazedHanabi.set(pal, tones);
  }
  return tones;
}

// Draws the shells of the distances in `sizes`: the far ones behind the mountains, the rest in
// front of the plants.
function drawHanabi(g, f, fw, sizes) {
  for (const s of fw.shells) {
    if (!sizes.includes(s.size ?? "mid")) continue;
    const tones = hanabiTones(g.pal, s.size);
    const alpha = HANABI[s.size ?? "mid"].alpha;
    const t = f.time - s.at;
    if (t < 0) continue;
    if (t < s.rise) {
      // The climb: a bright head easing to a stop, trailing three fading sparks.
      const ease = (u) => 1 - (1 - u) ** 2;
      const from = s.size === "far" ? s.y + 30 : f.groundY - 14;
      for (let i = 3; i >= 0; i -= 1) {
        const u = ease(clamp((t - i * 0.05) / s.rise, 0, 1));
        g.ctx.globalAlpha = alpha * (i ? 0.5 - i * 0.12 : 1);
        const y = Math.round(from + (s.y - from) * u);
        const x = Math.round(s.from + (s.x - s.from) * u + Math.sin(t * 9) * 0.4);
        rect(g, tones[s.tone][i ? 1 : 0], x, y, 1, 1);
      }
      continue;
    }
    const a = t - s.rise;
    if (a >= HANABI_LIFE) continue;
    hanabiRing(g, s, a, s.r, s.n, tones[s.tone], s.spin, alpha);
    if (s.inner >= 0 && a > 0.15) {
      hanabiRing(g, s, a - 0.15, s.r * 0.5, Math.round(s.n * 0.6), tones[s.inner], -s.spin, alpha);
    }
  }
  g.ctx.globalAlpha = 1;
}

// The burst's light: a soft glow round each fresh burst, laid over the clouds, the far castle and
// the giant pine behind it, so they catch the colour for a moment. The near bursts light the most.
function drawHanabiGlow(g, f, fw, sizes) {
  for (const s of fw.shells) {
    if (!sizes.includes(s.size ?? "mid")) continue;
    const a = f.time - s.at - s.rise;
    if (a < 0 || a >= HANABI_GLOW) continue;
    const strength = (1 - a / HANABI_GLOW) * HANABI[s.size ?? "mid"].glow;
    const colour = hanabiTones(g.pal, s.size)[s.tone][0];
    // Three soft round layers, each one smaller and brighter toward the burst.
    for (let ring = 3; ring >= 1; ring -= 1) {
      const rr = Math.round(s.r * (0.9 + ring * 0.7));
      g.ctx.globalAlpha = strength;
      for (let dy = -rr; dy <= rr; dy += 1) {
        const half = Math.round(Math.sqrt(rr * rr - dy * dy));
        rect(g, colour, s.x - half, s.y + dy, half * 2 + 1, 1);
      }
    }
  }
  g.ctx.globalAlpha = 1;
}

// The floating lanterns: paper lanterns that rise from the town, swaying, and fade near the top.
function drawLanterns(g, f, lanterns) {
  const [lit, shade, cap] = g.pal.lantern;
  const t = f.time;
  const span = f.groundY + 8;
  for (const l of lanterns) {
    const y = Math.round(f.groundY + 4 - wrap(l.off * span + t * l.speed, span));
    const x = Math.round(l.x + Math.sin(t * 0.4 + l.ph) * 2);
    g.ctx.globalAlpha = clamp(y / (f.groundY * 0.35), 0, 1);
    const alpha = g.ctx.globalAlpha;
    g.ctx.globalAlpha = alpha * 0.25;
    rect(g, lit, x - 1, y - 1, 4, 5);
    g.ctx.globalAlpha = alpha;
    rect(g, cap, x, y, 2, 1);
    rect(g, lit, x, y + 1, 2, 2);
    rect(g, shade, x + 1, y + 2, 1, 1);
    g.ctx.globalAlpha = 1;
  }
}

// The straw hat, tumbling through four turns as it blows along.
const HAT = [
  ["...yyyyy...", "..yyyyyyY..", "..rrrrrrr..", "bbbbbbbbbbb", ".ddddddddd."],
  ["......yyyy.", "....yyyyyY.", "...rrrrrr..", ".bbbbbbbbb.", "ddddddd...."],
  [".ddddddddd.", "bbbbbbbbbbb", "..rrrrrrr..", "..yyyyyyY..", "...yyyyy..."],
  [".yyyy......", ".Yyyyyy....", "..rrrrrr...", ".bbbbbbbbb.", "....ddddddd"],
];

function drawHat(g, x, y, turn) {
  sprite(g, HAT[turn % 4], g.pal.hat, x, y, 1);
}

function hatFlight(f, hat) {
  const since = f.time - hat.start;
  const lasts = (f.cols + 30) / HAT_SPEED;
  if (!(since >= 0 && since < lasts)) return null;
  const run = since * HAT_SPEED;
  return {
    x: Math.round(hat.dir > 0 ? -15 + run : f.cols + 4 - run),
    y: Math.round(f.groundY * hat.y + Math.sin(since * 1.8) * 5),
    turn: Math.floor(since * 3),
  };
}

// The ninja chase: from the fifth watering, by night, every 25 to 45 s a kunoichi in pink sprints
// across the town from one edge to the other, two or three ninjas in black hard on her heels. She
// takes a parkour line over the town: a big somersault up onto a town house's roof, along its
// ridge, a hop from roof to roof or up onto the crown of a sakura and off again, and big flips on
// the open street. The ninjas follow her line a few strides behind, flipping as she does, and now
// and then one throws a shuriken after her, which misses. By day they are gone.
//
// The line is planned once, when the chase starts, as segments along s, the distance run (s is x
// for a run to the right, -x for a run to the left): { s0, s1, y0, y1, jump, high, flips }, a run
// along a surface at row y0, or a leap from row y0 to row y1 rising `high` rows over the higher
// end, with `flips` somersaults. Each runner is at s = (time since the start) * speed, less the
// gap behind her, so the chasers take her line exactly. A runner is { active, kind, x, y, floor,
// dir, pose, u, flips, c }: where his feet are, the surface under him, and his pose.
const NINJA_SPEED = 44; // px a second: the fastest thing on the ground
const NINJA_STRIDE = 9; // px a running stride
const NINJA_CROUCH = 7; // px run in a crouch after landing
const SHURIKEN_SPEED = 110; // px a second

// The surfaces a ninja can run on: the top row of each town house's roof, as machiya() draws it,
// and the top of each grown sakura's crown, as sakuraSpots() finds it.
function chaseSurfaces(f) {
  const out = [];
  for (const p of f.plants) {
    if (p.kind !== "machiya" || p.shown - p.born < 1.5) continue;
    const w = 26 + (p.seed % 3) * 2;
    const x = p.x - (w >> 1);
    out.push({ x0: x + 1, x1: x + w - 2, y: f.groundY + p.depth - 32, roof: true });
  }
  for (const spot of sakuraSpots(f)) {
    const { x, y } = spot.top();
    out.push({ x0: x - 2, x1: x + 2, y: y - 1, roof: false });
  }
  return out;
}

function chaseRoute(f, dir) {
  const ground = f.groundY + 7;
  const sStart = dir > 0 ? -14 : -(f.cols + 14);
  const sEnd = dir > 0 ? f.cols + 14 : 14;
  const plats = chaseSurfaces(f)
    .map((p) => ({ a: dir > 0 ? p.x0 : -p.x1, b: dir > 0 ? p.x1 : -p.x0, y: p.y, roof: p.roof }))
    .filter((p) => p.a > sStart + 40 && p.b < sEnd - 30)
    .sort((p, q) => p.a - q.a);
  const segs = [];
  let s = sStart;
  let y = ground;
  const run = (to) => {
    if (to > s) segs.push({ s0: s, s1: to, y0: y, y1: y, jump: false });
    s = Math.max(s, to);
  };
  const jump = (to, y1) => {
    const top = Math.min(y, y1);
    const flips = f.rand() < 0.45 ? 2 : 1;
    const high = Math.min((flips > 1 ? 20 : 14) + f.rand() * 6, top - 10);
    segs.push({ s0: s, s1: to, y0: y, y1, jump: true, high, flips });
    s = to;
    y = y1;
  };
  // A big flip on the open street, wherever the run on the ground is long enough for one.
  const streetFlips = (to) => {
    while (y === ground && to - s > 120) {
      run(s + 30 + f.rand() * 30);
      jump(s + 40 + f.rand() * 8, ground);
    }
  };
  for (let i = 0; i < plats.length; i += 1) {
    const p = plats[i];
    const land = Math.min(p.b, p.a + (p.roof ? 3 : 2));
    if (land < s + 14) continue;
    if (y === ground) {
      const take = land - (38 + f.rand() * 10);
      if (take < s + 6 || f.rand() < 0.15) continue;
      streetFlips(take);
      run(take);
    } else if (land - s > 64) {
      // Too far to the next roof: a flip down to the street first.
      jump(s + 36 + f.rand() * 6, ground);
      i -= 1;
      continue;
    }
    jump(land, p.y);
    if (p.roof) run(p.b - 1);
  }
  if (y !== ground) jump(s + 36 + f.rand() * 6, ground);
  streetFlips(sEnd);
  run(sEnd);
  return { dir, start: sStart, end: sEnd, segs };
}

// The surface under column x for someone with his feet on row y: the highest roof or crown below
// him there, or the street.
function floorAt(f, route, x, y) {
  let floor = f.groundY + 7;
  for (const seg of route.segs) {
    if (seg.jump || seg.y0 >= floor || seg.y0 < y) continue;
    const a = route.dir > 0 ? seg.s0 : -seg.s1;
    const b = route.dir > 0 ? seg.s1 : -seg.s0;
    if (x >= a - 1 && x <= b + 1) floor = seg.y0;
  }
  return floor;
}

// Places runner n at distance s along the route; `k` varies his flips from hers.
function placeRunner(f, route, n, s, k) {
  const ground = f.groundY + 7;
  n.dir = route.dir;
  n.x = route.dir * s;
  n.c = s / NINJA_STRIDE;
  n.pose = "run";
  n.y = ground;
  if (s < route.start || s >= route.end) {
    n.floor = ground;
    return;
  }
  const i = route.segs.findIndex((seg) => s < seg.s1);
  const seg = route.segs[i];
  if (seg.jump) {
    const u = (s - seg.s0) / (seg.s1 - seg.s0);
    const rise = seg.high + Math.abs(seg.y1 - seg.y0) / 2;
    n.pose = "jump";
    n.u = u;
    n.flips = seg.flips + ((i + k) % 3 === 0 ? 1 : 0);
    n.y = seg.y0 + (seg.y1 - seg.y0) * u - 4 * rise * u * (1 - u);
  } else {
    n.y = seg.y0;
    if (i > 0 && route.segs[i - 1].jump && s - seg.s0 < NINJA_CROUCH) n.pose = "land";
  }
  n.floor = floorAt(f, route, n.x, n.y);
}

function restingRunner(kind) {
  return { active: false, kind, x: -100, y: null, floor: null, dir: 1, pose: "run", c: 0, u: 0, flips: 1 };
}

function startChase(f) {
  const { chase, chasers, shuriken } = f.extra;
  const dir = f.rand() < 0.5 ? 1 : -1;
  chase.route = chaseRoute(f, dir);
  chase.t0 = f.time;
  chase.active = true;
  let gap = 0;
  const count = f.rand() < 0.5 ? 2 : 3;
  chasers.forEach((n, i) => {
    gap += 20 + f.rand() * 12;
    n.gap = gap;
    n.active = i < count;
  });
  shuriken.stars = [];
  shuriken.due = f.time + 1.5;
}

function runChase(f) {
  const { chase, chasers, shuriken } = f.extra;
  const out = isNight(f) && f.stage >= 5;
  if (!out) {
    chase.active = false;
    for (const n of chasers) n.active = false;
    shuriken.stars = [];
  }
  tickTimer(f, chase, [25, 20], () => startChase(f), out && !chase.active);
  if (!chase.active) return;
  const route = chase.route;
  const ran = route.start + (f.time - chase.t0) * NINJA_SPEED;
  placeRunner(f, route, chase, ran, 0);
  let last = ran;
  chasers.forEach((n, k) => {
    if (!n.active) return;
    placeRunner(f, route, n, ran - n.gap, k + 1);
    last = ran - n.gap;
  });
  // A chaser on his feet throws a shuriken after her now and then.
  if (f.time >= shuriken.due) {
    shuriken.due = f.time + 1.2 + f.rand() * 1.6;
    const thrower = chasers.filter((n) => n.active && n.pose === "run" && n.x > 0 && n.x < f.cols)[0];
    if (thrower && shuriken.stars.length < 4) {
      shuriken.stars.push({ x: thrower.x + thrower.dir * 6, y: thrower.y - 8, dir: thrower.dir, at: f.time });
    }
  }
  shuriken.stars = shuriken.stars.filter((st) => f.time - st.at < 1.4);
  if (last >= route.end) {
    chase.active = false;
    for (const n of chasers) n.active = false;
  }
}

// A shuriken: a four-pointed steel star, spinning as it flies.
function drawShuriken(g, f, star) {
  const t = f.time - star.at;
  const x = Math.round(star.x + star.dir * SHURIKEN_SPEED * t);
  const y = Math.round(star.y + 6 * t * t);
  const [lit, dark] = g.pal.steel;
  rect(g, dark, x, y, 1, 1);
  const arms =
    Math.floor(t * 16) % 2
      ? [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]
      : [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ];
  for (const [dx, dy] of arms) rect(g, lit, x + dx, y + dy, 1, 1);
}

// The oiran procession: once in a while by day, from the sixth watering, every three to five
// minutes, the temple bell in the tower beside the cliff shrine rings three slow strikes. With each
// the striker log draws back and swings into the bell, the bell sways, rings of its sound spread
// through the sky and the mist at the falls glimmers. At the third the townsfolk step back off the
// street, stop and turn to watch, and the procession comes in from one edge and crosses the whole
// town at a stately pace: a lantern bearer, the kamuro ringing her hand bell, the oiran in her
// figure-eight step under the red parasol, and the parasol bearer behind her, with petals drifting
// down round her. When the last of them has gone the town walks on. Night ends it.
//
// The bell is the trigger, kept apart from the walk: bellAt(t) says how the bell and its log hang
// t seconds into the event, and the walk starts at PROCESSION_ENTERS. f.extra.procession is
// { next, active, t0, dir, x }: x is where the oiran is.
const BELL_STRIKES = [0.8, 2.6, 4.4]; // s into the event
const BELL_PULL = 0.7; // s the log takes to draw back and swing in
const BELL_RING = 1.6; // s a ring of sound spreads
const PROCESSION_ENTERS = 5.6; // s into the event
const PROCESSION_SPEED = 6; // px a second: the slowest walk in the town
const RETINUE = [
  ["lantern", 34],
  ["kamuro", 20],
  ["oiran", 0],
  ["parasol", -14],
];
const PROCESSION_LEAD = 46; // px from the oiran to past the lantern bearer's front
const PROCESSION_TAIL = 30; // px from the oiran to past the parasol bearer's back

// The bell t seconds into the event: { swing, off } (see bellTower), or null once it has stilled.
function bellAt(t) {
  if (t < 0 || t > BELL_STRIKES[2] + 2.5) return null;
  let off = 1;
  let swing = 0;
  for (const at of BELL_STRIKES) {
    const u = (t - (at - BELL_PULL)) / BELL_PULL;
    if (u >= 0 && u < 0.6) off = 1 + Math.round((3 * u) / 0.6);
    else if (u >= 0.6 && u < 1) off = Math.round(4 * (1 - (u - 0.6) / 0.4));
    else if (t >= at && t < at + 0.25) off = 2;
    const d = t - at;
    if (d >= 0 && d < 2.5) swing = clamp(Math.round(Math.sin(d * 7) * 1.4 * Math.exp(-1.5 * d)), -1, 1);
  }
  return { swing, off };
}

function procession(f) {
  return f.extra.procession;
}

function proceeding(f) {
  const pr = procession(f);
  return pr.active ? f.time - pr.t0 : null;
}

// Where the oiran is t seconds into the event: off the page at the edge they enter from, then on
// along the street.
function oiranX(f, pr, t) {
  const start = pr.dir > 0 ? -PROCESSION_LEAD : f.cols + PROCESSION_LEAD;
  return start + pr.dir * Math.max(0, t - PROCESSION_ENTERS) * PROCESSION_SPEED;
}

function startProcession(f) {
  const pr = procession(f);
  pr.active = true;
  pr.t0 = f.time;
  pr.dir = f.rand() < 0.5 ? 1 : -1;
  pr.x = oiranX(f, pr, 0);
}

function runProcession(f) {
  const pr = procession(f);
  const out = !isNight(f) && f.stage >= 6;
  if (!out) pr.active = false;
  tickTimer(f, pr, [180, 120], () => startProcession(f), out && !pr.active);
  const t = proceeding(f);
  if (t !== null) {
    pr.x = oiranX(f, pr, t);
    const gone = pr.dir > 0 ? pr.x - PROCESSION_TAIL > f.cols : pr.x + PROCESSION_TAIL < 0;
    if (gone) pr.active = false;
  }
  // The bell and the mist, on their plants.
  const now = proceeding(f);
  for (const p of f.plants) {
    if (p.kind === "shrine") p.bell = now === null ? null : bellAt(now);
    if (p.kind === "falls") {
      p.glimmer = now === null ? 0 : clamp(Math.min(now - BELL_STRIKES[0], PROCESSION_ENTERS + 3 - now) / 1.5, 0, 1);
    }
  }
}

// The townsfolk watch from the bell's third strike until the procession has gone: each steps back
// two rows off the street, stops and turns toward the oiran; after it, each steps back down and
// walks on. Called after the walker's own step; x0 is where it was before the step.
function watchProcession(f, w, dt, x0) {
  const t = proceeding(f);
  const watching = t !== null && t >= BELL_STRIKES[2];
  if (watching) {
    w.x = x0;
    if (w.state === "walk") w.state = "sit";
    w.timer = Math.max(w.timer, 1.5);
    const pr = procession(f);
    if (Math.abs(pr.x - w.x) > 3) w.dir = pr.x > w.x ? 1 : -1;
  }
  w.aside = clamp((w.aside ?? 0) + (watching ? dt : -dt) * 4, 0, 2);
  w.y = w.aside > 0 ? f.groundY + 7 - Math.round(w.aside) : undefined;
}

// The rings of the bell's sound, spreading out from the tower through the sky.
function drawBellRing(g, bx, by, d) {
  const u = d / BELL_RING;
  const r = 3 + u * 24;
  const n = Math.round(r * 4);
  g.ctx.globalAlpha = 0.9 * (1 - u);
  for (let i = 0; i < n; i += 1) {
    if (i % 3 === 2) continue;
    const a = (i / n) * Math.PI * 2;
    rect(g, g.pal.gold, Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r * 0.75), 1, 1);
  }
  g.ctx.globalAlpha = 1;
}

function drawBellRings(g, f) {
  const t = proceeding(f);
  if (t === null) return;
  const shrinePlant = f.plants.find((p) => p.kind === "shrine");
  if (!shrinePlant) return;
  const bx = shrinePlant.x + 12;
  const by = f.groundY + 1 - SHRINE_ROWS - 5;
  for (const at of BELL_STRIKES) {
    const d = t - at;
    if (d >= 0 && d < BELL_RING) drawBellRing(g, bx, by, d);
  }
}

// The procession on the street, back to front, and the petals drifting round the oiran.
function drawProcession(g, f) {
  const t = proceeding(f);
  if (t === null || t < PROCESSION_ENTERS) return;
  const pr = procession(f);
  const walked = (t - PROCESSION_ENTERS) * PROCESSION_SPEED;
  for (const [kind, ahead] of [...RETINUE].reverse()) {
    const x = pr.x + pr.dir * ahead;
    if (x < -30 || x > f.cols + 30) continue;
    const c = kind === "oiran" ? walked / 8 : walked / 6;
    processionAt(g, { kind, x, dir: pr.dir, c, state: "walk", since: f.time - 10 }, f.time);
  }
  for (let i = 0; i < 10; i += 1) {
    const fall = (i * 0.37 + f.time * 0.12) % 1;
    const x = Math.round(pr.x + 4 + Math.sin(f.time * 0.9 + i * 1.7) * 12 + (i - 5) * 2);
    const y = Math.round(f.groundY - 34 + fall * 40);
    const flip = Math.sin(f.time * 3 + i) > 0;
    g.ctx.globalAlpha = Math.min(1, (1 - fall) * 3);
    rect(g, g.pal.petal[flip ? 0 : 1], x, y, flip ? 2 : 1, 1);
  }
  g.ctx.globalAlpha = 1;
}

// The townsfolk: who comes out, from which watering, how fast they walk, and whether they are
// out by night. The first watering brings only animals; then one more person comes with each
// watering. At the seventh the red samurai in his lacquered armour comes, and at the seventh and
// eighth a second woman, child, merchant and farmer in other colours make the town busy. By night
// the town is quiet: only the woman, carrying a lantern, and the red samurai on his rounds are out.
// On a phone only the first two are shown.
const FOLK = [
  { kind: "child", label: "child with a pinwheel", arrives: 2, when: "day", speed: 10, walk: [2, 5] },
  { kind: "woman", label: "woman in a kimono with a parasol", arrives: 3, speed: 6, walk: [3, 7] },
  { kind: "farmer", label: "farmer with a hoe", arrives: 4, when: "day", phone: "hide", speed: 7, walk: [3, 7] },
  {
    kind: "merchant",
    label: "merchant with a shoulder pole",
    arrives: 5,
    when: "day",
    phone: "hide",
    speed: 8,
    walk: [3, 7],
  },
  { kind: "samurai", label: "wandering samurai", arrives: 6, when: "day", phone: "hide", speed: 9, walk: [4, 8] },
  { kind: "redsamurai", label: "red samurai in lacquered armour", arrives: 7, phone: "hide", speed: 7, walk: [4, 9] },
];
const LANTERN_FOLK = new Set(["woman"]);

// The second townsfolk: the same people in other colours, [light, dark] palette changes.
const MORE_FOLK = [
  {
    kind: "woman",
    label: "second woman, in a teal kimono",
    arrives: 7,
    when: "day",
    speed: 5,
    walk: [3, 6],
    colours: [
      { kimono: ["#7ad0c0", "#4eaa9a", "#36807a"], parasol: ["#b48ae0", "#8e62c0", "#6a449a"] },
      { kimono: ["#4e8a90", "#3c6e78", "#2c525e"], parasol: ["#7c60a8", "#62488c", "#48346c"] },
    ],
  },
  {
    kind: "child",
    label: "second child, in blue",
    arrives: 7,
    when: "day",
    speed: 11,
    walk: [2, 4],
    colours: [{ child: ["#6ab0ff", "#4a88e0", "#2e62b0"] }, { child: ["#4a6ab8", "#3a5498", "#2a3e74"] }],
  },
  {
    kind: "merchant",
    label: "second merchant, in green",
    arrives: 8,
    when: "day",
    speed: 7,
    walk: [3, 7],
    colours: [{ indigo: ["#7cc48a", "#56a066", "#3c7a4c"] }, { indigo: ["#4a7a6a", "#3a6256", "#2a4a42"] }],
  },
  {
    kind: "farmer",
    label: "second farmer",
    arrives: 8,
    when: "day",
    speed: 6,
    walk: [3, 6],
    colours: [{ indigo: ["#c49a6a", "#a07a4e", "#7a5a38"] }, { indigo: ["#7a6a5a", "#5e5046", "#463c36"] }],
  },
];

function folkActor(folk, id) {
  return walkerActor({
    id,
    label: folk.label,
    kind: "animal",
    family: "townsfolk",
    sprites: folk.colours
      ? []
      : [folk.kind, `${folk.kind}-resting`, ...(LANTERN_FOLK.has(folk.kind) ? [`${folk.kind}-lantern`] : [])],
    arrives: folk.arrives,
    when: folk.when ?? "always",
    phone: folk.phone ?? (folk.colours ? "hide" : "show"),
    move: { speed: folk.speed, stride: 6, sit: [2, 6], walk: folk.walk },
    strideSpec: [TOWNSFOLK_STRIDE[folk.kind], TOWNSFOLK_CYCLE],
    step: watchProcession,
    draw: (g, w, f) => {
      const night = isNight(f);
      const near = g.pal;
      if (folk.colours) g.pal = { ...near, ...folk.colours[night ? 1 : 0] };
      townsfolkAt(g, { ...w, kind: folk.kind, lantern: night && LANTERN_FOLK.has(folk.kind) }, f.time);
      g.pal = near;
    },
  });
}

const townsfolk = [
  ...FOLK.map((folk) => folkActor(folk, folk.kind)),
  ...MORE_FOLK.map((folk) => folkActor(folk, `${folk.kind}-2`)),
];

// The red fox hunts mice in the grass: now and then it stops, then leaps high and comes down nose
// first. `t` is seconds into the leap.
const POUNCE_SECONDS = 1.1;

function pounceLift(t) {
  return Math.sin(Math.PI * Math.min(1, t / POUNCE_SECONDS)) * 6;
}

function foxStep(f, fox, dt) {
  fox.pounce ??= { next: f.time + 12 + f.rand() * 10, start: -10 };
  tickTimer(
    f,
    fox.pounce,
    [20, 10],
    (_f, pounce) => {
      pounce.start = f.time;
    },
    fox.x > 16 && fox.x < f.cols - 16,
  );
  const leap = f.time - fox.pounce.start;
  if (leap < POUNCE_SECONDS) {
    fox.state = "pounce";
    fox.lift = pounceLift(leap);
    fox.x += fox.dir * 9 * dt;
  } else {
    fox.lift = 0;
    if (fox.state === "pounce") fox.state = "sit";
    wander(f, fox, dt, { speed: 11, stride: 8, sit: [2, 4], walk: [3, 6] });
  }
  settleCanid(f, fox);
}

// The small birds, out by day only. Japanese white-eyes flit in and perch in the sakura crowns,
// barn swallows swoop across the town, and a pair of house sparrows sits on a town house's ridge.

// Where a white-eye can perch: the top of the highest clump of each full-grown sakura, as canopy()
// draws it.
function sakuraSpots(f) {
  return f.plants
    .map((p, order) => ({ p, order }))
    .filter(({ p }) => p.kind === "sakura" && p.shown - p.born >= 2)
    .map(({ p, order }) => {
      const tall = treeRows(f, p, 52);
      const [fx, fy, fs] = CROWN[3];
      const x = p.x + Math.round(fx * tall);
      const h = Math.max(2, Math.round(Math.round(fs * tall) * 0.72));
      const y = f.groundY + p.depth - Math.round(fy * tall) - Math.round(h / 2) + 1;
      return { x, order, top: () => ({ x, y }) };
    });
}

// The sparrows' house: the first full-grown town house from the left, and the top row of its roof
// as machiya() draws it.
function sparrowRoof(f) {
  const p = f.plants.find((q) => q.kind === "machiya" && q.shown - q.born >= 1.5);
  if (!p) return null;
  return { x: p.x, top: f.groundY + p.depth - 32 };
}

const birds = [
  crossingActor({
    id: "whiteeye",
    label: "Japanese white-eye (perches in the sakura)",
    kind: "bird",
    family: "small-flyers",
    sprites: ["whiteeye", "whiteeye-perched"],
    arrives: 2,
    when: "day",
    first: 2,
    mode: "perch",
    every: [6, 5],
    speed: 26,
    spawn: (f) => ({ y: f.groundY - 30 - f.rand() * 24 }),
    spots: sakuraSpots,
    small: "whiteeye",
    odds: 0.5,
    stay: [8, 16],
    draw: (g, b, f) => flyerAt(g, b, f.time, "whiteeye"),
  }),
  crossingActor({
    id: "swallow",
    label: "barn swallow",
    kind: "bird",
    family: "small-flyers",
    sprites: ["swallow"],
    arrives: 3,
    when: "day",
    first: 3,
    every: [5, 6],
    speed: 46,
    margin: 30,
    spawn: (f) => ({ y: f.groundY - 18 - f.rand() * 40 }),
    draw: (g, b, f) => flyerAt(g, b, f.time, "swallow"),
  }),
  drawStep("sparrows", (g, f) => {
    const roof = sparrowRoof(f);
    if (!roof || isNight(f)) return;
    const foot = footOf(g, "sparrow");
    const gv = groundOf(SMALL.sparrow);
    f.extra.sparrows.forEach((s, i) => {
      if (!s.active) return;
      const m = movePose(Object.fromEntries(Object.keys(SMALL_MOVES).map((k) => [k, doing(s, k, f.time)])));
      const dir = m.turned ? -s.dir : s.dir;
      const sx = roof.x + (i ? 5 : -4);
      const x = Math.round(dir > 0 ? sx - foot.u : sx + foot.u + 1);
      perchedSmall(g, "sparrow", x, roof.top + foot.v - gv, f.time, m.pose, { dir });
    });
  }),
  {
    label: "house sparrows on a roof ridge",
    kind: "bird",
    family: "small-flyers",
    presence: ["sparrows[0]", "sparrows[1]"],
    sprites: ["sparrow-perched"],
  },
];

// The animals, sized against the townsfolk with the kit's scale: macaques at the first watering
// (the smallest walker), a sika stag and doe at the second, the red fox, the hunter, at the third.
// The deer and the macaques are out by day; the fox hunts day and night. By night a tanuki comes
// out to forage and a Ural owl glides over the town.
const animals = [
  walkerActor({
    id: "macaque",
    label: "Japanese macaque",
    kind: "animal",
    family: "primates",
    sprites: ["macaque", "macaque-sitting", "macaque-yawning"],
    arrives: 1,
    when: "day",
    move: { speed: 8, stride: 6, sit: [3, 7], walk: [2, 5] },
    draw: (g, w, f) => macaqueAt(g, w, f.time),
  }),
  walkerActor({
    id: "sika",
    label: "sika deer (stag and doe)",
    kind: "animal",
    family: "deer",
    presence: ["sika", "sika-doe"],
    sprites: ["sika", "sika-doe", "sika-grazing", "sika-lying"],
    arrives: 2,
    when: "day",
    props: { kind: "sika", sex: "m" },
    move: { speed: 6, stride: 5, sit: [4, 8], walk: [3, 6] },
    draw: (g, w, f) => cervidAt(g, w, f.time),
  }),
  followerActor({
    id: "sika-doe",
    lead: "sika",
    gap: 14,
    arrives: 2,
    when: "day",
    phone: "hide",
    scale: 1,
    props: { kind: "sika", sex: "f" },
    draw: (g, w, f) => cervidAt(g, w, f.time),
  }),
  walkerActor({
    id: "fox",
    label: "red fox",
    kind: "animal",
    family: "dogs",
    sprites: ["fox", "fox-pounce"],
    arrives: 3,
    phone: "hide",
    props: { kind: "red", pal: "fox" },
    settleFn: null,
    step: foxStep,
    draw: (g, w, f) => canidAt(g, w, f.time),
  }),
  walkerActor({
    id: "tanuki",
    label: "tanuki (night)",
    kind: "animal",
    family: "dogs",
    sprites: ["tanuki", "tanuki-sitting"],
    arrives: 2,
    when: "night",
    props: { kind: "tanuki" },
    move: { speed: 6, stride: 5, sit: [3, 7], walk: [2, 5] },
    settleFn: settleCanid,
    draw: (g, w, f) => canidAt(g, w, f.time),
  }),
  crossingActor({
    id: "owl",
    label: "Ural owl (night)",
    kind: "bird",
    family: "owls",
    sprites: ["owl", "owl-glide"],
    arrives: 3,
    when: "night",
    first: 4,
    mode: "drift",
    every: [12, 8],
    speed: 13,
    spawn: (f) => ({ y: f.groundY - 40 - f.rand() * 16 }),
    draw: (g, b, f) => owlFlyAt(g, b, f.time, "barred", true),
  }),
];

const extras = runCast(
  [
    drawStep(
      "fireworks-far",
      (g, f) => {
        if (f.reduced || f.stage < 8 || !isNight(f)) return;
        drawHanabiGlow(g, f, f.extra.fireworks, FAR);
        drawHanabi(g, f, f.extra.fireworks, FAR);
      },
      { back: true },
    ),
    drawStep("fireworks", (g, f) => {
      if (f.reduced || f.stage < 8 || !isNight(f)) return;
      drawHanabiGlow(g, f, f.extra.fireworks, NEAR);
      drawHanabi(g, f, f.extra.fireworks, NEAR);
    }),
    {
      label: "hanabi fireworks over the town, near and far (night)",
      kind: "effect",
      layer: "far ones behind the mountains; near ones in front of the plants, behind the animals",
      arrives: 8,
      fixed:
        "far shells about twice a second, middle ones every 2 to 4 s, big near ones every 3 to 6 s, " +
        "at most 20 at once, and a volley at the full watering's finale",
      sprites: ["fireworks", "fireworks-far"],
    },
    drawStep("bell-ring", drawBellRings),
    {
      label: "temple bell ringing in its tower by the cliff shrine, heralding the procession",
      kind: "effect",
      layer: "in front of the plants, behind the animals",
      arrives: 6,
      fixed: "three strikes before each procession",
      sprites: ["bell-ring"],
    },
    ...animals,
    ...birds,
    ...townsfolk,
    drawStep("procession", drawProcession),
    {
      label: "oiran procession: an oiran under a red parasol, her kamuro and bearers (day, rare)",
      kind: "animal",
      family: "townsfolk",
      presence: ["procession"],
      sprites: ["oiran", "kamuro", "lantern-bearer", "parasol-bearer"],
    },
    drawStep("chase", (g, f) => {
      const { chase, chasers, shuriken } = f.extra;
      for (const n of [...chasers].reverse()) {
        if (n.active && n.x > -12 && n.x < f.cols + 12) ninjaAt(g, n, f.time);
      }
      if (chase.active && chase.x > -12 && chase.x < f.cols + 12) ninjaAt(g, chase, f.time);
      for (const star of shuriken.stars) drawShuriken(g, f, star);
    }),
    {
      label: "kunoichi in pink, fleeing over the roofs (night chase)",
      kind: "animal",
      family: "townsfolk",
      presence: ["chase"],
      sprites: ["kunoichi", "kunoichi-jump", "kunoichi-flip", "kunoichi-land"],
    },
    {
      label: "ninjas in black, chasing her (night chase)",
      kind: "animal",
      family: "townsfolk",
      presence: ["chasers[0]", "chasers[1]", "chasers[2]"],
      sprites: ["ninja", "ninja-jump", "ninja-flip", "ninja-land", "shuriken"],
    },
    // The sakura storm and the pine's shower are daytime: at night the sky is the fireworks'.
    drawStep("sakura-storm", (g, f) => {
      if (f.stage >= 2 && !isNight(f)) drawPetals(g, f, f.extra.petals);
    }),
    drawStep("blossom-shower", (g, f) => {
      const pine = f.extra.pine;
      if (f.reduced || f.stage < 8 || !pine || isNight(f)) return;
      const amount = smooth(clamp(pine.shown - 7, 0, 1));
      if (amount > 0) drawShower(g, f, f.extra.shower, pine, amount);
    }),
    {
      label: "blossom shower from the giant pine (day)",
      kind: "effect",
      layer: "in front of the plants",
      arrives: 8,
      fixed: "four petals for every five columns",
      sprites: ["blossom-shower"],
    },
    {
      label: "sakura petal storm (day)",
      kind: "effect",
      layer: "in front of the plants",
      arrives: 2,
      fixed: "one petal for every five columns",
      sprites: ["petals"],
    },
    drawStep("lanterns", (g, f) => {
      if (f.stage < 2 || !isNight(f)) return;
      // A warm haze rises off the town, then the lanterns float up.
      for (let dy = 0; dy < 7; dy += 1) {
        g.ctx.globalAlpha = clamp(0.2 - dy * 0.028, 0, 1);
        rect(g, g.pal.lantern[0], 0, f.groundY - dy, f.cols, 1);
      }
      g.ctx.globalAlpha = 1;
      drawLanterns(g, f, f.extra.lanterns);
    }),
    {
      label: "floating lanterns (night)",
      kind: "effect",
      layer: "in front of the plants",
      arrives: 2,
      fixed: "one lantern for every eighteen columns",
      sprites: ["lanterns"],
    },
    drawStep("straw-hat", (g, f) => {
      const at = hatFlight(f, f.extra.hat);
      if (at) drawHat(g, at.x, at.y, at.turn);
    }),
    {
      label: "straw hat with a red band, blown across now and then",
      kind: "effect",
      layer: "in front of the plants",
      arrives: 3,
      fixed: "one hat, every 35 to 60 s",
      sprites: ["straw-hat"],
    },
  ],
  {
    init(f) {
      const { cols, groundY, rand } = f;
      return {
        pine: f.plants.find((p) => p.kind === "giantPine"),
        sparrows: [0, 1].map((i) => percher(f, 0, 0, i ? -1 : 1, SMALL_MOVES)),
        shower: Array.from({ length: Math.round(cols * 0.8) }, (_, i) => ({
          pad: i,
          along: rand() - 0.5,
          off: rand(),
          fall: 5 + rand() * 4,
          drift: 10 + rand() * 40,
          ph: rand() * 6.28,
        })),
        petals: Array.from({ length: Math.round(cols / 5) }, () => ({
          x: rand() * cols,
          y: rand() * groundY,
          vx: 8 + rand() * 10,
          vy: 4 + rand() * 5,
          ph: rand() * 6.28,
        })),
        lanterns: Array.from({ length: Math.max(4, Math.round(cols / 18)) }, () => ({
          x: 4 + rand() * (cols - 8),
          off: rand(),
          speed: 2.5 + rand() * 2.5,
          ph: rand() * 6.28,
        })),
        hat: { next: (f.time ?? 0) + 14, start: -Infinity, dir: 1, y: 0.3 },
        fireworks: {
          next: (f.time ?? 0) + 3,
          far: { next: (f.time ?? 0) + 1 },
          near: { next: (f.time ?? 0) + 5 },
          shells: [],
          volley: null,
        },
        chase: { next: (f.time ?? 0) + 6, ...restingRunner("kunoichi") },
        procession: { next: (f.time ?? 0) + 90, active: false, t0: 0, dir: 1, x: -100 },
        chasers: [0, 1, 2].map(() => restingRunner("ninja")),
        shuriken: { stars: [], due: 0 },
      };
    },
    // Redrawn at the quick pace while anything flies or runs across: the sakura storm by day, the
    // hat, the fireworks, the ninjas and the procession. The still scenery is kept as bitmaps, so it costs little.
    busy(f) {
      const x = f.extra;
      if (!x) return false;
      if (f.stage >= 2 && !isNight(f)) return true;
      if (x.chase.active || x.procession.active || hatFlight(f, x.hat)) return true;
      return x.fireworks.shells.some((s) => f.time < s.at + s.rise + HANABI_LIFE);
    },
    update(f) {
      // The sparrows come to their roof from the fourth watering, by day, once it is built.
      const roofed = !isNight(f) && f.stage >= 4 && sparrowRoof(f) !== null;
      for (const s of f.extra.sparrows) {
        s.active = roofed;
        if (s.active) fidget(f, s);
      }
      tickTimer(
        f,
        f.extra.hat,
        [35, 25],
        (_f, hat) => {
          hat.start = f.time;
          hat.dir = f.rand() < 0.5 ? 1 : -1;
          hat.y = 0.22 + f.rand() * 0.2;
        },
        f.stage >= 3,
      );
      const fw = f.extra.fireworks;
      const sky = f.stage >= 8 && isNight(f) && !f.reduced;
      tickTimer(f, fw, HANABI.mid.every, () => launchHanabi(f, fw, "mid"), sky);
      tickTimer(f, fw.far, HANABI.far.every, () => launchHanabi(f, fw, "far"), sky);
      tickTimer(f, fw.near, HANABI.near.every, () => launchHanabi(f, fw, "near"), sky);
      // The full watering's finale: a volley as its jets go up, once per release.
      const jet = f.fountain;
      if (sky && jet?.level === 8 && jet.jetting && fw.volley !== jet.start) {
        fw.volley = jet.start;
        ["near", "mid", "far", "near", "far", "mid"].forEach((size, i) => {
          launchHanabi(f, fw, size, i * 0.3);
        });
      }
      runChase(f);
      runProcession(f);
    },
  },
);

const SPRITES = {
  petals: (g) => {
    const f = { cols: g.cols, groundY: g.groundY, time: 0.5 };
    drawPetals(
      g,
      f,
      [0, 1, 2, 3, 4, 5].map((i) => ({ x: 10 + i * 12, y: 8 + i * 5, vx: 10, vy: 5, ph: i })),
    );
  },
  lanterns: (g) => {
    const f = { cols: g.cols, groundY: g.groundY, time: 0 };
    drawLanterns(
      g,
      f,
      [0, 1, 2].map((i) => ({ x: 20 + i * 20, off: 0.4 + i * 0.15, speed: 3, ph: i })),
    );
  },
  fireworks: (g) => {
    const f = { cols: g.cols, groundY: g.groundY, time: 2, theme: g.theme };
    const shell = {
      size: "near",
      at: 0,
      rise: 1,
      x: Math.round(g.cols / 2),
      y: 16,
      from: 30,
      r: 14,
      n: 32,
      tone: 0,
      inner: 2,
      spin: 0,
    };
    const mid = { ...shell, size: "mid", at: 1.4, x: shell.x - 20, r: 9, n: 22, tone: 1, inner: -1 };
    const fw = { shells: [shell, mid] };
    drawHanabiGlow(g, f, fw, NEAR);
    drawHanabi(g, f, fw, NEAR);
  },
  "fireworks-far": (g) => {
    const f = { cols: g.cols, groundY: g.groundY, time: 2, theme: g.theme };
    const shell = { size: "far", at: 0, rise: 1, x: 24, y: 30, from: 24, r: 6, n: 14, tone: 3, inner: -1, spin: 0 };
    drawHanabi(g, f, { shells: [shell, { ...shell, at: 0.6, x: 50, y: 34, tone: 4, r: 5 }] }, FAR);
  },
  ...Object.fromEntries(
    ["ninja", "kunoichi"].flatMap((kind) => [
      [kind, (g, frame) => ninjaAt(g, walk(frame, { kind, c: frame.phase }), frame.time ?? 0)],
      [`${kind}-jump`, (g, frame) => ninjaAt(g, walk(frame, { kind, pose: "jump", u: 0.1, lift: 4 }), 0)],
      [
        `${kind}-flip`,
        (g, frame) =>
          ninjaAt(g, walk(frame, { kind, pose: "jump", u: 0.2 + 0.6 * ((frame.phase ?? 0) % 1), lift: 12 }), 0),
      ],
      [`${kind}-land`, (g, frame) => ninjaAt(g, walk(frame, { kind, pose: "land" }), 0)],
    ]),
  ),
  ...Object.fromEntries(
    ["oiran", "kamuro", "lantern", "parasol"].map((kind) => [
      kind === "lantern" || kind === "parasol" ? `${kind}-bearer` : kind,
      (g, frame) => processionAt(g, walk(frame, { kind, c: frame.phase }), frame.time ?? 0),
    ]),
  ),
  shuriken: (g, frame) => drawShuriken(g, { time: (frame.phase ?? 0) / 16 }, { x: 40, y: 30, dir: 1, at: 0 }),
  "straw-hat": (g, frame) => drawHat(g, 30, 30, frame.phase ?? 0),
  "bell-ring": (g, frame) => drawBellRing(g, 30, 30, (frame.phase ?? 0.3) * BELL_RING),
  "blossom-shower": (g) => {
    const f = { cols: g.cols, groundY: g.groundY, time: 1.5, theme: g.theme };
    const pine = { x: 40, reach: 0.4, shown: 8 };
    const shower = Array.from({ length: 30 }, (_, i) => ({
      pad: i,
      along: ((i * 7) % 10) / 10 - 0.5,
      off: (i * 0.37) % 1,
      fall: 6,
      drift: 20 + (i % 5) * 6,
      ph: i,
    }));
    drawShower(g, f, shower, pine, 1);
  },
  macaque: (g, frame) => macaqueAt(g, walk(frame), 0),
  "macaque-sitting": (g, frame) => macaqueAt(g, walk(frame, { state: "sit", pose: "sit" }), 0),
  "macaque-yawning": (g, frame) => macaqueAt(g, walk(frame, { state: "sit", act: "yawn", actAt: 0.8 }), 0),
  sika: (g, frame) => cervidAt(g, walk(frame, { kind: "sika", sex: "m" })),
  "sika-doe": (g, frame) => cervidAt(g, walk(frame, { kind: "sika", sex: "f" })),
  "sika-grazing": (g, frame) => cervidAt(g, walk(frame, { kind: "sika", sex: "m", state: "sit" })),
  "sika-lying": (g, frame) => cervidAt(g, walk(frame, { kind: "sika", sex: "f", state: "sit", pose: "lie" })),
  fox: (g, frame) => canidAt(g, walk(frame, { kind: "red", pal: "fox" })),
  tanuki: (g, frame) => canidAt(g, walk(frame, { kind: "tanuki" })),
  "tanuki-sitting": (g, frame) => canidAt(g, walk(frame, { kind: "tanuki", state: "sit" })),
  owl: (g, frame) => owlFlyAt(g, bird(frame), 0.4, "barred"),
  "owl-glide": (g, frame) => owlFlyAt(g, bird(frame), 2.2, "barred"),
  whiteeye: (g, frame) => flyerAt(g, bird(frame), 0, "whiteeye"),
  "whiteeye-perched": (g) => perchedSmall(g, "whiteeye", 40, 40, 0, blendPose({})),
  swallow: (g, frame) => flyerAt(g, bird(frame), 0, "swallow"),
  "sparrow-perched": (g) => perchedSmall(g, "sparrow", 40, 40, 0, blendPose({})),
  "fox-pounce": (g, frame) => canidAt(g, walk(frame, { kind: "red", pal: "fox", state: "pounce", lift: 6 })),
  ...Object.fromEntries(
    FOLK.flatMap(({ kind }) => [
      [kind, (g, frame) => townsfolkAt(g, walk(frame, { kind, c: frame.phase }), frame.time ?? 0)],
      [`${kind}-resting`, (g, frame) => townsfolkAt(g, walk(frame, { kind, state: "sit", since: 0 }), 3)],
      ...(LANTERN_FOLK.has(kind)
        ? [[`${kind}-lantern`, (g, frame) => townsfolkAt(g, walk(frame, { kind, c: frame.phase, lantern: true }), 0)]]
        : []),
    ]),
  ),
};

export const META = {
  id: "onepwano",
  label: "one_p_wano",
  group: "woods",
  tint: ["#ffd6e6", "rgb(200 90 130)"],
  backdrop: {
    light: {
      green: "#bfe3f5",
      "green-soft": "#e3f3fb",
      peach: "#ffe3cf",
      blush: "#ffe1ec",
      bloom: "#cfe9f8",
    },
    dark: {
      green: "rgb(110 90 190 / 0.36)",
      "green-soft": "rgb(90 80 170 / 0.2)",
      peach: "rgb(255 170 80 / 0.18)",
      blush: "rgb(220 110 200 / 0.2)",
      bloom: "rgb(150 110 220 / 0.32)",
    },
  },
};

export default {
  ...META,
  cast: extras.cast,
  sprites: SPRITES,
  plantFamilies: {},
  palettes: { light: LIGHT, dark: DARK },
  fade: { light: [0.25, 0.4], dark: [0.4, 0.6] },
  mature: {
    cloudFar: 2,
    cloudMid: 2,
    cloudNear: 2,
    needle: 2,
    karst: 2,
    rangeFar: 1.5,
    ridge: 1.5,
    hillMid: 1.5,
    foothill: 1.5,
    farHouse: 1.5,
    pagoda: 1.5,
    spire: 2,
    cliff: 1.5,
    giantPine: 2.5,
    castle: 2,
    falls: 1.5,
    shrine: 1.5,
    bridge: 1.5,
    machiya: 1.5,
    minka: 1.5,
    toro: 1,
    sakura: 2,
    momiji: 2,
    blackPine: 2,
    bamboo: 2,
    tuft: 1.5,
  },
  // Everything that stands still once grown is kept as a bitmap (stillPaint), and the trees by the
  // pixel their crowns sway, so a frame lays a few hundred bitmaps instead of tens of thousands of
  // pixels. The falls, the bamboo and the grass move every pixel, so they are drawn each frame.
  paint: {
    cloudFar,
    cloudMid,
    cloudNear,
    needle: stillPaint(needle),
    karst: stillPaint(karst),
    rangeFar: stillPaint(distant(rangeFar, 0.12)),
    ridge: stillPaint(ridge),
    hillMid: stillPaint(hillMid),
    foothill: stillPaint(foothill),
    farHouse: stillPaint(distant(farHouse, 0.1)),
    pagoda: stillPaint(pagoda),
    spire: stillPaint(spire),
    cliff: stillPaint(distant(cliff)),
    giantPine: stillPaint(distant(giantPine), (g) => pineSway(g)),
    castle: stillPaint(distant(castle)),
    falls: distant(falls),
    shrine: stillPaint(distant(shrine), (_g, p) => (p.bell ? `${p.bell.swing}:${p.bell.off}` : "")),
    bridge: stillPaint(distant(bridge)),
    machiya: stillPaint(machiya),
    minka: stillPaint(minka),
    toro: stillPaint(toro),
    sakura: stillPaint(sakura, (g, p) => treeSway(g, p.x)),
    momiji: stillPaint(momiji, (g, p) => treeSway(g, p.x)),
    blackPine: stillPaint(blackPine, (g, p) => treeSway(g, p.x)),
    bamboo,
    tuft,
  },
  generate,
  soil,
  extras,
  icon: {
    grid: [
      "............",
      "k..........k",
      "kkkkkkkkkkkk",
      ".rrrrrrrrrr.",
      "..r......r..",
      "rrrrrrrrrrrr",
      "..r..p...r..",
      "..r....p.r..",
      "..r.p....r..",
      "..r......r..",
      ".ss......ss.",
      "gggggggggggg",
    ],
    colours: { k: "#5a1e1e", r: "#e0453a", s: "#9d998f", g: "#8fbf6a", p: "#f49ac0" },
  },
};
