// Townsfolk of old Japan, for the one_p_wano scene: original people, not characters from any show.
// A woman in a kimono with a paper parasol, a merchant with baskets on a shoulder pole, a wandering
// samurai under a wide straw hat, a farmer under a pointed sugegasa hat with a hoe, a child with a
// pinwheel, and a red samurai in lacquered armour. Built like the storybook characters in
// wonderland.js: from parts (feet, legs or robe, body, sash, arms, head, hat and what they carry),
// lit from above, with a soft ground shadow, a
// four-pose step with planted feet, and, when they stop, blinks, a look about and a habit of their
// own. At night the woman and the merchant can carry glowing paper lanterns.
//
// A scene's palette supplies: skin, hair, kimono, obi, parasol, indigo, samurai, hakama, child,
// straw, cloth, wood, steel and lantern (each [light, base, shade], hair and cloth two tones), and
// glow (null by day); the red samurai also armour, kabuto ([light, base, shade]) and lacing (two).
import { frac, rect, shadowColour, TAU } from "./pixel.js";

const R = Math.round;

// ---- Pixel canvas, as in wonderland.js ---------------------------------------------------------

function canvas() {
  const m = new Map();
  const put = (x, y, c) => {
    if (c) m.set(`${x},${y}`, [x, y, c]);
  };
  return { m, put };
}

// x runs forward (the way the person faces), y up from the soles of the feet.
function flush(g, c, ox, feet, dir = 1) {
  for (const [x, y, col] of c.m.values()) {
    g.ctx.fillStyle = col;
    g.ctx.fillRect(dir > 0 ? ox + x : ox - x, feet - 1 - y, 1, 1);
  }
}

// A block lit from above: the light tone on its top row, the shade on its bottom row (when it is
// more than two rows tall) and on its back column, the base tone between.
function block(c, x0, y0, w, h, tones) {
  for (let y = y0; y < y0 + h; y += 1) {
    for (let x = x0; x < x0 + w; x += 1) {
      const top = y === y0 + h - 1;
      const low = y === y0 && h > 2;
      c.put(x, y, top ? tones[0] : low || x === x0 ? tones[2] : tones[1]);
    }
  }
}

// A soft two-row oval under the feet, from column a to b of the person's own art.
function walkerShadow(g, x, feet, dir, a, b) {
  const lo = dir > 0 ? x + a : x - b;
  const hi = dir > 0 ? x + b : x - a;
  g.ctx.fillStyle = shadowColour(g.pal);
  g.ctx.fillRect(lo + 1, feet, hi - lo - 1, 1);
  g.ctx.globalAlpha = 0.55;
  g.ctx.fillRect(lo, feet, 1, 1);
  g.ctx.fillRect(hi, feet, 1, 1);
  g.ctx.fillRect(lo + 2, feet + 1, hi - lo - 3, 1);
  g.ctx.globalAlpha = 1;
}

// ---- Timing ------------------------------------------------------------------------------------

const EASE = 0.35; // seconds to start or stop walking
const blinkAt = (t, seed) => frac((t + seed) / 3.4) < 0.05;
const lookAt = (t, seed) => (frac((t + seed) / 7) > 0.8 ? -1 : 0);

// Ground covered in one stride, in px, per person: short kimono steps, a long samurai stride.
export const TOWNSFOLK_STRIDE = { woman: 5, merchant: 6, samurai: 7, farmer: 6, child: 4, redsamurai: 7 };
export const TOWNSFOLK_CYCLE = 0.3; // seconds a stopped person takes to finish the stride
export const TOWNSFOLK = Object.keys(TOWNSFOLK_STRIDE);

// The four drawn poses of a short leg: reaching forward, planted under the body, pushed back, and
// lifted as it swings through. The far foot runs half a stride behind the near one.
const STEP = [
  [1, 0],
  [0, 0],
  [-1, 0],
  [0, 1],
];

function poseOf(w, time) {
  const walking = w.state === "walk";
  const since = w.since == null ? 100 : time - w.since;
  const amp = walking ? Math.min(1, since / EASE) : Math.max(0, 1 - since / EASE);
  const idle = amp < 0.05;
  const seed = { woman: 0.4, merchant: 1.3, samurai: 2.2, farmer: 3.1, child: 4.6, redsamurai: 5.3 }[w.kind] ?? 0;
  const ph = w.c ?? w.phase ?? 0;
  const q = amp > 0.15 ? Math.floor(frac(ph) * 4) : -1;
  return {
    amp,
    ph,
    t: time,
    near: q < 0 ? [0, 0] : STEP[q],
    far: q < 0 ? [0, 0] : STEP[(q + 2) % 4],
    bob: q === 1 || q === 3 ? 1 : 0, // the body rises a pixel as a foot passes under it
    blink: idle && blinkAt(time, seed),
    look: idle ? lookAt(time, seed) : 0,
    habit: idle && since > 1.5 && frac((since + seed) / 6) < 0.4,
  };
}

// ---- Parts ---------------------------------------------------------------------------------------

// Two feet and the leg above each, up to `hem`: the far one in the darker tone.
function feet(c, p, x, hem, leg, sole) {
  for (const [[dx, lift], nearSide] of [
    [p.far, false],
    [p.near, true],
  ]) {
    const fx = x + dx + (nearSide ? 1 : 0);
    const col = nearSide ? leg[1] : (leg[2] ?? leg[1]);
    for (let y = lift + 1; y < hem; y += 1) c.put(fx, y, col);
    c.put(fx, lift, sole);
    c.put(fx + 1, lift, sole);
  }
}

// A head: skin lit from above, an eye that blinks, hair at the back and on top.
function head(c, K, p, x, y, h = 3) {
  const lx = p.look;
  block(c, x + lx, y, 3, h, K.skin);
  c.put(x + 2 + lx, y + 1, p.blink ? K.skin[2] : K.hair[1]);
  for (let dy = 0; dy < h; dy += 1) c.put(x - 1 + lx, y + dy, K.hair[1]);
  c.put(x + lx, y + h - 1, K.hair[0]);
  c.put(x + 1 + lx, y + h - 1, K.hair[0]);
}

// A paper lantern on a short stick held forward from (hx, hy).
function lantern(c, K, hx, hy, sway) {
  c.put(hx + 1, hy + 1, K.wood[2]);
  c.put(hx + 2, hy + 1, K.wood[2]);
  const lx = hx + 2 + sway;
  c.put(lx, hy, K.wood[2]);
  for (let y = hy - 3; y < hy; y += 1) {
    c.put(lx, y, y === hy - 1 ? K.lantern[2] : K.lantern[0]);
    c.put(lx + 1, y, y === hy - 1 ? K.lantern[2] : K.lantern[1]);
  }
  c.put(lx, hy - 4, K.lantern[2]);
  c.put(lx + 1, hy - 4, K.lantern[2]);
}

// ---- The five people -----------------------------------------------------------------------------

// The woman: geta and white tabi under a long kimono, a gold obi with its bow at her back, hair up
// in a bun with a pin, and a paper parasol, or at night a lantern.
function drawWoman(c, K, p, night) {
  const b = p.bob;
  feet(c, p, 2, 1 + b, K.cloth, K.wood[1]);
  block(c, 2, 1 + b, 5, 7, K.kimono);
  block(c, 1, 4 + b, 6, 2, K.obi);
  c.put(0, 4 + b, K.obi[1]);
  c.put(0, 5 + b, K.obi[0]);
  c.put(1, 6 + b, K.obi[1]);
  c.put(5, 5 + b, K.kimono[2]); // the front sleeve
  c.put(5, 4 + b, K.kimono[2]);
  c.put(6, 5 + b, K.skin[1]); // the hand
  head(c, K, p, 3, 8 + b);
  c.put(2, 11 + b, K.hair[0]);
  c.put(3, 11 + b, K.hair[0]);
  c.put(4, 11 + b, K.obi[0]); // the hair pin
  if (night) {
    lantern(c, K, 6, 5 + b, R(Math.sin(p.t * 2) * 0.4));
    return;
  }
  // The parasol: its handle in her hand, its canopy over her head; ribs turn when she twirls it.
  for (let y = 6 + b; y < 12 + b; y += 1) c.put(7, y, K.wood[1]);
  const turn = p.habit ? Math.floor(p.t * 4) % 3 : 0;
  for (let x = 1; x <= 13; x += 1) c.put(x, 12 + b, (x + turn) % 3 === 0 ? K.parasol[2] : K.parasol[1]);
  for (let x = 3; x <= 11; x += 1) c.put(x, 13 + b, K.parasol[1]);
  for (let x = 5; x <= 9; x += 1) c.put(x, 14 + b, K.parasol[0]);
  c.put(7, 15 + b, K.parasol[2]);
}

// The merchant: straw sandals, bare legs, an indigo kimono to the knee with a dark belt, a white
// headband, and a pole on his shoulder with a basket of goods at each end. At night the front
// basket is a lantern.
function drawMerchant(c, K, p, night) {
  const b = p.bob;
  feet(c, p, 3, 3 + b, K.skin, K.straw[2]);
  block(c, 2, 3 + b, 5, 6, K.indigo);
  for (let x = 2; x < 7; x += 1) c.put(x, 5 + b, K.wood[2]);
  c.put(6, 7 + b, K.skin[1]); // the hand on the pole
  head(c, K, p, 3, 9 + b);
  c.put(2, 10 + b, K.cloth[0]); // the headband's knot
  for (let x = 3; x < 6; x += 1) c.put(x + p.look, 11 + b, K.cloth[0]);
  // The pole and the baskets, which swing against the step.
  const swing = p.amp > 0.15 ? R(Math.sin(p.ph * TAU) * 0.6) : p.habit ? R(Math.sin(p.t * 3)) : 0;
  for (let x = -6; x <= 14; x += 1) c.put(x, 9 + b, K.wood[0]);
  for (const [end, front] of [
    [-6, false],
    [14, true],
  ]) {
    c.put(end, 8 + b, K.straw[2]);
    c.put(end, 7 + b, K.straw[2]);
    if (front && night) {
      for (let y = 3; y < 6; y += 1) {
        c.put(end - 1 + swing, y + b, y === 3 ? K.lantern[2] : K.lantern[0]);
        c.put(end + swing, y + b, y === 3 ? K.lantern[2] : K.lantern[1]);
      }
      c.put(end + swing, 6 + b, K.lantern[2]);
      continue;
    }
    block(c, end - 2 + swing, 3 + b, 4, 4, K.straw);
    c.put(end - 1 + swing, 7 + b, K.indigo[1]); // the goods: a bolt of cloth
    c.put(end + swing, 7 + b, K.child[1]); // and a red pot
  }
}

// The wandering samurai: wide grey hakama over his feet, a dark kimono, two swords at his hip with
// their hilts forward, and a wide straw hat that hides his eyes. He tips it when he stops.
function drawSamurai(c, K, p) {
  const b = p.bob;
  const fn = p.near[0];
  const ff = p.far[0];
  feet(c, p, 3, 1 + b, K.hakama, K.wood[2]);
  for (let y = 1 + b; y < 6 + b; y += 1) {
    const lo = Math.min(2, 2 + ff) - (y < 3 + b ? 1 : 0);
    const hi = Math.max(6, 5 + fn) + (y < 3 + b ? 1 : 0);
    for (let x = lo; x <= hi; x += 1) {
      const pleat = (x - lo) % 2 === 1 && y < 4 + b;
      c.put(x, y, y === 5 + b ? K.hakama[0] : pleat || x === lo ? K.hakama[2] : K.hakama[1]);
    }
  }
  block(c, 2, 6 + b, 5, 3, K.samurai);
  // Two swords: dark scabbards sweeping back, wrapped hilts forward.
  for (let x = -3; x <= 2; x += 1) c.put(x, 6 + b - (x < -1 ? 1 : 0), K.samurai[2]);
  for (let x = -2; x <= 2; x += 1) c.put(x, 7 + b - (x < 0 ? 1 : 0), K.samurai[2]);
  c.put(3, 7 + b, K.steel[1]);
  c.put(4, 7 + b, K.cloth[1]);
  c.put(5, 7 + b, K.cloth[0]);
  c.put(6, 6 + b, K.skin[1]); // the hand resting on the hilt
  head(c, K, p, 3, 9 + b, 2);
  const hy = 11 + b + (p.habit ? 1 : 0); // the hat, lifted a pixel when he tips it
  for (let x = -1; x <= 9; x += 1) c.put(x, hy, K.straw[2]);
  for (let x = 0; x <= 8; x += 1) c.put(x, hy + 1, K.straw[1]);
  for (let x = 2; x <= 6; x += 1) c.put(x, hy + 2, K.straw[0]);
  for (let x = 3; x <= 5; x += 1) c.put(x, hy + 3, K.straw[0]);
}

// The red samurai: a warrior in red lacquered armour. Iron shin guards, a skirt of red plates laced
// in gold, a red cuirass with a gold lacing row, broad red shoulder guards, a long sword at the hip
// with his gauntlet on its hilt, and a dark iron helmet with a flared neck guard and a small gold
// crest. Standing still he looks about, and now and then grips the hilt and lifts it a little.
function drawRedSamurai(c, K, p) {
  const b = p.bob;
  const [lit, red, deep] = K.armour;
  feet(c, p, 3, 2 + b, K.kabuto, K.kabuto[2]);
  // The plated skirt, laced in gold every other row.
  for (let y = 2 + b; y < 6 + b; y += 1) {
    const lo = 2 - (y < 4 + b ? 1 : 0);
    const hi = 6 + (y < 4 + b ? 1 : 0);
    for (let x = lo; x <= hi; x += 1) {
      const lace = (y - b) % 2 === 0 && x % 2 === 0;
      c.put(x, y, lace ? K.lacing[1] : x === lo ? deep : y === 5 + b ? lit : red);
    }
  }
  // The cuirass, its gold lacing row, and the sword sweeping back from the hip.
  block(c, 2, 6 + b, 5, 3, K.armour);
  for (let x = 2; x <= 6; x += 2) c.put(x, 7 + b, K.lacing[0]);
  for (let x = -3; x <= 2; x += 1) c.put(x, 5 + b - (x < -1 ? 1 : 0), K.kabuto[2]);
  c.put(3, 6 + b, K.cloth[1]);
  c.put(4, 6 + b, K.steel[1]);
  const grip = p.habit ? 1 : 0;
  c.put(5, 6 + b + grip, K.cloth[0]);
  c.put(6, 6 + b + grip, K.kabuto[1]); // the gauntlet on the hilt
  // Broad shoulder guards hanging over the upper arms.
  for (let x = 1; x <= 7; x += 1) c.put(x, 9 + b, x === 1 || x === 7 ? deep : lit);
  c.put(1, 8 + b, deep);
  c.put(7, 8 + b, red);
  c.put(7, 7 + b, deep);
  head(c, K, p, 3, 10 + b, 2);
  // The helmet: an iron bowl, a neck guard flaring out behind, and a small gold crest.
  const lx = p.look;
  for (let x = 2; x <= 6; x += 1) c.put(x + lx, 12 + b, K.kabuto[1]);
  for (let x = 3; x <= 5; x += 1) c.put(x + lx, 13 + b, K.kabuto[0]);
  c.put(1 + lx, 11 + b, red);
  c.put(1 + lx, 12 + b, deep);
  c.put(0 + lx, 11 + b, deep);
  c.put(3 + lx, 14 + b, K.lacing[0]);
  c.put(5 + lx, 14 + b, K.lacing[0]);
  c.put(4 + lx, 13 + b, K.lacing[1]);
}

// The farmer: bare shins and straw sandals, white trousers rolled to the knee, a short indigo
// jacket with a straw belt, a pointed sugegasa hat and a hoe over his shoulder.
function drawFarmer(c, K, p) {
  const b = p.bob;
  feet(c, p, 3, 2 + b, K.skin, K.straw[2]);
  block(c, 2, 2 + b, 5, 2, K.cloth);
  block(c, 2, 4 + b, 5, 5, K.indigo);
  for (let x = 2; x < 7; x += 1) c.put(x, 5 + b, K.straw[1]);
  head(c, K, p, 3, 9 + b, 2);
  // The hoe: its handle from his hand over his shoulder, the blade hanging behind.
  for (let i = 0; i < 7; i += 1) c.put(6 - i, 6 + i + b, K.wood[1]);
  c.put(-1, 12 + b, K.steel[0]);
  c.put(-1, 11 + b, K.steel[1]);
  c.put(-1, 10 + b, K.steel[1]);
  c.put(6, 6 + b, K.skin[1]); // the hand on the handle
  if (p.habit) c.put(5, 10 + b, K.skin[1]); // the other hand, wiping his brow
  const hy = 11 + b; // the sugegasa: a steep cone with a peak
  for (let dy = 0; dy < 5; dy += 1) {
    for (let x = dy; x <= 8 - dy; x += 1) c.put(x, hy + dy, dy === 0 ? K.straw[2] : x < 4 ? K.straw[0] : K.straw[1]);
  }
}

// The child: small geta, a red kimono with white dots and a gold sash, a black bob, and a pinwheel
// on a stick whose four blades turn in the wind.
function drawChild(c, K, p) {
  const b = p.bob;
  feet(c, p, 2, 1 + b, K.cloth, K.wood[1]);
  block(c, 2, 1 + b, 4, 4, K.child);
  c.put(3, 2 + b, K.cloth[0]);
  c.put(5, 4 + b, K.cloth[0]);
  for (let x = 2; x < 6; x += 1) c.put(x, 3 + b, K.obi[0]);
  head(c, K, p, 3, 5 + b, 3);
  c.put(2, 7 + b, K.hair[0]);
  c.put(3, 8 + b, K.hair[0]);
  c.put(4, 8 + b, K.hair[0]);
  for (let y = 3 + b; y < 9 + b; y += 1) c.put(6, y, K.wood[1]);
  c.put(6, 3 + b, K.skin[1]);
  const spin = Math.floor(p.t * (p.amp > 0.15 || p.habit ? 8 : 2)) % 2;
  const arms = spin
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
  c.put(6, 10 + b, K.obi[0]);
  arms.forEach(([dx, dy], i) => {
    c.put(6 + dx, 10 + b + dy, i % 2 ? K.parasol[1] : K.indigo[0]);
  });
}

const DRAW = {
  woman: drawWoman,
  merchant: drawMerchant,
  samurai: drawSamurai,
  farmer: drawFarmer,
  child: drawChild,
  redsamurai: drawRedSamurai,
};
const SPAN = { woman: [0, 8], merchant: [-2, 9], samurai: [-1, 8], farmer: [0, 8], child: [1, 7], redsamurai: [-1, 8] };

// Draws person w ({ kind, x, dir, state, since, c, lantern }) standing on the ground, seven rows
// into the soil like the other walkers. `lantern` gives the woman or the merchant a lantern.
export function townsfolkAt(g, w, time = g.time ?? 0) {
  if (g.trace) return g.trace.draw(townsfolkAt, g, w, time);
  const x = R(w.x);
  const ground = w.y ?? g.groundY + 7;
  const dir = w.dir ?? 1;
  const p = poseOf(w, time);
  const [a, b] = SPAN[w.kind];
  walkerShadow(g, x, ground, dir, a, b);
  const c = canvas();
  DRAW[w.kind](c, g.pal, p, w.lantern);
  flush(g, c, x, ground, dir);
  if (w.lantern && g.pal.glow && (w.kind === "woman" || w.kind === "merchant")) {
    const lx = x + dir * (w.kind === "merchant" ? 14 : 8);
    g.ctx.globalAlpha = 0.28;
    rect(g, g.pal.glow, lx - 2, ground - 8, 5, 7);
    g.ctx.globalAlpha = 1;
  }
}

// ---- The ninjas ----------------------------------------------------------------------------------

// A shinobi in night-black cloth: a hood with a slit of skin and eyes that glint, a dark blue sash
// knotted behind with its ends flying, the hilt of a straight sword over the shoulder and scarf
// ends trailing from the hood. And a kunoichi, a woman ninja, in pink: her face bare above a pink
// mask, a long black ponytail tied high with a pink ribbon streaming out behind her, a pale sash
// with a bow, a short flared tunic over her legs and a slimmer build. Neither ever walks: they
// sprint, leaning forward with both arms swept back, and leap in tucked forward somersaults, one or
// two turns, landing in a crouch.
//
// A scene's palette supplies ninja ([light, base, shade]), sash (two tones), glint (the eyes),
// skin, hair and steel; for the kunoichi also kunoichi ([light, base, shade]) and kunoichiSash.

// Draws a line of cells from (x0, y0) to (x1, y1).
function line(c, x0, y0, x1, y1, col) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i += 1) c.put(R(x0 + ((x1 - x0) * i) / n), R(y0 + ((y1 - y0) * i) / n), col);
}

// One leg from the hip through the knee to the foot: a two-cell thigh over a one-cell shin (a slim
// one-cell thigh for the kunoichi), a sole and a toe.
function ninjaLeg(c, K, [hx, hy], [kx, ky], [fx, fy], tone, slim) {
  line(c, hx, hy, kx, ky, tone);
  if (!slim) line(c, hx - 1, hy, kx - 1, ky, tone);
  line(c, kx, ky, fx, fy, tone);
  c.put(fx, fy, K.ninja[2]);
  c.put(fx + 1, fy, K.ninja[2]);
}

// The near leg's knee and foot in the four running poses: reaching, planted under, pushed back and
// swinging through with the heel high. The far leg runs half a stride behind.
const NINJA_RUN = [
  [
    [4, 3],
    [5, 0],
  ],
  [
    [3, 3],
    [2, 0],
  ],
  [
    [1, 3],
    [-1, 0],
  ],
  [
    [5, 4],
    [3, 2],
  ],
];

// The leaning torso, the sash and the head, from the hips at row `hip`, `lean` cells forward at the
// shoulders. The ninja: a hood with an eye slit, the hilt over his shoulder and flying scarf ends.
// The kunoichi: a narrower waist over a flared tunic, her face and eye, her hair and ponytail.
function ninjaBody(c, K, hip, lean, t, she) {
  const [lit, base, shade] = K.ninja;
  const flap = Math.floor(t * 10) % 2;
  for (let y = hip; y <= hip + 4; y += 1) {
    const shift = R(((y - hip) / 4) * lean);
    const waist = she && y >= hip + 2 && y <= hip + 3 ? 1 : 0;
    for (let x = 1 + shift + waist; x <= 4 + shift; x += 1) {
      const sash = y <= hip + 1;
      c.put(
        x,
        y,
        sash ? K.sash[x === 1 + shift ? 1 : 0] : y === hip + 4 ? lit : x === 1 + shift + waist ? shade : base,
      );
    }
  }
  if (she) {
    // The tunic flares a cell past the hips, front and back.
    c.put(0, hip, base);
    c.put(5, hip, base);
    c.put(0, hip - 1, shade);
    c.put(5, hip - 1, shade);
    // The sash's bow at her back.
    c.put(0, hip + 1, K.sash[0]);
    c.put(-1, hip + 2, K.sash[0]);
    c.put(-1, hip + flap, K.sash[1]);
  } else {
    c.put(0, hip + 1, K.sash[1]); // the sash's knot and its two flying ends
    c.put(-1, hip + 1 + flap, K.sash[0]);
    c.put(-2, hip + flap, K.sash[1]);
  }
  const hx = 2 + lean;
  const hy = hip + 5;
  if (she) {
    // Her face: a pink mask below, skin and a dark eye with a lash above, black hair on top.
    for (let x = hx; x < hx + 3; x += 1) c.put(x, hy, x === hx ? shade : base);
    c.put(hx, hy + 1, K.hair[1]);
    c.put(hx + 1, hy + 1, K.skin[0]);
    c.put(hx + 2, hy + 1, K.hair[1]);
    for (let x = hx - 1; x < hx + 3; x += 1) c.put(x, hy + 2, K.hair[x === hx + 2 ? 1 : 0]);
    c.put(hx + 2, hy + 3, K.hair[1]); // the lash
    // The ponytail, tied high with a ribbon, streaming out behind her and waving.
    c.put(hx - 1, hy + 3, K.sash[0]);
    c.put(hx - 2, hy + 3, K.hair[0]);
    c.put(hx - 3, hy + 3 - flap, K.hair[0]);
    c.put(hx - 4, hy + 2 - flap, K.hair[1]);
    c.put(hx - 5, hy + 2, K.hair[1]);
    c.put(hx - 6, hy + 1 + flap, K.hair[1]);
    return;
  }
  // The hood: a dark head with a slit of skin and a glinting eye, lit on top.
  for (let y = hy; y < hy + 3; y += 1) {
    for (let x = hx; x < hx + 3; x += 1) c.put(x, y, y === hy + 2 ? lit : x === hx ? shade : base);
  }
  c.put(hx + 1, hy + 1, K.skin[1]);
  c.put(hx + 2, hy + 1, K.glint);
  // The scarf ends trailing from the back of the hood.
  c.put(hx - 1, hy + 1, base);
  c.put(hx - 2, hy + 1 + flap, shade);
  c.put(hx - 3, hy + 2 - flap, shade);
  // The sword's hilt over the shoulder, behind the head.
  c.put(hx - 1, hy + 2, K.steel[1]);
  c.put(hx - 2, hy + 3, K.sash[1]);
}

// The tucked somersault: a ball of back, knees and head. Cells are [x, y, tone], tones being the
// light, base and shade (0 to 2), the sash (3), skin (4), the glint (5), steel (6) and hair (7).
// The ninja's hood top and hilt; the kunoichi's hair and ponytail.
const TUCK = [
  [3, 5, 0],
  [4, 5, 0],
  [1, 4, 2],
  [2, 4, 1],
  [3, 4, 1],
  [4, 4, 4],
  [5, 4, 5],
  [0, 3, 2],
  [1, 3, 1],
  [2, 3, 1],
  [3, 3, 1],
  [4, 3, 0],
  [5, 3, 0],
  [0, 2, 2],
  [1, 2, 3],
  [2, 2, 3],
  [3, 2, 3],
  [4, 2, 1],
  [5, 2, 1],
  [1, 1, 2],
  [2, 1, 1],
  [3, 1, 1],
  [4, 1, 1],
  [2, 0, 2],
  [3, 0, 2],
  [4, 0, 2],
];
const TUCK_HE = [
  [2, 5, 0],
  [0, 5, 6],
  [-1, 4, 2],
];
const TUCK_SHE = [
  [2, 5, 7],
  [3, 5, 7],
  [4, 5, 7],
  [1, 5, 3],
  [0, 6, 7],
  [-1, 6, 7],
  [-2, 5, 7],
];

function ninjaTuck(c, K, turn, she) {
  const tones = [...K.ninja, K.sash[she ? 0 : 1], K.skin[1], she ? K.hair[1] : K.glint, K.steel[1], K.hair[0]];
  for (const [x, y, tone] of [...TUCK, ...(she ? TUCK_SHE : TUCK_HE)]) {
    let dx = x - 2.5;
    let dy = y - 2.5;
    // A forward flip: each quarter turn takes the top of the ball forward and down.
    for (let i = 0; i < turn % 4; i += 1) [dx, dy] = [dy, -dx];
    c.put(R(dx + 3.5), R(dy + 3.5), tones[tone]);
  }
}

// The pose: run (n.c the stride clock), jump (n.u, 0 to 1 through the leap, n.flips somersaults)
// or land (a crouch just after touching down).
function drawNinja(c, K, n, t) {
  const she = n.kind === "kunoichi";
  const [, base, shade] = K.ninja;
  if (n.pose === "jump") {
    const u = n.u ?? 0;
    if (u >= 0.15 && u < 0.85) {
      ninjaTuck(c, K, Math.floor(((u - 0.15) / 0.7) * 4 * (n.flips ?? 1)), she);
      return;
    }
    // Taking off, stretched forward with the legs trailing and the arms reaching up; or coming
    // down, legs reaching for the ground and the arms thrown back for balance.
    const off = u < 0.15;
    ninjaLeg(c, K, [2, 5], off ? [1, 3] : [4, 3], off ? [-1, 1] : [4, 0], shade, she);
    ninjaLeg(c, K, [3, 5], off ? [2, 3] : [5, 3], off ? [0, 0] : [6, 1], base, she);
    ninjaBody(c, K, 5, off ? 3 : 1, t, she);
    if (off) line(c, 5, 8, 8, 11, base);
    else line(c, 2, 9, -1, 8, base);
    return;
  }
  if (n.pose === "land") {
    ninjaLeg(c, K, [2, 3], [5, 2], [3, 0], shade, she);
    ninjaLeg(c, K, [3, 3], [6, 2], [5, 0], base, she);
    ninjaBody(c, K, 3, 2, t, she);
    line(c, 4, 6, 1, 5, base);
    return;
  }
  const q = Math.floor(frac(n.c ?? n.phase ?? 0) * 4);
  const bob = q === 1 || q === 3 ? 1 : 0;
  const hip = 5 + bob;
  const [fk, ff] = NINJA_RUN[(q + 2) % 4];
  const [nk, nf] = NINJA_RUN[q];
  ninjaLeg(c, K, [2, hip], [fk[0], fk[1] + bob], ff, shade, she);
  ninjaBody(c, K, hip, 2, t, she);
  ninjaLeg(c, K, [3, hip], [nk[0], nk[1] + bob], nf, base, she);
  // Both arms swept straight back past the body, the near one catching the light.
  line(c, 3, hip + 2, -2, hip + 1, shade);
  line(c, 4, hip + 3, -2, hip + 2, K.ninja[0]);
}

// Draws the ninja or kunoichi n ({ kind, x, dir, pose, c, u, flips, y, floor, lift }) with his
// feet on row n.y (or seven rows into the soil, like the townsfolk), raised n.lift more, over a
// shadow on row n.floor (the surface under him: the street, a roof) that shrinks as he rises.
export function ninjaAt(g, n, time = g.time ?? 0) {
  if (g.trace) return g.trace.draw(ninjaAt, g, n, time);
  const x = R(n.x);
  const feet = R((n.y ?? g.groundY + 7) - (n.lift ?? 0));
  const floor = R(n.floor ?? n.y ?? g.groundY + 7);
  const dir = n.dir ?? 1;
  const up = Math.max(0, floor - feet);
  if (up < 40) {
    const shrink = Math.min(2, Math.floor(up / 8));
    walkerShadow(g, x, floor, dir, shrink, 6 - shrink);
  }
  const K = n.kind === "kunoichi" ? { ...g.pal, ninja: g.pal.kunoichi, sash: g.pal.kunoichiSash } : g.pal;
  const c = canvas();
  drawNinja(c, K, n, time);
  flush(g, c, x, feet, dir);
}

// ---- The oiran procession ------------------------------------------------------------------------

// An oiran dochu: an oiran, the star of the flower quarter, crosses the town at a stately pace,
// with her retinue. Our oiran: a pink kimono with a white collar and lilac flowers on its hem and
// sleeves, a green obi with a thin blue band tied in a big bow at the front, a long red outer robe
// (uchikake) patterned with yellow clouds and lined in deep purple, trailing on the ground behind
// her, white tabi on tall black lacquered geta, and her glossy black hair in a tall updo with gold
// kanzashi pins, a pink flower and pins that dangle by her face. She walks the slow figure-eight
// step, each foot swinging out and round, her body swaying with it. Before her a lantern bearer
// carries a tall paper lantern on a pole and a kamuro, a little girl attendant in red, rings a
// hand bell; behind her a bearer holds a big red parasol over her head.
//
// A scene's palette supplies oiran, oiranHem and oiranRobe ([light, base, shade] each), oiranLining
// and oiranCloud ([light, base]), oiranObi ([light, base, shade, band]) and oiranGloss, and uses
// skin, hair, obi, parasol, child, cloth, wood, lantern, indigo and glow.

// The oiran's step: a slow figure-eight, one geta swinging out and forward in an arc while the
// other holds, the body swaying a cell toward the stepping foot. ph is the step clock.
function oiranStep(ph) {
  const u = frac(ph);
  const swing = Math.sin(u * TAU);
  return {
    near: [R(swing), R(Math.max(0, Math.sin(u * TAU * 2)) * 1)],
    far: [R(-swing), 0],
    sway: swing > 0.5 ? 1 : swing < -0.5 ? -1 : 0,
  };
}

// The oiran, drawn in the townsfolk's compact build (like the kunoichi): a small head of three
// rows (her lips, her eye, her hair) under a tall glossy updo, a slim body and tall geta. The art
// is a grid, rows from her hair ornaments down to the ground, x from -7 at its first column, each
// letter a colour (see oiranInk); her feet and the swing of her hem are drawn over it as she walks.
// Behind her the red outer robe falls from her shoulders and trails on the ground, its purple
// lining turned up at the back; a long sleeve hangs at her side; the green obi with its blue band
// is tied in a big bow at the front.
const OIRAN_ART = [
  "......G.......", // 16  a gold pin through the knot, out behind
  ".......g.HH.G.", // 15  the top knot, a pin in front
  "........HhHHF.", // 14  the updo, a shine on it, a pink flower
  ".......HHHHEg.", // 13  the side wings of her hair, her lash, a dangling pin
  "........HHSEG.", // 12  her eye
  "........HsSL..", // 11  her red lips
  "......RRQQWQ..", // 10  the robe on her shoulders, the white collar
  ".....RRQPPPW.N", // 9   the bow's upper loop
  ".....RYPNNNNnN", // 8   the obi and its bow
  ".....YYpBBBBB.", // 7   the blue band and the bow's knot
  "....RRRpnnnnno", // 6
  "....RYRVPVPP.o", // 5   the sleeve's lilac edge, flowers, the bow's tail
  "...RYYRpPPVP..", // 4
  "..RRRRRvvVvv..", // 3   the lilac hem
  ".RRRRRRr......", // 2   the train behind her
  "MRRRRRRr......", // 1
  "MMmmmmmm......", // 0
];

function oiranInk(K) {
  const [pk, pb, ps] = K.oiran;
  const [hl, hb] = K.oiranHem;
  const [, rb, rs] = K.oiranRobe;
  const [gl, gb, gs, band] = K.oiranObi;
  return {
    H: K.hair[0],
    h: K.oiranGloss,
    E: K.hair[1],
    G: K.obi[0],
    g: K.obi[1],
    F: pk,
    f: pb,
    S: K.skin[0],
    s: K.skin[1],
    L: K.parasol[1],
    W: K.cloth[0],
    Q: pk,
    P: pb,
    p: ps,
    V: hl,
    v: hb,
    R: rb,
    r: rs,
    Y: K.oiranCloud[0],
    M: K.oiranLining[0],
    m: K.oiranLining[1],
    N: gl,
    n: gb,
    o: gs,
    B: band,
  };
}

function drawOiran(c, K, ph, t) {
  const st = oiranStep(ph);
  const ink = oiranInk(K);
  const top = OIRAN_ART.length - 1;
  const dangle = Math.floor(t * 3) % 2;
  OIRAN_ART.forEach((row, i) => {
    const y = top - i;
    const s = y === 3 || y === 4 ? st.sway : 0; // the hem swings with her step
    for (let col = 0; col < row.length; col += 1) {
      const ch = row[col];
      if (ch === ".") continue;
      // The dangling pins swing out a cell and back.
      const dx = (ch === "g" || ch === "G") && y <= 13 && y >= 12 && col > 10 ? dangle : 0;
      c.put(col - 7 + s + dx, y, ink[ch]);
    }
  });
  // The tall geta: a lacquered sole on two teeth, a white tabi above each.
  for (const [[dx, lift], near] of [
    [st.far, false],
    [st.near, true],
  ]) {
    const x = 1 + dx;
    const col = near ? K.hair[0] : K.hair[1];
    c.put(x, lift, col);
    c.put(x + 2, lift, col);
    for (let i = 0; i < 3; i += 1) c.put(x + i, lift + 1, col);
    c.put(x + 1, lift + 2, K.cloth[near ? 0 : 1]);
  }
}

// The kamuro: a little girl in a red kimono with a gold sash, her black hair cut in a bob, ringing
// a small gold hand bell held out in front.
function drawKamuro(c, K, p) {
  const b = p.bob;
  feet(c, p, 2, 1 + b, K.cloth, K.hair[0]);
  block(c, 2, 1 + b, 4, 4, K.child);
  for (let x = 2; x < 6; x += 1) c.put(x, 3 + b, K.obi[0]);
  c.put(1, 3 + b, K.obi[1]); // the sash's bow at her back
  head(c, K, p, 3, 5 + b, 3);
  for (let x = 2; x <= 5; x += 1) c.put(x, 8 + b, K.hair[0]);
  c.put(2, 6 + b, K.hair[0]);
  const ring = Math.floor(p.t * 4) % 2;
  c.put(6, 4 + b, K.skin[1]);
  c.put(7, 4 + b + ring, K.obi[0]);
  c.put(7, 3 + b + ring, K.obi[1]);
}

// A bearer: a man in an indigo happi coat and white headband. `what` is "lantern" (a tall paper
// lantern hung from a pole he holds up in front, glowing in the dark) or "parasol" (a big red
// parasol on a long pole, which he leans forward to hold over the oiran ahead of him).
function drawBearer(c, K, p, what) {
  const b = p.bob;
  feet(c, p, 3, 3 + b, K.skin, K.straw[2]);
  block(c, 2, 3 + b, 5, 6, K.indigo);
  for (let x = 2; x < 7; x += 1) c.put(x, 5 + b, K.cloth[1]);
  head(c, K, p, 3, 9 + b);
  for (let x = 3; x < 6; x += 1) c.put(x + p.look, 11 + b, K.cloth[0]);
  c.put(6, 7 + b, K.skin[1]); // his hands on the pole
  if (what === "lantern") {
    for (let y = 6 + b; y <= 16 + b; y += 1) c.put(7, y, K.wood[2]);
    for (let x = 7; x <= 9; x += 1) c.put(x, 16 + b, K.wood[2]);
    const sway = R(Math.sin(p.t * 2) * 0.5);
    for (let y = 10 + b; y < 15 + b; y += 1) {
      for (let x = 8; x <= 10; x += 1) {
        const crest = y === 12 + b && x === 9;
        c.put(
          x + sway,
          y,
          y === 10 + b || y === 14 + b ? K.lantern[2] : crest ? K.parasol[1] : x === 10 ? K.lantern[1] : K.lantern[0],
        );
      }
    }
    c.put(9 + sway, 15 + b, K.wood[2]);
    return;
  }
  // The parasol's pole slants forward from his hands, its canopy wide over the oiran's head.
  line(c, 6, 7 + b, 14, 18 + b, K.wood[1]);
  const cx = 15;
  const top = 19 + b;
  for (let x = cx - 9; x <= cx + 9; x += 1) c.put(x, top, (x - cx) % 3 === 0 ? K.parasol[2] : K.parasol[1]);
  for (let x = cx - 7; x <= cx + 7; x += 1) c.put(x, top + 1, K.parasol[1]);
  for (let x = cx - 4; x <= cx + 4; x += 1) c.put(x, top + 2, K.parasol[0]);
  c.put(cx, top + 3, K.parasol[2]);
  for (let x = cx - 8; x <= cx + 8; x += 4) c.put(x, top - 1, K.obi[1]); // gold tassels at the rim
}

// Draws one member of the procession m ({ kind: "oiran" | "kamuro" | "lantern" | "parasol", x,
// dir, c, state }) on the ground (m.y, or seven rows into the soil like the townsfolk). m.c is
// their step clock; the oiran's runs slowly, through her figure-eight step.
export function processionAt(g, m, time = g.time ?? 0) {
  if (g.trace) return g.trace.draw(processionAt, g, m, time);
  const x = R(m.x);
  const ground = m.y ?? g.groundY + 7;
  const dir = m.dir ?? 1;
  const c = canvas();
  if (m.kind === "oiran") {
    walkerShadow(g, x, ground, dir, -5, 8);
    drawOiran(c, g.pal, m.c ?? m.phase ?? 0, time);
  } else {
    const p = poseOf({ ...m, kind: "woman" }, time);
    walkerShadow(g, x, ground, dir, m.kind === "kamuro" ? 1 : 0, m.kind === "kamuro" ? 6 : 8);
    if (m.kind === "kamuro") drawKamuro(c, g.pal, p);
    else drawBearer(c, g.pal, p, m.kind);
  }
  flush(g, c, x, ground, dir);
  if (m.kind === "lantern" && g.pal.glow) {
    g.ctx.globalAlpha = 0.25;
    rect(g, g.pal.glow, x + dir * 9 - 3, ground - 17, 7, 8);
    g.ctx.globalAlpha = 1;
  }
}

export const FAMILY = {
  id: "townsfolk",
  title: "Townsfolk",
  group: "Animals",
  differ: "clothes, hat, what they carry, adult or child",
  drivers: {
    townsfolkAt: { family: "townsfolk", role: "walker", member: (w) => w.kind },
    ninjaAt: { family: "townsfolk", role: "walker", member: (n) => n.kind ?? "ninja" },
    processionAt: { family: "townsfolk", role: "walker", member: (m) => m.kind },
  },
};
