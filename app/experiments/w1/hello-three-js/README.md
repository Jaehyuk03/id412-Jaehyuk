# Hello Three.js

The first Three.js scene: one pink cube turning in the middle of a black screen. Drag to turn the camera around it, scroll to zoom.

- Route: /experiments/w1/hello-three-js
- Week: W1 · Tech: Three.js (@react-three/fiber)
- Inputs: time, mouse drag (camera), scroll (zoom)
- Parameters: SPEED (0.8 rad/s, in `Cube.tsx`), cube size (2), colour, start rotation, camera position (0, 0, 6)

## How it works
- `page.tsx`: `<Canvas>` makes the renderer, scene and camera. It holds two lights and the cube.
- `Cube.tsx`: a `<mesh>` = `<boxGeometry>` (shape) + `<meshStandardMaterial>` (surface, reacts to light).
- `useFrame` runs every frame and adds `SPEED * delta` to the cube's x and y rotation.
- `<OrbitControls />` from drei moves the camera around the centre when you drag.

## Run
pnpm dev → http://localhost:3000/experiments/w1/hello-three-js

## Status / next
Works. Next: more cubes, or a floor and shadows.
