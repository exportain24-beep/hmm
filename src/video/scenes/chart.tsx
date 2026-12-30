// The "chart" ground: a paper chart as an officer knows it - buff land with hills, drying foreshore, blue shallows, white deep water,
// soundings that get deeper away from the shore, a graduated border and a compass rose where nothing else is.
import React, {useMemo} from 'react';
import type {DiagramEl} from '../../shared/types';
import {FONT_BODY} from '../theme';
import {type Coast, coastFor, landOf, offShore, type Pt} from './coast';
import {elementBox} from './framing';

const W = 1000;
const H = 800;
const line = (p: Pt[]) => `M${p.map((q) => q.join(' ')).join('L')}Z`;
/** depth bands from the shore outwards: distance, water colour inside it */
const BANDS: [number, string][] = [[178, '#DDEFF6'], [104, '#BFE1F0'], [52, '#A4D3E8']];
/** repeatable scatter: the same picture in every frame and on every machine */
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

type Sounding = {x: number; y: number; m: number; d: number};
const soundings = (c: Coast, busy: number[][]): Sounding[] => {
  const out: Sounding[] = [];
  for (let r = 0; r < 9; r++) for (let q = 0; q < 11; q++) {
    const n = r * 11 + q;
    const x = 46 + q * 92 + (r % 2) * 40 + (rnd(n) - 0.5) * 44;
    const y = 62 + r * 86 + (rnd(n + 200) - 0.5) * 40;
    const off = c === 'open' ? 260 + 90 * Math.sin(x / 210) * Math.cos(y / 170) : offShore(c, x, y);
    const bar = c === 'bar' && Math.abs(y - 385) < 58 && Math.abs(x - 500) < 260;
    if (off < 34 || x > W - 34 || y > H - 30 || busy.some((b) => x > b[0] - 14 && x < b[2] + 14 && y > b[1] - 6 && y < b[3] + 18)) continue;
    const depth = bar ? 5 + rnd(n + 400) * 1.4 : 2.2 + off * 0.085 + rnd(n + 400) * 2.4;
    out.push({x, y, m: Math.floor(depth), d: Math.floor((depth % 1) * 10)});
  }
  return out;
};

export const ChartGround: React.FC<{coast?: string; elements: DiagramEl[]}> = ({coast, elements}) => {
  const {c, land, marks, rose} = useMemo(() => {
    const at = coastFor(coast, elements);
    const busy = elements.filter((e) => e.type !== 'zone' && e.type !== 'path').map(elementBox).filter((b) => b[2] - b[0] < 900);
    const all = elements.map(elementBox).filter((b) => b[2] - b[0] < 900);
    const free = ([[850, 640], [850, 170], [150, 640], [150, 170], [500, 650], [500, 160]] as Pt[])
      .filter(([x, y]) => offShore(at, x, y) > 104 && all.every((b) => x + 112 < b[0] || x - 112 > b[2] || y + 112 < b[1] || y - 112 > b[3]))[0];
    return {c: at, land: landOf(at).map(line), rose: free, marks: soundings(at, free ? [...busy, [free[0] - 100, free[1] - 100, free[0] + 100, free[1] + 100]] : busy)};
  }, [coast, elements]);
  const id = `ch-${c}`;
  const round = {fill: 'none', strokeLinejoin: 'round' as const};
  const ticks = (n: number, horizontal: boolean, at: number) => Array.from({length: n}, (_, i) => (i % 2 ? null : horizontal ? <rect key={i} x={i * 50} y={at} width={50} height={7} fill="#22384A" /> : <rect key={i} x={at} y={i * 50} width={7} height={50} fill="#22384A" />));
  return (
    <g>
      <defs>
        <clipPath id={id}>{land.map((d, i) => <path key={i} d={d} />)}</clipPath>
        <linearGradient id="ch-deep" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3F9FB" /><stop offset="1" stopColor="#E6F2F6" /></linearGradient>
      </defs>
      <rect x={-60} y={-60} width={W + 120} height={H + 120} fill="url(#ch-deep)" />
      {c === 'open' ? <g><path d="M-60 560C160 500 260 640 460 610C700 570 760 700 1060 640V860H-60Z" fill="#DDEFF6" stroke="#7FB0CB" strokeWidth={2} /><path d="M-60 700C120 660 240 740 400 730C520 724 560 780 640 860H-60Z" fill="#BFE1F0" stroke="#7FB0CB" strokeWidth={2} /></g> : null}
      {/* depth areas: the shoreline drawn wide, widest first, so every contour follows the coast */}
      {/* a bend is narrow: one tint right across, no slivers in its middle */}
      {BANDS.map(([w, fill]) => [c === 'bend' && w > 150 ? 260 : w, fill] as const).map(([d, fill]) => <g key={d}>{land.map((p, i) => <path key={i} d={p} {...round} stroke="#6FA5C3" strokeWidth={d * 2 + 4} />)}{land.map((p, i) => <path key={i} d={p} {...round} stroke={fill} strokeWidth={d * 2} />)}</g>)}
      {c === 'bar' ? <g><ellipse cx={500} cy={385} rx={270} ry={62} fill="#A4D3E8" stroke="#6FA5C3" strokeWidth={2} /><ellipse cx={500} cy={385} rx={206} ry={36} fill="#8DC5DF" stroke="#4F8CAE" strokeWidth={2} strokeDasharray="5 5" /></g> : null}
      {land.map((p, i) => <path key={i} d={p} {...round} stroke="#B9CF9B" strokeWidth={30} />)}
      {land.map((p, i) => <path key={i} d={p} fill="#F2DDA0" />)}
      <g clipPath={`url(#${id})`}>
        <rect x={-60} y={-60} width={W + 120} height={H + 120} fill="#DDBF78" />
        {([[128, '#E5CA85'], [82, '#ECD493'], [42, '#F2DDA0']] as [number, string][]).map(([d, fill]) => <g key={d}>{land.map((p, i) => <path key={i} d={p} {...round} stroke="#B08F4E" strokeOpacity={0.75} strokeWidth={d * 2 + 3} />)}{land.map((p, i) => <path key={i} d={p} {...round} stroke={fill} strokeWidth={d * 2} />)}</g>)}
      </g>
      {land.map((p, i) => <path key={i} d={p} {...round} stroke="#4A3E22" strokeWidth={4} />)}
      {Array.from({length: 4}, (_, i) => <g key={i} stroke="#35566B" strokeOpacity={0.26} strokeWidth={1.5}><path d={`M${200 + i * 200} -60V860M-60 ${160 + i * 160}H1060`} /></g>)}
      <g fontFamily={FONT_BODY} fontSize={21} fontStyle="italic" fill="#33506A" opacity={0.74}>{marks.map((s, i) => <text key={i} x={s.x} y={s.y} textAnchor="middle">{s.m}{s.m < 21 && s.d ? <tspan fontSize={14} dy={6}>{s.d}</tspan> : null}</text>)}</g>
      {rose ? <g transform={`translate(${rose[0]} ${rose[1]})`} stroke="#B0307E" fill="none" opacity={0.6}>
        <circle r={82} strokeWidth={2} /><circle r={60} strokeWidth={1.4} />
        {Array.from({length: 72}, (_, i) => <line key={i} y1={-82} y2={i % 6 ? (i % 2 ? -77 : -74) : -66} strokeWidth={i % 6 ? 1.3 : 2.4} transform={`rotate(${i * 5})`} />)}
        <path d="M0 -58L7 0L0 58L-7 0Z" fill="#B0307E" fillOpacity={0.16} strokeWidth={1.6} /><path d="M-58 0L0 -5L58 0L0 5Z" strokeWidth={1.2} /><path d="M0 -106L8 -86H-8Z" fill="#B0307E" />
      </g> : null}
      <g opacity={0.8}><rect x={6} y={6} width={W - 12} height={H - 12} fill="none" stroke="#22384A" strokeWidth={1.6} /><rect x={13} y={13} width={W - 26} height={H - 26} fill="none" stroke="#22384A" strokeWidth={1.6} />{ticks(20, true, 6)}{ticks(20, true, H - 13)}{ticks(16, false, 6)}{ticks(16, false, W - 13)}</g>
    </g>
  );
};
