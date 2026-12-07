# Turntable Project Window Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the 3D-printed Bluetooth turntable as the first real OzalpOS project (an interactive 3D window opened from Finder → Projects) and as a LinkedIn Projects entry, with no personal names anywhere.

**Architecture:** Neutral textures are generated with PIL, then neutral renders are made by running the original project's Blender script on a scratch copy with those textures swapped in. A new `turntable.js` ports the original guide page's three.js viewer into a mountable per-window module that lazy-loads three.js. `windows.js` gets an `APPS.turntable` entry and a Finder item that opens it.

**Tech Stack:** Vanilla JS (ES5 style, like `windows.js`), three.js r128 from cdnjs, Python 3 + Pillow, Blender (`/opt/homebrew/bin/blender`), Claude in Chrome for verification, Vercel (deploys from GitHub).

**Spec:** `docs/superpowers/specs/2026-12-07-turntable-project-design.md`

`$TT_SRC` = the original turntable project folder. Its path is given in chat and must never be written into this repo.

## Global Constraints

- No recipient name, no birthday branding, no personal photos, and no `$TT_SRC` path in any repo file, asset, commit message or LinkedIn text. `TT_FORBID=... python3 tools/turntable/check_assets.py` enforces this for the repo.
- Nothing inside `$TT_SRC` is modified.
- three.js comes only from `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`, and loads only when a Turntable window first opens.
- JS style matches `windows.js`: `var`, named functions, string concatenation, no build step.
- Colours come from the existing CSS variables (`--fg`, `--muted`, `--line`, `--accent`) so both `html[data-theme="light"]` and the dark default work.
- Everything in `projects/turntable/` totals under 3 MB.
- No commit or push until Omar says so. The repo is on `main`, so create branch `feat/turntable-project` first.

## Review Focus

1. Closing the Turntable window while three.js or the model is still loading: no console errors and no animation loop left running. (Task 3, Step 6)
2. Opening Turntable twice: both windows rotate, explode and play independently, and the three.js script tag is added once. (Task 3, Step 7)
3. The model or three.js fails to load (offline, CDN blocked, no WebGL): the hero render and a short message appear instead of an empty canvas. (Task 3, Step 8)
4. Resizing the window with the corner handle: the canvas follows the stage size without stretching. (Task 3, Step 9)
5. Light theme: the write-up and controls stay readable, and the canvas background is transparent. (Task 3, Step 9)

---

### Task 1: Neutral textures and asset check

**Files:**
- Create: `tools/turntable/make_textures.py`
- Create: `tools/turntable/check_assets.py`
- Create: `.vercelignore` (one line: `tools`)
- Output: `projects/turntable/label.jpg`, `projects/turntable/cover.jpg`, `projects/turntable/playing.jpg`, plus `<work>/label.png` for Blender

**Interfaces:**
- Produces: `python3 tools/turntable/make_textures.py --fonts <dir> --work <dir>` writes:
  - `projects/turntable/label.jpg`: 512×512 record label
  - `cover.jpg`: 800×480 idle screen
  - `playing.jpg`: 800×480 now-playing screen
  - `<work>/label.png`: 1024×1024 RGBA label with transparent corners, for Blender
- Produces: `TT_FORBID=... TT_SRC=... python3 tools/turntable/check_assets.py [--renders]` exits 0 when everything passes, and prints each failure otherwise.

- [ ] **Step 1: Write `check_assets.py` first.** It must check:
  - `label.jpg` is exactly (512, 512); `cover.jpg` and `playing.jpg` are exactly (800, 480).
  - Every JPEG in `projects/turntable/` has no EXIF data (`Image.open(f).getexif()` is empty).
  - `projects/turntable/` totals less than 3,000,000 bytes.
  - No tracked text file in the repo contains, case-insensitively, any string in the `TT_FORBID` environment variable (comma-separated: the recipient's name and the gift folder's name, given in chat) or the value of `$TT_SRC`. Use `git ls-files` plus untracked files under `projects/`, `tools/`, `docs/`, `turntable.js`, `windows.js`, `os.css` and `index.html`. Exit with an error if `TT_FORBID` is unset. The forbidden strings themselves are never written into the repo.
  - With `--renders`, `hero.jpg` and `exploded.jpg` also exist and are 1600 px wide.
- [ ] **Step 2: Run it.** `python3 tools/turntable/check_assets.py`. Expected: FAIL, because the texture files are missing.
- [ ] **Step 3: Implement `make_textures.py`.** Use the fonts from `--fonts`: `BricolageGrotesque-Variable.ttf`, `InstrumentSerif-Regular.ttf` and `JetBrainsMono-Variable.ttf`.
  - **Label:** a cobalt disc (`#3a66d8`), with "SIDE A" above and "33⅓ RPM" below the spindle hole, in a light cream colour (`#f1eee6`).
  - **Cover:** navy (`#0d1b3d`). Mono eyebrow "SIDE A". Serif title "Lift the arm to play". On the right, an abstract gradient square standing in for album art.
  - **Playing:** the same background and art, plus a bottom band reading "NOW PLAYING" (mono, small) and "Track 01" (sans).
  - Save JPEGs at quality 85, without EXIF.
- [ ] **Step 4: Run both scripts.**
  `python3 tools/turntable/make_textures.py --fonts "$TT_SRC/screen/fonts" --work "$TMPDIR/tt-render-assets" && python3 tools/turntable/check_assets.py`
  Expected: PASS. Then open the three JPEGs and `label.png` and confirm by eye that they contain no name and no birthday branding.

### Task 2: Neutral renders

**Files:**
- Create: `tools/turntable/render.sh`
- Output: `projects/turntable/hero.jpg`, `projects/turntable/exploded.jpg` (1600 px wide, quality 82, no metadata)

**Interfaces:**
- Consumes: Task 1's `<work>/label.png`, `projects/turntable/cover.jpg` and `playing.jpg`.
- Produces: `TT_SRC=... tools/turntable/render.sh [samples]`, which writes the two renders.

- [ ] **Step 1: Write `render.sh`.** Steps in order:
  1. `rsync` the folders `cad`, `print`, `tex` and `screen/build` from `$TT_SRC` into `WORK=${WORK:-$TMPDIR/tt-render}`.
  2. Overwrite the copied files: `$WORK/tex/label_cobalt.png` ← `label.png`; `$WORK/screen/build/slides/cover.jpg` ← `cover.jpg`; `$WORK/screen/build/band_play.jpg` ← `playing.jpg`.
  3. Run `blender -b -P "$WORK/cad/preview_blender.py" -- gal_front ${1:-64}` and the same for `guide_exploded`.
  4. Convert the PNGs the script writes under `$WORK/print/preview/guide/` to the two JPEGs using PIL: resize to 1600 px wide, drop metadata.

  Fail fast (`set -euo pipefail`) if `TT_SRC` is unset.
- [ ] **Step 2: Run it.** `TT_SRC=... tools/turntable/render.sh` (in the background; it takes a few minutes). Then run `python3 tools/turntable/check_assets.py --renders`. Expected: PASS.
- [ ] **Step 3: Check both renders by eye.**
  - The screen shows "Lift the arm to play" and the label says "SIDE A".
  - No name, no birthday branding and no photos appear anywhere, including the back of the sleeve.
  - If anything personal shows up, find which texture `preview_blender.py` loads for it, swap that file in the `$WORK` copy too, and re-run.

### Task 3: Viewer module and Turntable window

**Files:**
- Create: `turntable.js`
- Create: `projects/turntable/model.json` (an unmodified copy of `$TT_SRC/guide/model.json`)
- Modify: `windows.js`: add `APPS.turntable`; in Finder's `renderProjects`, replace the `project_1.txt` item; add a `[data-app]` branch to the Finder `main` click handler
- Modify: `index.html`: add `<script src="turntable.js" defer></script>` before `windows.js`
- Modify: `os.css`: add `.tt-*` styles

**Interfaces:**
- Consumes: the textures from Task 1 and `hero.jpg` from Task 2.
- Produces the global `TurntableViewer`:
  - `mount(win: HTMLElement): void`
  - `modelUrl: string`, default `'projects/turntable/model.json'`
  - `threeUrl: string`, default the cdnjs r128 URL
  - `active(): number`, the count of live viewers, used by the tests
- DOM contract (`APPS.turntable.render()` outputs this, and `mount` queries it inside `win`):
  `.tt-root` > `.tt-stage` (`canvas.tt-canvas`, `img.tt-fallback[hidden][src="projects/turntable/hero.jpg"][alt="Render of the turntable"]`, `p.tt-msg`), then `.tt-controls` (`button[data-tt="play"]`, `input[type=range][data-tt="explode"][min=0][max=100][value=0]` with the label "Explode", `button[data-tt="reset"]` "Reset view"), then `.tt-writeup`.
- `APPS.turntable`: title `'Turntable'`, width 760, height 620, `bodyClass: 'window-body--flush'`, `onMount: function(win) { TurntableViewer.mount(win); }`.

- [ ] **Step 1: Copy the model.** `cp "$TT_SRC/guide/model.json" projects/turntable/model.json`, then `python3 tools/turntable/check_assets.py`. Expected: PASS.
- [ ] **Step 2: Build `turntable.js` by porting the viewer function from `$TT_SRC/guide/index.html`** (the block that starts `try { renderer = new THREE.WebGLRenderer`, through the end of `loop`). Keep its decoding, materials, lights, orbit, explode and arm/platter logic. Change:
  - **Loading three.js:** inject one `<script>` tag on first use and keep a single shared promise for it. Do not use the guide's IntersectionObserver.
  - **Screen textures:** only two. `cover.jpg` while idle and `playing.jpg` once the arm reaches the record. No photo slideshow.
  - **Paths:** `TurntableViewer.modelUrl` for the model and `projects/turntable/label.jpg` for the label.
  - **Messages:** while loading, `.tt-msg` reads "Loading 3D model…". On any failure (three.js, WebGL or fetch), hide the canvas, show `img.tt-fallback`, and set `.tt-msg` to "The 3D model couldn't load here, so this is a render of it."
  - **Play button:** text toggles between "▶ Lift the arm" and "■ Put the arm back".
  - **Resizing:** a ResizeObserver on `.tt-stage`.
  - **Cleanup:** each frame, if `!win.isConnected`, stop the loop, disconnect the observer, dispose geometries, materials, textures and the renderer, and decrement `active()`. A mount whose window closes before three.js or the model finishes loading must bail out without creating a renderer.
- [ ] **Step 3: Add the window, the Finder item and the styles.**
  - **Finder:** the item is `<div class="finder-icon-item" data-app="turntable">` with a record SVG (two concentric circles, in the same style as `FILE_SVG`) and the label "Turntable". The click handler calls `WindowManager.open(appEl.getAttribute('data-app'))`. `project_2.txt` and `project_3.txt` stay as they are.
  - **Write-up:** this exact copy:
    ```html
    <h2 class="tt-title">Bluetooth Turntable</h2>
    <p class="tt-meta">Hardware project · Nov – Dec 2026</p>
    <p>A Bluetooth speaker built as a record player. Lift the tonearm and the platter spins up and the music starts. Put it back and the music pauses and the platter slows to a stop. I designed and built it as a birthday gift.</p>
    <h3>What I built</h3>
    <ul>
      <li>Parametric CAD written in Python, exported to STL and 3D-printed.</li>
      <li>Raspberry Pi Pico firmware in MicroPython that reads the tonearm switch and drives the platter motor.</li>
      <li>A 7-inch ESP32-S3 screen in the album sleeve that shows what's playing and sends play and pause to the phone over Bluetooth.</li>
      <li>The audio path: Bluetooth receiver, amplifier and speaker.</li>
    </ul>
    <p class="tt-stack">Python · CAD · 3D printing · MicroPython · ESP32 · Bluetooth</p>
    ```
  - **Styles:** `.tt-root` fills the body and scrolls (`overflow:auto`). `.tt-stage` is at least 320 px tall with a transparent background. Text uses `var(--fg)` and `var(--muted)`, and borders use `var(--line)`.
- [ ] **Step 4: Serve locally.** `python3 -m http.server 8765` from the repo root, in the background. Open `http://localhost:8765` in Claude in Chrome, click past the login screen, then go to Finder → Projects → Turntable.
  Expected: the model appears and slowly turns. Dragging rotates it. "Explode" separates the parts. "▶ Lift the arm" swings the arm, spins the platter and swaps the screen to "NOW PLAYING". There are no console errors.
- [ ] **Step 5: Confirm three.js loads lazily.** On a fresh load, before opening any Turntable window:
  `document.querySelectorAll('script[src*="three.min.js"]').length === 0 && typeof THREE === 'undefined'`
  Expected: `true`.
- [ ] **Step 6 (Review Focus 1): Close during loading.**
  ```js
  WindowManager.open('turntable');
  var w = document.querySelectorAll('.os-window');
  w[w.length - 1].querySelector('.window-btn.close').click();
  await new Promise(function(r) { setTimeout(r, 3000); });
  TurntableViewer.active();
  ```
  Expected: `0`. Read console messages filtered to `/error|turntable/i`: there should be none.
- [ ] **Step 7 (Review Focus 2): Open two windows.** Open two Turntable windows and press Play in only one. Expected:
  - `TurntableViewer.active() === 2`.
  - The script count from Step 5 is 1.
  - Only the window where Play was pressed shows the arm on the record.
- [ ] **Step 8 (Review Focus 3): Failed load.** Run `TurntableViewer.modelUrl = 'projects/turntable/missing.json'`, then open a window. Expected:
  - `img.tt-fallback` is visible and the canvas is hidden.
  - `.tt-msg` shows the failure copy.
  - `TurntableViewer.active() === 0`.

  Reset `modelUrl` afterwards.
- [ ] **Step 9 (Review Focus 4 and 5): Resize and theme.**
  - Drag the resize handle to make the window about 1000 px wide. Expected: `canvas.clientWidth` matches `.tt-stage`'s `clientWidth` within 2 px, and the model is not stretched.
  - Switch Settings → Appearance → Light. Expected: the write-up is readable (dark text), and the stage shows the window background, not a black box.
- [ ] **Step 10: Run the asset check again.** `python3 tools/turntable/check_assets.py --renders`. Expected: PASS. Stop the local server.

### Task 4: Publish (only after Omar says go)

- [ ] **Step 1: Branch and commit.** `git switch -c feat/turntable-project`, then `git add` the spec, this plan, `.vercelignore`, `tools/turntable/`, `projects/turntable/`, `turntable.js`, `windows.js`, `index.html` and `os.css`. Commit with `feat: add Turntable project window with interactive 3D model` and the session's attribution lines.
- [ ] **Step 2: Push the branch** with `git push -u origin feat/turntable-project`. In the Vercel preview deployment, repeat Task 3 Step 4. Expected: same result as local.
- [ ] **Step 3: Merge.** Only after Omar approves the preview, merge to `main` and push. Then check omarozalp.com → Finder → Projects → Turntable.

### Task 5: LinkedIn Projects entry (after Task 4 is live)

- [ ] **Step 1: Show Omar this draft and get his approval or edits.**
  - **Title:** 3D-Printed Bluetooth Turntable
  - **Dates:** Nov 2026 – Dec 2026
  - **Description:** A Bluetooth speaker built as a record player: lift the tonearm and the platter spins up and the music starts. I designed every part as parametric CAD in Python and 3D-printed it, wrote MicroPython firmware for a Raspberry Pi Pico that reads the tonearm and drives the motor, and programmed a 7-inch ESP32-S3 screen in the album sleeve that shows what's playing and controls the phone over Bluetooth. Interactive 3D model at omarozalp.com.
  - **Skills:** Computer-Aided Design (CAD), 3D Printing, MicroPython, Embedded Systems, Python
  - **Media:** `hero.jpg`, `exploded.jpg`, and a link to `https://omarozalp.com`
- [ ] **Step 2: Add it with Claude in Chrome**, using the approved text: Profile → Add section → Projects. Upload both images. Stop before the final Save, show Omar the filled form, and save only on his yes.
- [ ] **Step 3: Check the result.** Open the profile's Projects section. Expected: the entry shows both images and the link, and no name appears.
