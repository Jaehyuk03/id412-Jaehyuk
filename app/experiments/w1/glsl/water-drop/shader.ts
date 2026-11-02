// Calm pond water. Every click drops a water drop: a ring wave that spreads out
// and fades. The shader works out the water height at each pixel, turns the
// slope into a normal, and uses it to bend the view of the pebbles below
// (refraction) and to place the sunlight highlights.

export const MAX_DROPS = 12; // how many drops can ripple at the same time

// The vertex shader places the full-screen triangle. It never changes.
export const VERTEX_SHADER = `#version 300 es
in vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;

#define MAX_DROPS ${MAX_DROPS}

uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_drops[MAX_DROPS]; // x, y in canvas pixels, z = time the drop fell
uniform int u_dropCount;

out vec4 outputColor;

// Ripple settings
const float SPEED = 0.25;     // how fast a ring spreads (screen heights per second)
const float FREQ = 70.0;      // how close the rings are to each other
const float AMP = 0.012;      // how tall the waves are
const float DECAY = 0.5;      // how fast a drop's waves die out
const float LIFE = 6.0;       // seconds before a drop is ignored
const float REFRACTION = 0.06; // how much the waves bend the pebbles below

// Random 2D value from a 2D point, 0..1.
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

// Water height at point p (p in "screen heights", same units as the drops).
float waterHeight(vec2 p) {
  // Calm surface: very small, slow waves so the water never looks frozen.
  float h = 0.0006 * sin(p.x * 23.0 + u_time * 0.8) * sin(p.y * 19.0 - u_time * 0.6);

  for (int i = 0; i < MAX_DROPS; i++) {
    if (i >= u_dropCount) break;
    vec3 drop = u_drops[i];
    float age = u_time - drop.z;
    if (age < 0.0 || age > LIFE) continue;

    vec2 centre = drop.xy / u_resolution.y;
    float dist = length(p - centre);
    float x = dist - age * SPEED;          // distance from the wave front
    float width = 0.03 + age * 0.06;       // the ring band gets wider as it travels
    float band = exp(-(x * x) / (width * width));
    float fade = exp(-age * DECAY) / (1.0 + dist * 3.0);
    h += sin(x * FREQ) * band * fade * AMP;
  }
  return h;
}

// Smooth random value at p, 0..1 (value noise: random corners, blended in between).
float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f); // smooth blend instead of straight lines
  float a = hash2(cell).x;
  float b = hash2(cell + vec2(1.0, 0.0)).x;
  float c = hash2(cell + vec2(0.0, 1.0)).x;
  float d = hash2(cell + vec2(1.0, 1.0)).x;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// The bottom of the pond: sand with soft blotches, made of noise at three sizes.
vec3 pondFloor(vec2 p) {
  float n = noise(p) * 0.5 + noise(p * 2.3) * 0.3 + noise(p * 5.1) * 0.2;
  return mix(vec3(0.32, 0.3, 0.22), vec3(0.7, 0.64, 0.48), n);
}

void main() {
  vec2 p = gl_FragCoord.xy / u_resolution.y;

  // Slope of the water from the height of two nearby points, then the normal.
  float e = 1.5 / u_resolution.y;
  float dx = waterHeight(p + vec2(e, 0.0)) - waterHeight(p - vec2(e, 0.0));
  float dy = waterHeight(p + vec2(0.0, e)) - waterHeight(p - vec2(0.0, e));
  vec3 normal = normalize(vec3(-dx / (2.0 * e), -dy / (2.0 * e), 1.0));

  // Look through the water: the slope shifts where we see the pebbles.
  vec2 floorPoint = p * 6.0 + normal.xy * REFRACTION * 6.0;
  vec3 color = pondFloor(floorPoint);

  // Soft moving light patterns on the bottom (caustics).
  float c = sin(floorPoint.x * 3.1 + u_time * 0.7) + sin(floorPoint.y * 2.7 - u_time * 0.9)
          + sin((floorPoint.x + floorPoint.y) * 2.2 + u_time * 0.5);
  color *= 0.9 + 0.15 * c / 3.0;

  // Water colour: the stones turn green-blue, deeper toward the top of the screen.
  vec3 water = mix(vec3(0.05, 0.32, 0.36), vec3(0.02, 0.18, 0.26), p.y / (u_resolution.x / u_resolution.y));
  color = mix(color, water, 0.5);

  // Tilted water reflects more sky (light blue).
  float tilt = 1.0 - normal.z;
  color = mix(color, vec3(0.65, 0.82, 0.9), clamp(tilt * 6.0, 0.0, 0.5));

  // Sunlight highlight where a wave faces the light.
  vec3 light = normalize(vec3(-0.4, 0.6, 1.0));
  vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
  color += pow(max(dot(normal, halfway), 0.0), 200.0) * 0.9;

  outputColor = vec4(color, 1.0);
}
`;
