"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { CRITERIA, computeScores, totalScore, type CriterionKey, type Scores, type Weights } from "./fengshui";
import { districtOfCells, loadDistricts, loadDongs, loadStreetMap, type District } from "./modern";
import { COLOR_STOPS, Scene, type Show, type Spot } from "./Scene";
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

const DONG_COUNT = 20; // how many 동 in the ranking

// What the ground colour means for each layer.
const LAYER_HELP: Record<string, string> = {
  total: "다섯 기준의 가중 평균. 붉을수록 명당.",
  dragon: "간룡: 등 뒤로 산줄기가 끊김 없이 높아질수록 붉음.",
  wind: "장풍: 뒤·양옆은 높고 앞은 트였을수록 붉음.",
  water: "득수: 물이 300 m 안팎에 있고 앞쪽에 있을수록 붉음.",
  spot: "정혈: 완만하고(3–12°) 마르고 살짝 솟은 곳일수록 붉음.",
  facing: "좌향: 남향일수록 붉음, 북향일수록 어두움.",
};

// The checkboxes for what is drawn on the map, with the colour each one uses.
const SHOW_ITEMS: { key: keyof Show; label: string; swatch: string; group: string }[] = [
  { key: "water", label: "물 (하천·한강) · 득수", swatch: "#336bb3", group: "풍수" },
  { key: "top", label: "명당 TOP 10 빛기둥", swatch: "#ffd54a", group: "풍수" },
  { key: "traditional", label: "전통 명당 (궁궐·왕릉)", swatch: "#ffffff", group: "풍수" },
  { key: "guBorders", label: "구 경계·이름", swatch: "#7fe8ff", group: "현대 서울" },
  { key: "dongBorders", label: "동 경계", swatch: "rgba(255,255,255,0.4)", group: "현대 서울" },
  { key: "streets", label: "도로 지도", swatch: "#8a8f99", group: "현대 서울" },
  { key: "landmarks", label: "랜드마크 건물", swatch: "#cfe3ff", group: "현대 서울" },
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
  const [cellDistrict, setCellDistrict] = useState<Int16Array | null>(null);
  const [dongs, setDongs] = useState<District[]>([]);
  const [cellDong, setCellDong] = useState<Int16Array | null>(null);
  const [streetMap, setStreetMap] = useState<{ canvas: HTMLCanvasElement; uv: Float32Array } | null>(null);
  const [error, setError] = useState("");
  const [layer, setLayer] = useState<Layer>("total");
  const [weights, setWeights] = useState<Weights>({ dragon: 1, wind: 1, water: 1, spot: 1, facing: 1 });
  const [picked, setPicked] = useState<{ col: number; row: number; name?: string } | null>(null);
  const [show, setShow] = useState<Show>({
    water: true, top: true, traditional: true, guBorders: true, dongBorders: false, streets: true, landmarks: true,
  });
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
        const dn = await loadDongs();
        setDongs(dn);
        setCellDong(districtOfCells(t, dn));
        setStreetMap(await loadStreetMap(t));
      })
      .catch((e) => setError(String(e)));
  }, []);

  const total = useMemo(() => (scores ? totalScore(scores, weights) : null), [scores, weights]);
  const values = layer === "total" ? total : scores?.[layer];

  // "종로구 부암동" for a cell.
  const placeName = (i: number) => {
    if (!cellDong || cellDong[i] < 0) return cellDistrict && cellDistrict[i] >= 0 ? districts[cellDistrict[i]].name : "";
    const dong = dongs[cellDong[i]];
    const gu = districts.find((d) => d.code === dong.code.slice(0, 5));
    return `${gu ? gu.name + " " : ""}${dong.name}`;
  };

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
      spots.push({ name: placeName(i), col, row, score: values[i] });
      if (spots.length === TOP_COUNT) break;
    }
    return spots;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terrain, scores, values, cellDistrict, districts, cellDong, dongs]);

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

  // Each 동: average score of its land cells. The best DONG_COUNT, highest first.
  const dongStats = useMemo(() => {
    if (!terrain || !scores || !values || !cellDong) return [];
    const sum = new Float64Array(dongs.length), n = new Int32Array(dongs.length);
    const sc = new Float64Array(dongs.length), sr = new Float64Array(dongs.length);
    for (let i = 0; i < values.length; i++) {
      const d = cellDong[i];
      if (d < 0 || scores.isWater[i]) continue;
      sum[d] += values[i]; n[d]++; sc[d] += i % terrain.cols; sr[d] += Math.floor(i / terrain.cols);
    }
    return dongs
      .map((d, k) => {
        const gu = districts.find((g) => g.code === d.code.slice(0, 5));
        return {
          name: d.name, gu: gu?.name ?? "", score: n[k] ? sum[k] / n[k] : 0,
          col: Math.round(sc[k] / (n[k] || 1)), row: Math.round(sr[k] / (n[k] || 1)), cells: n[k],
        };
      })
      .filter((d) => d.cells >= 5) // skip tiny slivers
      .sort((a, b) => b.score - a.score)
      .slice(0, DONG_COUNT);
  }, [terrain, scores, values, cellDong, dongs, districts]);

  // All land scores, sorted, to turn a score into "top x %".
  const landSorted = useMemo(
    () => (scores && values ? values.filter((_, i) => !scores.isWater[i]).sort() : null),
    [scores, values],
  );
  const topPercent = (v: number) => {
    if (!landSorted) return 0;
    let lo = 0, hi = landSorted.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (landSorted[m] < v) lo = m + 1; else hi = m; }
    return Math.max(1, Math.round(100 - (lo / landSorted.length) * 100));
  };

  // Traditional 명당: their score and rank among all land cells (top x %).
  const traditional = useMemo(() => {
    if (!terrain || !scores || !values) return [];
    return TRADITIONAL.map((l) => {
      const { col, row } = latLonToCell(terrain, l.lat, l.lon);
      const v = values[row * terrain.cols + col];
      return { name: l.name, col, row, score: v, top: topPercent(v) };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terrain, scores, values, landSorted]);

  const info = (() => {
    if (!terrain || !scores || !total || !picked) return null;
    const i = picked.row * terrain.cols + picked.col;
    const { lat, lon } = cellToLatLon(terrain, picked.col, picked.row);
    return { i, lat, lon, height: terrain.height[i], district: placeName(i) || "서울 밖", name: picked.name };
  })();

  const maxDong = dongStats[0]?.score || 1;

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
            onPickPlace={(name, col, row) => setPicked({ col, row, name })}
            show={show}
            mapOpacity={mapOpacity}
            streetMap={streetMap}
            districts={districts}
            dongs={dongs}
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

        <p className={styles.small}>{LAYER_HELP[layer]} 다섯 기준은 선이 아니라 땅의 색으로 보입니다.</p>

        {["풍수", "현대 서울"].map((group) => (
          <div key={group}>
            <h2>지도에 보이는 것 · {group}</h2>
            {SHOW_ITEMS.filter((it) => it.group === group).map((it) => (
              <label key={it.key} className={styles.toggle}>
                <input type="checkbox" checked={show[it.key]}
                  onChange={(e) => setShow({ ...show, [it.key]: e.target.checked })} />
                <i className={styles.swatch} style={{ background: it.swatch }} />
                {it.label}
              </label>
            ))}
          </div>
        ))}
        {show.streets && (
          <label className={styles.slider}>
            <span>도로 지도 투명도</span>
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
            <h2>선택한 곳{info.name ? ` · ${info.name}` : ""}</h2>
            <p className={styles.small}>{info.district}</p>
            <p className={styles.small}>
              {info.lat.toFixed(4)}, {info.lon.toFixed(4)} · {Math.round(info.height)} m ·{" "}
              {FACING_NAMES[Math.round(scores.facingDeg[info.i] / 45) % 8]}향 · 경사 {scores.slopeDeg[info.i].toFixed(1)}°
            </p>
            {scores.isWater[info.i] ? (
              <p className={styles.small}>물 (하천)</p>
            ) : (
              <ul className={styles.list}>
                <li>명당 점수 <b>{(total[info.i] * 100).toFixed(0)} · 서울 상위 {topPercent(total[info.i])}%</b></li>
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

        {dongStats.length > 0 && (
          <>
            <h2>동별 평균 명당 점수 TOP {DONG_COUNT}</h2>
            <ul className={styles.bars}>
              {dongStats.map((d) => (
                <li key={d.gu + d.name} onClick={() => setPicked({ col: d.col, row: d.row, name: d.name })}>
                  <span title={d.gu}>{d.name}<small>{d.gu}</small></span>
                  <i style={{ width: `${(d.score / maxDong) * 100}%` }} />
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
