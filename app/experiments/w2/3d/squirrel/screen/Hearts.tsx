import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { ExtrudeGeometry, Shape, type Group, type MeshStandardMaterial } from "three";

// 3D hearts that pop up around the squirrel, float up, spin and fade out.
export const HEART_LIFE = 2.5; // seconds

// The heart outline (the one from the three.js Shape docs), extruded into a puffy 3D heart.
// It is drawn upside down and 20 units tall, so it is flipped, centred and shrunk once here.
const shape = new Shape();
shape.moveTo(5, 5);
shape.bezierCurveTo(5, 5, 4, 0, 0, 0);
shape.bezierCurveTo(-6, 0, -6, 7, -6, 7);
shape.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
shape.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
shape.bezierCurveTo(16, 7, 16, 0, 10, 0);
shape.bezierCurveTo(7, 0, 5, 5, 5, 5);
const heartGeometry = new ExtrudeGeometry(shape, { depth: 4, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 1.5, bevelSegments: 4 });
heartGeometry.center();
heartGeometry.rotateZ(Math.PI);
heartGeometry.scale(0.012, 0.012, 0.012);

export type HeartData = { id: number; position: [number, number, number]; delay: number };

function Heart({ heart }: { heart: HeartData }) {
  const group = useRef<Group>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const born = useRef(-1); // clock time of this heart's first frame

  useFrame(({ clock }) => {
    if (born.current < 0) born.current = clock.elapsedTime;
    const age = clock.elapsedTime - born.current - heart.delay; // seconds since this heart appeared
    const g = group.current!;
    if (age < 0) {
      g.visible = false;
      return;
    }
    g.visible = true;
    // Pop in with a small overshoot, then float up and turn; fade out in the last second.
    const pop = age < 0.3 ? Math.sin((age / 0.3) * Math.PI * 0.75) * 1.3 : 1;
    g.scale.setScalar(pop);
    g.position.y = heart.position[1] + age * 0.5;
    g.rotation.y = age * 2.5;
    material.current!.opacity = Math.min(1, HEART_LIFE - age);
  });

  return (
    <group ref={group} position={heart.position} visible={false}>
      <mesh geometry={heartGeometry}>
        <meshStandardMaterial ref={material} color="#ff4f7a" roughness={0.35} transparent />
      </mesh>
    </group>
  );
}

export function Hearts({ hearts }: { hearts: HeartData[] }) {
  return (
    <>
      {hearts.map((heart) => (
        <Heart key={heart.id} heart={heart} />
      ))}
    </>
  );
}
