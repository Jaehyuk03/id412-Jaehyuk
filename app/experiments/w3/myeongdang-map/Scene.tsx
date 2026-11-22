"use client";

import { OrbitControls } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Terrain } from "./terrain";

const EXAGGERATE = 4; // mountains drawn 4× taller so the shapes read
const KM = 1000;

export type Marker = { name: string; col: number; row: number };

// Score 0–1 → colour: dark ground → green → yellow → red (명당).
function colorFor(v: number, out: THREE.Color) {
  const stops = [
    [0.0, 0.12, 0.13, 0.16],
    [0.35, 0.2, 0.35, 0.3],
    [0.6, 0.85, 0.8, 0.3],
    [0.8, 0.95, 0.45, 0.15],
    [1.0, 0.85, 0.1, 0.1],
  ];
  for (let k = 1; k < stops.length; k++) {
    if (v <= stops[k][0] || k === stops.length - 1) {
      const [a, ...ca] = stops[k - 1];
      const [b, ...cb] = stops[k];
      const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return out.setRGB(ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t);
    }
  }
  return out;
}

export function Scene({
  terrain,
  values,
  isWater,
  markers,
  picked,
  onPick,
}: {
  terrain: Terrain;
  values: Float32Array;
  isWater: Uint8Array;
  markers: Marker[];
  picked: { col: number; row: number } | null;
  onPick: (col: number, row: number) => void;
}) {
  const { cols, rows, cellMeters, height } = terrain;
  const widthKm = (cols * cellMeters) / KM;
  const depthKm = (rows * cellMeters) / KM;

  // The ground: one vertex per grid cell, lifted by its real height.
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(widthKm, depthKm, cols - 1, rows - 1);
    g.rotateX(-Math.PI / 2); // row 0 (north) ends up at -z, away from the camera
    const pos = g.attributes.position;
    for (let i = 0; i < cols * rows; i++) pos.setY(i, (Math.max(0, height[i]) / KM) * EXAGGERATE);
    g.computeVertexNormals();
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(cols * rows * 3), 3));
    return g;
  }, [cols, rows, widthKm, depthKm, height]);

  // Recolour when the layer or the weights change.
  useEffect(() => {
    const attr = geometry.attributes.color as THREE.BufferAttribute;
    let max = 0;
    for (let i = 0; i < values.length; i++) if (!isWater[i]) max = Math.max(max, values[i]);
    const c = new THREE.Color();
    for (let i = 0; i < values.length; i++) {
      if (isWater[i]) c.setRGB(0.2, 0.42, 0.7);
      else colorFor(values[i] / (max || 1), c);
      attr.setXYZ(i, c.r, c.g, c.b);
    }
    attr.needsUpdate = true;
  }, [geometry, values, isWater]);

  const toWorld = (col: number, row: number) => {
    const i = Math.min(rows - 1, Math.max(0, row)) * cols + Math.min(cols - 1, Math.max(0, col));
    return new THREE.Vector3(
      (col / (cols - 1) - 0.5) * widthKm,
      (Math.max(0, height[i]) / KM) * EXAGGERATE,
      (row / (rows - 1) - 0.5) * depthKm,
    );
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const col = Math.round((e.point.x / widthKm + 0.5) * (cols - 1));
    const row = Math.round((e.point.z / depthKm + 0.5) * (rows - 1));
    onPick(col, row);
  };

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[-10, 20, 15]} intensity={1.6} />
      <mesh geometry={geometry} onClick={handleClick}>
        <meshLambertMaterial vertexColors />
      </mesh>

      {markers.map((m) => {
        const p = toWorld(m.col, m.row);
        return (
          <group key={m.name} position={p}>
            <mesh position={[0, 0.3, 0]}>
              <coneGeometry args={[0.15, 0.6, 12]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        );
      })}

      {picked && (
        <mesh position={toWorld(picked.col, picked.row).add(new THREE.Vector3(0, 0.4, 0))}>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshBasicMaterial color="#00e5ff" />
        </mesh>
      )}

      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.2} />
    </>
  );
}
