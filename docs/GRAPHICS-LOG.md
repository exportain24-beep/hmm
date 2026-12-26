# Graphics log (daily graphics engineer, newest first)

## 2026-12-27 Voice-led camera framing
- Research: signaling principle in multimedia learning (guide the eye to what is being said), animations.physics.unsw.edu.au/educational-animations/signaling.html
- Weakness: diagrams filled only 40-60 % of the panel, labels were tiny on a phone, and the picture did not react to the voice beyond pop-ins.
- Change: the camera frames everything shown so far (max 1.4x) and glides back on each spoken `on` word; nothing on screen is cut. Long
  texts on `doc` and `detector` now fit their object. No spec change; hull, quay, night vessels, ladders and other large items keep the full view.
- Files: src/video/scenes/framing.ts (new), src/video/scenes/illustration.tsx, tests/framing.test.ts, docs/VISUAL-QUALITY.md
- Test: typecheck, tests, validate; before/after stills of 6 specs (engine, fire, cargo, chart, bulk, an old non-diagram spec = unchanged).
- Result: kept. Revert commit: none.
- Seen, not done yet: hook and takeaway scenes still use the older flat motif art; dark text on red labels has weak contrast.
