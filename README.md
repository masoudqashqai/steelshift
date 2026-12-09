# Steelshift V1.5.4

Steelshift is a rear-view arcade pursuit around a fictional steelworks in Khuzestan. Drive the S-91 GT along Slab Yard Bypass, past the factory gate, slab and coil yard, process towers, and maintenance workshop. The road continues beyond the bypass exit during the boss encounter. A chase takes about a minute.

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
| Start or retry | Space |
| Pause or resume | Escape |
| Toggle sound | M or the Sound button |

## Pursuit

**Approach.** Overtake the two cargo trucks and four lighter vehicles. Get within 40 meters behind the target before it reaches the 3.3 km bypass exit. The HUD shows speed in km/h, including during Boost, and switches distance readouts from meters to kilometers at 1 km.

Look for four teal Boost pads with pale chevrons. Three are on the approach and one is on the left before the bypass exit, within reach during the boss encounter. Drive over the marked surface for a burst of speed. Icon boards mark loose slag in the left lane, rough repairs in the right lane, and the bypass exit. Use the clear lane to carry your speed through.

**Boss encounter.** You have 35 seconds to land five separate hits. The boss picks up speed when you try to pass in the other lane. Line up directly behind it to close the gap and land a hit. Let the cars separate, then accelerate into the next hit. Watch for the lane-change warning and use the HUD to track health and escape time. Mission Complete shows your run time and best five-hit win, with a record marker when you set a faster time. Mission Failed shows the reason for the loss and how many hits you landed.

## Audio

The approach and boss encounter have distinct original dark synth loops. The approach uses a slow minor-key motif and factory ambience. A faster riff takes over with a crossfade when the boss engages. Web Audio also synthesizes the engine, tire scrub, and cues locally. Start the game or use the Sound button to activate audio. The game remembers the sound setting when browser storage is available.

## Implementation

The game runs on a 320 × 240 Canvas 2D surface with crisp 4:3 scaling. The road uses 20-meter segments and perspective projection. The browser interpolates the rendered positions between fixed 1/120-second simulation steps and displays the resolved contact frame on boss hits. Vehicles and scenery use original pixel artwork drawn locally by the renderer.

`config.js` defines the stage and vehicle data. `input.js`, `simulation.js`, `renderer.js`, and `audio.js` handle controls, the chase, the scene, and sound. `main.js` connects them to the HUD and the game loop.
