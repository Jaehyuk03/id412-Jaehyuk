"use client";

import { Canvas } from "@react-three/fiber";
import { useState } from "react";
import { SHAPES, Shape } from "./Shape";
import styles from "./page.module.css";

// Hello Three.js: one rotating shape, a camera and two lights.
// Drag the shape with the mouse to turn it (see Shape.tsx).
// The list box at the bottom right picks the shape.
export default function HelloThreeJs() {
  const [shape, setShape] = useState("box");

  return (
    <main className={styles.container}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6], fov: 50 }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 4, 5]} intensity={2} />
        <Shape shape={shape} />
      </Canvas>
      <select className={styles.select} value={shape} onChange={(event) => setShape(event.target.value)}>
        {SHAPES.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
    </main>
  );
}
