# Pocket Diorama Drive

## Run
    npm install
    npm run dev        # open the printed URL
    npm run build      # dist/index.html, one self-contained file (also opens from disk)
    npm run verify     # build, screenshots into screenshots/, behaviour and console checks
    HEADED=1 npm run verify    # on a machine with a GPU: also enforces the 16.7 ms frame gate

The checks use /usr/bin/google-chrome if present, else CHROME_PATH, else Playwright's Chromium
(`npx playwright install chromium`).

Controls: WASD/arrows drive, Space/H horn, 1-4 vehicle, C camera (follow, isometric, top-down,
orbit), drag to look, scroll to zoom, M full map (or click the minimap), Esc closes it, T pause sun, V mute.
URL: ?t=165  ?cam=hero|town|alley|meadow|train|night  ?hud=0  ?q=low  ?webgl  ?still

## Layout
src/core (builder, textures, materials, post)  src/world  src/vehicles  src/props  src/sky  src/audio  src/ui

## Checked (headless Chromium, software rendering, no GPU)
- Six required captures, no console errors or warnings (driver chatter from the GPU-less machine is filtered).
- Same ?t gives identical pixels on two loads.
- Driving, steering, vehicle switching, pause, camera cycle, horn scattering sheep, solid buildings.
- Collision (scripts/collide.mjs): all four vehicles ramming 11 targets never overlap by more than 0.25 m; no static
  object stands in a loop or dirt-road lane; traffic queues behind a parked player for 90 s; the train shoves the car aside
  (worst overlap 0.21 m, one train step).
- WebGL2 captures, plus one WebGPU frame read back from a render target.
- About 0.47 to 1.0 million triangles and 180 to 420 draw calls per inspection view.

## Not measured
- Frame rate. The 60 fps target is untested; the HUD shows live fps. If slow, try ?q=low.
- Sound has never been listened to.

## Differences from the brief
- The 240 s cycle is not linear: it lingers on the afternoon and golden hour so that
  ?t=95 is 17:30 and ?t=165 is just before midnight.
- The photo shop uses a made-up brand (Komorebi Express).
- Japanese lettering uses the system's fonts.

## Polish left
- Only one of the two tracks carries a train.
- Traffic brakes and waits but does not steer round you.
- No touch controls.
- Distant tree and prop shadows fade outside the box that follows the view.
