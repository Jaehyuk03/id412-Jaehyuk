# Canvas

A cute puppy photo drawn with the HTML canvas as round coloured dots, one dot per pixel of a tiny copy of the photo. Scroll down for bigger dots (lower resolution), scroll up for smaller dots.

- Route: /experiments/w1/canvas
- Week: W1 · Tech: Canvas
- Inputs: scroll wheel
- Parameters: MIN_BLOCK (4 px), MAX_BLOCK (80 px), SCROLL_SPEED (0.002), DOT (0.9 of the cell)
- Asset: `public/experiments/w1/canvas/puppy.jpg` (Unsplash, free licence)

## How it works
- The photo is drawn tiny into a hidden canvas, one pixel per dot, and `getImageData` reads every pixel's colour.
- Each pixel becomes one `arc()` circle in its colour, centred in its cell on the big canvas.
- The scroll wheel multiplies `targetBlock`; `block` eases toward it in a `requestAnimationFrame` loop.
- Thousands of circles are slow, so the dots are only redrawn when the rounded size changes. That is also why MIN_BLOCK is 4, not 1.

## Run
pnpm dev → http://localhost:3000/experiments/w1/canvas

## Status / next
Works. First version used square blocks and the mouse x (see git log). Next: dot size from brightness (halftone).
