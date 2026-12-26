import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {elementBox, viewAt, viewKeys} from '../src/video/scenes/framing.ts';
import type {DiagramEl} from '../src/shared/types.ts';

test('voice-led framing never cuts an element that is on screen and stays inside the canvas', () => {
  const dir = 'content/queue/done';
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const spec = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
    for (const s of spec.scenes) {
      const els: DiagramEl[] = s.diagram?.elements ?? [];
      if (!els.length) continue;
      const times = els.map((e, i) => (e.on ? 1 + i * 0.7 : 0.15));
      const keys = viewKeys(els, times);
      for (let t = 0; t < 12; t += 0.25) {
        const v = viewAt(keys, t);
        const [x0, x1, y0, y1] = [v.cx - 500 / v.zoom, v.cx + 500 / v.zoom, v.cy - 400 / v.zoom, v.cy + 400 / v.zoom];
        assert.ok(v.zoom >= 1 - 1e-9 && v.zoom <= 1.4 + 1e-9 && x0 > -1e-6 && x1 < 1000 + 1e-6 && y0 > -1e-6 && y1 < 800 + 1e-6);
        els.forEach((e, i) => {
          if (t < times[i] + 0.75) return;
          const b = elementBox(e);
          const clip = (q: number, max: number) => Math.min(max, Math.max(0, q));
          assert.ok(clip(b[0], 1000) >= x0 - 1 && clip(b[2], 1000) <= x1 + 1 && clip(b[1], 800) >= y0 - 1 && clip(b[3], 800) <= y1 + 1, `${f} ${s.id} ${e.type} cut at ${t}`);
        });
      }
    }
  }
});
