"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Mesh } from "three";

const SPEED = 0.3; // radians per second, slow spin when nobody is dragging
const DRAG = 0.01; // radians the cube turns per pixel of mouse drag
const FRICTION = 0.95; // after you let go, the spin keeps this much each frame (1 = never stops)

// One cube. It spins slowly on its own; drag with the mouse to turn it yourself.
// Let go while moving and it keeps spinning, then slows down (like a real object).
export function Cube() {
  const meshRef = useRef<Mesh>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const dragging = useRef(false);
  const spin = useRef({ x: 0, y: 0 }); // extra turn per frame, from the last drag

  useEffect(() => {
    const onPointerDown = () => {
      dragging.current = true;
      spin.current = { x: 0, y: 0 }; // grabbing the cube stops its old spin
      canvas.style.cursor = "grabbing";
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging.current) return;
      // Left/right turns the cube around its y axis, up/down around its x axis.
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
    const cube = meshRef.current!;
    // The leftover spin from the drag, getting smaller every frame.
    cube.rotation.x += spin.current.x;
    cube.rotation.y += spin.current.y;
    spin.current.x *= FRICTION;
    spin.current.y *= FRICTION;
    // Plus the slow spin of its own.
    cube.rotation.y += SPEED * delta;
  });

  // rotation: start tilted, so it looks 3D right away.
  return (
    <mesh ref={meshRef} rotation={[0.5, 0.6, 0]}>
      <boxGeometry args={[2, 2, 2]} />
      <meshStandardMaterial color="hotpink" />
    </mesh>
  );
}
