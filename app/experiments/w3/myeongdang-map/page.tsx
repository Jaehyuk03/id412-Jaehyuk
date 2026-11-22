"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { CRITERIA, computeScores, totalScore, type CriterionKey, type Scores, type Weights } from "./fengshui";
import { districtOfCells, loadDistricts, loadStreetMap, type District } from "./modern";
import { COLOR_STOPS, Scene, type Spot } from "./Scene";
import { cellToLatLon, latLonToCell, loadTerrain, type Terrain } from "./terrain";
import styles from "./page.module.css";

// 명당 지도: real elevation of Seoul, scored by the five traditional 풍수 criteria,
// with modern Seoul (districts, street map, landmarks) as a layer you can turn on.

const SEOUL = { west: 126.76, east: 127.19, south: 37.41, north: 37.72 };
const CELL_METERS = 100;
const TOP_COUNT = 10; // how many top 명당 get a pillar of light
const TOP_SPACING = 15; // cells (1.5 km) between two top spots

// Places tradition calls 명당 — used to check whether the numbers agree.
const TRADITIONAL = [
  { name: "경복궁", lat: 37.5796, lon: 126.977 },
  { name: "창덕궁", lat: 37.5794, lon: 126.991 },
  { name: "종묘", lat: 37.5745, lon: 126.9941 },
  { name: "선릉", lat: 37.5085, lon: 127.0488 },
  { name: "헌릉", lat: 37.4642, lon: 127.082 },
];

const FACING_NAMES = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
const LEGEND = `linear-gradient(to right, ${COLOR_STOPS.map(
  ([t, r, g, b]) => `rgb(${r * 255},${g * 255},${b * 255}) ${t * 100}%`,
).join(", ")})`;

type Layer = "total" | CriterionKey;

export default function MyeongdangMap() {
  const [terrain, setTerrain] = useState<Terrain | null>(null);
  const [scores, setScores] = useState<Scores | null>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [cellDistrict, setCellDistrict] = useState<Int8Array | null>(null);
  const [streetMap, setStreetMap] = useState<{ canvas: HTMLCanvasElement; uv: Float32Array } | null>(null);
  const [error, setError] = useState("");
  const [layer, setLayer] = useState<Layer>("total");
  const [weights, setWeights] = useState<Weights>({ dragon: 1, wind: 1, water: 1, spot: 1, facing: 1 });
  const [picked, setPicked] = useState<{ col: number; row: number } | null>(null);
  const [showModern, setShowModern] = useState(true);
  const [mapOpacity, setMapOpacity] = useState(0.45);

  // Load the elevation, compute the five criteria, then load modern Seoul on top.
  useEffect(() => {
    loadTerrain(SEOUL, CELL_METERS)
      .then(async (t) => {
        setTerrain(t);
        setScores(computeScores(t));
        const ds = await loadDistricts();
        setDistricts(ds);
        setCellDistrict(districtOfCells(t, ds));
        setStreetMap(await loadStreetMap(t));
      })
      .catch((e) => setError(String(e)));
  }, []);

  const total = useMemo(() => (scores ? totalScore(scores, weights) : null), [scores, weights]);
  const values = layer === "total" ? total : scores?.[layer];

  // Best spots: highest score first, skipping anything too close to a spot already chosen.
  // Only cells inside Seoul count, once the district borders are loaded.
  const topSpots: Spot[] = useMemo(() => {
    if (!terrain || !scores || !values) return [];
    const order = Array.from(values.keys())
      .filter((i) => !scores.isWater[i] && (!cellDistrict || cellDistrict[i] >= 0))
      .sort((a, b) => values[b] - values[a]);
    const spots: Spot[] = [];
    for (const i of order) {
      const col = i % terrain.cols, row = Math.floor(i / terrain.cols);
      if (spots.some((s) => Math.hypot(s.col - col, s.row - row) < TOP_SPACING)) continue;
      const d = cellDistrict ? districts[cellDistrict[i]]?.name : "";
      spots.push({ name: d ?? "", col, row, score: values[i] });
      if (spots.length === TOP_COUNT) break;
    }
    return spots;
  }, [terrain, scores, values, cellDistrict, districts]);

  // Each district: average score, and its centre (for the label).
  const districtStats: Spot[] = useMemo(() => {
    if (!terrain || !scores || !values || !cellDistrict) return [];
    return districts
      .map((d, k) => {
        let sum = 0, n = 0, sc = 0, sr = 0;
        for (let i = 0; i < values.length; i++) {
          if (cellDistrict[i] !== k) continue;
          sc += i % terrain.cols; sr += Math.floor(i / terrain.cols); n++;
          if (!scores.isWater[i]) sum += values[i];
        }
        return { name: d.name, col: Math.round(sc / n), row: Math.round(sr / n), score: n ? sum / n : 0 };
      })
      .sort((a, b) => b.score - a.score);
  }, [terrain, scores, values, cellDistrict, districts]);

  // Traditional 명당: their score and rank among all land cells (top x %).
  const traditional = useMemo(() => {
    if (!terrain || !scores || !values) return [];
    const land = values.filter((_, i) => !scores.isWater[i]).sort();
    return TRADITIONAL.map((l) => {
      const { col, row } = latLonToCell(terrain, l.lat, l.lon);
      const v = values[row * terrain.cols + col];
      let below = 0;
      while (below < land.length && land[below] < v) below++;
      return { name: l.name, col, row, score: v, top: Math.max(1, Math.round(100 - (below / land.length) * 100)) };
    });
  }, [terrain, scores, values]);

  const info = (() => {
    if (!terrain || !scores || !total || !picked) return null;
    const i = picked.row * terrain.cols + picked.col;
    const { lat, lon } = cellToLatLon(terrain, picked.col, picked.row);
    const d = cellDistrict && cellDistrict[i] >= 0 ? districts[cellDistrict[i]].name : "서울 밖";
    return { i, lat, lon, height: terrain.height[i], district: d };
  })();

  const maxDistrict = districtStats[0]?.score || 1;

  return (
    <main className={styles.container}>
      {terrain && scores && values ? (
        <Canvas dpr={[1, 2]} camera={{ position: [0, 22, 28], fov: 45 }}>
          <color attach="background" args={["#0b0d10"]} />
          <Scene
            terrain={terrain}
            values={values}
            isWater={scores.isWater}
            traditional={traditional}
            topSpots={topSpots}
            picked={picked}
            pickedScore={info && !scores.isWater[info.i] ? values[info.i] : null}
            onPick={(col, row) => setPicked({ col, row })}
            showModern={showModern}
            mapOpacity={mapOpacity}
            streetMap={streetMap}
            districts={districts}
            districtLabels={districtStats}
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
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
        </label>

        <label className={styles.toggle}>
          <input type="checkbox" checked={showModern} onChange={(e) => setShowModern(e.target.checked)} />
          현대 서울 겹쳐 보기 (구 경계 · 지도 · 랜드마크)
        </label>
        {showModern && (
          <label className={styles.slider}>
            <span>지도 투명도</span>
            <input type="range" min={0} max={1} step={0.05} value={mapOpacity}
              onChange={(e) => setMapOpacity(Number(e.target.value))} />
            <b>{Math.round(mapOpacity * 100)}</b>
          </label>
        )}

        <h2>가중치</h2>
        {CRITERIA.map((c) => (
          <label key={c.key} className={styles.slider}>
            <span>{c.label}</span>
            <input type="range" min={0} max={3} step={0.1} value={weights[c.key]}
              onChange={(e) => setWeights({ ...weights, [c.key]: Number(e.target.value) })} />
            <b>{weights[c.key].toFixed(1)}</b>
          </label>
        ))}

        <h2>전통 명당은 몇 위?</h2>
        <ul className={styles.list}>
          {traditional.map((m) => (
            <li key={m.name}>{m.name} <b>상위 {m.top}%</b></li>
          ))}
        </ul>

        {info && scores && total && (
          <>
            <h2>선택한 곳 · {info.district}</h2>
            <p className={styles.small}>
              {info.lat.toFixed(4)}, {info.lon.toFixed(4)} · {Math.round(info.height)} m ·{" "}
              {FACING_NAMES[Math.round(scores.facingDeg[info.i] / 45) % 8]}향 · 경사 {scores.slopeDeg[info.i].toFixed(1)}°
            </p>
            {scores.isWater[info.i] ? (
              <p className={styles.small}>물 (하천)</p>
            ) : (
              <ul className={styles.list}>
                <li>명당 점수 <b>{(total[info.i] * 100).toFixed(0)}</b></li>
                {CRITERIA.map((c) => (
                  <li key={c.key}>{c.label} <b>{(scores[c.key][info.i] * 100).toFixed(0)}</b></li>
                ))}
              </ul>
            )}
          </>
        )}
        <p className={styles.small}>
          고도: AWS Terrarium (SRTM) · 100 m 격자 · 높이 4배 과장 · 구 경계: 통계청 2013 · 지도 © OpenStreetMap contributors
        </p>
      </aside>

      {/* Right: the rankings, so the scores are seen without clicking. */}
      <aside className={`${styles.panel} ${styles.right}`}>
        <h2>명당 TOP {TOP_COUNT}</h2>
        <ol className={styles.rank}>
          {topSpots.map((s, k) => (
            <li key={k} onClick={() => setPicked({ col: s.col, row: s.row })}>
              <span className={styles.rankNo}>{k + 1}</span>
              <span>{s.name || "—"}</span>
              <b>{Math.round(s.score * 100)}</b>
            </li>
          ))}
        </ol>

        {districtStats.length > 0 && (
          <>
            <h2>구별 평균 명당 점수</h2>
            <ul className={styles.bars}>
              {districtStats.map((d) => (
                <li key={d.name} onClick={() => setPicked({ col: d.col, row: d.row })}>
                  <span>{d.name}</span>
                  <i style={{ width: `${(d.score / maxDistrict) * 100}%` }} />
                  <b>{Math.round(d.score * 100)}</b>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>

      <div className={styles.legend}>
        <span>흉지</span>
        <i style={{ background: LEGEND }} />
        <span>명당</span>
        <em><b className={styles.water} /> 물</em>
      </div>
    </main>
  );
}
