"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useSocket } from "@/hooks/shared/useSocket";
import { Squirrel } from "./Squirrel";
import { Hearts, HEART_LIFE, type HeartData } from "./Hearts";
import { Throw, type Result, type ThrowData } from "./Throw";
import styles from "./page.module.css";

// The laptop shows the squirrel in the middle. The phone throws acorns at it (see mobile/page.tsx).
// A good throw: the squirrel eats the acorn and 3D hearts pop up around it.

// Keeps the squirrel's "happy" clock in sync with the moment a result arrives.
function HappyClock({ happyAt, caughtCount }: { happyAt: React.RefObject<number>; caughtCount: number }) {
  const seen = useRef(caughtCount);
  useFrame(({ clock }) => {
    if (seen.current !== caughtCount) {
      seen.current = caughtCount;
      happyAt.current = clock.elapsedTime;
    }
  });
  return null;
}

export default function SquirrelScreen() {
  const incoming = useRef<ThrowData | null>(null); // the latest throw, picked up by <Throw> on its next frame
  const spin = useRef(0);
  const happyAt = useRef(-10);
  const nextId = useRef(0);
  const [hearts, setHearts] = useState<HeartData[]>([]);
  const [caughtCount, setCaughtCount] = useState(0);
  const [label, setLabel] = useState("");
  const [phonePath, setPhonePath] = useState("");

  const onMessage = useCallback((type: string, data: unknown) => {
    if (type === "spin") spin.current = (data as { speed: number }).speed;
    if (type === "throw") {
      incoming.current = data as ThrowData;
      spin.current = 0;
      setLabel("");
    }
  }, []);
  const { send, connected, status } = useSocket("3d-squirrel", onMessage);

  // Called by <Throw> when the acorn reaches the squirrel.
  const onResult = useCallback(
    (result: Result) => {
      setLabel(result.label);
      send("result", { label: result.label }); // tell the phone too
      if (!result.caught) return;

      setCaughtCount((count) => count + 1);
      // A ring of hearts around the squirrel, each one a little later than the one before.
      const born: HeartData[] = [];
      for (let i = 0; i < result.hearts; i++) {
        const angle = (i / result.hearts) * Math.PI * 2 + Math.random() * 0.4;
        const radius = 1 + Math.random() * 0.6;
        born.push({
          id: nextId.current++,
          position: [Math.cos(angle) * radius, 0.4 + Math.random() * 1.6, Math.sin(angle) * radius * 0.6],
          delay: 0.3 + i * 0.06,
        });
      }
      setHearts((current) => [...current, ...born]);
      // Remove them once they have faded out.
      const ids = new Set(born.map((h) => h.id));
      setTimeout(() => setHearts((current) => current.filter((h) => !ids.has(h.id))), (HEART_LIFE + 0.3 + result.hearts * 0.06) * 1000 + 200);
    },
    [send],
  );

  useEffect(() => {
    setPhonePath(window.location.pathname.replace(/\/screen$/, "/mobile"));
  }, []);

  return (
    <main className={styles.container}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 1.0, 6], fov: 50 }} onCreated={({ camera }) => camera.lookAt(0, 0.9, 0)}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 5, 4]} intensity={2.2} />
        {/* the ground: a big flat circle of grass */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <circleGeometry args={[12, 48]} />
          <meshStandardMaterial color="#8fcf6a" />
        </mesh>
        <Squirrel happyAt={happyAt} />
        <HappyClock happyAt={happyAt} caughtCount={caughtCount} />
        <Hearts hearts={hearts} />
        <Throw incoming={incoming} spin={spin} onResult={onResult} />
      </Canvas>
      <p className={styles.label}>{label}</p>
      <p className={styles.status}>
        {connected ? "connected" : status} · open{" "}
        <a href={phonePath} target="_blank" className={styles.link}>
          {phonePath}
        </a>
      </p>
    </main>
  );
}
