"use client";

import { useEffect, useRef } from "react";
import styles from "./page.module.css";

// A puppy photo drawn as round dots, one dot per pixel of a tiny copy of the photo.
// Scroll down = bigger dots (lower resolution), scroll up = smaller dots.
const IMAGE_URL = "/experiments/w1/canvas-dots/puppy.jpg";
const MIN_BLOCK = 4; // px, smallest dot spacing (smaller gets slow: one circle per dot)
const MAX_BLOCK = 80; // px, biggest dot spacing
const SCROLL_SPEED = 0.002; // how much one scroll step changes the dot size
const EASE = 0.15; // how fast the dot size follows the scroll
const DOT = 0.9; // dot diameter as a fraction of its cell (1 = dots touch)

export default function CanvasDots() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    // A small hidden canvas: the photo drawn tiny, one pixel per dot.
    // We read its pixel colours back with getImageData.
    const small = document.createElement("canvas");
    const smallCtx = small.getContext("2d", { willReadFrequently: true })!;

    const image = new Image();
    image.src = IMAGE_URL;

    let dpr = 1;
    let block = 20; // current dot spacing, eases toward targetBlock
    let targetBlock = 20;
    let drawnBlock = 0; // the spacing of the last drawing, 0 = draw again
    let frame = 0;

    function resize() {
      dpr = window.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      drawnBlock = 0;
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault();
      targetBlock *= Math.exp(event.deltaY * SCROLL_SPEED);
      targetBlock = Math.min(MAX_BLOCK, Math.max(MIN_BLOCK, targetBlock));
    }

    function draw() {
      block += (targetBlock - block) * EASE;
      const size = Math.round(block); // whole pixels, so the dots line up
      // Drawing thousands of circles is slow: only redraw when the size changed.
      if (size !== drawnBlock && image.complete && image.naturalWidth) {
        drawDots(size);
        drawnBlock = size;
        labelRef.current!.textContent = `dot size: ${size}px · scroll to change`;
      }
      frame = requestAnimationFrame(draw);
    }

    function drawDots(size: number) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, innerWidth, innerHeight);

      // "Cover": the area the photo fills on screen, centred.
      const scale = Math.max(innerWidth / image.naturalWidth, innerHeight / image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      const x = (innerWidth - w) / 2;
      const y = (innerHeight - h) / 2;

      // 1. Draw the photo tiny: one pixel per dot.
      const cols = Math.ceil(w / size);
      const rows = Math.ceil(h / size);
      small.width = cols;
      small.height = rows;
      smallCtx.drawImage(image, 0, 0, cols, rows);
      const pixels = smallCtx.getImageData(0, 0, cols, rows).data; // r, g, b, a, r, g, b, a, ...

      // 2. One circle per pixel, in that pixel's colour.
      const radius = (size * DOT) / 2;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const i = (row * cols + col) * 4;
          ctx.fillStyle = `rgb(${pixels[i]}, ${pixels[i + 1]}, ${pixels[i + 2]})`;
          ctx.beginPath();
          ctx.arc(x + col * size + size / 2, y + row * size + size / 2, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, []);

  return (
    <main className={styles.container}>
      <canvas ref={canvasRef} className={styles.canvas} />
      <p ref={labelRef} className={styles.label} />
    </main>
  );
}
