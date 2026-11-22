"use client";

import { useCallback, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { useSocket } from "@/hooks/shared/useSocket";
import { Acorn } from "../Acorn";
import styles from "./page.module.css";

// The phone is the hand. Circle a finger to spin the acorn, flick up to throw it at the squirrel on the screen.
// Like Pokémon GO: flick speed = how far, flick angle = left/right, one full circle before the flick = curveball.
const SEND_INTERVAL = 33; // ms, spin updates about 30 times a second
const FLICK_WINDOW = 100; // ms, the flick is the finger movement in the last 100 ms before letting go
const MIN_FLICK = 1; // phone heights per second: slower than this is not a throw
const MAX_FLICK = 5; // phone heights per second: this fast or faster = full power
const CURVE_TURN = Math.PI * 2; // radians circled before the throw counts as a curveball (one full circle)
const SPIN_PER_TURN = 6; // acorn spin speed (rad/s) for every circle drawn

type Sample = { x: number; y: number; t: number };

function HandAcorn({ spin, thrownAt }: { spin: React.RefObject<number>; thrownAt: React.RefObject<number> }) {
  const group = useRef<Group>(null);

  useFrame((_, delta) => {
    const acorn = group.current!;
    acorn.rotation.z -= spin.current * delta; // minus: a clockwise finger spins the acorn clockwise on the glass
    // Just thrown: the acorn flies up out of the hand, then a new one appears after 1.2 s.
    const since = (performance.now() - thrownAt.current) / 1000;
    if (since < 1.2) {
      acorn.position.y = -0.18 + since * 3;
      acorn.scale.setScalar(Math.max(0, 1 - since * 2));
    } else {
      acorn.position.y = -0.18;
      acorn.scale.setScalar(1);
    }
  });

  return (
    <group ref={group} position={[0, -0.18, 0]}>
      <Acorn />
    </group>
  );
}

export default function SquirrelMobile() {
  const [message, setMessage] = useState(""); // the screen's verdict: "Great! · curveball", "miss"…
  const [curveReady, setCurveReady] = useState(false);

  const onMessage = useCallback((type: string, data: unknown) => {
    if (type === "result") setMessage((data as { label: string }).label);
  }, []);
  const { send, connected, status } = useSocket("3d-squirrel", onMessage);

  const holding = useRef(false);
  const samples = useRef<Sample[]>([]); // finger positions of the last FLICK_WINDOW ms
  const lastAngle = useRef(0); // finger angle around the acorn, radians
  const circled = useRef(0); // radians circled during this touch, + = clockwise
  const spin = useRef(0); // acorn spin speed, rad/s
  const thrownAt = useRef(-10000);
  const lastSent = useRef(0);

  // The acorn sits a little below the middle of the phone: circling is measured around that point.
  function angleAround(event: React.PointerEvent) {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.69;
    return Math.atan2(event.clientY - cy, event.clientX - cx);
  }

  function handleDown(event: React.PointerEvent) {
    if (performance.now() - thrownAt.current < 1200) return; // no acorn in the hand yet
    holding.current = true;
    samples.current = [{ x: event.clientX, y: event.clientY, t: event.timeStamp }];
    lastAngle.current = angleAround(event);
    circled.current = 0;
    setMessage("");
  }

  function handleMove(event: React.PointerEvent) {
    if (!holding.current) return;
    samples.current.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
    samples.current = samples.current.filter((s) => event.timeStamp - s.t <= FLICK_WINDOW);

    // How much the finger turned around the acorn since the last event, kept between -π and π.
    const angle = angleAround(event);
    let turn = angle - lastAngle.current;
    if (turn > Math.PI) turn -= Math.PI * 2;
    if (turn < -Math.PI) turn += Math.PI * 2;
    lastAngle.current = angle;
    circled.current += turn;

    spin.current = (circled.current / (Math.PI * 2)) * SPIN_PER_TURN;
    setCurveReady(Math.abs(circled.current) >= CURVE_TURN);

    const now = performance.now();
    if (now - lastSent.current < SEND_INTERVAL) return;
    lastSent.current = now;
    send("spin", { speed: spin.current }); // continuous: the acorn on the screen spins too
  }

  function handleUp(event: React.PointerEvent) {
    if (!holding.current) return;
    holding.current = false;
    setCurveReady(false);

    // The flick: from the oldest sample of the last FLICK_WINDOW ms to where the finger let go.
    // If the finger rested before letting go, there is no recent sample: no movement, no throw.
    const recent = samples.current.filter((s) => event.timeStamp - s.t <= FLICK_WINDOW);
    const first = recent[0] ?? { x: event.clientX, y: event.clientY, t: event.timeStamp - FLICK_WINDOW };
    const seconds = Math.max((event.timeStamp - first.t) / 1000, 0.016);
    const up = (first.y - event.clientY) / window.innerHeight / seconds; // phone heights per second, up = +
    const side = (event.clientX - first.x) / window.innerHeight / seconds;

    if (up < MIN_FLICK) {
      // Not a throw: the acorn stays in the hand and stops spinning.
      spin.current = 0;
      send("spin", { speed: 0 });
      return;
    }

    const power = Math.min((up - MIN_FLICK) / (MAX_FLICK - MIN_FLICK), 1); // 0..1
    const aim = Math.max(-1, Math.min(1, side / up)); // -1 = far left … 1 = far right
    const curve = Math.abs(circled.current) >= CURVE_TURN ? Math.sign(circled.current) : 0; // 1 clockwise, -1 counter
    send("throw", { power, aim, curve, spin: spin.current }); // discrete: one message per throw
    thrownAt.current = performance.now();
    spin.current = 0;
  }

  return (
    <main className={styles.pad} onPointerDown={handleDown} onPointerMove={handleMove} onPointerUp={handleUp} onPointerCancel={handleUp}>
      <Canvas className={styles.canvas} camera={{ position: [0, 0, 1], fov: 50 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[1, 2, 3]} intensity={2} />
        <HandAcorn spin={spin} thrownAt={thrownAt} />
      </Canvas>
      <p className={styles.status}>{connected ? "connected" : status}</p>
      <p className={styles.message}>{message}</p>
      <p className={styles.hint}>{curveReady ? "✨ curveball ready — flick up!" : "circle to spin · flick up to throw"}</p>
    </main>
  );
}
