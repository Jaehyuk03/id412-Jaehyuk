"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DoubleSide, SphereGeometry, type Mesh } from "three";
import { positionsFor } from "./morph";

const SPEED = 0.3; // radians per second, slow spin when nobody is dragging
const DRAG = 0.01; // radians the shape turns per pixel of mouse drag
const FRICTION = 0.95; // after you let go, the spin keeps this much each frame (1 = never stops)
const MORPH_SPEED = 4; // how fast one shape turns into the next (bigger = faster)

// The shapes you can pick in the list box. key = value of the list, label = what it says.
export const SHAPES = [
  { key: "box", label: "Cube" },
  { key: "sphere", label: "Sphere" },
  { key: "cone", label: "Cone" },
  { key: "cylinder", label: "Cylinder" },
  { key: "torus", label: "Torus (donut)" },
  { key: "torusKnot", label: "Torus knot" },
  { key: "octahedron", label: "Octahedron" },
  { key: "dodecahedron", label: "Dodecahedron" },
  { key: "icosahedron", label: "Icosahedron" },
];

// One shape. It spins slowly on its own; drag with the mouse to turn it yourself.
// Let go while moving and it keeps spinning, then slows down (like a real object).
// Changing the shape morphs it: every point slides to its place on the new shape (see morph.ts).
export function Shape({ shape }: { shape: string }) {
  const meshRef = useRef<Mesh>(null);
  // One fine sphere grid, used for every shape. Its points are moved, never replaced.
  const geometry = useMemo(() => new SphereGeometry(1, 256, 128), []);
  // Where the points should go: recomputed when the shape changes.
  const target = useMemo(() => positionsFor(shape, geometry.getAttribute("uv").array), [shape, geometry]);
  const canvas = useThree((state) => state.gl.domElement);
  const dragging = useRef(false);
  const spin = useRef({ x: 0, y: 0 }); // extra turn per frame, from the last drag

  useEffect(() => {
    const onPointerDown = () => {
      dragging.current = true;
      spin.current = { x: 0, y: 0 }; // grabbing the shape stops its old spin
      canvas.style.cursor = "grabbing";
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging.current) return;
      // Left/right turns the shape around its y axis, up/down around its x axis.
      const turnX = event.movementY * DRAG;
      const turnY = event.movementX * DRAG;
      meshRef.current!.rotation.x += turnX;
      meshRef.current!.rotation.y += turnY;
      spin.current = { x: turnX, y: turnY }; // remembered for when you let go
    };
    const onPointerUp = () => {
      dragging.current = false;
      canvas.style.cursor = "grab";
    };

    canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [canvas]);

  // useFrame runs before every frame. delta = seconds since the last frame.
  useFrame((_, delta) => {
    // Morph: move every point a part of the way to its target, every frame.
    const position = geometry.getAttribute("position");
    const points = position.array as Float32Array;
    const step = 1 - Math.exp(-MORPH_SPEED * delta);
    for (let i = 0; i < points.length; i++) {
      points[i] += (target[i] - points[i]) * step;
    }
    position.needsUpdate = true;

    if (dragging.current) return; // the mouse is in charge of turning
    const mesh = meshRef.current!;
    // The leftover spin from the drag, getting smaller every frame.
    mesh.rotation.x += spin.current.x;
    mesh.rotation.y += spin.current.y;
    spin.current.x *= FRICTION;
    spin.current.y *= FRICTION;
    // Plus the slow spin of its own.
    mesh.rotation.y += SPEED * delta;
  });

  // rotation: start tilted, so it looks 3D right away.
  // flatShading: every face gets one flat colour, so you can see a sphere turn too.
  // DoubleSide: draw both sides of each triangle (the donut shapes turn some inside out).
  // frustumCulled off: the shape keeps changing size, so never skip drawing it.
  return (
    <mesh ref={meshRef} geometry={geometry} rotation={[0.5, 0.6, 0]} frustumCulled={false}>
      <meshStandardMaterial color="hotpink" flatShading side={DoubleSide} />
    </mesh>
  );
}
