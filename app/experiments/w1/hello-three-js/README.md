# Hello Three.js

The first Three.js scene: one pink cube turning in the middle of a black screen. It spins slowly on its own; drag with the mouse to turn the cube yourself, and let go to throw it into a spin that slows down.

- Route: /experiments/w1/hello-three-js
- Week: W1 · Tech: Three.js (@react-three/fiber)
- Inputs: time, mouse drag (turns the cube)
- Parameters (in `Cube.tsx`): SPEED (0.3 rad/s), DRAG (0.01 rad per px), FRICTION (0.95); cube size (2), colour

## How it works
- `page.tsx`: `<Canvas>` makes the renderer, scene and camera. It holds two lights and the cube.
- `Cube.tsx`: a `<mesh>` = `<boxGeometry>` (shape) + `<meshStandardMaterial>` (surface, reacts to light).
- Dragging: pointer events on the canvas; each pixel of mouse movement turns the cube by DRAG (left/right = y axis, up/down = x axis). The last movement is kept as `spin`.
- `useFrame` runs every frame. When not dragging it adds the leftover `spin` (shrinking by FRICTION each frame) and the slow `SPEED * delta` spin.

## Run
pnpm dev → http://localhost:3000/experiments/w1/hello-three-js

## Status / next
Works. Next: more cubes, or a floor and shadows.
