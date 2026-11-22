# Squirrel (다람쥐)

A 3D squirrel stands in the middle of the laptop screen. On the phone you hold an acorn: circle it to spin it, flick up to throw it, like the ball in Pokémon GO. If the acorn reaches the squirrel it eats it and 3D hearts pop up around it. A better throw gives more hearts.

- Route: /experiments/w2/3d/squirrel/mobile (phone) · /experiments/w2/3d/squirrel/screen (laptop)
- Week: W2 · Tech: Socket.io, Three.js (React Three Fiber)
- Inputs: phone touch: circling (continuous `spin`), flick (discrete `throw`) → screen; screen → phone `result`
- Parameters: MIN_FLICK / MAX_FLICK, CURVE_TURN (mobile) · SPEED, LIFT, AIM, CURVE, CATCH (screen/Throw.tsx)

## How it works
- Both pages call `useSocket("3d-squirrel", …)`. The squirrel, hearts and acorn are built from spheres, cones, a tube and an extruded heart shape: no model files.
- Mobile: the finger's angle around the acorn is added up while it touches. One full circle = curveball. The flick is the finger movement of the last 100 ms: upward speed → `power` (0..1), sideways/upward → `aim` (-1..1). Sent once as `throw { power, aim, curve, spin }`.
- Screen (`Throw.tsx`): power → forward speed and lift, aim → sideways speed, gravity pulls it down every frame. A curveball also gets a sideways pull (clockwise bends left), so you aim to the other side.
- When the acorn passes the circles in front of the squirrel: outside the white circle = miss; on the grass before it = too short. Inside it = eaten. Inside the shrinking coloured circle = Nice / Great / Excellent, depending on how small it was.
- The page adds hearts (`Hearts.tsx`) and sends `result` back, so the phone shows the verdict too.

## Run
pnpm dev → open /screen and click the /mobile link (mouse works for testing). With a phone: pnpm dev:mobile, accept the warning at :4000 and :3000 on the phone, same Wi-Fi.

## Status / next
Both pages render; throws sent from a script give miss / too short / Nice / Great / Excellent and hearts. Not yet tried with a real finger. The flick speeds are guesses: tune MIN_FLICK / MAX_FLICK on a real phone. Next: the squirrel hops left and right to dodge.
