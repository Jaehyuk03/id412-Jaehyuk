# Water Drop

Calm pond water drawn by a fragment shader. Click anywhere and a drop falls there: rings spread across the surface, bend the view of the sandy bottom and catch the sunlight, then fade.

- Route: /experiments/w1/glsl/water-drop
- Week: W1 · Tech: GLSL (WebGL2, no Three.js)
- Inputs: mouse click (drop position), time
- Parameters (top of the shader in `shader.ts`): SPEED (0.25), FREQ (70), AMP (0.012), DECAY (0.5), REFRACTION (0.06); MAX_DROPS (12)

## How it works
- `shader.ts` (GLSL), `renderer.ts` (WebGL2 setup, copied from hello-fragment-shader with `u_drops` / `u_dropCount` added), `page.tsx` (canvas, clicks, loop).
- A click pushes `[x, y, time]` into `drops` (the last 12). Every frame they go to the shader as `u_drops`.
- `waterHeight(p)` adds up one ring wave per drop: a sine band around a front that moves out at SPEED, fading with age and distance. A tiny slow wave keeps the water alive.
- The height of neighbouring pixels gives the slope, then a normal. The normal shifts where we look at the bottom (refraction), mixes in sky colour where the water tilts, and adds a sun highlight.
- The bottom is sand made from value noise at three sizes, with soft moving light (caustics).

## Run
pnpm dev → http://localhost:3000/experiments/w1/glsl/water-drop

## Status / next
Works. Rings pass through each other instead of bouncing off the edges. Next: hold the mouse to drip drops continuously.
