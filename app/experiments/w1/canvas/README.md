# Canvas

A cute puppy photo, pixelated with the HTML canvas. Move the mouse left for big blocky pixels, right for the sharp photo.

- Route: /experiments/w1/canvas
- Week: W1 · Tech: Canvas
- Inputs: mouse x position
- Parameters: MIN_BLOCK (1 px), MAX_BLOCK (60 px), EASE (0.1)
- Asset: `public/experiments/w1/canvas/puppy.jpg` (Unsplash, free licence)

## How it works
- The photo is loaded with `new Image()` and scaled to cover the screen.
- Pixelate trick: draw the photo into a small hidden canvas (one pixel per block), then draw that small canvas back up to full size with `imageSmoothingEnabled = false`, so every tiny pixel becomes a square block.
- Mouse x sets `targetBlock`; `block` eases toward it every frame in a `requestAnimationFrame` loop.

## Run
pnpm dev → http://localhost:3000/experiments/w1/canvas

## Status / next
Works. Next: pixelate only a circle around the mouse, or draw each block as a round dot.
