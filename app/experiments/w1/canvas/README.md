# Canvas

A cute puppy photo drawn with the HTML canvas as round coloured dots, one dot per pixel of a tiny copy of the photo. The slider (bottom right) sets the dot size; scrolling moves the dots apart from the centre. Dots around the mouse cursor show inverted colours, in a circle that grows the faster the mouse moves.

- Route: /experiments/w1/canvas
- Week: W1 · Tech: Canvas
- Inputs: slider (dot size), scroll wheel (spread), mouse position and speed (inverted circle)
- Parameters: MIN_SIZE / MAX_SIZE (4–80 px), MAX_SPREAD (4×), SCROLL_SPEED (0.002), DOT (0.9 of the cell), CURSOR_MIN / CURSOR_MAX (60–300 px), CURSOR_GROW (4)
- Asset: `public/experiments/w1/canvas/puppy.jpg` (Unsplash, free licence)

## How it works
- The photo is drawn tiny into a hidden canvas, one pixel per dot, and `getImageData` reads every pixel's colour. Smaller dots = more pixels = sharper photo.
- Each pixel becomes one `arc()` circle in its colour.
- The slider value is read every frame from a ref. The scroll wheel changes `targetSpread`; `spread` eases toward it.
- Each dot's distance from the screen centre is multiplied by `spread`, so the dots move apart; dots off screen are skipped.
- Cursor: each frame the mouse speed (px moved since the last frame) sets a target radius; `radius` eases toward it. Dots inside it get `255 - r, g, b`.
- Thousands of circles are slow, so the canvas is only redrawn when the size, spread, mouse or cursor radius changed. That is also why MIN_SIZE is 4, not 1.

## Run
pnpm dev → http://localhost:3000/experiments/w1/canvas

## Status / next
Works. Earlier versions: square blocks with the mouse, then dots with scroll for size (see git log). Next: dot size from brightness (halftone).
