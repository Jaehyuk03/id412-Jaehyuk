# Vincent Van Gogh

A night landscape in the style of Van Gogh, painted live with thousands of short, thick brush strokes: a swirling blue sky, a ringed sun, glowing stars, a dark cypress and rolling wheat fields. Click to paint it again.

- Route: /experiments/w1/vincent-van-gogh
- Week: W1 · Tech: Canvas
- Inputs: time (it paints itself), click (start over)
- Parameters: STROKES_PER_FRAME (120), DENSITY (35 px² per stroke), BIG_BRUSH / SMALL_BRUSH (16 → 4 px), STEPS (5), JITTER (8)

## How it works
- `scene.ts` is the recipe: `paintAt(x, y)` returns a colour (hue, saturation, lightness) and a stroke direction for any point. It checks the shapes front to back: cypress, field, sun, stars, sky.
- Directions: circles around the swirls, sun and stars; a wavy flow in the sky; along the hills in the field; flickering upward in the cypress.
- `page.tsx` paints `STROKES_PER_FRAME` strokes per `requestAnimationFrame` at random places. Each stroke takes `STEPS` small steps, turning to follow the direction, so it curves.
- Each stroke is a wide line plus a thin lighter line on top (the ridge of thick paint), with a little random hue and lightness.
- The brush shrinks from BIG_BRUSH to SMALL_BRUSH as the painting fills in: coarse first, details last.

## Run
pnpm dev → http://localhost:3000/experiments/w1/vincent-van-gogh

## Status / next
Works. The very centre of each star and the sun keeps a tiny dark dot (strokes circle around it). Next: let the mouse stir the swirls.
