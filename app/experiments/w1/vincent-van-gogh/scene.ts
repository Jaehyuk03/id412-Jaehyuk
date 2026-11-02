// The painting's "recipe": for any point on the canvas, which colour to paint
// and in which direction the brush stroke goes. page.tsx asks this for every stroke.
// u and v go from 0 to 1 across and down the canvas.

export type Paint = {
  h: number; // hue, 0–360
  s: number; // saturation, %
  l: number; // lightness, %
  angle: number; // stroke direction, radians
};

// A swirl in the sky: strokes circle around its centre.
type Swirl = { u: number; v: number; r: number };
const SWIRLS: Swirl[] = [
  { u: 0.42, v: 0.22, r: 0.13 },
  { u: 0.55, v: 0.32, r: 0.1 },
  { u: 0.3, v: 0.36, r: 0.08 },
];
const SUN = { u: 0.78, v: 0.2, r: 0.07 }; // r in units of the shorter canvas side
const STARS = [
  { u: 0.12, v: 0.1 },
  { u: 0.3, v: 0.08 },
  { u: 0.6, v: 0.1 },
  { u: 0.92, v: 0.42 },
  { u: 0.48, v: 0.46 },
  { u: 0.66, v: 0.45 },
];
const STAR_R = 0.012;

// Where the sky meets the field: a gently rolling line.
function horizon(u: number) {
  return 0.62 + 0.035 * Math.sin(u * 5 + 1) + 0.015 * Math.sin(u * 13);
}

export function paintAt(x: number, y: number, w: number, h: number): Paint {
  const u = x / w;
  const v = y / h;
  const unit = Math.min(w, h); // so circles stay round on any screen shape

  // Distance from a point (in u, v) measured in "unit"s.
  const dist = (pu: number, pv: number) => Math.hypot((u - pu) * w, (v - pv) * h) / unit;
  // Direction going around a point (tangent to a circle around it).
  const around = (pu: number, pv: number) => Math.atan2((v - pv) * h, (u - pu) * w) + Math.PI / 2;

  // 1. The cypress tree: a dark flame shape on the left, in front of everything.
  const treeTop = 0.12;
  if (v > treeTop) {
    const grow = Math.sqrt((v - treeTop) / (1 - treeTop)); // 0 at the tip, 1 at the bottom
    const halfWidth = 0.07 * grow * (1 + 0.15 * Math.sin(v * 25)) * unit;
    const centre = (0.17 + 0.01 * Math.sin(v * 20)) * w;
    if (Math.abs(x - centre) < halfWidth) {
      return {
        h: 150 + Math.random() * 25,
        s: 40,
        l: 10 + Math.random() * 14,
        angle: -Math.PI / 2 + 0.7 * Math.sin(v * 30 + (x - centre) / 15),
      };
    }
  }

  // 2. The field below the horizon.
  const top = horizon(u);
  if (v > top) {
    const slope = Math.atan((horizon(u + 0.01) - top) * 100 * (h / w)); // follow the hills
    const angle = slope + 0.35 * Math.sin(u * 20 + v * 30);
    if (v < top + 0.06) {
      // Far-away blue-green hills.
      return { h: 165, s: 30, l: 30 + Math.random() * 12, angle };
    }
    // Wheat: yellow and ochre stripes, greener toward the bottom.
    const depth = (v - top) / (1 - top); // 0 at the hills, 1 at the bottom edge
    const stripe = Math.sin(v * 60 + Math.sin(u * 8) * 3);
    return {
      h: 45 - stripe * 8 + depth * 40,
      s: 75,
      l: 48 + stripe * 8 - depth * 12,
      angle,
    };
  }

  // 3. The sun: concentric strokes, bright yellow inside, rings of yellow and pale green around.
  const sunD = dist(SUN.u, SUN.v);
  if (sunD < SUN.r * 3) {
    if (sunD < SUN.r) return { h: 50, s: 95, l: 62, angle: around(SUN.u, SUN.v) };
    const ring = Math.sin(sunD * 120) > 0;
    return { h: ring ? 55 : 75, s: 70, l: ring ? 70 : 60, angle: around(SUN.u, SUN.v) };
  }

  // 4. Stars: small suns.
  for (const star of STARS) {
    const d = dist(star.u, star.v);
    if (d < STAR_R * 3) {
      return {
        h: d < STAR_R ? 52 : 60,
        s: 85,
        l: d < STAR_R ? 72 : 62,
        angle: around(star.u, star.v),
      };
    }
  }

  // 5. The sky: a wavy flow to the right, bent into circles near each swirl.
  let flowX = Math.cos(0.3 * Math.sin(u * 6 + v * 4));
  let flowY = Math.sin(0.3 * Math.sin(u * 6 + v * 4));
  let swirlLight = 0; // brighter inside the swirls
  for (const swirl of SWIRLS) {
    const d = dist(swirl.u, swirl.v);
    const weight = Math.exp(-((d / swirl.r) ** 2)) * 3;
    const a = around(swirl.u, swirl.v);
    flowX += Math.cos(a) * weight;
    flowY += Math.sin(a) * weight;
    swirlLight = Math.max(swirlLight, weight / 3);
  }
  const nearHorizon = v / top; // 0 at the top, 1 at the horizon
  const pale = Math.random() < swirlLight * 0.4; // some pale strokes inside swirls
  return {
    h: pale ? 190 : 220 + Math.sin(u * 9 + v * 7) * 10,
    s: pale ? 40 : 65,
    l: pale ? 75 : 22 + swirlLight * 22 + nearHorizon * 12 + Math.sin(u * 14 - v * 9) * 5,
    angle: Math.atan2(flowY, flowX),
  };
}
