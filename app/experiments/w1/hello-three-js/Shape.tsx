"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Mesh } from "three";

const SPEED = 0.3; // radians per second, slow spin when nobody is dragging
const DRAG = 0.01; // radians the shape turns per pixel of mouse drag
const FRICTION = 0.95; // after you let go, the spin keeps this much each frame (1 = never stops)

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

// The geometry (the shape itself) for each key. All about 2 units big.
function Geometry({ shape }: { shape: string }) {
  switch (shape) {
    case "sphere":
      return <sphereGeometry args={[1.3, 24, 16]} />; // radius, segments around, segments up
    case "cone":
      return <coneGeometry args={[1.2, 2.4, 32]} />; // radius, height, segments
    case "cylinder":
      return <cylinderGeometry args={[1, 1, 2.2, 32]} />; // top radius, bottom radius, height, segments
    case "torus":
      return <torusGeometry args={[1.1, 0.45, 24, 64]} />; // ring radius, tube radius, segments
    case "torusKnot":
      return <torusKnotGeometry args={[0.9, 0.3, 128, 16]} />;
    case "octahedron":
      return <octahedronGeometry args={[1.5]} />;
    case "dodecahedron":
      return <dodecahedronGeometry args={[1.4]} />;
    case "icosahedron":
      return <icosahedronGeometry args={[1.4]} />;
    default:
      return <boxGeometry args={[2, 2, 2]} />; // width, height, depth
  }
}

// One shape. It spins slowly on its own; drag with the mouse to turn it yourself.
// Let go while moving and it keeps spinning, then slows down (like a real object).
export function Shape({ shape }: { shape: string }) {
  const meshRef = useRef<Mesh>(null);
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
    if (dragging.current) return; // the mouse is in charge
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
  return (
    <mesh ref={meshRef} rotation={[0.5, 0.6, 0]}>
      <Geometry shape={shape} />
      <meshStandardMaterial color="hotpink" flatShading />
    </mesh>
  );
}
