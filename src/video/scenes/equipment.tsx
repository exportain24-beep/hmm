// Real equipment that specs used to fake with a "tank": a sliding watertight door in its bulkhead and a bank of gas cylinders.
import React from 'react';
import type {DiagramEl} from '../../shared/types';
import {Lamp, sway} from './realism';

const ink = '#0B1A2C';
const range = (n: number) => Array.from({length: n}, (_, i) => i);

/** x = middle of the opening, y = sill (deck). w = clear width, height 1.55 w. open 0 (shut) - 1. flow = water comes through while it is open. */
export const WatertightDoor: React.FC<{e: DiagramEl; open: number; t: number}> = ({e, open, t}) => {
  const w = e.w ?? 200;
  const h = w * 1.55;
  const id = `wd${Math.round(e.x)}-${Math.round(e.y)}`;
  const shift = open * w * 1.04;
  const leaf = {x: -w / 2 - 12, w: w + 24, y: -h - 12, h: h + 22};
  const wet = e.flow ? Math.min(1, open * 1.6) : 0;
  return (
    <g>
      <defs>
        <clipPath id={id}><rect x={-w / 2} y={-h} width={w} height={h} rx={w * 0.16} /></clipPath>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5B7182" /><stop offset="0.62" stopColor="#2C3C49" /><stop offset="0.63" stopColor="#3D4B55" /><stop offset="1" stopColor="#1C262E" /></linearGradient>
      </defs>
      {/* bulkhead plate with stiffeners and rivets */}
      <rect x={-w * 1.02} y={-h * 1.27} width={w * 2.72} height={h * 1.31} rx={6} fill="#74858F" stroke={ink} strokeWidth={3} /><rect x={-w * 1.02} y={-h * 1.27} width={w * 2.72} height={h * 1.31} rx={6} fill="url(#rx-shade)" opacity={0.75} />
      {[-0.86, 0.72, 1.54].map((k) => <g key={k}><rect x={w * k - 7} y={-h * 1.27} width={14} height={h * 1.31} fill="#66767F" stroke={ink} strokeOpacity={0.5} strokeWidth={1.5} /><rect x={w * k - 7} y={-h * 1.27} width={14} height={h * 1.31} fill="url(#rx-cyl)" opacity={0.6} /></g>)}
      {/* the next compartment behind the opening */}
      <g clipPath={`url(#${id})`}>
        <rect x={-w / 2} y={-h} width={w} height={h} fill={`url(#${id}p)`} />
        {range(3).map((i) => <rect key={i} x={-w * (0.42 - i * 0.06)} y={-h * (0.93 - i * 0.05)} width={w * (0.84 - i * 0.12)} height={h * (0.88 - i * 0.12)} fill="none" stroke="#0D161D" strokeOpacity={0.45} strokeWidth={5} />)}
        <circle cx={0} cy={-h * 0.8} r={w * 0.5} fill="url(#rx-glow-white)" opacity={0.5} />
        {wet ? <g>
          <path d={`M${-w / 2} ${-h * 0.42 * wet}${range(9).map((i) => `L${-w / 2 + (i * w) / 8} ${-h * 0.42 * wet + 6 * sway(t * 4, i)}`).join('')}V4H${-w / 2}Z`} fill="#2F86B5" opacity={0.92} />
          <path d={`M${-w / 2} ${-h * 0.42 * wet}${range(9).map((i) => `L${-w / 2 + (i * w) / 8} ${-h * 0.42 * wet + 6 * sway(t * 4, i)}`).join('')}V4H${-w / 2}Z`} fill="url(#rx-shade)" />
          {range(9).map((i) => <ellipse key={i} cx={-w * 0.5 + (i * w) / 8} cy={-h * 0.42 * wet + 5 + 6 * sway(t * 4, i)} rx={w * 0.08} ry={5 + 2 * sway(t * 6, i * 2)} fill="#EAF6FC" opacity={0.75} />)}
          {range(5).map((i) => <path key={i} d={`M${-w * 0.45 + 8 * sway(t * 2, i)} ${-h * wet * (0.34 - i * 0.065)}q${w * 0.22} ${10 * sway(t * 3, i)} ${w * 0.45} 0t${w * 0.45} 0`} fill="none" stroke="#BFE3F3" strokeWidth={3} opacity={0.4} />)}
        </g> : null}
      </g>
      {/* frame and guide rails */}
      <rect x={-w / 2 - 6} y={-h - 6} width={w + 12} height={h + 12} rx={w * 0.18} fill="none" stroke="#2A3843" strokeWidth={13} /><rect x={-w / 2 - 6} y={-h - 6} width={w + 12} height={h + 12} rx={w * 0.18} fill="none" stroke="#A9B7C0" strokeWidth={5} />
      {[leaf.y - 14, leaf.y + leaf.h].map((y) => <g key={y}><rect x={-w * 0.6} y={y} width={w * 2.22} height={14} fill="#4A5A66" stroke={ink} strokeWidth={2} /><rect x={-w * 0.6} y={y} width={w * 2.22} height={14} fill="url(#rx-cylv)" /></g>)}
      {/* the leaf: slides to the right when open */}
      <g transform={`translate(${shift} 0)`}>
        <rect x={leaf.x + 7} y={leaf.y + 8} width={leaf.w} height={leaf.h} rx={9} fill="#000" opacity={0.3} />
        <rect x={leaf.x} y={leaf.y} width={leaf.w} height={leaf.h} rx={9} fill="#C9A227" stroke={ink} strokeWidth={3} /><rect x={leaf.x} y={leaf.y} width={leaf.w} height={leaf.h} rx={9} fill="url(#rx-shade)" />
        {range(4).map((i) => { const y = leaf.y + leaf.h * (0.15 + i * 0.225); return <g key={i}><rect x={leaf.x + 12} y={y} width={leaf.w - 24} height={16} rx={4} fill="#A88419" stroke={ink} strokeOpacity={0.6} strokeWidth={1.5} /><rect x={leaf.x + 12} y={y} width={leaf.w - 24} height={16} rx={4} fill="url(#rx-cylv)" /></g>; })}
        <rect x={leaf.x + leaf.w - 34} y={-h * 0.56} width={12} height={h * 0.17} rx={6} fill="#26323C" />
      </g>
      {/* hydraulic cylinder that drives it */}
      <rect x={w * 0.62} y={-h * 1.2} width={w * 0.96} height={18} rx={8} fill="#8A98A3" stroke={ink} strokeWidth={2} /><rect x={w * 0.62} y={-h * 1.2} width={w * 0.96} height={18} rx={8} fill="url(#rx-cylv)" /><rect x={-w * 0.3 + shift * 0.8} y={-h * 1.2 + 5} width={w * 0.94 - shift * 0.8 + 6} height={8} fill="#E3EAF0" stroke={ink} strokeOpacity={0.5} strokeWidth={1} />
      {/* position light: green = shut, red = open (as on the bridge panel) */}
      <rect x={-w * 0.94} y={-h * 1.22} width={w * 0.5} height={w * 0.2} rx={6} fill="#16212B" stroke="#4A5A66" strokeWidth={2} />
      <Lamp x={-w * 0.81} y={-h * 1.22 + w * 0.1} r={9} color={open > 0.04 ? 'red' : 'green'} t={t} />
      <text x={-w * 0.6} y={-h * 1.22 + w * 0.135} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={w * 0.095} fill="#E8EEF2">{open > 0.04 ? 'OPEN' : 'SHUT'}</text>
    </g>
  );
};

/** A bank of high-pressure cylinders: x = middle, y = floor, cells = how many (1-8), h height, color, pipe over them = manifold with
 *  flexible hoses, value = number of the leaking valve (1 = left). */
export const Cylinders: React.FC<{e: DiagramEl; t: number}> = ({e, t}) => {
  const n = Math.max(1, Math.min(8, Math.round(e.cells ?? 1)));
  const h = e.h ?? 300;
  const w = h * 0.225;
  const step = w * 1.24;
  const c = e.color ?? '#B3261E';
  const at = (i: number) => (i - (n - 1) / 2) * step;
  const top = -h;
  const mani = top - h * 0.34;
  const body = `M${-w / 2} -4V${top + w * 0.95}C${-w / 2} ${top + w * 0.4} ${-w * 0.2} ${top + w * 0.34} ${-w * 0.17} ${top + w * 0.1}H${w * 0.17}C${w * 0.2} ${top + w * 0.34} ${w / 2} ${top + w * 0.4} ${w / 2} ${top + w * 0.95}V-4Q0 5 ${-w / 2} -4Z`;
  const hose = (i: number) => `M${at(i) + w * 0.2} ${top - w * 0.12}C${at(i) + w * 0.72} ${top - w * 0.1} ${at(i) + w * 0.6} ${top - h * 0.14} ${at(i) + w * 0.14} ${mani + 12}`;
  return (
    <g>
      <ellipse cx={0} cy={0} rx={(n * step) / 2 + 26} ry={15} fill="url(#rx-shadow)" />
      {e.pipe ? <g>
        <rect x={at(0) - w * 0.7} y={mani - 11} width={(n - 1) * step + w * 1.4} height={22} rx={11} fill="#7F8E99" stroke={ink} strokeWidth={2} /><rect x={at(0) - w * 0.7} y={mani - 11} width={(n - 1) * step + w * 1.4} height={22} rx={11} fill="url(#rx-cylv)" />
        {range(n).map((i) => <g key={i} fill="none" strokeLinecap="round"><path d={hose(i)} stroke={ink} strokeWidth={w * 0.17} /><path d={hose(i)} stroke="#59656F" strokeWidth={w * 0.12} /><path d={hose(i)} stroke="#C4CED5" strokeWidth={w * 0.11} strokeDasharray="2 5" strokeLinecap="butt" opacity={0.65} /></g>)}
      </g> : null}
      {range(n).map((i) => (
        <g key={i} transform={`translate(${at(i)} 0)`}>
          <path d={body} fill={c} stroke={ink} strokeWidth={2.5} strokeOpacity={0.8} />
          <clipPath id={`cy${Math.round(e.x)}-${i}`}><path d={body} /></clipPath>
          <g clipPath={`url(#cy${Math.round(e.x)}-${i})`}><rect x={-w / 2} y={top} width={w} height={w * 0.98} fill="#8C979E" /></g>
          <path d={body} fill="url(#rx-cyl)" />
          <rect x={-w * 0.32} y={-h * 0.5} width={w * 0.64} height={h * 0.13} rx={3} fill="#F5F7F8" opacity={0.92} /><text y={-h * 0.41} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize={w * 0.27} fill={ink}>{e.text ?? 'CO2'}</text>
          {/* valve */}
          <rect x={-w * 0.13} y={top - w * 0.22} width={w * 0.26} height={w * 0.36} rx={3} fill="#C99A3A" stroke={ink} strokeWidth={2} /><rect x={-w * 0.13} y={top - w * 0.22} width={w * 0.26} height={w * 0.36} rx={3} fill="url(#rx-cyl)" />
          <rect x={-w * 0.24} y={top - w * 0.38} width={w * 0.48} height={w * 0.15} rx={4} fill="#2B3743" stroke={ink} strokeWidth={1.5} />
        </g>
      ))}
      {/* clamp bar that holds the bank */}
      {[0.3, 0.68].map((k) => <g key={k}><rect x={at(0) - w * 0.66} y={-h * k} width={(n - 1) * step + w * 1.32} height={13} fill="#56646F" stroke={ink} strokeWidth={1.5} /><rect x={at(0) - w * 0.66} y={-h * k} width={(n - 1) * step + w * 1.32} height={13} fill="url(#rx-cylv)" /></g>)}
      {e.value ? <g transform={`translate(${at(Math.max(0, Math.min(n - 1, Math.round(e.value) - 1)))} ${top - w * 0.1})`}>{range(14).map((i) => { const q = (t * 0.8 + i / 14) % 1; return <circle key={i} cx={-q * w * 2.1 + 6 * sway(t * 3, i)} cy={-q * q * h * 0.5 + 10 * Math.sin(i * 2.3) * q} r={7 + q * w * 0.62} fill="url(#rx-cloud)" opacity={0.75 * (1 - q)} />; })}</g> : null}
    </g>
  );
};
