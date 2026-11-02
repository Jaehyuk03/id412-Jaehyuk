"use client";

import { useEffect, useRef } from "react";
import { createRenderer, type Renderer } from "./renderer";
import { FRAGMENT_SHADER, MAX_DROPS, VERTEX_SHADER } from "./shader";
import styles from "./page.module.css";

// Water Drop: calm pond water. Click anywhere and a drop falls there,
// sending rings across the surface. All the drawing happens in shader.ts.
export default function WaterDrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2");
    if (!gl) return;

    let renderer: Renderer;
    try {
      renderer = createRenderer(gl, VERTEX_SHADER, FRAGMENT_SHADER, MAX_DROPS);
    } catch (error) {
      console.error(error);
      return;
    }

    let pixelRatio = 1;
    // The last MAX_DROPS drops, as [x, y, startTime, x, y, startTime, ...].
    // When it is full, the oldest drop is removed (its rings have faded by then).
    let drops: number[] = [];

    const resize = () => {
      pixelRatio = Math.min(devicePixelRatio || 1, 2);
      renderer.resize(innerWidth, innerHeight, pixelRatio);
    };

    // A click drops a drop. The shader measures y from the bottom, so flip it.
    const onPointerDown = (event: PointerEvent) => {
      const x = event.clientX * pixelRatio;
      const y = (innerHeight - event.clientY) * pixelRatio;
      drops.push(x, y, performance.now() / 1000);
      if (drops.length > MAX_DROPS * 3) drops = drops.slice(3);
    };

    let frame = 0;
    const render = (now: number) => {
      renderer.render(now / 1000, { x: 0, y: 0 }, drops);
      frame = requestAnimationFrame(render);
    };

    addEventListener("resize", resize);
    canvas.addEventListener("pointerdown", onPointerDown);
    resize();
    frame = requestAnimationFrame(render);

    return () => {
      removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      cancelAnimationFrame(frame);
      renderer.destroy();
    };
  }, []);

  return (
    <main className={styles.root}>
      <canvas ref={canvasRef} className={styles.canvas} />
    </main>
  );
}
