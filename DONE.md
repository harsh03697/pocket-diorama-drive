# Pocket Diorama Drive

## Run
    npm install
    npm run dev        # open the printed URL
    npm run build      # dist/index.html, one self-contained file (also opens from disk)
    npm run verify     # build, screenshots into screenshots/, behaviour and console checks
    HEADED=1 npm run verify    # on a machine with a GPU: also enforces the 16.7 ms frame gate

The checks use /usr/bin/google-chrome if present, else CHROME_PATH, else Playwright's Chromium
(`npx playwright install chromium`).

Controls: WASD/arrows drive, Space/H horn, 1-4 vehicle, C camera (follow, close chase, driver, high chase, isometric, top-down,
orbit), drag to look, scroll to zoom, M full map (or click the minimap), Esc menu, T pause sun, V mute.
URL: ?t=165  ?cam=hero|town|alley|meadow|train|night  ?hud=0  ?q=low  ?webgl  ?still

## Layout
src/core (builder, textures, materials, post)  src/world  src/vehicles  src/props  src/sky  src/audio  src/ui

## City expansion
- 640 x 640 m map: ring road, downtown grid, river, red gorge, hill, 4 road bridges and a rail bridge.
- New areas: Central Ward, Bazaar Quarter, Orchard Suburbs, Riverside Quay, Foundry Yards, Lookout Hill.
- Street furniture, countryside, and new screens (loading, title, pause, settings, HUD, map waypoints, touch).

## Checked (headless Chromium, software rendering, no GPU)
- npm run verify: captures, behaviour, console, determinism, one WebGPU frame.
- Collision: no static object stands in a driving lane (east and west spurs excluded, cars are parked there on purpose);
  ramming never leaves an overlap; all nine ambient cars keep moving for 180 s; the train shoves the car aside.
- About 0.9 to 1.8 million triangles in the views checked by verify; the farthest overhead view is about 4.4 million.

## Not measured
- Frame rate on real hardware. If slow, choose low quality in Settings.
- Sound has never been listened to.
- Touch controls on a real device.

## Differences from the original brief
- The world is larger than 400 x 400 m, at the user's request.
- A day lasts 24 minutes by default (8 or 48 in Settings) and is not linear: it lingers on afternoon and golden hour.
- The photo shop uses a made-up brand (Komorebi Express).
- Japanese lettering uses the system's fonts.

## Polish left
- Only one of the two tracks carries a train.
- Traffic brakes and waits but does not steer round you.
- A tall building can briefly hide the car in a tight downtown turn.

## Latest round
- The car now follows the visible ground off-road, and anything drawn at bumper height gets a collider (`src/world/solidify.js`). Grass, flowers, crops and tree branches stay drive-through.
- Added close chase, driver and high chase cameras, plus see-through for whatever hides the car.
- The sun now runs on its own slower clock; trains, sheep and traffic keep real speed.
- `npm run verify` passed; the driver view was adjusted afterwards and checked by screenshot only. Frame rate is still unmeasured on real hardware.
- Released as version 2.0.0 on the `v2` branch.
