# Desk Turntable Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The 3D turntable sits on a wall shelf in the desk scene (click → card → Play it), and is listed as a project on the PC, plain page and OZ BOY.

**Architecture:** A new ES module `desk/turntable.js` decodes `projects/turntable/model.json` into a prop group (plus shelf) that `scene.js` adds when the model loaded; `main.js` animates it and wires a new card action type `run`. One `VFS.PROJECTS` entry feeds the OS, plain page and OZ BOY.

**Tech Stack:** three.js (vendored ES module), vanilla JS, no build step. Checks run in the page (no test framework in the repo).

**Spec:** `docs/superpowers/specs/2026-12-08-desk-turntable-design.md`

## Global Constraints
- No personal or gift details in any tracked file; `tools/turntable/check_assets.py` with `TT_FORBID`/`TT_SRC` passed as env vars must PASS.
- No new network dependencies: three.js comes from `vendor/three` (import map `three`).
- If `model.json` fails, the desk loads exactly as before (no shelf, no turntable, no console errors).
- Card copy: kicker `Hardware project`, title `Bluetooth turntable`, buttons `Play it` / `Stop the record` and `Open it on the PC`.
- No commit to `main`, push or merge without Omar's explicit go.

## Review Focus
1. Model 404 / slow network: desk still reveals; nav has no Turntable button; no exceptions.
2. Clicking Play repeatedly, closing the card mid-swing, reopening: button label matches the record's state.
3. Screen mode: turntable animation must not force a render every frame while using the PC.
4. Projects without `url` (turntable) in every renderer: no `undefined` hrefs, no dead GitHub buttons.
5. Phone/flat mode (`?flat`): OS Projects app shows the card without the "See it on the desk" button.

---

### Task 1: Turntable on a shelf in the desk scene

**Files:** Create `desk/turntable.js`, `tools/turntable/desk_checks.js`; Modify `desk/scene.js` (buildScene), `desk/main.js` (model fetch, card `run` actions, loop, nav, debug hook), `desk/props.js` (turntable prop).

**Interfaces:**
- Produces: `loadTurntableModel(url = 'projects/turntable/model.json') → Promise<object|null>`; `buildTurntable(scene, parts, model)` sets `parts.turntable = { group, toggle() → boolean playing, playing, update(dt) → boolean moved, state() → { playing, arm, spinV } }`; `window.__desk.turntable()` → `parts.turntable.state()` or null.

- [ ] Step 1: write `runDeskTurntableChecks()` in `tools/turntable/desk_checks.js`: `registered` (`__desk.props().turntable` exists), `onWallShelf` (centre x > 0.5 and y > 1.05), `navButton` (`#prop-nav` has "Inspect: Turntable"), `card` (after `focusProp('turntable')`: title "Bluetooth turntable", buttons "Play it" and "Open it on the PC"), `plays` (click Play → label "Stop the record"; after 2 s `|arm - (-28.5)| < 3` and `spinV > 3`), `stops` (click again → "Play it"; after 2 s `|arm| < 3`), `labelPersists` (play, close card, reopen → button reads "Stop the record"), `errors` empty.
- [ ] Step 2: run on `http://127.0.0.1:8765/?desk&nointro`; Expected: `registered:false` (RED).
- [ ] Step 3: implement. Shelf constant `SHELF = { x: 0.72, y: 1.12 }` against `WALL_Z`; model root rotated -π/2 about X, scale 0.001, yaw toward the room centre; arm/spin/screen logic ported from the old viewer (`play_deg`, 3.49 rad/s); textures `label.jpg`, `cover.jpg`, `playing.jpg` with sRGB colour space. Animate only when `mode !== 'screen'`.
- [ ] Step 4: re-run; Expected: every boolean true, `errors: []`. Rename model.json temporarily → desk loads, `__desk.props().turntable` undefined, no nav button, no errors; restore.
- [ ] Step 5: screenshot overview + focused card; check it reads well and doesn't collide with the tower or headgear.

### Task 2: Turntable in the project lists

**Files:** Modify `os/fs.js` (PROJECTS entry with `image`, `desk: 'turntable'`, no `url`; files under `~/projects/turntable`), `os/apps.js` (image, GitHub button only with url, "See it on the desk" when embedded), `os/os.css` (`.project-shot`), `plain.html` (no link without url), `ozboy/ozboy.js` (GitHub button only with url, image), `desk/scene.js` + `desk/props.js` (fourth floppy + text), `desk/main.js` (message `{type:'prop', id}` → focus that prop).

- [ ] Step 1: add `runProjectChecks()` to `desk_checks.js`, run on `os/index.html`: `inList` (VFS.PROJECTS has id `turntable`), `card` (Projects window has "Bluetooth Turntable" card with a loaded image), `noGithubForTurntable`, `noDeskButtonFlat` (not embedded → no "See it on the desk"), `files` (`VFS.isDir('/home/omar/projects/turntable')`). `runPlainChecks()` on `plain.html`: turntable listed, no `href` ending in `undefined`. `runOzboyChecks()`: CODE cart has TURNTABLE and no `data-href="undefined"`. `runDeskMessageCheck()` on the desk: posting `{ozalp:true,type:'prop',id:'turntable'}` → `__desk.mode === 'prop'`.
- [ ] Step 2: run them; Expected: `inList:false` etc. (RED).
- [ ] Step 3: implement.
- [ ] Step 4: re-run all checks, including Task 1's; Expected: all true. Screenshot the Projects window, the paper resume and the floppies.

### Task 3: Privacy check and publish

**Files:** Modify `tools/turntable/check_assets.py` (EXTRA → current paths), Create `.vercelignore` (`tools`).

- [ ] Step 1: run `TT_FORBID=… TT_SRC=… python3 tools/turntable/check_assets.py --renders`; Expected: PASS.
- [ ] Step 2: commit on `feat/desk-turntable`. Push and merge only when Omar says so; verify the preview, then omarozalp.com.
