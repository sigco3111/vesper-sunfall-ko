# Vesper · The Last Crossing

One camera follows one ride through Sunfall Vale for 80 seconds. The player begins on the terrace with the two distant spires already active. The near spire, guardian encounter, attunement and passage through the Sun Vault all play out during the shot.

## Picture

`flight.cjs` sends controller inputs to the game at its usual 100 Hz physics rate. `stage.cjs` traces the route. The trace guides a camera on a smoothed boom and lets the eye and rider stay in focus during the opening. `rail.cjs` holds the camera, lens and time controls. `dolly.cjs` computes cubic splines with continuous position, velocity and acceleration. Time always runs forward. The harness advances every simulation step while easing into slow motion for the leap, combat and wing deployment.

`stock.cjs` grades the floating-point scene inside the renderer, before temporal antialiasing. `lens.cjs` exposes each output frame across a 170-degree shutter with eight or twelve samples of the moving scene. `negative.cjs` sends those 3840 × 2160 frames in order to a local RGB encoder. The render checks that every gameplay event agrees with the original route.

The crest, Cinzel lettering and Barlow subtitle appear over the last few seconds in `insignia.cjs`. The image underneath continues moving all the way through the last frame.

Both MP4 editions use progressive H.264, limited-range Rec. 709 color and 48 kHz stereo AAC. The master has 3840 × 2160 pixels per frame. The sharing copy is 1920 × 1080. They share exactly the same timing and sound. The camera and grading code runs only in the film harness.

## Sound

`foley.cjs` records game events at their screen times using an offline Web Audio graph. `soundstage.py` adds mechanical detail, room reflections and air movement. `crossing.py` contains the original 96 BPM score. `players.py` arranges the instruments, handles transposition and shapes individual notes. `master.py` mixes the score and the ride in stereo at 48 kHz.

The acoustic notes are from [VS Chamber Orchestra 2 Community Edition](https://versilian-studios.com/vsco-community/), released under CC0. Sam Gossner and Simon Dalzell recorded the samples. Elan Hickler of Soundemote edited them. `library.cjs` downloads 96 WAV files from the [pinned sample repository](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) and verifies the size and Git blob hash of each file.

## Reproducing the film

Use the game project root as your working directory. The render uses Chrome with hardware-accelerated WebGL 2, Node.js with Playwright, Python with NumPy, SciPy and imageio-ffmpeg, and `curl.exe` on Windows. The 4K RGB movie is a large intermediate file. The renderer keeps all footage and audio on this computer. Only the sample download requires network access after setup.

The following PowerShell commands assume the game dependencies are installed and `Vesper.html` has been built. Use a clean project copy for a new session. Choose a fresh take name and output prefix when previous renders exist. The rendering tools protect existing camera originals and MP4 files. Allow at least 15 GB of free space for a fresh 4K render and exports.

```powershell
$env:PAGE='Vesper.html'
$env:W=1088
$env:H=612
node qa/capture.cjs dawn qa/oner/stage.cjs
node qa/oner/dolly.cjs

$env:W=512
$env:H=288
node qa/capture.cjs beastfx qa/oner/foley.cjs
node qa/oner/library.cjs --fetch
python qa/oner/pitch.py
python qa/oner/crossing.py
python qa/oner/soundstage.py
$env:MIX='concert'
python qa/oner/master.py

node qa/oner/insignia.cjs 4

# Render a complete take from frame zero
$env:FIRST=0
$env:COUNT=4800
$env:W=2720
$env:H=1530
$env:CRF=4
node qa/capture.cjs newflight qa/oner/negative.cjs
python qa/oner/deliver.py newflight both --prefix Vesper-Reprint
python qa/oner/verify.py --prefix Vesper-Reprint
node qa/oner/watch.cjs Vesper-Reprint-4K.mp4
node qa/oner/watch.cjs Vesper-Reprint-Share.mp4
```

The game's highest quality setting raises the 2720 × 1530 viewport to the full 3840 × 2160 render target. The camera original uses WebGL's bottom-up scan order. `deliver.py` restores top-down order and makes both MP4s directly from that original. Its optional `--live` mode can read a growing take while rendering continues.

`verify.py` checks the MP4 presentation times, decodes every frame, measures frame differences and compares the audio packets of the two editions. For a contact sheet of the actual footage, `python qa/oner/rushes.py newflight` extracts every tenth frame.
