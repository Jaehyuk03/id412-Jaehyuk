"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";

const SPEED = 0.8; // radians per second

// One cube that turns a little every frame.
export function Cube() {
  const meshRef = useRef<Mesh>(null);

  // useFrame runs before every frame. delta = seconds since the last frame,
  // so the cube turns at the same speed on fast and slow screens.
  useFrame((_, delta) => {
    meshRef.current!.rotation.x += SPEED * delta;
    meshRef.current!.rotation.y += SPEED * delta;
  });

  // rotation: start tilted, so it looks 3D right away.
  return (
    <mesh ref={meshRef} rotation={[0.5, 0.6, 0]}>
      <boxGeometry args={[2, 2, 2]} />
      <meshStandardMaterial color="hotpink" />
    </mesh>
  );
}
