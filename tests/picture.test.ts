import assert from 'node:assert/strict';
import {test} from 'node:test';
import type {ContentSpec, DiagramEl, SceneTiming} from '../src/shared/types';
import {diagramTimes, ownPicture} from '../src/video/scenes/illustration';

const words = 'you are the officer the detector shows smoke and the tank vents'.split(' ').map((text, i) => ({text, start: i * 0.5, end: i * 0.5 + 0.4}));
const timing = {id: 's', start: 0, end: 7, cueTimes: [], words} as SceneTiming;

test('the panel is never empty at the start, later things keep their word', () => {
  const els = [{type: 'detector', x: 1, y: 1, on: 'detector'}, {type: 'tank', x: 1, y: 1, on: 'tank'}] as DiagramEl[];
  const [a, b] = diagramTimes(els, timing);
  assert.ok(a < 0.5);
  assert.ok(b > 4);
});
test('a picture that already stands there keeps its timing', () => {
  const els = [{type: 'ship', x: 1, y: 1}, {type: 'tank', x: 1, y: 1, on: 'tank'}] as DiagramEl[];
  assert.ok(diagramTimes(els, timing)[1] > 4);
});
test('hook and takeaway show the video\'s own drawings', () => {
  const d = (id: string, beat: string, elements: unknown[]) => ({id, kind: 'diagram', beat, narration: '', diagram: {bg: 'sea', elements}});
  const spec = {scenes: [{id: 'h', kind: 'hook', narration: ''}, d('a', 'context', [{type: 'ship', x: 1, y: 1, on: 'x'}, {type: 'label', x: 1, y: 1, text: 'A'}]), d('b', 'explain', [{type: 'pump', x: 1, y: 1}]), d('c', 'example', [{type: 'cross', x: 1, y: 1}]), {id: 't', kind: 'takeaway', narration: ''}]} as unknown as ContentSpec;
  assert.deepEqual(ownPicture(spec, spec.scenes[0])?.elements.map((e) => e.type), ['ship']);
  assert.deepEqual(ownPicture(spec, spec.scenes[4])?.elements.map((e) => e.type), ['pump']);
  assert.equal(ownPicture({...spec, promo: {}} as unknown as ContentSpec, spec.scenes[0]), null);
});
