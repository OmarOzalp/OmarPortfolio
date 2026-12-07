# Turntable on the desk — design (short)

Supersedes the earlier turntable design on the old `feat/turntable-project` branch, which targeted the old macOS-style site. The live site
(this branch's base, `origin/main`) is the 3D desk with OzalpOS 98 on the CRT, OZ BOY for phones, and a plain page.

## Intent
Showcase the 3D-printed Bluetooth turntable as one of Omar's projects, with an interactive 3D model, in the
same playful voice as the rest of the desk. Neutral: a hardware project, no personal gift details.

## Decided with Omar
- The 3D turntable lives in the desk scene (his pick over a PC-only viewer window).
- It is also listed in the PC's Projects app.
- Keep it neutral (carried over from the first design).

## My calls (Omar can correct)
- **Where:** the desk surface is full (every free spot is under 0.26 m deep; the turntable is 0.24 x 0.26 m),
  so it sits on a small floating wooden shelf on the back wall, right of the tower, above the headgear. That
  wall area is empty in the landing view. Nothing already on the desk moves.
- **Interaction:** click it like any other prop: the camera flies over and a card opens. Card buttons:
  "Play it" (the arm swings onto the record, the platter spins up, the little screen switches to Now Playing;
  the button becomes "Stop the record") and "Open it on the PC" (Projects app). It keeps spinning after the
  card closes until stopped. It is hung like the wall props (no lift-and-sway, which would clip the wall).
- **Model loading:** the same `projects/turntable/model.json` and neutral textures as before, fetched in
  parallel with the fonts. If it fails to load, the desk loads exactly as it does today, without the shelf.
- **One list feeds everything:** a `turntable` entry in `VFS.PROJECTS` (os/fs.js) puts it in the Projects app,
  Explorer (`~/projects/turntable`), the plain page, OZ BOY's CODE cart and the paper resume on the desk.
  It has no GitHub link, so every place that shows "View on GitHub" hides it when a project has no `url`.
- **Projects app card:** shows the hero render, plus a "See it on the desk" button when the OS runs inside the
  desk; it asks the desk (postMessage `{type:'prop', id}`) to fly to the turntable.
- **Floppies:** a fourth disk, TURNTABLE, under the red "???" (still the next project); the floppies card
  text mentions it.

## Non-goals
Exploded view on the desk; a separate 3D viewer window in the OS; GitHub repo for the turntable.

## Anti-goals
Any personal or gift details in the public repo; slowing the desk's first load noticeably; breaking the desk
if the model is missing.

## Approaches considered
1. Turntable in the desk scene + Projects entry (chosen by Omar).
2. PC only: a 3D viewer window inside OzalpOS 98 (cheaper, but hidden behind booting the PC).
