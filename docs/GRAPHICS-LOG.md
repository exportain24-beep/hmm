# Graphics log (daily graphics engineer, newest first)

## 2026-12-28 Hook and takeaway show the video's own drawing
- Safety check: all videos since the voice-led camera rendered and posted fine.
- Research: single light source and depth in vector art (kenney.nl/knowledge-base/learning/improving-2d-vector-art); signaling principle. Decision:
  do not repaint the flat backdrops, use the realistic drawings the video already has.
- Weakness (seen in 4 published videos): hooks and takeaways stood on dark, flat clip-art that did not fit the topic (a lifeboat in the battery
  video, papers for the CO2 cylinder); the text lay over it; diagram panels were empty for 2-4 s when every object waited for a word; dark
  text on red labels.
- Change: the hook shows its own `diagram`, else the objects of the first diagram, full width, and frame 0 is no longer dark; the takeaway
  recaps the finished worked example below the card; the first object stands there from the start; white text on red/blue plates.
- Files: src/video/scenes/illustration.tsx, basic.tsx, src/pipeline/spec.ts, src/shared/types.ts, motifs.ts, tests/picture.test.ts, docs/VISUAL-QUALITY.md,
  prompts/script.md
- Test: typecheck, tests, validate; before/after stills of 9 specs, an old non-diagram spec and an advert (both unchanged); render time of 37 s
  of video 57 s -> 54 s.
- Result: kept. Revert commit: none.
- Next idea: the cover (Thumbnail.tsx) still uses the flat backdrop; the dark band below the captions (y 1500-1920) is empty in every scene.

## 2026-12-27 Voice-led camera framing
- Research: signaling principle in multimedia learning (guide the eye to what is being said), animations.physics.unsw.edu.au/educational-animations/signaling.html
- Weakness: diagrams filled only 40-60 % of the panel, labels were tiny on a phone, and the picture did not react to the voice beyond pop-ins.
- Change: the camera frames everything shown so far (max 1.4x) and glides back on each spoken `on` word; nothing on screen is cut. Long
  texts on `doc` and `detector` now fit their object. No spec change; hull, quay, night vessels, ladders and other large items keep the full view.
- Files: src/video/scenes/framing.ts (new), src/video/scenes/illustration.tsx, tests/framing.test.ts, docs/VISUAL-QUALITY.md
- Test: typecheck, tests, validate; before/after stills of 6 specs (engine, fire, cargo, chart, bulk, an old non-diagram spec = unchanged).
- Result: kept. Revert commit: none.
