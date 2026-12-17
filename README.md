# Vesper · Mechanical Beast Rider

[Play in your browser](https://vesper-sunfall.lazypers.chatgpt.site/) · [Explore the game code](src/) · [See how the film was made](qa/oner/README.md)

Ride a transforming mechanical beast through Sunfall Vale. Run the broken road, climb the spires, fight their guardians and fly through the Sun Vault. The game runs in a browser using Three.js, WebGL 2 and the Web Audio API.

## Run locally

Install Node.js 24 and pnpm 11. Use a browser with hardware acceleration and WebGL 2.

```sh
git clone https://github.com/pradeepxkapoor/vesper-sunfall-source.git
cd vesper-sunfall-source
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Open [localhost on port 4177](http://127.0.0.1:4177/). The build also creates **Vesper.html**. Open that file directly for an offline ride. The browser stores progress separately for each site and the offline copy.

For a static web build, run `node tools/build.mjs --standalone --site`. Serve the contents of `sites/vesper/dist` together. This build loads the textures and terrain separately and disables the testing interface.

## First ride

Hold **W** and **Shift** to pick up speed. Jump the broken span, switch to Climbing at the spire wall and keep moving up until Vesper crests the rim. Defeat the wardens and press **E** near the prism. Awaken all three spires to open the Sun Vault.

| Control | Action |
| --- | --- |
| W / S, A / D | Move, brake or reverse, and steer |
| 1 · Running | Hold Shift to sprint, Space to jump, C while turning to drift |
| 2 · Climbing | Approach a wall with W, move sideways with A / D, push off with Space |
| 3 · Flying | Space to rise, C to dive, Shift to boost, Q / E to roll |
| 4 · Combat | J or left click to strike, F or right click to pulse, Q to evade |
| E near a prism or record | Awaken a freed spire or listen to a recording |
| Drag, scroll, V | Orbit, zoom and recenter |
| Tab, M, Esc | Rider guide, atlas and pause menu |
| P, H, T, B | Photo mode, HUD, fullscreen and sound |
| R | Return to the starting terrace |

Touch and gamepad prompts appear when you use those inputs. Sound starts with your first input. If the ride stutters, select Balanced or Performance in the pause menu.

## Explore the source

| System | Where to start |
| --- | --- |
| Game loop and input | [main.js](src/main.js), [controls.js](src/controls.js) |
| Articulated beast | [beast.js](src/beast.js), [limbs.js](src/limbs.js), [wings.js](src/wings.js) |
| Movement and transformations | [motion.js](src/motion.js) advances the simulation at 100 Hz |
| Terrain and vegetation | [land.js](src/land.js), [forest.js](src/forest.js), [meadow.js](src/meadow.js) |
| Lighting and materials | [renderer.js](src/renderer.js), [material.glsl](src/material.glsl), [post.glsl](src/post.glsl) |
| Camera and sound | [camera.js](src/camera.js), [audio.js](src/audio.js) |
| Quests and enemies | [journey.js](src/journey.js), [wardens.js](src/wardens.js) |

## Tests

Run `pnpm test` for the simulation tests. Browser checks use Google Chrome and Playwright. After building the game, run the following commands for a short gameplay and quest check.

```sh
pnpm add -D playwright
node qa/check.cjs live quest
```

Run `pnpm test:browser` for the full set of browser scenarios.

## The Last Crossing

The [film tools](qa/oner/) drive the game through a continuous 80-second ride using recorded inputs, a moving camera and an original score. The [production guide](qa/oner/README.md) explains how to render the shot at 4K and 60 fps, mix the soundtrack and check the exported frames. The game build works independently of the film tools.

## Credits

The [surface and sky credits](vendor/surfaces/CREDITS.md) list the Poly Haven artists. The [film guide](qa/oner/README.md#sound) credits the orchestral samples. The repository includes the license texts for [Three.js](vendor/THREE-LICENSE.txt), [Cinzel](vendor/CINZEL-LICENSE.txt) and [Barlow](vendor/BARLOW-LICENSE.txt).
