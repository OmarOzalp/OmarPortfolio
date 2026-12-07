# Turntable project window — design

Date: 2026-12-07 · Status: approved in chat ("lets go with your plan, and keep it neutral")

## Intent
Showcase Omar's 3D-printed Bluetooth turntable as the first real project on OzalpOS (omarozalp.com) and on his LinkedIn profile, for recruiters and engineers he is reaching out to. It should show that he designs hardware end to end: CAD in code, 3D printing, firmware, and a connected screen.

## Goals
- An interactive 3D model of the turntable inside OzalpOS that visitors can rotate, explode, and "play".
- A short write-up of what it does and what he built.
- Neutral, name-free renders for LinkedIn media and as the viewer's fallback.
- A LinkedIn Projects entry (text drafted by Claude, approved by Omar before it is saved).

## Non-goals
- Filling the other two Projects placeholders (ScubaGo etc. come later).
- Updating the Experience window (its Majid Al Futtaim line is outdated; separate task).
- Any change to the original gift project folder (its path is given to the builder in chat as `$TT_SRC`, never written into this repo).

## Anti-goals
- The recipient's name, any birthday branding, or any personal photos anywhere on the public site, in this repo, or on LinkedIn. This repo is public, so docs and scripts must not contain the name or the gift folder's path either.
- Showing the Nov 16 concept model (`web/turntable.gltf.json`): it has a Pi Zero, volume knob and HDMI screen that the real build does not.
- Slowing the OzalpOS boot: three.js must not load until the Turntable window opens.

## Approaches
1. **Real CAD model in an OzalpOS window (picked).** Reuse `guide/model.json` (Nov 30, generated from the print files) and the guide page's viewer code, adapted into a window. Accurate to the build, light (580 KB), already supports explode and arm/platter animation.
2. Concept glTF (`web/turntable.gltf.json`). Prettier materials, but shows a different design. Rejected.
3. Static renders only. Simplest, but loses the interactive piece that makes the project stand out on an OS-themed site. Renders are still made, for LinkedIn and fallback.

## Design
- **Finder → Projects:** `project_1.txt` becomes a "Turntable" item; clicking it calls `WindowManager.open('turntable')`. `project_2/3.txt` stay as Coming Soon.
- **`APPS.turntable`** in `windows.js`: flush body, about 760×560. Layout: viewer on top (canvas + controls: "Lift the arm" toggle, Explode slider, Reset view), write-up below, scrollable.
- **`turntable.js`** (new): `TurntableViewer.mount(win)`. Lazy-loads three.js r128 from cdnjs on first open, fetches `projects/turntable/model.json`, builds the scene (same decode, materials, lights, orbit, explode and play logic as the guide). Stops its animation loop and disposes the renderer when the window is removed from the DOM (windows.js has no close hook, so it checks `win.isConnected`). Shows the hero render if WebGL or the model fails to load.
- **Assets** in `OmarPortfolio/projects/turntable/`: `model.json`, neutral `cover.jpg` (idle screen), `playing.jpg` (now-playing screen), `label.jpg` (record label), `hero.jpg` and `exploded.jpg` renders.
- **Neutral textures:** record label reads "SIDE A · 33⅓ RPM"; idle screen reads "Lift the arm to play" with abstract cover art; playing screen shows a generic "Now playing · Track 01" band. Made with PIL using the fonts in `screen/fonts`.
- **Neutral renders:** copy the turntable project to the scratchpad, swap in the neutral label and slides, and run the existing `cad/preview_blender.py` shots (`gal_front`, `guide_exploded` or similar). The original project is untouched.
- **Write-up** (neutral): a Bluetooth speaker disguised as a record player; lift the tonearm and the platter spins and the music starts. Built: parametric CAD in Python → STL → 3D-printed parts; Raspberry Pi Pico (MicroPython) reading the tonearm switch and driving the motor; ESP32-S3 7" screen in the sleeve showing now-playing and sending play/pause to the phone over Bluetooth; Bluetooth receiver, amplifier and speaker for audio. "Built as a birthday gift, Nov–Dec 2026."
- **Theme:** transparent canvas and existing CSS variables, so it works in both light and dark OzalpOS themes.

## LinkedIn
Projects entry: title, Nov–Dec 2026, 3–4 line description, skills (CAD, 3D printing, MicroPython, embedded systems, Python), media: hero + exploded renders and a link to omarozalp.com. Claude drafts it; Omar approves the text; Claude adds it via Chrome.

## Left to the builder
Exact window size, control styling within the existing OzalpOS look, camera framing, render resolution.

## Publishing
The site deploys from GitHub (`OmarOzalp/OmarPortfolio`). Commit and push only when Omar says so.
