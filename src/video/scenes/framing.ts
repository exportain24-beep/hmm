// Voice-led framing for the diagrams: the camera frames only what the voice has shown so far and pulls back in one
// smooth move as each new thing is named. Nothing already on screen is ever cut off, and a small group fills the frame.
import type {DiagramEl} from '../../shared/types';
import {smoother} from './realism';

type Box = [x0: number, y0: number, x1: number, y1: number];
export type View = {cx: number; cy: number; zoom: number};
const VW = 1000;
const VH = 800;
const MAX_ZOOM = 1.4;
const PAD = 48;
const LEAD = 0.4; // the camera starts moving this long before the word...
const MOVE = 1.1; // ...and glides this long
const FULL: Box = [0, 0, VW, VH];

const w0 = (e: DiagramEl) => e.w ?? 420;

/** Width of a badge's plate; 0 = one or two signs, drawn in a disc. */
export const badgeWidth = (text: string): number => (text.length > 2 ? text.length * 18.5 + 48 : 0);

const EDGE = 16; // plates keep this distance to the edge of the canvas
const inside = (v: number, half: number, size: number) => (half * 2 + EDGE * 2 >= size ? size / 2 : Math.min(size - EDGE - half, Math.max(EDGE + half, v)));

/** The text plate of a measurement line (relative to the element): beside the line's middle, never outside the canvas; a long text at
 *  an upright line goes on two lines. */
export const dimPlate = (e: DiagramEl): {x: number; y: number; w: number; h: number; lines: string[]} => {
  const [dx, dy] = [(e.to?.[0] ?? e.x + 100) - e.x, (e.to?.[1] ?? e.y) - e.y];
  const len = Math.hypot(dx, dy) || 1;
  const text = e.text ?? '';
  let lines = [text];
  const gap = [...text].flatMap((c, i) => (c === ' ' ? [i] : [])).sort((a, b) => Math.abs(a - text.length / 2) - Math.abs(b - text.length / 2))[0];
  if (text.length > 10 && gap && Math.abs(dy) > Math.abs(dx)) lines = [text.slice(0, gap), text.slice(gap + 1)];
  const w = Math.max(...lines.map((q) => q.length)) * 16.5 + 28;
  const h = 44 + (lines.length - 1) * 29;
  const x = dx / 2 - (dy / len) * 33.6;
  const y = dy / 2 + (dx / len) * 33.6;
  if (e.r || e.flip || (e.s ?? 1) !== 1) return {x, y, w, h, lines};
  return {x: inside(e.x + x, w / 2, VW) - e.x, y: inside(e.y + y, h / 2, VH) - e.y, w, h, lines};
};

/** Text plates that would run over the edge of the picture move in just far enough; everything else stays where the spec put it. */
export const keepIn = (els: DiagramEl[]): DiagramEl[] => els.map((e) => {
  if (!['label', 'badge', 'eq'].includes(e.type) || e.r) return e;
  const b = local(e);
  if (!b) return e;
  const s = e.s ?? 1;
  const x = inside(e.x, b[2] * s, VW);
  const y = inside(e.y, 34 * s, VH);
  const move = e.move ? {...e.move, to: [inside(e.move.to[0], b[2] * s, VW), inside(e.move.to[1], 34 * s, VH)] as [number, number]} : undefined;
  return x === e.x && y === e.y && !move ? e : {...e, x, y, ...(move ? {move} : {})};
});

/** Half sizes drawn around the element's own origin: left, top, right, bottom (before its scale). null = needs the whole canvas. */
const local = (e: DiagramEl): Box | null => {
  const text = (e.text ?? '').length;
  const w = e.w ?? 260;
  switch (e.type) {
    case 'label': { const h = Math.max(70, text * 18.5 + 40) / 2; return [-h, -30, h, 32]; }
    case 'eq': { const h = Math.max(120, text * 19.5 + 52) / 2; return [-h, -36, h, 40]; }
    case 'text': { const s = e.size ?? 56; const h = text * s * 0.35; return [-h, -s, h, s * 0.3]; }
    case 'value': {
      const s = e.size ?? 84;
      const digits = Math.max(String(Math.round(e.from ?? 0)).length, String(Math.round(e.to2 ?? 100)).length) + (e.decimals ? e.decimals + 1 : 0);
      const h = (digits * s * 0.66 + (e.unit ?? '').length * s * 0.36) / 2;
      return [-h, -s, h, s * 0.3];
    }
    case 'cross': case 'tick': return [-40, -40, 40, 44];
    case 'badge': { const h = Math.max(40, badgeWidth(e.text ?? '1') / 2 + 8); return [-h, -40, h, 44]; }
    case 'ring': { const r = (e.r2 ?? 60) + 10; return [-r, -r, r, r]; }
    case 'gauge': { const h = Math.max(82, text * 5.5 + 12); return [-h, -80, h, 112]; }
    case 'doc': return [-84, -104, 92, 114];
    case 'container': return [-84, -44, 84, 44];
    case 'hatch': return [-154, -34, 154, 18];
    case 'compass': return [-102, -102, 106, 110];
    case 'radar': return [-126, -126, 126, 126];
    case 'clock': return [-96, -96, 96, 96];
    case 'ecdis': return [-176, -126, 176, 126];
    case 'detector': return [-54, -84, 54, 84];
    case 'extinguisher': return [-28, -116, 52, 28];
    case 'engine': return [-230, -300, 270, 40];
    case 'pump': return [-130, -130, 130, 110];
    case 'valve': return [-80, -100, 80, 60];
    case 'winch': return [-66, -44, 66, 32];
    case 'bollard': return [-44, -50, 44, 12];
    case 'light': return [-60, -60, 60, 60];
    case 'buoy': return [-44, -150, 44, 20];
    case 'person': return [-44, -100, 44, 46];
    case 'lifebuoy': return [-52, -52, 52, 52];
    case 'liferaft': return [-66, -42, 66, 36];
    case 'fire': { const s = e.size ?? 100; return [-s * 0.8, -s * 1.7, s * 0.8, 10]; }
    case 'tank': return [-10, -30, w + 10, (e.h ?? 320) + 10];
    case 'section': { const b = w0(e); const q = e.h ?? b * 0.62; return [-b * 0.62, -q * (e.crane ? 1.9 : e.variant === 'container' ? 1.75 : 1.2), e.crane ? b * 0.98 : b * 0.62, q * 0.16]; }
    case 'wtdoor': { const b = e.w ?? 200; return [-b * 1.04, -b * 1.98, b * 1.72, b * 0.08]; }
    case 'cylinder': { const q = e.h ?? 300; const b = (Math.max(1, Math.min(8, e.cells ?? 1)) * q * 0.279) / 2 + 20; return [-b, -q * (e.pipe ? 1.42 : 1.12), b, 16]; }
    case 'piston': { const u = (e.h ?? 600) / 600; return [-184 * u, -(e.variant === '2stroke' ? 590 : 540) * u, (e.strokes?.length && !e.level ? (e.variant === '2stroke' ? 470 : 446) : 184) * u, 8]; }
    case 'dayshape': return [-40, -20, 40, (e.shapes?.length ?? 1) * 70 + 20];
    case 'ship': {
      const L = e.len ?? (e.view === 'top' ? 300 : 520);
      return e.view === 'top' ? [-L * 0.52, -L * 0.14, L * 0.52, L * 0.14] : [-L * 0.54, -L * 0.45, L * 0.54, L * 0.06];
    }
    default: return null; // hull, quay, seabed, sector, night vessels, ladders, smoke...: keep the full view
  }
};

export const elementBox = (e: DiagramEl): Box => {
  const pts: [number, number][] = [];
  if (e.points && (e.type === 'path' || e.type === 'zone' || e.type === 'pipe')) {
    // paths and zones carry canvas coordinates, a pipe's points start at its own origin
    const [ox, oy] = e.type === 'pipe' ? [e.x, e.y] : [0, 0];
    pts.push(...e.points.map((p) => [p[0] + ox, p[1] + oy] as [number, number]));
    if (!pts.length || e.r || (e.s ?? 1) !== 1) return FULL;
    const m = e.mover === 'ship' ? 58 : e.type === 'pipe' ? 30 : 14;
    return [Math.min(...pts.map((p) => p[0])) - m, Math.min(...pts.map((p) => p[1])) - m, Math.max(...pts.map((p) => p[0])) + m, Math.max(...pts.map((p) => p[1])) + m];
  }
  if (e.type === 'zone') { const r = (e.r2 ?? 80) + 6; return [e.x - r, e.y - r, e.x + r, e.y + r]; }
  if (e.type === 'arrow' || e.type === 'dim') {
    const [x2, y2] = e.to ?? [e.x + 100, e.y + 100];
    const box: Box = [Math.min(e.x, x2) - 20, Math.min(e.y, y2) - 30, Math.max(e.x, x2) + 20, Math.max(e.y, y2) + 30];
    if (e.type !== 'dim' || !e.text) return box;
    const p = dimPlate(e);
    return [Math.min(box[0], e.x + p.x - p.w / 2 - 6), Math.min(box[1], e.y + p.y - p.h / 2 - 6), Math.max(box[2], e.x + p.x + p.w / 2 + 6), Math.max(box[3], e.y + p.y + p.h / 2 + 6)];
  }
  const b = local(e);
  if (!b) return FULL;
  const s = (e.s ?? 1) * (e.pulse ? 1.05 : 1);
  let [l, t, r, d] = b.map((q) => q * s) as unknown as Box;
  if (e.flip) [l, r] = [-r, -l];
  if (e.r) { const q = Math.max(Math.hypot(l, t), Math.hypot(r, t), Math.hypot(l, d), Math.hypot(r, d)); [l, t, r, d] = [-q, -q, q, q]; }
  const out: Box = [e.x + l, e.y + t, e.x + r, e.y + d];
  const more = [e.move?.to, e.type === 'label' ? e.to : undefined].filter(Boolean) as [number, number][];
  for (const [x, y] of more) {
    const m = e.move?.to[0] === x && e.move.to[1] === y ? ([l, t, r, d] as Box) : ([-10, -10, 10, 10] as Box);
    out[0] = Math.min(out[0], x + m[0]); out[1] = Math.min(out[1], y + m[1]); out[2] = Math.max(out[2], x + m[2]); out[3] = Math.max(out[3], y + m[3]);
  }
  return out;
};

const fit = (b: Box): View => {
  const w = Math.max(b[2] - b[0] + PAD * 2, ((b[3] - b[1] + PAD * 2) * VW) / VH, VW / MAX_ZOOM);
  const zoom = Math.max(1, Math.min(MAX_ZOOM, VW / w));
  const hw = VW / zoom / 2;
  const hh = VH / zoom / 2;
  // the view stays inside the canvas, so the backdrop always fills the panel
  return {zoom, cx: Math.min(VW - hw, Math.max(hw, (b[0] + b[2]) / 2)), cy: Math.min(VH - hh, Math.max(hh, (b[1] + b[3]) / 2))};
};

/** Camera keys: one framing per moment something new appears. */
export const viewKeys = (els: DiagramEl[], times: number[]): {at: number; v: View}[] => {
  if (!els.length) return [{at: 0, v: fit(FULL)}];
  const order = els.map((e, i) => ({b: elementBox(e), at: times[i]})).sort((p, q) => p.at - q.at);
  const t0 = Math.max(0.6, order[0].at);
  const keys: {at: number; v: View}[] = [];
  let u: Box | null = null;
  for (const o of order) {
    u = u ? [Math.min(u[0], o.b[0]), Math.min(u[1], o.b[1]), Math.max(u[2], o.b[2]), Math.max(u[3], o.b[3])] : o.b;
    const v = fit(u);
    if (!keys.length || o.at <= t0) keys[0] = {at: 0, v};
    else keys.push({at: o.at, v});
  }
  return keys;
};

/** Overlapping smooth moves are summed, so the camera never stops or jerks between two words. The view WIDTH (1 / zoom) is
 *  blended, not the zoom: its edges then stay between the edges of the framings, and nothing visible is cut on the way. */
export const viewAt = (keys: {at: number; v: View}[], t: number): View => {
  let {cx, cy} = keys[0].v;
  let w = 1 / keys[0].v.zoom;
  for (let i = 1; i < keys.length; i++) {
    const k = smoother((t - keys[i].at + LEAD) / MOVE);
    if (k <= 0) break;
    const a = keys[i - 1].v;
    const b = keys[i].v;
    cx += (b.cx - a.cx) * k; cy += (b.cy - a.cy) * k; w += (1 / b.zoom - 1 / a.zoom) * k;
  }
  return {zoom: 1 / w, cx, cy};
};
