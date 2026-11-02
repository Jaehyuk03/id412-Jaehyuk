"use client";

import { useEffect, useRef } from "react";
import styles from "./page.module.css";

// A puppy photo drawn as round dots, one dot per pixel of a tiny copy of the photo.
// The slider (bottom right) sets the dot size: smaller dots = more dots = sharper photo.
// Scroll down = the dots move apart from the centre, scroll up = they come back together.
// Dots near the mouse cursor show inverted colours; the faster the mouse, the bigger that circle.
const IMAGE_URL = "/experiments/w1/canvas/puppy.jpg";
const MIN_SIZE = 4; // px, smallest dot (smaller gets slow: one circle per dot)
const MAX_SIZE = 80; // px, biggest dot
const START_SIZE = 20; // px, dot size when the page opens
const MAX_SPREAD = 4; // dots can move up to 4× their normal distance apart
const SCROLL_SPEED = 0.002; // how much one scroll step changes the spread
const EASE = 0.15; // how fast the spread follows the scroll
const DOT = 0.9; // dot diameter as a fraction of its cell (1 = dots touch at spread 1)
const CURSOR_MIN = 60; // px, radius of the inverted circle when the mouse is still
const CURSOR_MAX = 300; // px, biggest radius when the mouse moves fast
const CURSOR_GROW = 4; // px of radius per px the mouse moved in one frame
const CURSOR_EASE = 0.1; // how fast the radius grows and shrinks

export default function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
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
    let spread = 1; // 1 = dots at their normal place, eases toward targetSpread
    let targetSpread = 1;
    let drawn = ""; // what the last drawing used, "" = draw again
    let mouseX = 0;
    let mouseY = 0;
    let lastX = 0; // mouse position one frame ago, to measure the speed
    let lastY = 0;
    let mouseOnScreen = false;
    let radius = CURSOR_MIN; // radius of the inverted circle, eases toward its target
    let frame = 0;

    function resize() {
      dpr = window.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      drawn = "";
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault();
      targetSpread *= Math.exp(event.deltaY * SCROLL_SPEED);
      targetSpread = Math.min(MAX_SPREAD, Math.max(1, targetSpread));
    }

    function onMouseMove(event: MouseEvent) {
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!mouseOnScreen) {
        lastX = mouseX; // no jump in speed when the mouse comes back
        lastY = mouseY;
      }
      mouseOnScreen = true;
    }
    const onMouseLeave = () => (mouseOnScreen = false);

    function draw() {
      spread += (targetSpread - spread) * EASE;
      const size = Number(sliderRef.current!.value);

      // Mouse speed = how far it moved since the last frame. Faster = bigger circle.
      const speed = Math.hypot(mouseX - lastX, mouseY - lastY);
      lastX = mouseX;
      lastY = mouseY;
      const targetRadius = Math.min(CURSOR_MAX, CURSOR_MIN + speed * CURSOR_GROW);
      radius += (targetRadius - radius) * CURSOR_EASE;

      // Drawing thousands of circles is slow: only redraw when something changed.
      const now = `${size} ${spread.toFixed(3)} ${mouseOnScreen} ${mouseX} ${mouseY} ${radius.toFixed(1)}`;
      if (now !== drawn && image.complete && image.naturalWidth) {
        drawDots(size);
        drawn = now;
        labelRef.current!.textContent = `dot size ${size}px · spread ${spread.toFixed(1)}×`;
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

      // 2. One circle per pixel, in that pixel's colour. Each dot's distance from
      //    the screen centre is multiplied by spread, so the dots move apart.
      const cx = innerWidth / 2;
      const cy = innerHeight / 2;
      const dotRadius = (size * DOT) / 2;
      const cursor = mouseOnScreen ? radius : 0;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const dotX = cx + (x + col * size + size / 2 - cx) * spread;
          const dotY = cy + (y + row * size + size / 2 - cy) * spread;
          // Skip dots that moved off screen.
          if (dotX < -dotRadius || dotX > innerWidth + dotRadius) continue;
          if (dotY < -dotRadius || dotY > innerHeight + dotRadius) continue;
          const i = (row * cols + col) * 4;
          let r = pixels[i];
          let g = pixels[i + 1];
          let b = pixels[i + 2];
          // Inside the cursor circle: invert the colour (255 - value).
          if (Math.hypot(dotX - mouseX, dotY - mouseY) < cursor) {
            r = 255 - r;
            g = 255 - g;
            b = 255 - b;
          }
          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.beginPath();
          ctx.arc(dotX, dotY, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseleave", onMouseLeave);
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return (
    <main className={styles.container}>
      <canvas ref={canvasRef} className={styles.canvas} />
      <div className={styles.box}>
        <p ref={labelRef} className={styles.label} />
        <input
          ref={sliderRef}
          type="range"
          min={MIN_SIZE}
          max={MAX_SIZE}
          defaultValue={START_SIZE}
          className={styles.slider}
        />
      </div>
    </main>
  );
}
