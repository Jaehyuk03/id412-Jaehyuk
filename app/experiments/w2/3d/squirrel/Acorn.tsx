import { DoubleSide } from "three";

// The acorn, made of basic shapes. Used by the phone (in the hand) and the screen (in the air).
// Its origin is the middle of the nut; it is about 0.3 tall.
export function Acorn() {
  return (
    <group>
      {/* the nut: a stretched sphere with a small point at the bottom */}
      <mesh position={[0, -0.03, 0]} scale={[1, 1.15, 1]}>
        <sphereGeometry args={[0.11, 24, 16]} />
        <meshStandardMaterial color="#c98a4b" roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.16, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.03, 0.05, 12]} />
        <meshStandardMaterial color="#a8682f" roughness={0.5} />
      </mesh>
      {/* the cap: a half sphere, darker and rough, and a stem */}
      <mesh position={[0, 0.05, 0]} scale={[1, 0.6, 1]}>
        <sphereGeometry args={[0.125, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#6b4423" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.125, 24]} />
        <meshStandardMaterial color="#6b4423" roughness={0.9} side={DoubleSide} />
      </mesh>
      <mesh position={[0.01, 0.15, 0]} rotation={[0, 0, -0.3]}>
        <cylinderGeometry args={[0.012, 0.015, 0.06, 8]} />
        <meshStandardMaterial color="#4a2e17" />
      </mesh>
    </group>
  );
}
