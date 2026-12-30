// Where land and water are on the "chart" ground. Pure geometry, shared by the renderer and the validator, so a ship never sails over land.
import type {DiagramEl} from '../../shared/types';

export type Pt = [x: number, y: number];
export const COASTS = ['west', 'east', 'north', 'south', 'open', 'channel', 'river', 'bend', 'harbour', 'bar'] as const;
export type Coast = (typeof COASTS)[number];

/** Land as closed outlines on the 1000 x 800 canvas (they run far over the edge); a straight corner is rounded by the renderer. */
const LAND: Record<Coast, Pt[][]> = {
  west: [[[-300, -300], [380, -300], [372, 0], [352, 110], [388, 230], [330, 380], [276, 490], [286, 620], [220, 800], [200, 1100], [-300, 1100]]],
  east: [[[1300, -300], [640, -300], [650, 0], [690, 120], [640, 250], [690, 380], [742, 500], [716, 630], [776, 800], [800, 1100], [1300, 1100]]],
  north: [[[-300, -300], [1300, -300], [1300, 190], [1000, 196], [860, 160], [700, 214], [540, 178], [380, 226], [220, 176], [0, 214], [-300, 200]]],
  south: [[[-300, 1100], [1300, 1100], [1300, 610], [1000, 604], [850, 650], [690, 596], [530, 636], [360, 590], [190, 640], [0, 600], [-300, 610]]],
  open: [],
  // fairway east - west between two shores, free water about y 220 to 590
  channel: [
    [[-300, -300], [1300, -300], [1300, 130], [1000, 134], [820, 176], [640, 140], [450, 184], [250, 142], [60, 170], [-300, 150]],
    [[-300, 1100], [1300, 1100], [1300, 660], [1000, 664], [800, 626], [600, 672], [400, 630], [200, 670], [0, 640], [-300, 650]],
  ],
  // fairway north - south, free water about x 330 to 670
  river: [
    [[-300, -300], [250, -300], [262, 0], [292, 150], [244, 320], [286, 480], [236, 640], [268, 800], [260, 1100], [-300, 1100]],
    [[1300, -300], [748, -300], [738, 0], [706, 170], [760, 330], [716, 500], [768, 650], [730, 800], [740, 1100], [1300, 1100]],
  ],
  // comes in from below (x 170-370), turns to starboard round high ground, leaves to the right (y 110-290)
  bend: [
    [[-300, 1100], [-300, -300], [1300, -300], [1300, 52], [1000, 58], [780, 44], [560, 66], [360, 62], [220, 110], [142, 210], [112, 340], [132, 500], [104, 660], [120, 800], [120, 1100]],
    [[430, 1100], [430, 800], [448, 660], [424, 520], [440, 410], [500, 352], [620, 338], [800, 356], [1000, 340], [1300, 350], [1300, 1100]],
  ],
  // sea on the left, basin on the right behind two breakwaters, entrance at x 560, y 340-460
  harbour: [
    [[640, -300], [628, 0], [600, 120], [560, 200], [548, 330], [574, 336], [594, 230], [660, 150], [820, 130], [900, 200], [914, 400], [900, 600], [810, 676], [660, 650], [594, 570], [574, 464], [548, 470], [560, 600], [600, 690], [628, 800], [640, 1100], [1300, 1100], [1300, -300]],
  ],
  // sea below, river mouth above (x 380-620), the bar lies across it at y 330-440
  bar: [
    [[-300, -300], [350, -300], [356, 0], [330, 120], [352, 220], [310, 300], [170, 330], [0, 316], [-300, 330]],
    [[1300, -300], [650, -300], [644, 0], [672, 120], [648, 220], [690, 300], [840, 332], [1000, 318], [1300, 330]],
  ],
};

/** Smooth closed outline (Catmull-Rom), as points: used for drawing and for measuring. */
const smooth = (p: Pt[]): Pt[] => p.flatMap((b, i) => {
  const a = p[(i + p.length - 1) % p.length];
  const c = p[(i + 1) % p.length];
  const d = p[(i + 2) % p.length];
  return Array.from({length: 8}, (_, n) => {
    const t = n / 8;
    const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
    return [Math.round(f(0) * 10) / 10, Math.round(f(1) * 10) / 10] as Pt;
  });
});
const cache = new Map<Coast, Pt[][]>();
export const landOf = (c: Coast): Pt[][] => {
  if (!cache.has(c)) cache.set(c, LAND[c].map(smooth));
  return cache.get(c)!;
};

/** Distance from the shore in canvas units: positive on the water, negative on land. */
export const offShore = (c: Coast, x: number, y: number): number => {
  let best = 9999;
  let inside = false;
  for (const p of landOf(c)) {
    let odd = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[j];
      const [bx, by] = p[i];
      if (by > y !== ay > y && x < ((ax - bx) * (y - by)) / (ay - by) + bx) odd = !odd;
      const q = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      best = Math.min(best, Math.hypot(x - ax - q * (bx - ax), y - ay - q * (by - ay)));
    }
    if (odd) inside = true;
  }
  return inside ? -best : best;
};

/** Everything that has to be afloat: ships seen from above (bow, stern, the place they move to), sailed tracks, buoys. */
export const afloat = (els: DiagramEl[]): {i: number; at: Pt}[] => els.flatMap((e, i) => {
  if (e.type === 'ship') {
    const a = ((e.r ?? 0) * Math.PI) / 180;
    const h = (e.len ?? (e.view === 'top' ? 300 : 520)) * (e.s ?? 1) * 0.46;
    return [[e.x, e.y] as Pt, ...(e.move ? [e.move.to] : [])].flatMap(([x, y]) => [-1, 0, 1].map((k) => ({i, at: [x + k * h * Math.cos(a), y + k * h * Math.sin(a)] as Pt})));
  }
  if (e.type === 'path') return (e.points ?? []).map((q) => ({i, at: [q[0], q[1]] as Pt}));
  if (e.type === 'buoy' || e.type === 'anchor' || e.type === 'liferaft' || e.type === 'lifebuoy') return [{i, at: [e.x, e.y] as Pt}];
  return [];
});
const seen = (q: {at: Pt}) => q.at[0] > 0 && q.at[0] < 1000 && q.at[1] > 0 && q.at[1] < 800;
/** Index of the first element that would lie on land, or -1. */
export const aground = (c: Coast, els: DiagramEl[]): number => afloat(els).find((q) => seen(q) && offShore(c, ...q.at) < 0)?.i ?? -1;

/** The coast of a picture: the one the spec names; without one the old west coast when everything floats there, else open sea
 *  (never another shore: the scenes of one situation must not jump from coast to coast). */
export const coastFor = (coast: string | undefined, els: DiagramEl[]): Coast =>
  (COASTS as readonly string[]).includes(coast ?? '') ? (coast as Coast) : aground('west', els) < 0 ? 'west' : 'open';
