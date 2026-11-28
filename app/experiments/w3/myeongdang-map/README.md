# Myeongdang Map

A 3D map of Seoul scored twice: by the five 풍수 criteria (from real terrain) and by five modern, capital criteria (from live open data), checked against live apartment sales. Switch 풍수 / 현대 / 비교, or spread every layer apart in an exploded view.

- Route: /experiments/w3/myeongdang-map · API: /api/myeongdang-map
- Week: W3 · Tech: Three.js + API (keys in .env.local: `DATA_GO_KR_KEY`, `SEOUL_OPEN_DATA_KEY`)
- Inputs: mouse (orbit, click ground / landmark / sale bar / exploded sheet), layer tabs, weight sliders, map-element checkboxes
- Parameters: weights (풍수 5, 현대 5), `DEALS_EVERY` (60 s), `TOP_COUNT`, `CELL_METERS` (100 m)

## How it works
- `fengshui.ts`: 간룡 · 장풍 · 득수 · 정혈 · 좌향 from elevation (`terrain.ts`, AWS Terrarium tiles).
- `app/api/myeongdang-map/route.ts` calls the APIs live: subway stations and apartment sales (서울 열린데이터광장 `subwayStationMaster`, `tbLnOpendataRtmsV`), academies, hospitals, clinics, marts (소상공인 상가(상권)정보). Places are kept in server memory for an hour; sales are fetched fresh every call.
- `capital.ts`: 일자리 (distance to 강남 · 광화문 · 여의도), 역세권, 학군 (academies + schools.json from the 전국초중등학교위치표준데이터 CSV, which has no API), 한강·남향, 생활.
- `page.tsx` asks for new sales every minute, places them by 법정동, and compares each 구's average 풍수 / 현대 score with its ㎡ price (Spearman, −1 … 1).
- `Exploded.tsx` stacks all 13 layers as sheets; hover lifts one, click opens it. `Scene.tsx` draws the joined map; `modern.ts` the 구/동 borders, street map and landmarks.

## Run
pnpm dev → open the route. The first load of places takes ~30 s (data.go.kr allows few calls per second).

## Status / next
Works locally with live data. The 국토교통부 실거래가 API on data.go.kr answers "HTTP 에러 (04)" (its origin server address returns "page not found"), so sales come from 서울시's copy of the same reports. Sales are placed at their 법정동 centre, not the exact building.
