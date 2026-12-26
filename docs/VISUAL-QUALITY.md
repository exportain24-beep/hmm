# Visual quality (owner, 27 Dec 2026: smoother, more realistic graphics)

The diagram renderer draws light, metal, water, glass, bloom and spring motion by itself (`src/video/scenes/realism.tsx`,
`src/video/scenes/illustration.tsx`). The spec format did not change. To get the most out of it:

- **Ships (side view) face right: bow at +x, accommodation block and funnel AFT at -x**, keel at y = 0. Point bridge / engine-room
  labels to the left part of the ship and bow labels to the right part. Side view height is about 0.16 x len (hull) + 0.25 x len (house).
- On `sea`, `night` and `deck` the water closes over the lower quarter of the hull. Horizon is at y = 520: put ships at y = 550-600.
- The sun (day) and moon (night) sit near (850,110) / (800,110): keep counters and labels off them.
- Prefer a real scene (`sea`, `night`, `deck`, `engine`, `chart`) over `blueprint`. Blueprint is for formulas and cross-sections.
- Show the thing, not its name: at least two drawn objects per diagram and at most four labels. Labels never cover the object they name.
- Fill the canvas: main object 45-90 % of the width. No tiny objects in an empty frame.
- Give things a job: `flow` on pipes, `level` on tanks, `value` on gauges, `move` or `path` with `mover: "ship"`, so something meaningful moves
  every 1-2 seconds.
- Keep everything inside x 40-960, y 40-760: the camera pushes in by about 3 %.
