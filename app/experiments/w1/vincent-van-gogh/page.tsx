"use client";

import { useEffect, useRef } from "react";
import { paintAt } from "./scene";
import styles from "./page.module.css";

// A Van Gogh style painting, painted live with thousands of short, thick brush
// strokes. Every stroke bends along the direction given by scene.ts (swirls in
// the sky, rings round the sun, flames in the cypress, waves in the wheat).
// Big strokes first, finer ones on top, like a painter. Click to paint again.
const STROKES_PER_FRAME = 120; // how fast it paints
const DENSITY = 35; // one stroke per this many px² of canvas (smaller = more strokes)
const BIG_BRUSH = 16; // px, brush width at the start
const SMALL_BRUSH = 4; // px, brush width at the end
const STEPS = 5; // segments per stroke: more = longer, curvier strokes
const JITTER = 8; // random change in hue and lightness per stroke

export default function VincentVanGogh() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let dpr = 1;
    let total = 0; // strokes in the whole painting
    let painted = 0; // strokes painted so far
    let frame = 0;

    // Start a new painting: dark blue canvas, stroke count from the screen size.
    function start() {
      dpr = window.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#0b1a3a";
      ctx.fillRect(0, 0, innerWidth, innerHeight);
      total = Math.round((innerWidth * innerHeight) / DENSITY);
      painted = 0;
    }

    // One brush stroke: start at (x, y) and take a few small steps, turning each
    // step to follow the scene's direction. A thinner, lighter line on top
    // looks like the ridge of thick paint.
    function stroke(x: number, y: number, width: number) {
      const paint = paintAt(x, y, innerWidth, innerHeight);
      const hue = paint.h + (Math.random() - 0.5) * JITTER;
      const light = paint.l + (Math.random() - 0.5) * JITTER;
      const stepLength = width * 0.8;

      const points = [{ x, y }];
      let px = x;
      let py = y;
      for (let i = 0; i < STEPS; i++) {
        const angle = paintAt(px, py, innerWidth, innerHeight).angle;
        px += Math.cos(angle) * stepLength;
        py += Math.sin(angle) * stepLength;
        points.push({ x: px, y: py });
      }

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const layers = [
        { color: `hsl(${hue}, ${paint.s}%, ${light}%)`, lineWidth: width, shift: 0 },
        { color: `hsl(${hue}, ${paint.s}%, ${light + 12}%)`, lineWidth: width * 0.35, shift: -width * 0.2 },
      ];
      for (const layer of layers) {
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth;
        ctx.beginPath();
        points.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x + layer.shift, p.y + layer.shift);
          else ctx.lineTo(p.x + layer.shift, p.y + layer.shift);
        });
        ctx.stroke();
      }
    }

    function draw() {
      // Brush size shrinks as the painting fills in: coarse first, details last.
      const scale = Math.min(innerWidth, innerHeight) / 900; // same look on any screen
      for (let i = 0; i < STROKES_PER_FRAME && painted < total; i++) {
        const progress = painted / total;
        const width = (BIG_BRUSH + (SMALL_BRUSH - BIG_BRUSH) * progress) * scale;
        stroke(Math.random() * innerWidth, Math.random() * innerHeight, Math.max(2, width));
        painted++;
      }
      const percent = Math.round((painted / total) * 100);
      labelRef.current!.textContent =
        percent < 100 ? `painting… ${percent}%` : "click to paint again";
      frame = requestAnimationFrame(draw);
    }

    start();
    window.addEventListener("resize", start);
    canvas.addEventListener("click", start);
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", start);
      canvas.removeEventListener("click", start);
    };
  }, []);

  return (
    <main className={styles.container}>
      <canvas ref={canvasRef} className={styles.canvas} />
      <p ref={labelRef} className={styles.label} />
    </main>
  );
}
