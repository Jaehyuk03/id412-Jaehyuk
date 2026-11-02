"use client";

import { useEffect, useRef } from "react";
import styles from "./page.module.css";

// A puppy photo, pixelated with the HTML canvas.
// Move the mouse left/right: left = big pixels, right = the sharp photo.
const IMAGE_URL = "/experiments/w1/canvas/puppy.jpg";
const MIN_BLOCK = 1; // px, smallest pixel size (= the original photo)
const MAX_BLOCK = 60; // px, biggest pixel size
const EASE = 0.1; // how fast the pixel size follows the mouse

export default function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    // A second, small canvas that is never shown. We draw the photo into it
    // very small, then stretch it back up: each tiny pixel becomes a big block.
    const small = document.createElement("canvas");
    const smallCtx = small.getContext("2d")!;

    const image = new Image();
    image.src = IMAGE_URL;

    let dpr = 1;
    let block = MAX_BLOCK; // current pixel size, eases toward targetBlock
    let targetBlock = MAX_BLOCK;
    let frame = 0;

    function resize() {
      dpr = window.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
    }

    function onMouseMove(event: MouseEvent) {
      const t = event.clientX / innerWidth; // 0 at the left edge, 1 at the right
      targetBlock = MAX_BLOCK + (MIN_BLOCK - MAX_BLOCK) * t;
    }

    function draw() {
      block += (targetBlock - block) * EASE;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, innerWidth, innerHeight);

      if (image.complete && image.naturalWidth) {
        // "Cover": scale the photo so it fills the screen, centred.
        const scale = Math.max(innerWidth / image.naturalWidth, innerHeight / image.naturalHeight);
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        const x = (innerWidth - w) / 2;
        const y = (innerHeight - h) / 2;

        // 1. Draw the photo tiny: one pixel per block.
        small.width = Math.max(1, Math.round(w / block));
        small.height = Math.max(1, Math.round(h / block));
        smallCtx.drawImage(image, 0, 0, small.width, small.height);

        // 2. Stretch it back to full size without smoothing, so the pixels stay square.
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(small, x, y, w, h);
      }

      labelRef.current!.textContent = `pixel size: ${Math.round(block)}px`;
      frame = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove);
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, []);

  return (
    <main className={styles.container}>
      <canvas ref={canvasRef} className={styles.canvas} />
      <p ref={labelRef} className={styles.label} />
    </main>
  );
}
