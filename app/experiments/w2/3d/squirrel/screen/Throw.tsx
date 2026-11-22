import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Group, type Mesh, type MeshBasicMaterial, type RingGeometry } from "three";
import { Acorn } from "../Acorn";

// The acorn on the screen: waits at the bottom, flies when the phone throws, gets eaten or falls.
// Also draws the target circles in front of the squirrel, like the rings in Pokémon GO.
export type ThrowData = { power: number; aim: number; curve: number; spin: number };
export type Result = { caught: boolean; label: string; hearts: number };

const START = new Vector3(0, 0.45, 3.8); // where the acorn waits, bottom of the view
const TARGET = new Vector3(0, 0.95, 0.6); // centre of the circles, in front of the squirrel's chest
const MOUTH = new Vector3(0, 1.2, 0.5);
const GRAVITY = 9.8;
const SPEED = [3, 10]; // forward speed at power 0 and power 1, units per second
const LIFT = [2, 5.5]; // upward speed at power 0 and power 1
const AIM = 0.35; // sideways speed per unit of forward speed, at aim = ±1
const CURVE = 3; // sideways pull of a curveball, units per second²
const CATCH = 0.7; // radius of the white circle: inside it, the squirrel catches the acorn
const RING_PERIOD = 2.5; // seconds for the coloured circle to shrink and grow again

// The coloured circle's size as a fraction of the white one, 0.15..1, shrinking and growing over time.
function ringSize(time: number) {
  return 0.575 + 0.425 * Math.cos((time / RING_PERIOD) * Math.PI * 2);
}

// Pokémon GO style verdict: the smaller the coloured circle when the acorn lands inside it, the better.
function judge(distance: number, ring: number, curve: number): Result {
  if (distance > CATCH) return { caught: false, label: "miss", hearts: 0 };
  let label = "yum!";
  let hearts = 4;
  if (distance < ring * CATCH) {
    if (ring > 0.66) [label, hearts] = ["Nice!", 6];
    else if (ring > 0.33) [label, hearts] = ["Great!", 9];
    else [label, hearts] = ["Excellent!", 14];
  }
  if (curve !== 0) [label, hearts] = [`${label} · curveball`, hearts + 3];
  return { caught: true, label, hearts };
}

function ringColor(ring: number) {
  if (ring > 0.66) return "#5fd35f"; // Nice
  if (ring > 0.33) return "#ffd23f"; // Great
  return "#ff7b2e"; // Excellent
}

type Props = {
  incoming: React.RefObject<ThrowData | null>; // set by the page when a throw message arrives
  spin: React.RefObject<number>; // spin speed while the phone is circling, rad/s
  onResult: (result: Result) => void;
};

export function Throw({ incoming, spin, onResult }: Props) {
  const acorn = useRef<Group>(null);
  const ring = useRef<Mesh<RingGeometry, MeshBasicMaterial>>(null);
  const state = useRef<"ready" | "flying" | "eaten" | "missed">("ready");
  const position = useRef(START.clone());
  const velocity = useRef(new Vector3());
  const pull = useRef(0); // sideways acceleration of this throw (curveball)
  const turning = useRef(0); // spin of this throw, rad/s
  const since = useRef(0); // seconds in the current state

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05); // a tab switch must not teleport the acorn
    const a = acorn.current!;
    since.current += dt;

    // The coloured circle keeps shrinking and growing.
    const size = ringSize(clock.elapsedTime);
    ring.current!.scale.setScalar(size * CATCH);
    ring.current!.material.color.set(ringColor(size));

    if (state.current === "ready") {
      position.current.copy(START);
      a.scale.setScalar(1);
      a.rotation.z -= spin.current * dt;
      a.position.set(START.x, START.y + Math.sin(clock.elapsedTime * 2) * 0.03, START.z);

      const t = incoming.current;
      if (t) {
        incoming.current = null;
        // Turn the flick into a launch: power → forward speed and lift, aim → sideways speed.
        const forward = SPEED[0] + t.power * (SPEED[1] - SPEED[0]);
        velocity.current.set(t.aim * AIM * forward, LIFT[0] + t.power * (LIFT[1] - LIFT[0]), -forward);
        pull.current = -t.curve * CURVE; // a clockwise spin bends the acorn to the left, as in Pokémon GO
        turning.current = t.curve !== 0 ? t.spin : 4; // a plain throw tumbles a little
        state.current = "flying";
        since.current = 0;
      }
      return;
    }

    if (state.current === "flying") {
      const p = position.current;
      const before = p.z;
      velocity.current.x += pull.current * dt;
      velocity.current.y -= GRAVITY * dt;
      p.addScaledVector(velocity.current, dt);
      a.position.copy(p);
      a.rotation.z -= turning.current * dt;
      a.rotation.x -= 6 * dt;

      // The moment the acorn passes the circles: how far from their centre?
      if (before > TARGET.z && p.z <= TARGET.z) {
        const distance = Math.hypot(p.x - TARGET.x, p.y - TARGET.y);
        const result = judge(distance, size, Math.sign(pull.current));
        onResult(result);
        state.current = result.caught ? "eaten" : "missed";
        since.current = 0;
      } else if (p.y < 0.1) {
        // Too weak: it hits the grass before reaching the squirrel.
        onResult({ caught: false, label: "too short", hearts: 0 });
        velocity.current.set(0, 0, 0);
        state.current = "missed";
        since.current = 0;
      }
      return;
    }

    if (state.current === "eaten") {
      // Into the mouth, smaller and smaller.
      a.position.lerp(MOUTH, 0.25);
      a.scale.setScalar(Math.max(0, 1 - since.current * 2.5));
      if (since.current > 1.5) state.current = "ready";
      return;
    }

    // missed: keep flying (and falling) for a moment, then a new acorn. It stops on the grass.
    if (position.current.y > 0.1) {
      velocity.current.y -= GRAVITY * dt;
      position.current.addScaledVector(velocity.current, dt);
    }
    a.position.copy(position.current);
    if (since.current > 1.2) state.current = "ready";
  });

  return (
    <>
      <group ref={acorn} position={START}>
        <Acorn />
      </group>
      {/* the white circle: fixed size */}
      <mesh position={TARGET}>
        <ringGeometry args={[CATCH - 0.025, CATCH, 64]} />
        <meshBasicMaterial color="white" transparent opacity={0.8} />
      </mesh>
      {/* the coloured circle: radius 1, scaled every frame */}
      <mesh ref={ring} position={TARGET}>
        <ringGeometry args={[0.95, 1, 64]} />
        <meshBasicMaterial color="#5fd35f" transparent opacity={0.9} />
      </mesh>
    </>
  );
}
