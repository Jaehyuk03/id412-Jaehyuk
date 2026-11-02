# Canvas Dots

The puppy photo from `canvas`, drawn as round coloured dots instead of square blocks. Scroll down for bigger dots (lower resolution), scroll up for smaller dots.

- Route: /experiments/w1/canvas-dots
- Week: W1 · Tech: Canvas
- Inputs: scroll wheel
- Parameters: MIN_BLOCK (4 px), MAX_BLOCK (80 px), SCROLL_SPEED (0.002), DOT (0.9 of the cell)
- Asset: `public/experiments/w1/canvas-dots/puppy.jpg` (Unsplash, free licence)

## How it works
- The photo is drawn tiny into a hidden canvas, one pixel per dot, and `getImageData` reads every pixel's colour.
- Each pixel becomes one `arc()` circle in its colour, centred in its cell on the big canvas.
- The scroll wheel multiplies `targetBlock`; `block` eases toward it in a `requestAnimationFrame` loop.
- Thousands of circles are slow, so the dots are only redrawn when the rounded size changes. That is also why MIN_BLOCK is 4, not 1.

## Run
pnpm dev → http://localhost:3000/experiments/w1/canvas-dots

## Status / next
Works. Next: dot size from brightness (halftone), so dark areas get bigger dots.
