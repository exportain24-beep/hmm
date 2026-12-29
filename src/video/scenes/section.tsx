// "section": the ship cut open amidships, seen from aft (starboard on the right), keel at y = 0. Real structure per ship type:
// double bottom, bilge, hopper and topside tanks, double hull, cell guides, tween deck. She heels about her waterline; water outside
// and liquid inside stay level, a hanging load stays plumb. That is what list, free surface, liquefaction and heavy lifts are about.
import React from 'react';
import type {DiagramEl} from '../../shared/types';
import {springy, sway} from './realism';

type P = [number, number];
const ink = '#0B1A2C';
const poly = (pts: P[]) => pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ' Z';
const mirror = (pts: P[]): P[] => pts.map(([x, y]) => [-x, y] as P).reverse();

export const sectionSize = (e: DiagramEl) => { const w = e.w ?? 420; return {w, h: e.h ?? Math.round(w * 0.62)}; };

/** Liquid in a tank of the tilted ship: turned back by the heel about the middle of its surface, so it stays level and keeps its volume. */
const Liquid: React.FC<{id: string; pts: P[]; fill: number; heel: number; t: number; color: string; seed: number}> = ({id, pts, fill, heel, t, color, seed}) => {
  if (fill <= 0.01) return null;
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const top = Math.min(...ys); const bot = Math.max(...ys);
  const y = bot - (bot - top) * fill;
  const wide = Math.max(...xs) - Math.min(...xs);
  const wave = (o: number) => Array.from({length: 13}, (_, i) => `${i ? 'L' : 'M'} ${cx - wide * 1.2 + (i * wide * 2.4) / 12} ${(y + o + 1.6 * Math.sin(i * 1.3 + t * 2.6 + seed)).toFixed(1)}`).join(' ');
  return (
    <g clipPath={`url(#${id})`}>
      <g transform={`rotate(${-heel + 0.35 * sway(t * 1.4, seed)} ${cx} ${y})`}>
        <path d={`${wave(0)} V ${bot + wide} H ${cx - wide * 1.2} Z`} fill={color} opacity={0.92} />
        <path d={`${wave(0)} V ${bot + wide} H ${cx - wide * 1.2} Z`} fill="url(#rx-shade)" opacity={0.6} />
        <path d={wave(0)} fill="none" stroke="#fff" strokeWidth={3} opacity={0.65} />
      </g>
    </g>
  );
};

export const ShipSection: React.FC<{e: DiagramEl; k: number; t: number; heel: number}> = ({e, k, t, heel: h0}) => {
  const {w, h} = sectionSize(e);
  const b = w / 2;
  const type = e.variant ?? 'bulk';
  const id = `sec${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const draft = h * (e.value ?? 0.6);
  const heel = h0 + 0.35 * sway(t * 0.9, e.x);
  const grow = springy(k, 1, 0.8);
  const fill = Math.max(0, Math.min(1, e.level ?? 0.62)) * Math.min(1, grow);
  const r = w * 0.085;
  const db = h * 0.14;
  const camber = w * 0.018;
  const hull = `M ${-b} ${-h} Q 0 ${-h - camber * 2} ${b} ${-h} V ${-r} Q ${b} 0 ${b - r} 0 H ${-b + r} Q ${-b} 0 ${-b} ${-r} Z`;

  // compartments of the starboard half; the port half is mirrored
  const g = Math.max(4, w * 0.012); // plate thickness as drawn
  const wing = type === 'tanker' || type === 'container' ? w * 0.1 : g;
  const hatch = type === 'container' ? b * 0.8 : type === 'general' ? b * 0.62 : b * 0.5;
  const side = b - wing;
  const deck = -h + g * 1.2;
  const bottomTank: P[] = [[g / 2, -db + g], [b - (type === 'bulk' ? g * 2 : wing) , -db + g], [b - g * 1.5, -r], [b - r, -g], [g / 2, -g]];
  let hold: P[][] = [];
  const ballast: P[][] = [bottomTank, mirror(bottomTank)];
  if (type === 'bulk') {
    const hop = b * 0.3; // hopper tank, 45 degrees
    const tst = -h * 0.93 + (b - hatch) * Math.tan(Math.PI / 6); // topside tank, 30 degrees
    const half: P[] = [[hatch, -h - camber], [hatch, -h * 0.93], [side, tst], [side, -db - hop], [side - hop, -db], [0, -db]];
    hold = [[...half, ...mirror(half.slice(0, 5))]];
    const top: P[] = [[hatch + g, deck], [b - g, deck], [b - g, tst - g * 1.4], [hatch + g, -h * 0.93 - g * 0.6]];
    const hopper: P[] = [[b - g, -db - hop + g * 1.6], [b - g, -db + g * 0.4], [b - hop + g * 0.6, -db + g * 0.4]];
    ballast.push(top, mirror(top), hopper, mirror(hopper));
  } else if (type === 'tanker') {
    const n = Math.max(1, Math.min(3, Math.round(e.cells ?? 2)));
    const cw = (2 * side) / n;
    hold = Array.from({length: n}, (_, i) => { const a = -side + i * cw + (i ? g / 2 : 0); const z = -side + (i + 1) * cw - (i < n - 1 ? g / 2 : 0); return [[a, deck], [z, deck], [z, -db], [a, -db]] as P[]; });
    const sideTank: P[] = [[b - wing + g, deck], [b - g, deck], [b - g, -db], [b - wing + g, -db]];
    ballast.push(sideTank, mirror(sideTank));
  } else {
    hold = [[[-hatch, -h - camber], [hatch, -h - camber], [hatch, -h * 0.9], [side, -h * 0.9], [side, -db], [-side, -db], [-side, -h * 0.9], [-hatch, -h * 0.9]]];
    if (type === 'container') { const sideTank: P[] = [[b - wing + g, deck], [b - g, deck], [b - g, -db], [b - wing + g, -db]]; ballast.push(sideTank, mirror(sideTank)); }
  }
  const cargoC = e.color ?? (type === 'tanker' ? '#8A5A2B' : '#9A5B33');
  const liquid = type === 'tanker' || (type === 'bulk' && e.flow);
  const holdPts = hold[0];
  const holdTop = Math.min(...holdPts.map((p) => p[1]));

  // container stacks: whole boxes only
  const boxes: React.ReactNode[] = [];
  if (type === 'container') {
    const cols = ['#B3402F', '#2B63A3', '#C98E27', '#2F7A4C', '#7A4C8C', '#8C99A5'];
    const n = 8; const cw = (2 * side - 6) / n; const ch = cw * 1.02;
    const put = (x: number, y: number, c: number, key: string) => boxes.push(<g key={key}><rect x={x + 1.5} y={y} width={cw - 3} height={ch - 2.5} fill={cols[c % 6]} stroke={ink} strokeOpacity={0.6} strokeWidth={1.2} /><rect x={x + 1.5} y={y} width={cw - 3} height={ch - 2.5} fill="url(#rx-shade)" /><path d={`M ${x + cw / 2} ${y + 3} v ${ch - 9} M ${x + cw * 0.3} ${y + 3} v ${ch - 9} M ${x + cw * 0.7} ${y + 3} v ${ch - 9}`} stroke="#000" strokeOpacity={0.25} strokeWidth={1.5} /></g>);
    const inHold = Math.floor((h - db) / ch);
    for (let c = 0; c < n; c++) for (let q = 0; q < inHold; q++) put(-side + 3 + c * cw, -db - (q + 1) * ch, c * 5 + q * 7, `h${c}-${q}`);
    const tiers = Math.round(1 + 3 * (e.level ?? 0.62));
    for (let c = 0; c < n; c++) for (let q = 0; q < tiers - (c === 0 || c === n - 1 ? 1 : 0); q++) put(-side + 3 + c * cw, -h - camber - g * 3 - (q + 1) * ch, c * 7 + q * 5 + 2, `d${c}-${q}`);
  } else if (type === 'general') {
    const y0 = -db; const td = -h * 0.55;
    [[-0.8, 0.34, 0.24, '#A8773F'], [-0.42, 0.3, 0.3, '#5F7F96'], [-0.08, 0.36, 0.22, '#A8773F'], [0.32, 0.42, 0.28, '#7C8B52']].forEach(([x, cw, ch, c], i) => boxes.push(<g key={i}><rect x={Number(x) * side} y={y0 - Number(ch) * h} width={Number(cw) * side} height={Number(ch) * h} fill={String(c)} stroke={ink} strokeWidth={1.5} /><rect x={Number(x) * side} y={y0 - Number(ch) * h} width={Number(cw) * side} height={Number(ch) * h} fill="url(#rx-shade)" /><path d={`M ${Number(x) * side} ${y0 - Number(ch) * h} l ${Number(cw) * side} ${Number(ch) * h} m ${-Number(cw) * side} 0 l ${Number(cw) * side} ${-Number(ch) * h}`} stroke="#000" strokeOpacity={0.22} strokeWidth={3} /></g>));
    boxes.push(<g key="td">{[-1, 1].map((m) => <rect key={m} x={m < 0 ? -side : hatch} y={td} width={side - hatch} height={g * 1.4} fill="#C3CED7" stroke={ink} strokeWidth={1} />)}</g>);
  }

  // crane: base on deck starboard of the centreline, jib over the ship's side; the load hangs plumb from the head
  const base: P = [b * 0.2, -h - camber]; const head: P = [w * 0.82, -h * 1.75];
  const rad = (heel * Math.PI) / 180;
  const world = ([x, y]: P): P => [x * Math.cos(rad) - (y + draft) * Math.sin(rad), x * Math.sin(rad) + (y + draft) * Math.cos(rad) - draft];
  const tip = world(head);
  const post: P = [base[0], base[1] - h * 0.34];
  const jib = Math.atan2(head[1] - post[1], head[0] - post[0]);
  const jl = Math.hypot(head[0] - post[0], head[1] - post[1]);
  const wire = h * 0.62; const lw = w * 0.2;

  const wx = b * 1.4; // two sections side by side: the water of one never lies over the other
  return (
    <g>
      <defs>
        <clipPath id={`${id}-hull`}><path d={hull} /></clipPath>
        {hold.map((p, i) => <clipPath key={i} id={`${id}-c${i}`}><path d={poly(p)} /></clipPath>)}
        {ballast.map((p, i) => <clipPath key={i} id={`${id}-b${i}`}><path d={poly(p)} /></clipPath>)}
        <linearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4FB3DA" stopOpacity="0.85" /><stop offset="0.7" stopColor="#0F4F7D" stopOpacity="0.6" /><stop offset="1" stopColor="#0F4F7D" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.16" stopColor="#fff" /><stop offset="0.84" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x={-wx} y={-h * 2} width={wx * 2} height={h * 3}><rect x={-wx} y={-h * 2} width={wx * 2} height={h * 3} fill={`url(#${id}-f)`} /></mask>
      </defs>
      {/* the sea around her: always level */}
      <g mask={`url(#${id}-m)`}>
        <path d={`${Array.from({length: 25}, (_, i) => `${i ? 'L' : 'M'} ${-wx + (i * wx) / 12} ${(-draft + 2.4 * Math.sin(i * 0.9 + t * 1.8)).toFixed(1)}`).join(' ')} V ${h * 0.2} H ${-wx} Z`} fill={`url(#${id}-w)`} />
        <path d={Array.from({length: 25}, (_, i) => `${i ? 'L' : 'M'} ${-wx + (i * wx) / 12} ${(-draft + 2.4 * Math.sin(i * 0.9 + t * 1.8)).toFixed(1)}`).join(' ')} fill="none" stroke="#E4F6FF" strokeWidth={3.5} opacity={0.9} />
      </g>
      <g transform={`rotate(${heel} 0 ${-draft})`}>
        {/* shell plating */}
        <path d={hull} fill="#5D6C79" />
        <path d={hull} fill="url(#rx-shade)" opacity={0.6} />
        {/* ballast and void spaces with their frames and lightening holes */}
        {ballast.map((p, i) => <g key={i}><path d={poly(p)} fill="#26333F" /></g>)}
        <g clipPath={`url(#${id}-hull)`}>
          {Array.from({length: 13}, (_, i) => { const x = -b + ((i + 1) * w) / 14; return <g key={i}><rect x={x - 1.5} y={-db + g} width={3} height={db} fill="#7C8B98" />{i < 12 ? <ellipse cx={x + w / 28} cy={-db / 2} rx={w * 0.016} ry={db * 0.2} fill="none" stroke="#7C8B98" strokeWidth={2} /> : null}</g>; })}
          {type === 'tanker' || type === 'container' ? Array.from({length: 5}, (_, i) => [-1, 1].map((m) => <rect key={`${i}${m}`} x={m > 0 ? b - wing + g : -b + g} y={-db - ((i + 1) * (h - db)) / 6} width={wing - 2 * g} height={3} fill="#7C8B98" />)) : null}
        </g>
        {e.ballast ? ballast.map((p, i) => <Liquid key={i} id={`${id}-b${i}`} pts={p} fill={Math.min(1, e.ballast! * Math.min(1, grow))} heel={heel} t={t} color="#2F8FCB" seed={i + 3} />) : null}
        {/* holds: the corrugated bulkhead behind, then the cargo */}
        {hold.map((p, i) => <g key={i}><path d={poly(p)} fill="#8796A2" />
          <g clipPath={`url(#${id}-c${i})`}>
            {Array.from({length: 22}, (_, j) => <rect key={j} x={-b + (j * w) / 22} y={-h * 1.1} width={w / 44} height={h * 1.1} fill="#000" opacity={0.17} />)}
            <rect x={-b} y={-h * 1.1} width={w} height={h * 1.1} fill="url(#rx-shade)" opacity={0.75} />
          </g>
          {liquid ? <Liquid id={`${id}-c${i}`} pts={p} fill={fill} heel={heel} t={t} color={cargoC} seed={i} /> : null}</g>)}
        {type === 'bulk' && !liquid && fill > 0.01 ? (
          <g clipPath={`url(#${id}-c0)`}>
            {(() => { const y = -db + (holdTop + db) * fill * 0.86; const d = `M ${-b} ${y + h * 0.13} Q ${-b * 0.5} ${y + h * 0.07} ${-b * 0.12} ${y - h * 0.05} Q 0 ${y - h * 0.08} ${b * 0.12} ${y - h * 0.05} Q ${b * 0.5} ${y + h * 0.07} ${b} ${y + h * 0.13} V 0 H ${-b} Z`;
              return <g><path d={d} fill={cargoC} /><path d={d} fill="url(#rx-shade)" />{Array.from({length: 70}, (_, i) => <circle key={i} cx={-b + ((i * 0.7549) % 1) * w} cy={y + h * 0.02 + ((i * 0.5698) % 1) * (-db - y)} r={1.5 + (i % 4)} fill={i % 2 ? '#fff' : '#000'} opacity={0.13} />)}</g>; })()}
          </g>) : null}
        {type === 'general' ? boxes : null}
        {type === 'container' ? boxes : null}
        {/* steel edges */}
        {hold.map((p, i) => <path key={i} d={poly(p)} fill="none" stroke="#DCE5EC" strokeWidth={3} strokeLinejoin="round" />)}
        {ballast.map((p, i) => <path key={i} d={poly(p)} fill="none" stroke="#A9B7C3" strokeWidth={1.8} strokeLinejoin="round" />)}
        <path d={hull} fill="none" stroke="#1E3553" strokeWidth={9} strokeLinejoin="round" />
        <g clipPath={`url(#${id}-u)`}><path d={hull} fill="none" stroke="#A8382C" strokeWidth={9} /></g>
        <clipPath id={`${id}-u`}><rect x={-b - 20} y={-h * 0.62} width={w + 40} height={h} /></clipPath>
        <path d={hull} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={1.5} />
        {[-1, 1].map((m) => <path key={m} d={`M ${m * (b - r * 0.28)} ${-r * 0.3} l ${m * w * 0.026} ${w * 0.02}`} stroke="#A8382C" strokeWidth={5} strokeLinecap="round" />)}
        {/* deck: coamings and covers, or cargo pipes on a tanker; rails */}
        {type === 'tanker' ? <g>{[-0.5, -0.3, 0.3, 0.5].map((q) => <g key={q}><circle cx={b * q} cy={-h - camber - 10} r={8} fill="#A9B2BA" stroke={ink} strokeWidth={1.5} /><circle cx={b * q} cy={-h - camber - 10} r={8} fill="url(#rx-ball)" /></g>)}</g>
          : <g>{[-1, 1].map((m) => <rect key={m} x={m * hatch - (m > 0 ? 0 : g * 1.4)} y={-h - camber - h * 0.075} width={g * 1.4} height={h * 0.085} fill="#C3CED7" stroke={ink} strokeWidth={1.2} />)}
            {e.crane ? null : <g><rect x={-hatch - g * 2} y={-h - camber - h * 0.075 - g * 2} width={2 * hatch + g * 4} height={g * 2.2} rx={3} fill="#8C4634" stroke={ink} strokeWidth={1.5} /><rect x={-hatch - g * 2} y={-h - camber - h * 0.075 - g * 2} width={2 * hatch + g * 4} height={g * 2.2} rx={3} fill="url(#rx-cylv)" opacity={0.6} /></g>}</g>}
        {[-1, 1].map((m) => <path key={m} d={`M ${m * (b - 4)} ${-h} v ${-h * 0.1} M ${m * (b - 4)} ${-h * 1.1} h ${-m * w * 0.05} M ${m * (b - 4)} ${-h * 1.05} h ${-m * w * 0.05}`} stroke="#EEF2F4" strokeWidth={2.5} fill="none" />)}
        {e.crane ? (
          <g>
            <path d={`M ${base[0] - w * 0.035} ${base[1] + g} L ${base[0] - w * 0.026} ${post[1]} H ${base[0] + w * 0.026} L ${base[0] + w * 0.035} ${base[1] + g} Z`} fill="#E0A32E" stroke={ink} strokeWidth={2} />
            <path d={`M ${base[0] - w * 0.035} ${base[1] + g} L ${base[0] - w * 0.026} ${post[1]} H ${base[0] + w * 0.026} L ${base[0] + w * 0.035} ${base[1] + g} Z`} fill="url(#rx-cyl)" />
            <line x1={post[0] - w * 0.03} y1={post[1] - h * 0.24} x2={head[0]} y2={head[1]} stroke="#D5DEE6" strokeWidth={2.5} />
            <path d={`M ${post[0] - w * 0.02} ${post[1]} L ${post[0] - w * 0.03} ${post[1] - h * 0.24} L ${post[0] + w * 0.03} ${post[1]} Z`} fill="#C88F24" stroke={ink} strokeWidth={1.5} />
            <g transform={`translate(${post[0]} ${post[1]}) rotate(${(jib * 180) / Math.PI})`}>
              <path d={`M 0 ${-w * 0.022} L ${jl} ${-w * 0.008} V ${w * 0.008} L 0 ${w * 0.022} Z`} fill="#F0B63C" stroke={ink} strokeWidth={2} />
              {Array.from({length: 11}, (_, i) => <path key={i} d={`M ${(i * jl) / 11} ${w * 0.018 * (1 - i / 16)} L ${((i + 0.5) * jl) / 11} ${-w * 0.018 * (1 - i / 16)} L ${((i + 1) * jl) / 11} ${w * 0.018 * (1 - i / 16)}`} stroke="#8A5F12" strokeWidth={1.8} fill="none" />)}
            </g>
            <circle cx={post[0]} cy={post[1]} r={w * 0.02} fill="#5B6B7A" stroke={ink} strokeWidth={2} />
          </g>) : null}
      </g>
      {e.crane ? (
        <g transform={`translate(${tip[0]} ${tip[1]}) rotate(${1.1 * sway(t * 1.5, 7)})`}>
          <circle r={7} fill="#5B6B7A" stroke={ink} strokeWidth={2} />
          {[-3, 3].map((q) => <line key={q} x1={q} x2={q} y1={5} y2={wire * 0.62} stroke="#E6EDF3" strokeWidth={2} />)}
          <rect x={-9} y={wire * 0.6} width={18} height={20} rx={4} fill="#E0A32E" stroke={ink} strokeWidth={1.5} />
          <path d={`M 0 ${wire * 0.6 + 20} L ${-lw / 2 + 4} ${wire} M 0 ${wire * 0.6 + 20} L ${lw / 2 - 4} ${wire}`} stroke="#E6EDF3" strokeWidth={2} />
          <rect x={-lw / 2} y={wire} width={lw} height={lw * 0.5} fill="#5F7F96" stroke={ink} strokeWidth={2.5} /><rect x={-lw / 2} y={wire} width={lw} height={lw * 0.5} fill="url(#rx-shade)" />
          <path d={`M ${-lw * 0.3} ${wire} v ${lw * 0.5} M 0 ${wire} v ${lw * 0.5} M ${lw * 0.3} ${wire} v ${lw * 0.5}`} stroke="#000" strokeOpacity={0.28} strokeWidth={3} />
        </g>) : null}
    </g>
  );
};
