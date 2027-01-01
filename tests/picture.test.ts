import assert from 'node:assert/strict';
import {test} from 'node:test';
import type {ContentSpec, DiagramEl, SceneTiming} from '../src/shared/types';
import {handover} from '../src/video/scenes/handover';
import {aground, COASTS, coastFor, offShore} from '../src/video/scenes/coast';
import {badgeWidth, dimPlate, elementBox, keepIn} from '../src/video/scenes/framing';
import {isFoggy, withWeather} from '../src/video/scenes/weather';
import {carry, DIAGRAM_TYPES, diagramTimes, isObject, ownPicture, placeTanks, standsFor} from '../src/video/scenes/illustration';
import {crownAt, cylinderAt, readout} from '../src/video/scenes/cylinder';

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
test('machines above the floor stand on a frame, pumps side by side share one', () => {
  const els = [{type: 'engine', x: 300, y: 600, s: 0.6}, {type: 'pump', x: 700, y: 480}, {type: 'pump', x: 860, y: 480}, {type: 'pump', x: 500, y: 690}, {type: 'gauge', x: 100, y: 200}] as DiagramEl[];
  const stands = standsFor(els, els.map(() => 0));
  assert.equal(stands.length, 2); // the pump at y 690 already stands on the floor plates
  assert.ok(stands[1].x0 < 700 && stands[1].x1 > 860);
});
test('a scene hands over to the next without an empty frame, 3D scenes keep the short dip', () => {
  assert.equal(handover('hook', 'diagram'), 'push');
  assert.equal(handover('diagram', 'endcard'), 'dissolve');
  assert.equal(handover('diagram', 'colreg3d'), 'dip');
  assert.equal(handover(undefined, 'hook'), 'dip');
});
test('a tank that would leave the picture is placed by its centre, a normal one is not touched', () => {
  const ok = [{type: 'tank', x: 500, y: 200, w: 400}] as DiagramEl[];
  assert.equal(placeTanks(ok), ok);
  assert.deepEqual(placeTanks([{type: 'tank', x: 280, y: 330, w: 380, h: 180}, {type: 'tank', x: 720, y: 330, w: 380, h: 180}] as DiagramEl[]).map((e) => e.x), [90, 530]);
});

test('a ship section takes its room in the frame, more with a crane, and passes the validator types', () => {
  const at = {type: 'section', x: 400, y: 690, w: 420} as DiagramEl;
  const [x0, y0, x1, y1] = elementBox(at);
  assert.ok(x0 < 400 - 210 && x1 > 400 + 210 && y0 < 690 - 260 && y1 >= 690);
  assert.ok(elementBox({...at, crane: true})[2] > 400 + 0.82 * 420); // the crane head is inside
  assert.ok(DIAGRAM_TYPES.includes('section') && isObject(at));
});
test('marks on a section go over with her, things on the quay stay', () => {
  const sec = {type: 'section', x: 400, y: 690, w: 420, crane: true} as DiagramEl;
  const [x, y] = carry(sec, 10, 744, 234); // crane head, list to starboard: outboard and down
  assert.ok(x > 744 && y > 234 && Math.abs(Math.hypot(x - 400, y - 534) - Math.hypot(344, 300)) < 1);
  assert.deepEqual(carry(sec, 10, 900, 600), [900, 600]);
  assert.deepEqual(carry(sec, 0, 744, 234), [744, 234]);
});
test('a ship on the chart is afloat: the coast is chosen for her, and one on land is found', () => {
  const ship = (x: number, y: number, r = 0) => ({type: 'ship', view: 'top', x, y, r, len: 260}) as DiagramEl;
  assert.equal(coastFor(undefined, [ship(700, 400)]), 'west'); // old specs keep their coast
  const old = [ship(250, 560, -90), ship(720, 200, 180)]; // the bend video of 30 Dec: she lay on the land
  assert.ok(aground('west', old) >= 0);
  assert.ok(aground(coastFor(undefined, old), old) < 0);
  assert.equal(aground('bend', old), -1);
  assert.equal(aground('bend', [ship(700, 560)]), 0);
  assert.equal(offShore('open', 1, 1), 9999);
  assert.ok(COASTS.every((c) => coastFor(c, old) === c));
});
test('door and cylinders are drawn objects with their own room', () => {
  for (const e of [{type: 'wtdoor', x: 480, y: 738, w: 250}, {type: 'cylinder', x: 400, y: 738, cells: 6, h: 360, pipe: true}] as DiagramEl[]) {
    const [x0, y0, x1, y1] = elementBox(e);
    assert.ok(DIAGRAM_TYPES.includes(e.type) && isObject(e) && x0 > 0 && x1 < 1000 && y0 > 0 && y1 < 800, e.type);
  }
});

test('words on a badge get a plate of their own length, plates stay inside the picture', () => {
  assert.equal(badgeWidth('3'), 0);
  assert.ok(badgeWidth('RULE 17(d)') > 180);
  const at = (e: Partial<DiagramEl>) => keepIn([{x: 0, y: 0, ...e} as DiagramEl])[0];
  assert.ok(at({type: 'label', x: 90, y: 400, text: 'EMERGENCY COMPRESSOR'}).x > 200);
  assert.ok(at({type: 'badge', x: 960, y: 100, text: 'RULE 17(d)'}).x < 890);
  const free = {type: 'label', x: 500, y: 400, text: 'BRIDGE'} as DiagramEl;
  assert.equal(keepIn([free])[0], free);
  const d = {type: 'dim', x: 60, y: 300, to: [60, 700], text: 'HEIGHT ABOVE KEEL'} as DiagramEl;
  const p = dimPlate(d);
  assert.equal(p.lines.length, 2);
  assert.ok(d.x + p.x - p.w / 2 >= 15);
});
test('a video about fog plays in fog, other videos and explicit weather are left alone', () => {
  const spec = (title: string, weather?: string) => ({title, scenes: [{id: 'h', kind: 'hook', narration: 'x', diagram: {bg: 'sea', weather, elements: []}}, {id: 'c', kind: 'diagram', narration: 'x', diagram: {bg: 'chart', elements: []}}]}) as unknown as ContentSpec;
  const foggy = withWeather(spec('Fog signals, Rule 35'));
  assert.ok(isFoggy(foggy.scenes[0].diagram!) && !isFoggy(foggy.scenes[1].diagram!));
  assert.ok(!isFoggy(withWeather(spec('Fog signals', 'clear')).scenes[0].diagram!));
  const other = spec('Stand-on vessel');
  assert.equal(withWeather(other), other);
});

test('the cut-open cylinder runs on the spoken words', () => {
  const at: Record<string, number> = {intake: 2, compression: 3, power: 4, exhaust: 5};
  const word = (w?: string) => (w ? at[w] ?? null : null);
  const four = {type: 'piston', variant: '4stroke', x: 360, y: 738, h: 640, strokes: ['intake', 'compression', 'power', 'exhaust']} as DiagramEl;
  const deg = (t: number) => cylinderAt(four, 0, t, word).deg;
  assert.ok(deg(0) < -100 && Math.abs(deg(1.95)) < 2);
  assert.equal(Math.round(deg(3)), 180);
  assert.equal(Math.round(deg(5)), 540);
  assert.equal(readout(four, 359).row, 1);
  assert.equal(readout(four, 720).turns, 2);
  assert.ok(crownAt(four, 0) > crownAt(four, 90) && crownAt(four, 90) > crownAt(four, 180));
  const two = {...four, variant: '2stroke', strokes: undefined} as DiagramEl;
  for (const e of [four, two]) for (let d = 0; d < 360; d += 5) assert.ok(crownAt(e, d) < (e === four ? 412 : 455), `${e.variant} ${d}`); // never through the head
  // shut cock: the piston stops against the water; open cock: the water is gone at the top
  const lock = {...four, strokes: undefined, level: 0.9, cock: false, bendOn: 'power'} as DiagramEl;
  assert.ok(cylinderAt(lock, 0, 9, word).deg < 345 && cylinderAt(lock, 0, 9, word).bend === 1 && cylinderAt(lock, 0, 3.9, word).bend === 0);
  assert.equal(cylinderAt({...lock, cock: true, bendOn: undefined, strokes: ['intake']} as DiagramEl, 0, 9, word).water, 0);
  const [x0, y0, x1, y1] = elementBox(four);
  assert.ok(DIAGRAM_TYPES.includes('piston') && x0 > 0 && x1 < 1000 && y0 > 0 && y1 < 800);
});
