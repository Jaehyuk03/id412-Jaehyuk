"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { CRITERIA, computeScores, totalScore, type CriterionKey, type Scores, type Weights } from "./fengshui";
import { Scene, type Marker } from "./Scene";
import { cellToLatLon, latLonToCell, loadTerrain, type Terrain } from "./terrain";
import styles from "./page.module.css";

// 명당 지도: real elevation of Seoul, scored by the five traditional 풍수 criteria.
// Pick a layer, move the weights, click the ground to read one spot.

const SEOUL = { west: 126.76, east: 127.19, south: 37.42, north: 37.7 };
const CELL_METERS = 100;

// Places tradition calls 명당 — used to check whether the numbers agree.
const LANDMARKS = [
  { name: "경복궁", lat: 37.5796, lon: 126.977 },
  { name: "창덕궁", lat: 37.5794, lon: 126.991 },
  { name: "종묘", lat: 37.5745, lon: 126.9941 },
  { name: "선릉", lat: 37.5085, lon: 127.0488 },
  { name: "헌릉", lat: 37.4642, lon: 127.082 },
];

const FACING_NAMES = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];

type Layer = "total" | CriterionKey;

export default function MyeongdangMap() {
  const [terrain, setTerrain] = useState<Terrain | null>(null);
  const [scores, setScores] = useState<Scores | null>(null);
  const [error, setError] = useState("");
  const [layer, setLayer] = useState<Layer>("total");
  const [weights, setWeights] = useState<Weights>({ dragon: 1, wind: 1, water: 1, spot: 1, facing: 1 });
  const [picked, setPicked] = useState<{ col: number; row: number } | null>(null);

  // Load the elevation once, then compute the five criteria once.
  useEffect(() => {
    loadTerrain(SEOUL, CELL_METERS)
      .then((t) => {
        setTerrain(t);
        setScores(computeScores(t));
      })
      .catch((e) => setError(String(e)));
  }, []);

  const total = useMemo(() => (scores ? totalScore(scores, weights) : null), [scores, weights]);
  const values = layer === "total" ? total : scores?.[layer];

  // Rank of each landmark among all land cells (top x %).
  const markers: (Marker & { top: number })[] = useMemo(() => {
    if (!terrain || !scores || !values) return [];
    const land = values.filter((_, i) => !scores.isWater[i]).sort();
    return LANDMARKS.map((l) => {
      const { col, row } = latLonToCell(terrain, l.lat, l.lon);
      const v = values[row * terrain.cols + col];
      let below = 0;
      while (below < land.length && land[below] < v) below++;
      return { name: l.name, col, row, top: Math.max(1, Math.round(100 - (below / land.length) * 100)) };
    });
  }, [terrain, scores, values]);

  const info = (() => {
    if (!terrain || !scores || !total || !picked) return null;
    const i = picked.row * terrain.cols + picked.col;
    const { lat, lon } = cellToLatLon(terrain, picked.col, picked.row);
    return { i, lat, lon, height: terrain.height[i] };
  })();

  return (
    <main className={styles.container}>
      {terrain && scores && values ? (
        <Canvas dpr={[1, 2]} camera={{ position: [0, 22, 28], fov: 45 }}>
          <color attach="background" args={["#0b0d10"]} />
          <Scene
            terrain={terrain}
            values={values}
            isWater={scores.isWater}
            markers={markers}
            picked={picked}
            onPick={(col, row) => setPicked({ col, row })}
          />
        </Canvas>
      ) : (
        <p className={styles.loading}>{error || "서울 지형 불러오는 중…"}</p>
      )}

      <aside className={styles.panel}>
        <h1>명당 지도 · 서울</h1>
        <label>
          레이어
          <select value={layer} onChange={(e) => setLayer(e.target.value as Layer)}>
            <option value="total">명당 점수 (가중 합)</option>
            {CRITERIA.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <h2>가중치</h2>
        {CRITERIA.map((c) => (
          <label key={c.key} className={styles.slider}>
            <span>{c.label}</span>
            <input
              type="range"
              min={0}
              max={3}
              step={0.1}
              value={weights[c.key]}
              onChange={(e) => setWeights({ ...weights, [c.key]: Number(e.target.value) })}
            />
            <b>{weights[c.key].toFixed(1)}</b>
          </label>
        ))}

        <h2>전통 명당은 몇 위?</h2>
        <ul className={styles.list}>
          {markers.map((m) => (
            <li key={m.name}>
              {m.name} <b>상위 {m.top}%</b>
            </li>
          ))}
        </ul>

        {info && scores && total && (
          <>
            <h2>선택한 곳</h2>
            <p className={styles.small}>
              {info.lat.toFixed(4)}, {info.lon.toFixed(4)} · {Math.round(info.height)} m ·{" "}
              {FACING_NAMES[Math.round(scores.facingDeg[info.i] / 45) % 8]}향 · 경사 {scores.slopeDeg[info.i].toFixed(1)}°
            </p>
            {scores.isWater[info.i] ? (
              <p className={styles.small}>물 (하천)</p>
            ) : (
              <ul className={styles.list}>
                <li>
                  명당 점수 <b>{(total[info.i] * 100).toFixed(0)}</b>
                </li>
                {CRITERIA.map((c) => (
                  <li key={c.key}>
                    {c.label} <b>{(scores[c.key][info.i] * 100).toFixed(0)}</b>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <p className={styles.small}>고도: AWS Terrarium (SRTM) · 100 m 격자 · 높이 4배 과장</p>
      </aside>
    </main>
  );
}
