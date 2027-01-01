# Graphics log (daily graphics engineer, newest first)

## 2027-01-02 The engine cylinder cut open: `piston` element
- Safety check: all six videos and the adverts of 1 Jan rendered, passed QC and posted; no failed run. Published files cannot be downloaded from the daily run any more
  (artifact store not allowed), so their specs were rendered again as stills.
- Research: uniflow scavenging - air in through piston-controlled ports low in the liner, upwards, exhaust out through valves in the head,
  en.wikipedia.org/wiki/Scavenging_(engine); valve angles are typical textbook values, drawn for understanding, not for one maker's engine
- Weakness (specs of 1 Jan): the two-stroke/four-stroke lesson and the blow-through lesson talk about pistons, ports, valves and water in the cylinder, the picture was the same
  closed engine with up to six labels; "four strokes, two turns" was only a number.
- Change: element `piston`: four-stroke trunk engine or crosshead two-stroke, everything placed by the crank angle. Strokes run on the spoken words, with stroke list and turn
  counter; water on the piston sprays out of the open indicator cock, or stops the piston and bends the rod.
- Files: src/video/scenes/cylinder.tsx (new), illustration.tsx, framing.ts, src/shared/types.ts, src/pipeline/spec.ts, prompts/script.md, docs/VISUAL-QUALITY.md,
  tests/picture.test.ts
- Test: typecheck, tests, validate; both lessons of 1 Jan as before/after stills; 21 stills of 3 old specs as before; 20 s of video 100 s -> 97 s.
- Result: kept. Watch: does the desk use it, with `strokes` on the right words? Revert commit: none.
- Next idea: a real `switchboard` (the fire-extinguisher video shows three gauges for it); a `bridge` with span and clearance; the ship cut open lengthwise; `doc` with fields.

## 2027-01-01 Real fog, words on badges readable, no plate over the edge
- Safety check: all videos of 31 Dec rendered, passed QC and posted; `section`, `coast` and `cylinder` are used. The red advert runs of 31 Dec (05-16 UTC) came from an
  unknown music mood, not from graphics, and are fixed since e55e093.
- Research: in mist the contrast between planes falls off over a short distance, far edges go soft and take the colour of the air, drawpaintacademy.com/atmospheric-perspective/
- Weakness (seen in all six published 31 Dec videos): words of a `badge` ran out of a small disc (MAYDAY was read as "AYDA", RULE 17(d) dark on dark); plates were cut at
  the edge ("MERGENCY COMPRESSOR"); the Rule 35 video said "Thick fog" under a sunny sky.
- Change: 1) badge with more than two signs = pill of its own length; labels, badges, eq and dim plates move in until they are whole, long texts at an upright `dim` take
  two lines; the camera knows their real size. 2) `weather: "fog"` for sea, night, deck, set by itself when title or hook is about fog.
- Files: src/video/scenes/weather.tsx (new), illustration.tsx, framing.ts, realism.tsx, HeyMarinerVideo.tsx, src/shared/types.ts, src/pipeline/spec.ts, prompts/script.md,
  docs/VISUAL-QUALITY.md, tests/picture.test.ts
- Test: typecheck, tests, validate; before/after stills of 12 scenes from 6 specs, fog on sea, night and deck; 12 s of fog video 65 s -> 71 s, other scenes unchanged.
- Result: kept. Watch: do badges now cover something next to them? Revert commit: none.
- Next idea: a real `bridge` element (span, piers, clearance), in the air-draught video the bridge was two pale zones; the ship cut open lengthwise.

## 2026-12-31 The chart has land and water; real watertight door and gas cylinders
- Safety check: all videos and adverts of 30 Dec rendered, passed QC and posted; the one cancelled run was replaced by the next. `section` is used (DRI video).
- Research: chart colours and symbols (buff land, green drying foreshore, blue shallows, white deep water, soundings, magenta rose), NOAA Chart No. 1,
  nauticalcharts.noaa.gov/publications/docs/us-chart-1/ChartNo1.pdf
- Weakness (seen in the published 30 Dec videos): the chart ground always had the same coast on the left, so in the blind-bend and the stand-on video ships
  sailed over land and green boxes stood for the shore; the watertight door was a grey column, compartments and CO2 bottles were liquid tanks.
- Change: 1) new chart ground with ten waters (`coast`: west east north south open channel river bend harbour bar), depth areas, soundings that follow the depth,
  hills, border and rose; `validate` refuses ships, tracks and buoys on land; old specs without `coast` get open sea when something would lie on land. A named coast
  stays fully in view. 2) elements `wtdoor` (shuts on its word, water comes through) and `cylinder` (bank with hoses, leaking valve).
- Files: src/video/scenes/coast.ts, chart.tsx, equipment.tsx (new), illustration.tsx, framing.ts, src/shared/types.ts, src/pipeline/spec.ts, prompts/script.md,
  docs/VISUAL-QUALITY.md, tests/picture.test.ts
- Test: typecheck, tests, validate; stills of all ten coasts, 6 old chart specs, the queued Rule 34(d) video before/after, door and CO2 scenes; 22 s of video 110 s -> 115 s.
- Result: kept. Watch: does the desk set `coast` and use the two new elements? Revert commit: none.
- Next idea: the ship cut open lengthwise (compartments that flood one by one, trim) instead of a row of tanks; `doc` with readable fields; the empty dark band below the captions.

## 2026-12-30 The ship cut open: `section` element
- Safety check: all videos and adverts since the scene push rendered, passed QC and posted; the one cancelled run was replaced by the next.
- Research: hold and tank geometry per ship type (topside tank 30 deg, hopper 45 deg, hatch 80 % of the breadth on container ships),
  marineinsight.com/naval-architecture/cargo-hold-design-types-of-ships
- Weakness (seen in the published 29 Dec videos): list, stability and cargo topics showed the hull as a flat dashed blue polygon with a pipe as crane; the
  worked example was a board of formulas on an empty panel; counters stood at "1 h" and "2 h" while the voice said six and ten.
- Change: element `section`: real midship section of a bulk carrier, tanker, container or general cargo ship with double bottom, tanks, cargo, crane;
  she heels on a spoken word (rings, badges and leader points go with her) while sea, liquid cargo and hanging load stay level and plumb. Numbers up to 12 appear finished, larger ones count faster.
- Files: src/video/scenes/section.tsx (new), illustration.tsx, framing.ts, src/shared/types.ts, src/pipeline/spec.ts, prompts/script.md, docs/VISUAL-QUALITY.md,
  tests/picture.test.ts
- Test: typecheck, tests, validate; before/after stills of 3 specs plus a sheet of all ship types; an 8 s scene 43 s -> 49 s with a section, old specs
  unchanged (43 s -> 44 s).
- Result: kept. Watch: does the script desk use `section`? Revert commit: none.
- Next idea: papers (`doc`) are blank lines - real forms with readable fields; the cover (Thumbnail) still uses the flat backdrop.

## 2026-12-29 Scenes push on without an empty frame, machines stand on frames
- Safety check: all videos and adverts since the hook/takeaway pictures rendered, passed QC and posted.
- Research: connect scenes by one clear move and inspect the frames around every join for blanks, open-design.ai/blog/motion-graphics-transitions/
- Weakness (seen in the published 28 Dec videos): at every scene change the picture faded to the empty dark background for about a third of a
  second while the voice went on; engines and pumps hung in mid-air; one panel showed only a dashed line for seconds; in the free-surface video the
  tanks were cut off at the right edge.
- Change: scenes overlap 0.5 s and push each other out (takeaway rises, end card dissolves, 3D scenes keep the dip); a scene arrives with its heading and
  first objects in place; bed frames / platforms under machines; a line or label no longer counts as "picture is there"; tanks placed by their centre
  when the spec clearly meant that. No spec change.
- Files: src/video/scenes/handover.tsx (new), src/video/HeyMarinerVideo.tsx, components/SceneShell.tsx, scenes/illustration.tsx, tests/picture.test.ts,
  docs/VISUAL-QUALITY.md, prompts/script.md
- Test: typecheck, tests, validate; before/after stills around the cuts of 6 specs (engine, cargo, stability, old non-diagram, 3D, advert); 20 s of
  video rendered in 97 s (before 110 s).
- Result: kept. Revert commit: none.
- Next idea: the cover (Thumbnail.tsx) still uses the flat backdrop; text elements without a plate are hard to read on bright sky.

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
