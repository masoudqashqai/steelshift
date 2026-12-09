# Steelshift V1

Steelshift is a rear-view arcade pursuit on Slab Yard Bypass, a 3.3 km route around a fictional steelworks in Khuzestan. Drive the steel-gray S-91 GT along the opening straight, around the slab yard sweep, and through the tight corner before the exit. A chase takes about a minute.

## Play offline

1. Keep `index.html`, `style.css`, `favicon.png`, and the `.js` files together in one folder.
2. Double-click `index.html` to open it in a desktop browser at a `file://` URL.
3. Press **Space** to start.

## Play on GitHub Pages

After the repository is published, open `https://<username>.github.io/steelshift/` and press **Space**. Replace `<username>` with the account or organization that owns the `steelshift` repository.

To publish, push the project files to the repository root. In **Settings → Pages**, choose **Deploy from a branch**, select the branch with the game and **/(root)**, then save. GitHub serves the same static files under `/steelshift/`. [GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Controls

| Action | Keys |
| --- | --- |
| Accelerate | ↑ or W |
| Brake | ↓ or S |
| Steer | ← / → or A / D |
| Start or retry | Space |
| Pause or resume | Escape |

## Pursuit

Overtake the two slab trucks, then line up behind the target and match its speed. Aim for a gap of 6 to 36 meters. The pursuit bar fills while you are in range and drains when you fall back, pull ahead, or move out of line. Hold for three seconds to catch the target before it reaches the exit. The HUD shows speed in MPH and both distances in meters. A negative gap means you are ahead of the target.

The paved road offers the best acceleration. Ease back onto it if you run onto the dirt, and leave room when passing a truck to avoid losing speed on contact. Drive through the teal Boost marker in the left lane on the straight after the slab yard for a brief burst of speed.

## Implementation

The game runs on a 320 × 240 Canvas 2D surface with crisp 4:3 scaling. The road uses 20-meter segments and perspective projection. The browser draws each frame with `requestAnimationFrame`, and the simulation advances in fixed 1/120-second steps. Vehicles and scenery use original pixel artwork drawn locally by the renderer.

`config.js` defines the stage and vehicle data. `input.js`, `simulation.js`, and `renderer.js` handle their respective systems. `main.js` connects them to the HUD and the game loop.
