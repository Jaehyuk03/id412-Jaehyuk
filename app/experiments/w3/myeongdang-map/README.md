# Myeongdang Map

A 3D map of Seoul built from real elevation data, coloured by a 명당 (feng shui) score made from the five traditional criteria. Move the weights and see where the "good land" moves; click the ground to read one spot.

- Route: /experiments/w3/myeongdang-map
- Week: W3 · Tech: Three.js + open data (AWS Terrarium elevation tiles)
- Inputs: mouse (orbit, click), layer select, five weight sliders
- Parameters: `CELL_METERS` (100 m grid), weights of 간룡 · 장풍 · 득수 · 정혈 · 좌향, `EXAGGERATE` (height ×4)

## How it works
- `terrain.ts` fetches zoom-12 elevation tiles for the Seoul box in the browser and resamples them into a 100 m grid (~380 × 310 cells).
- `fengshui.ts` scores every cell 0–1 per criterion: 간룡 = ground keeps rising behind the site; 장풍 = high on the back and both sides, low in front (16 sight rays); 득수 = near water and water in front; 정혈 = gentle slope, dry, slightly raised; 좌향 = facing south.
- Water = streams found by flow accumulation (rain sent to the lowest neighbour) plus the low, flat Han River.
- Total = weighted average. `Scene.tsx` draws the grid as one mesh with vertex colours; white cones mark traditional 명당 (경복궁, 종묘, 선릉…) and the panel shows their rank, as a check on the model.

## Run
pnpm dev → open the route (needs internet for the elevation tiles).

## Status / next
Whole Seoul loads and scores in a few seconds. Next: overlay 대동여지도 / district borders, and a 24-direction 이기론 table for 좌향.
