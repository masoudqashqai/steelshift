# Steelshift V3.4

Steelshift is a three-stage pixel-art arcade pursuit set in and around Khuzestan, Iran. Drive the S-91 GT from a steelworks bypass to the petrochemical coast and up into the Zagros, weaving through traffic to catch three fleeing targets.

**[Play Steelshift on GitHub Pages](https://masoudqashqai.github.io/steelshift/)**

## Stages

### Slab Yard Bypass

![The S-91 GT boosting past stacked steel slabs and coils at Slab Yard Bypass](docs/screenshots/slab-yard-bypass.png)

Chase the Bypass Interceptor past the steelworks gate, slab yard, and process towers. Get within 40 meters before the target reaches the 3.3 km exit, then land five hits within 35 seconds. A radio dispatch leads into the second stage.

### Khor Musa Terminal

![The S-91 GT closing in on the T-74 Breakwater near the coast with an oil drop warning on the HUD](docs/screenshots/khor-musa-terminal.png)

Follow the coastal road past oil rigs, pipelines, tank farms, and Persian signs. Land seven hits on the T-74 Breakwater within 48 seconds and watch for its oil slicks. The raised right-lane ramp after the green Boost pad clears the service-road junction. Another radio dispatch sends the chase into the Zagros. The coastal scenery draws on the area around Mahshahr. [Musa Bay reference](https://science.nasa.gov/earth/earth-observatory/musa-bay-iran-85354/)

### Maroun Pass

![The S-91 GT closing in on the Maroun Hauler's detached cab in the Zagros mountains](docs/screenshots/maroun-pass.png)

Follow the Zagros road from Khuzestan toward Gachsaran. Cross the bridge above the Maroun River gorge downstream of a hydroelectric dam, pass steel lattice oil derricks, and take the right-lane ramp over a mountain service road. Get within 40 meters of the Maroun Hauler by the 3.92 km checkpoint. Land nine hits in 66 seconds, then stay with the cab after it drops the tanker. The cab takes nine more hits in 64 seconds. The cab carries one oil spill and two spike strips. Watch the marked lane and steer clear before each drop. Hitting a strip costs speed and reduces acceleration for three seconds. [Maroun River and reservoir reference](https://www.mdpi.com/2073-4441/12/3/814)

## How to play

Open the game in a desktop browser and press **Space** to start. To play offline, clone the repository or extract the ZIP, then open `index.html` directly in your browser. [Download ZIP](https://github.com/masoudqashqai/steelshift/archive/refs/heads/main.zip)

### Controls

| Action | Keys |
| --- | --- |
| Accelerate | ↑ or W |
| Brake | ↓ or S |
| Steer | ← / → or A / D |
| Start, retry, advance a radio dispatch, or skip the ending | Space |
| Pause or resume | Escape |
| Toggle sound | M or the Sound button |

Green Boost pads give a burst of speed and red hazards slow the car. Build closing speed for a rear hit or steer firmly into the target's flank from the neighboring lane. Watch boss health and escape time in the HUD. If you lose, you can retry the current stage. After winning all three stages, **Space** starts a new pursuit.

## Audio

Each route has its own original synth loop. Slab Yard Bypass uses a slow minor-key motif with factory ambience, Khor Musa Terminal runs a darker bass line with a quicker beat, and Maroun Pass opens with “Maroun Ascent.” All three encounters start with the shared boss riff. “Last Light over Zagros” takes over as the cab makes its escape, with dark synth, distorted guitar, industrial percussion, and a quiet flute line. Web Audio also synthesizes the engine, asphalt tire scrub, off-road grit, and event cues. The game remembers the sound setting when browser storage is available.

## Development

The game runs on a 320 × 240 Canvas 2D surface with crisp 4:3 scaling. The road uses 20-meter segments and perspective projection. The browser interpolates the rendered positions between fixed 1/120-second simulation steps and displays the resolved contact frame on boss hits. Vehicles and scenery use original pixel artwork drawn locally by the renderer.

`config.js` defines the stage and vehicle data. `input.js`, `simulation.js`, `renderer.js`, and `audio.js` handle controls, the chase, the scene, and sound. `tanker-art.js` draws the tanker and its cab. `ending-art.js` draws the closing vista. `main.js` connects them to the HUD and the game loop.

Run the gameplay regression tests from the repository root with Node.js.

```sh
node --test
```

For a local Stage 3 playtest, add `?stage=3` to the game URL. Press **Space** to start and replay Maroun Pass directly.

GitHub Pages serves the static game from the root of `main`. [Changelog](CHANGELOG.md)
