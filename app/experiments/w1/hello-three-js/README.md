# Hello Three.js

The first Three.js scene: one pink shape turning in the middle of a black screen. It spins slowly on its own; drag with the mouse to turn it yourself, and let go to throw it into a spin that slows down. The list box at the bottom right switches between cube, sphere, cone, cylinder, torus, torus knot and three polyhedra.

- Route: /experiments/w1/hello-three-js
- Week: W1 · Tech: Three.js (@react-three/fiber)
- Inputs: time, mouse drag (turns the shape), list box (picks the shape)
- Parameters (in `Shape.tsx`): SPEED (0.3 rad/s), DRAG (0.01 rad per px), FRICTION (0.95); the size `args` of each geometry, colour

## How it works
- `page.tsx`: `<Canvas>` makes the renderer, scene and camera. It holds two lights and the shape. The `<select>` keeps the chosen shape in `useState` and passes it to `<Shape>`.
- `Shape.tsx`: a `<mesh>` = a geometry (the shape: `<boxGeometry>`, `<sphereGeometry>`, … picked in `Geometry`) + `<meshStandardMaterial>` (surface, reacts to light). `flatShading` makes the faces visible, so round shapes show their turning. Add a shape: one line in `SHAPES`, one `case` in `Geometry`.
- Dragging: pointer events on the canvas; each pixel of mouse movement turns the shape by DRAG (left/right = y axis, up/down = x axis). The last movement is kept as `spin`.
- `useFrame` runs every frame. When not dragging it adds the leftover `spin` (shrinking by FRICTION each frame) and the slow `SPEED * delta` spin.

## Run
pnpm dev → http://localhost:3000/experiments/w1/hello-three-js

## Status / next
Works. Next: more cubes, or a floor and shadows.
