# Pocket Diorama Drive

A small open-world driving game that looks like a tabletop miniature, built with Three.js (WebGPU, with a WebGL2 fallback). Every model, texture and sound is generated in code, so there are no asset files.

![Driving through the town](docs/screenshot.jpg)

## Features

- A 640 × 640 m world: town square, downtown ward, bazaar, lantern alley, orchard suburbs, riverside quay, foundry yards, trailer park, scrubland and a hilltop lookout
- A river, a red gorge, a hill, road bridges and a rail bridge
- Title, pause and settings screens, speedometer, area names, map waypoints and touch controls
- Four vehicles: pickup, taxi, mini bus and camper
- A day and night cycle (24 minutes a day by default; 8 or 48 in Settings)
- Solid collision, traffic that brakes for you, a working train and sheep that scatter at the horn
- Seven cameras: follow, close chase, driver, high chase, isometric, top-down and free orbit
- See-through: walls, roofs and trees between the camera and your car dissolve
- A minimap and a full map

## Run it

You need Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the URL that Vite prints.

`npm run build` writes the whole game into one file, `dist/index.html`, which also opens straight from disk.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or arrows | Drive |
| `Space` or `H` | Horn |
| `1` – `4` | Change vehicle |
| `C` | Change camera (follow, close chase, driver, high chase, isometric, top-down, orbit) |
| Drag / scroll | Look around / zoom |
| `M` (or click the minimap) | Full map; click it to set a waypoint |
| `Esc` | Close the map, or open the pause menu |
| `T` | Pause the sun |
| `V` | Mute |

## URL options

Add these to the address, for example `?t=165&q=low`.

| Option | Effect |
| --- | --- |
| `q=low` | Lower quality, for slower machines |
| `webgl` | Force WebGL2 |
| `t=165` | Start at a point in the day cycle (0 to 240, 0 is 10:30), with everything frozen |
| `cam=town` | Fixed view: `hero`, `town`, `alley`, `meadow`, `train` or `night` |
| `hud=0` | Hide the interface |

## Checks

```bash
npm run verify
```

This builds the game, saves screenshots to `screenshots/`, and tests driving, controls and collision. It uses `/usr/bin/google-chrome` if present, otherwise the browser in `CHROME_PATH`, otherwise Playwright's Chromium (`npx playwright install chromium`).

## Project layout

```
src/core      geometry builder, materials, textures, camera, post-processing
src/world     land, roads, the first districts, railway, collision
src/city      the newer districts, street furniture, river and countryside
src/vehicles  models and driving
src/props     street furniture and sheep
src/sky       day and night
src/audio     synthesised sound
src/ui        HUD and map
scripts       automated checks
```

## Known limits

- Frame rate has only been run without a graphics card, so the 60 fps target is unmeasured
- Only one of the two railway tracks carries a train
- Touch controls have only been tried in an emulator
- The farthest overhead view draws about 4.4 million triangles

More detail is in [DONE.md](DONE.md).
