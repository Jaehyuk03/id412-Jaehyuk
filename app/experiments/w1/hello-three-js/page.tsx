"use client";

import { Canvas } from "@react-three/fiber";
import { Cube } from "./Cube";
import styles from "./page.module.css";

// Hello Three.js: one rotating cube, a camera and two lights.
// Drag the cube with the mouse to turn it (see Cube.tsx).
export default function HelloThreeJs() {
  return (
    <main className={styles.container}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6], fov: 50 }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 4, 5]} intensity={2} />
        <Cube />
      </Canvas>
    </main>
  );
}
