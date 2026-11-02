# Hello Three.js

The first Three.js scene: one pink shape turning in the middle of a black screen. It spins slowly on its own; drag with the mouse to turn it yourself, and let go to throw it into a spin that slows down. The list box at the bottom right switches between cube, sphere, cone, cylinder, torus, torus knot and three polyhedra, morphing smoothly from one to the next.

- Route: /experiments/w1/hello-three-js
- Week: W1 · Tech: Three.js (@react-three/fiber)
- Inputs: time, mouse drag (turns the shape), list box (picks the shape)
- Parameters (in `Shape.tsx`): SPEED (0.3 rad/s), DRAG (0.01 rad per px), FRICTION (0.95), MORPH_SPEED (4); sizes of each shape in `morph.ts`, colour

## How it works
- `page.tsx`: `<Canvas>` makes the renderer, scene and camera. It holds two lights and the shape. The `<select>` keeps the chosen shape in `useState` and passes it to `<Shape>`.
- `Shape.tsx`: a `<mesh>` = one fine sphere grid (256 × 128) + `<meshStandardMaterial>` (surface, reacts to light). `flatShading` makes the faces visible, so round shapes show their turning.
- Morphing (`morph.ts`): every shape uses the same grid points, so a point can slide from one shape to the next. Convex shapes (cube, cone, cylinder, polyhedra): each point goes out from the centre until it hits the surface of three.js's geometry. Torus and knot: the grid's around/up angles wrap around the ring and the tube. Each frame every point moves part of the way to its target (MORPH_SPEED).
- Add a shape: one line in `SHAPES` (`Shape.tsx`) and its surface in `morph.ts` (a geometry in `CONVEX` if it is convex).
- Dragging: pointer events on the canvas; each pixel of mouse movement turns the shape by DRAG (left/right = y axis, up/down = x axis). The last movement is kept as `spin`.
- `useFrame` runs every frame. When not dragging it adds the leftover `spin` (shrinking by FRICTION each frame) and the slow `SPEED * delta` spin.

## Run
pnpm dev → http://localhost:3000/experiments/w1/hello-three-js

## Status / next
Works. Sharp edges (cube, polyhedra) are a little jagged, because the grid points do not fall exactly on them. Next: a floor and shadows.
