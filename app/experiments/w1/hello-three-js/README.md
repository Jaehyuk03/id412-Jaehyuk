# Hello Three.js

The first Three.js scene: one pink cube turning in the middle of a black screen.

- Route: /experiments/w1/hello-three-js
- Week: W1 · Tech: Three.js (@react-three/fiber)
- Inputs: time
- Parameters: SPEED (0.8 rad/s, in `Cube.tsx`), cube size (2), colour, start rotation, camera position (0, 0, 6)

## How it works
- `page.tsx`: `<Canvas>` makes the renderer, scene and camera. It holds two lights and the cube.
- `Cube.tsx`: a `<mesh>` = `<boxGeometry>` (shape) + `<meshStandardMaterial>` (surface, reacts to light).
- `useFrame` runs every frame and adds `SPEED * delta` to the cube's x and y rotation.

## Run
pnpm dev → http://localhost:3000/experiments/w1/hello-three-js

## Status / next
Works. Next: add `<OrbitControls />` from drei to drag the camera around.
