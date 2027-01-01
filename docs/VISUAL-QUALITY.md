# Visual quality (owner, 27 Dec 2026: smoother, more realistic graphics)

The diagram renderer draws light, metal, water, glass, bloom and spring motion by itself (`src/video/scenes/realism.tsx`,
`src/video/scenes/illustration.tsx`). The spec format did not change. To get the most out of it:

- **Ships (side view) face right: bow at +x, accommodation block and funnel AFT at -x**, keel at y = 0. Point bridge / engine-room
  labels to the left part of the ship and bow labels to the right part. Side view height is about 0.16 x len (hull) + 0.25 x len (house).
- On `sea`, `night` and `deck` the water closes over the lower quarter of the hull. Horizon is at y = 520: put ships at y = 550-600.
- The sun (day) and moon (night) sit near (850,110) / (800,110): keep counters and labels off them.
- Prefer a real scene (`sea`, `night`, `deck`, `engine`, `chart`) over `blueprint`. Blueprint is for formulas and cross-sections.
- Show the thing, not its name: at least two drawn objects per diagram and at most four labels. Labels never cover the object they name.
  Their plate is about 19 px per letter wide (badges too, 1 Jan 2027: words now sit in a pill, not over a small disc): keep text up to 14 letters, and
  leave that room to ticks, crosses and other plates. Plates that would leave the picture move in by themselves.
- **The weather is the one the voice names (1 Jan 2027).** The Rule 35 video said "Thick fog" under a sunny sky. Set `"weather": "fog"` on `sea`, `night`, `deck`
  scenes in restricted visibility; ships pale into the fog, labels stay sharp. In fog use strong colours for marks, no yellow `value` or `text`.
- Fill the canvas: main object 45-90 % of the width. No tiny objects in an empty frame.
- Give things a job: `flow` on pipes, `level` on tanks, `value` on gauges, `move` or `path` with `mover: "ship"`, so something meaningful moves
  every 1-2 seconds.
- Keep everything inside x 40-960, y 40-760: the camera pushes in by about 3 %.
- **The voice leads the camera (27 Dec 2026).** The renderer frames only what has appeared so far (up to 1.4x closer) and pulls back
  as each new `on` word is spoken. So: give the main object **no `on`** (it stands there from the first frame, never an empty backdrop),
  then let details arrive word by word, near the main object first and far away last. Group related things close together; a lone label in
  a far corner forces the camera wide and makes everything small.
- **Hook and takeaway show the topic (28 Dec 2026).** They no longer use stock backdrops. Give the hook its own `diagram` (1-6 elements,
  no labels, no `eq`): the exact thing the hook sentence is about, big, main object without `on` (CO2 hook: one cylinder and its scale; steering
  failure: the rudder gauge). It is drawn full width between y 565 and 1430, keep objects between y 180 and 620 of the canvas. Without it the
  renderer shows the objects of the first diagram. The takeaway recaps the finished `example` diagram by itself (or the last explanation if the
  example ends on a red `cross`): so the example's last state must be complete and clean. Still set `motif` on both (variety check).
- A panel is never empty: if every object waits for a word, the renderer shows the first one at once. Better: plan it so yourself.
- **Scenes push each other on (29 Dec 2026).** The next picture pushes the last one out, there is no empty frame between scenes any more. Everything
  without `on` arrives together with its scene: give each scene a complete first picture, and end each scene on a clean last picture (it is
  seen until it has left the frame). Neighbouring scenes should not show the same picture twice.
- **Machines stand on the floor.** In `engine` scenes the floor is y 700-740. The renderer puts engines, pumps and extinguishers that are drawn higher on a
  frame or platform; keep labels out of the strip below them. A `tank` is placed by its top-left corner: x + w at most 960.
- **Cut the ship open (30 Dec 2026).** List, free surface, ballast, stowage, liquefaction, heavy lift: use the `section` element (fields in
  `prompts/script.md`), w 380-460 alone or two of w 360-380 at x 270 / 730 to compare right and wrong. Water and liquid stay level and a hanging load
  stays plumb while she heels on her `heelOn` word. Give rings, badges, ticks and leader points where they
  belong on the upright ship, they go over with her; arrows and `dim` lines do not. A calculation always has its object in the picture, never a board of `eq` lines alone.
- Numbers from 0 up to 12 now appear finished on their word (no more "2 h" while the voice says ten); larger ones count up quickly.
- **The chart has real land and water (31 Dec 2026).** On 30 Dec two ships sailed over land and green boxes stood for the shore. Give every `chart`
  diagram its `coast` (list in `prompts/script.md`): river bend = `bend`, narrow channel = `channel`, port entry = `harbour`, bar = `bar`, open sea or TSS =
  `open`. Never draw land with `zone`; labels like HIGH GROUND go on the land. `validate` refuses a ship, track or buoy on land. Same coast in every
  scene of one situation, and give one ship a `move` or a `path` with `mover`, so the chart is not a still.
- **Inside an engine = `piston` (2 Jan 2027).** The two-stroke/four-stroke video explained pistons, ports and valves over the same closed engine with six labels. A topic that
  happens inside a cylinder shows the cylinder cut open (fields in `prompts/script.md`), its `strokes` on the spoken words; two of them side by side (h 480-600) compare engines.
- **Never fake equipment with a `tank` (31 Dec 2026).** Gas bottles = `cylinder`, watertight door = `wtdoor` (shuts on its word, water comes through with `flow`).
