# Myeongdang Map

A 3D map of Seoul built from real elevation data, coloured by a 명당 (feng shui) score made from the five traditional criteria. Pillars of light mark the top 10 명당; checkboxes show or hide each map element (water, top spots, 구/동 borders, streets, landmarks). Click a building or cone to read its score.

- Route: /experiments/w3/myeongdang-map
- Week: W3 · Tech: Three.js + open data (elevation tiles, district GeoJSON, OpenStreetMap)
- Inputs: mouse (orbit, click ground or landmark), layer select, five weight sliders, map-element checkboxes, street map opacity
- Parameters: `CELL_METERS` (100 m grid), weights of 간룡 · 장풍 · 득수 · 정혈 · 좌향, `TOP_COUNT`, `EXAGGERATE` (height ×4)

## How it works
- `terrain.ts` fetches zoom-12 elevation tiles (AWS Terrarium) for the Seoul box and resamples them into a 100 m grid.
- `fengshui.ts` scores every cell 0–1 per criterion: 간룡 = ground keeps rising behind; 장풍 = high behind and on both sides, low in front (16 sight rays); 득수 = near water, water in front; 정혈 = gentle, dry, slightly raised; 좌향 = facing south. Total = weighted average.
- The five criteria are not lines: they are the ground colour of the chosen layer. Blue = water (득수), cyan = 구 borders, thin white = 동 borders, grey/orange = streets.
- `modern.ts` loads the 25 구 and 423 동 borders (KOSTAT 2013 GeoJSON), works out which 구/동 each cell is in, stitches darkened OpenStreetMap tiles into one texture, and lists modern landmarks with their real heights.
- `Scene.tsx` draws the ground with vertex colours, the street map as a see-through copy of it, borders as lines, buildings as simple shapes (footprints 2× wider so they show), and labels as canvas sprites.
- `page.tsx` picks the top 10 spots (at least 1.5 km apart), names them by 동, ranks the top 20 동 by average score, and checks traditional 명당 (경복궁, 종묘, 선릉…) against the model.

## Run
pnpm dev → open the route (needs internet for tiles and borders).

## Status / next
Works for all of Seoul in a few seconds. The low east bank of the Han is partly read as water. Next: overlay 대동여지도, and a 24-direction 이기론 table for 좌향.
