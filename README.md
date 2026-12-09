# Steelshift V2.1

Steelshift is a two-stage arcade pursuit in Khuzestan. Drive the S-91 GT from the fictional Slab Yard Bypass to Khor Musa Terminal, an oil and petrochemical route inspired by the dry coast around Mahshahr. [Musa Bay reference](https://science.nasa.gov/earth/earth-observatory/musa-bay-iran-85354/)

## Play offline

1. Keep `index.html`, `style.css`, `favicon.png`, and the `.js` files together in one folder.
2. Double-click `index.html` to open it in a desktop browser at a `file://` URL.
3. Press **Space** to start.

## Play on GitHub Pages

Open the published game and press **Space**. [Play Steelshift](https://masoudqashqai.github.io/steelshift/)

To publish, push the project files to the repository root. In **Settings → Pages**, choose **Deploy from a branch**, select the branch with the game and **/(root)**, then save. GitHub serves the same static files under `/steelshift/`. [GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Controls

| Action | Keys |
| --- | --- |
| Accelerate | ↑ or W |
| Brake | ↓ or S |
| Steer | ← / → or A / D |
| Start, retry, or advance the radio dispatch | Space |
| Pause or resume | Escape |
| Toggle sound | M or the Sound button |

## Pursuit

**Slab Yard Bypass.** Chase the first target past the steelworks gate, slab yard, process towers, and maintenance workshop. Get within 40 meters before the 3.3 km bypass exit, then land five separate hits within 35 seconds. A radio dispatch leads into the second stage.

**Khor Musa Terminal.** Follow the coastal terminal road past rigs, pipelines, tank farms, and Persian signs. Close in on the T-74 Breakwater and land seven hits within 48 seconds. The boss can drop up to three oil slicks. When the warning appears, watch its lane and move aside to keep your speed and steering grip.

Stay in the right lane after the Boost pad near the middle of Khor Musa Terminal to take the ramp across the service-road junction.

Green Boost pads give a burst of speed when any part of the car crosses them. Red hazards slow the car. For a rear hit, line up behind the target and build closing speed. For a side hit, steer firmly into its flank from the neighboring lane. Light flank contact makes the boss pull forward, opening room for another attempt. The HUD tracks boss health and escape time. A loss lets you retry the current stage. After winning both stages, you can start the pursuit again from Slab Yard Bypass.

## Audio

Each route has its own original synth loop. Slab Yard Bypass uses a slow minor-key motif with factory ambience, and Khor Musa Terminal runs a darker bass line with a quicker beat. Both boss encounters crossfade into the same riff. Web Audio also synthesizes the engine, asphalt tire scrub, off-road grit, and event cues. The game remembers the sound setting when browser storage is available.

## Implementation

The game runs on a 320 × 240 Canvas 2D surface with crisp 4:3 scaling. The road uses 20-meter segments and perspective projection. The browser interpolates the rendered positions between fixed 1/120-second simulation steps and displays the resolved contact frame on boss hits. Vehicles and scenery use original pixel artwork drawn locally by the renderer.

`config.js` defines the stage and vehicle data. `input.js`, `simulation.js`, `renderer.js`, and `audio.js` handle controls, the chase, the scene, and sound. `main.js` connects them to the HUD and the game loop.

Run the gameplay regression tests with `node --test`.
