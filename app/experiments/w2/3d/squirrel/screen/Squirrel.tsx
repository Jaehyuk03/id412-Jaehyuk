import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CatmullRomCurve3, Vector3, type Group } from "three";

// A low-poly squirrel made of spheres, cones and one tube (the tail). Stands at the origin, faces the camera (+z).
// About 2 units tall. `happyAt` = clock time of the last acorn it ate: it hops and chews for a second.
const FUR = "#c47a3a";
const CREAM = "#f3dcb5";
const DARK = "#3b2314";

function Ball({ position, scale = [1, 1, 1], radius, color }: { position: [number, number, number]; scale?: [number, number, number]; radius: number; color: string }) {
  return (
    <mesh position={position} scale={scale}>
      <sphereGeometry args={[radius, 24, 16]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

export function Squirrel({ happyAt }: { happyAt: React.RefObject<number> }) {
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const tail = useRef<Group>(null);

  // The tail: a thick tube along a curve that rises behind the body and curls forward at the top.
  const tailCurve = useMemo(
    () => new CatmullRomCurve3([new Vector3(0.15, 0.3, -0.35), new Vector3(0.45, 0.8, -0.7), new Vector3(0.55, 1.5, -0.6), new Vector3(0.4, 1.95, -0.25)]),
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = t - happyAt.current; // seconds since the last acorn
    const happy = since < 1.2;

    // Idle: breathe and sway the tail. Happy: two little hops and a nodding, chewing head.
    body.current!.position.y = happy ? Math.abs(Math.sin(since * Math.PI * 2.5)) * 0.35 : 0;
    body.current!.scale.y = 1 + Math.sin(t * 2) * 0.015;
    head.current!.rotation.x = happy ? Math.sin(since * 30) * 0.08 : Math.sin(t * 0.7) * 0.05;
    tail.current!.rotation.z = Math.sin(t * (happy ? 8 : 1.5)) * (happy ? 0.15 : 0.06);
  });

  return (
    <group ref={body}>
      {/* body and belly */}
      <Ball position={[0, 0.6, 0]} scale={[0.9, 1.1, 0.85]} radius={0.5} color={FUR} />
      <Ball position={[0, 0.55, 0.28]} scale={[0.85, 1, 0.5]} radius={0.38} color={CREAM} />
      {/* feet and arms (held together in front, ready to catch) */}
      <Ball position={[-0.22, 0.08, 0.25]} scale={[1, 0.6, 1.5]} radius={0.12} color={FUR} />
      <Ball position={[0.22, 0.08, 0.25]} scale={[1, 0.6, 1.5]} radius={0.12} color={FUR} />
      <Ball position={[-0.17, 0.85, 0.38]} scale={[0.8, 1.3, 0.8]} radius={0.09} color={FUR} />
      <Ball position={[0.17, 0.85, 0.38]} scale={[0.8, 1.3, 0.8]} radius={0.09} color={FUR} />

      <group ref={head} position={[0, 1.3, 0.05]}>
        <Ball position={[0, 0, 0]} radius={0.4} color={FUR} />
        <Ball position={[0, -0.1, 0.33]} scale={[1.2, 0.8, 0.8]} radius={0.18} color={CREAM} />
        <Ball position={[0, -0.05, 0.47]} radius={0.05} color={DARK} />
        {/* eyes with a white glint, pink cheeks */}
        <Ball position={[-0.15, 0.08, 0.32]} radius={0.06} color="black" />
        <Ball position={[0.15, 0.08, 0.32]} radius={0.06} color="black" />
        <Ball position={[-0.13, 0.1, 0.37]} radius={0.018} color="white" />
        <Ball position={[0.17, 0.1, 0.37]} radius={0.018} color="white" />
        <Ball position={[-0.26, -0.08, 0.27]} scale={[1, 0.7, 0.5]} radius={0.07} color="#f2a0a0" />
        <Ball position={[0.26, -0.08, 0.27]} scale={[1, 0.7, 0.5]} radius={0.07} color="#f2a0a0" />
        {/* ears */}
        <mesh position={[-0.22, 0.38, 0]} rotation={[0, 0, 0.35]}>
          <coneGeometry args={[0.12, 0.3, 12]} />
          <meshStandardMaterial color={FUR} roughness={0.8} />
        </mesh>
        <mesh position={[0.22, 0.38, 0]} rotation={[0, 0, -0.35]}>
          <coneGeometry args={[0.12, 0.3, 12]} />
          <meshStandardMaterial color={FUR} roughness={0.8} />
        </mesh>
      </group>

      <group ref={tail}>
        <mesh>
          <tubeGeometry args={[tailCurve, 32, 0.22, 16, false]} />
          <meshStandardMaterial color={FUR} roughness={0.9} />
        </mesh>
        <Ball position={[0.4, 1.95, -0.25]} radius={0.22} color={FUR} />
        <Ball position={[0.15, 0.3, -0.35]} radius={0.22} color={FUR} />
      </group>
    </group>
  );
}
