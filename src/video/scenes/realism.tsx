// Realism kit for the 2D diagrams: light, metal, water, glass, soft shadows and spring motion.
// Pure SVG gradients (no filters), so it costs almost nothing to render on a GitHub runner.
import React, {createContext, useContext} from 'react';
import {clamp01} from '../theme';

const TAU = Math.PI * 2;
/** Underdamped spring 0 -> 1: quick start, tiny overshoot, soft settle (natural weight instead of a linear slide). */
export const springy = (t: number, freq = 1.5, damping = 0.72): number => {
  if (t <= 0) return 0;
  const w = freq * TAU;
  const wd = w * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * w * t) * (Math.cos(wd * t) + ((damping * w) / wd) * Math.sin(wd * t));
};
/** Smootherstep: zero speed AND zero acceleration at both ends. */
export const smoother = (k: number) => { const x = clamp01(k); return x * x * x * (x * (6 * x - 15) + 10); };
/** Calm irregular motion (three detuned sines), range about -1..1: swell, hand-held camera, flicker. */
export const sway = (t: number, seed = 0) => 0.55 * Math.sin(t * 0.9 + seed) + 0.3 * Math.sin(t * 1.53 + seed * 2.1) + 0.15 * Math.sin(t * 2.71 + seed * 3.7);

const stops = (list: [number, string, number][]) => list.map(([o, c, a], i) => <stop key={i} offset={o} stopColor={c} stopOpacity={a} />);
const GLOW: Record<string, string> = {white: '#FFF6DC', red: '#FF3B3B', green: '#22E06B', yellow: '#FFD23F', blue: '#4FA3FF'};
export const glowId = (c: string) => {
  const k = Object.keys(GLOW).find((x) => x === c);
  if (k) return `rx-glow-${k}`;
  const h = c.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0);
  return `rx-glow-${r > 200 && g > 200 && b > 200 ? 'white' : r > 180 && g > 150 ? 'yellow' : r >= g && r >= b ? 'red' : g >= b ? 'green' : 'blue'}`;
};

export const RealismDefs: React.FC = () => (
  <defs>
    {/* painted over any flat fill: sky light from above, falling into shade */}
    <linearGradient id="rx-shade" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#fff', 0.3], [0.22, '#fff', 0.06], [0.5, '#000', 0.02], [1, '#000', 0.42]])}</linearGradient>
    <linearGradient id="rx-side" x1="0" y1="0" x2="1" y2="0">{stops([[0, '#000', 0.36], [0.2, '#000', 0.05], [0.7, '#fff', 0.1], [1, '#000', 0.16]])}</linearGradient>
    <linearGradient id="rx-cyl" x1="0" y1="0" x2="1" y2="0">{stops([[0, '#000', 0.5], [0.28, '#fff', 0.42], [0.45, '#fff', 0.08], [1, '#000', 0.55]])}</linearGradient>
    <linearGradient id="rx-cylv" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#000', 0.4], [0.25, '#fff', 0.45], [0.45, '#fff', 0.06], [1, '#000', 0.55]])}</linearGradient>
    <radialGradient id="rx-ball" cx="0.35" cy="0.3" r="0.8">{stops([[0, '#fff', 0.5], [0.4, '#fff', 0.05], [1, '#000', 0.5]])}</radialGradient>
    <radialGradient id="rx-shadow">{stops([[0, '#000', 0.5], [0.6, '#000', 0.2], [1, '#000', 0]])}</radialGradient>
    <linearGradient id="rx-glass" x1="0" y1="0" x2="1" y2="1">{stops([[0, '#fff', 0.34], [0.36, '#fff', 0.08], [0.37, '#fff', 0], [1, '#fff', 0.05]])}</linearGradient>
    <linearGradient id="rx-window" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#9CC7E6', 1], [0.45, '#33536F', 1], [1, '#16283A', 1]])}</linearGradient>
    <radialGradient id="rx-puff">{stops([[0, '#8B95A3', 0.85], [0.55, '#6B7583', 0.45], [1, '#5A6472', 0]])}</radialGradient>
    <radialGradient id="rx-cloud">{stops([[0, '#fff', 0.85], [0.6, '#fff', 0.35], [1, '#fff', 0]])}</radialGradient>
    <radialGradient id="rx-vignette" cx="0.5" cy="0.45" r="0.78">{stops([[0.55, '#000', 0], [1, '#000', 0.42]])}</radialGradient>
    <linearGradient id="rx-flame" x1="0" y1="1" x2="0" y2="0">{stops([[0, '#FFF3B0', 1], [0.3, '#FFC23D', 1], [0.65, '#F9671A', 0.95], [1, '#C62A10', 0]])}</linearGradient>
    {Object.entries(GLOW).map(([k, c]) => <radialGradient key={k} id={`rx-glow-${k}`}><stop offset={0} stopColor="#fff" stopOpacity={1} /><stop offset={0.12} stopColor={c} stopOpacity={1} /><stop offset={0.3} stopColor={c} stopOpacity={0.42} /><stop offset={1} stopColor={c} stopOpacity={0} /></radialGradient>)}
  </defs>
);

/** A lamp with real bloom. */
export const Lamp: React.FC<{x?: number; y?: number; r: number; color: string; t?: number}> = ({x = 0, y = 0, r, color, t = 0}) => (
  <g><circle cx={x} cy={y} r={r * (4.6 + 0.25 * sway(t * 3, x))} fill={`url(#${glowId(color)})`} opacity={0.85} /><circle cx={x} cy={y} r={r * 0.62} fill="#fff" /></g>
);
export const Shadow: React.FC<{w: number; y?: number; h?: number; o?: number}> = ({w, y = 0, h = 16, o = 0.9}) => <ellipse cx={0} cy={y} rx={w} ry={h} fill="url(#rx-shadow)" opacity={o} />;

/** Swell line: sum of travelling waves, so it never looks like a repeated pattern. */
const swell = (y: number, amp: number, len: number, speed: number, t: number, seed: number) => {
  let d = '';
  for (let x = -20; x <= 1020; x += 20) {
    const v = Math.sin((x / len) * TAU + t * speed + seed) * 0.6 + Math.sin((x / (len * 0.47)) * TAU - t * speed * 0.8 + seed * 2) * 0.28 + Math.sin((x / (len * 0.21)) * TAU + t * speed * 1.7) * 0.12;
    d += `${d ? 'L' : 'M'} ${x} ${(y + amp * v).toFixed(1)} `;
  }
  return d;
};

export const HORIZON = 520;
/** Sky + open sea with depth: drifting clouds, layered swell, sun or moon glitter, haze at the horizon. */
export const SeaScape: React.FC<{night: boolean; t: number}> = ({night, t}) => {
  const id = night ? 'n' : 'd';
  const layers = 7;
  const lx = night ? 800 : 850;
  return (
    <g>
      <defs>
        <linearGradient id={`rx-sky-${id}`} x1="0" y1="0" x2="0" y2="1">{night ? stops([[0, '#040A1C', 1], [0.6, '#10224A', 1], [1, '#2B4470', 1]]) : stops([[0, '#2F7DBB', 1], [0.55, '#83BFE4', 1], [0.9, '#DCEBF0', 1], [1, '#F6E9D2', 1]])}</linearGradient>
        <linearGradient id={`rx-sea-${id}`} x1="0" y1="0" x2="0" y2="1">{night ? stops([[0, '#24406A', 1], [0.12, '#10294A', 1], [1, '#030B18', 1]]) : stops([[0, '#8FBFD2', 1], [0.1, '#3F8DB2', 1], [0.45, '#176089', 1], [1, '#07304F', 1]])}</linearGradient>
        <radialGradient id={`rx-sun-${id}`}>{night ? stops([[0, '#EAF1FF', 0.5], [0.3, '#9FB9E8', 0.16], [1, '#9FB9E8', 0]]) : stops([[0, '#FFFDF2', 1], [0.16, '#FFF2C6', 0.9], [0.4, '#FFE7A8', 0.3], [1, '#FFE7A8', 0]])}</radialGradient>
      </defs>
      <rect x={-40} y={-40} width={1080} height={HORIZON + 42} fill={`url(#rx-sky-${id})`} />
      {night ? Array.from({length: 70}, (_, i) => <circle key={i} cx={(i * 337.7) % 1000} cy={(i * i * 13.1) % 430} r={0.7 + (i % 4) * 0.45} fill="#fff" opacity={(0.35 + 0.3 * Math.sin(t * (1 + (i % 5) * 0.4) + i)) * (1 - ((i * i * 13.1) % 430) / 520)} />) : null}
      <circle cx={lx} cy={110} r={night ? 120 : 190} fill={`url(#rx-sun-${id})`} />
      {night ? <g><circle cx={lx} cy={110} r={30} fill="#EDF2FB" /><circle cx={lx - 8} cy={104} r={6} fill="#CBD6E8" opacity={0.7} /><circle cx={lx + 10} cy={118} r={4} fill="#CBD6E8" opacity={0.6} /></g> : null}
      {[[120, 150, 1.1, 5], [520, 90, 0.8, 8], [980, 230, 1.3, 4], [330, 290, 0.7, 3]].map(([cx, cy, s, v], i) => (
        <g key={i} transform={`translate(${((cx + t * v + 200) % 1400) - 200} ${cy}) scale(${s})`} opacity={night ? 0.1 : 0.72}>
          {[[-90, 8, 60, 20], [-40, -8, 70, 32], [20, -14, 80, 38], [80, 2, 70, 26], [0, 14, 140, 18]].map(([x, y, rx, ry], j) => <ellipse key={j} cx={x} cy={y} rx={rx} ry={ry} fill="url(#rx-cloud)" />)}
        </g>
      ))}
      <rect x={-40} y={HORIZON} width={1080} height={330} fill={`url(#rx-sea-${id})`} />
      {Array.from({length: layers}, (_, i) => {
        const p = i / (layers - 1);
        const y = HORIZON + 6 + 250 * p * p;
        const line = swell(y, 2 + 9 * p, 110 + 330 * p, 1.1 - 0.35 * p, t, i * 1.9);
        return <g key={i}><path d={`${line} L 1020 850 L -20 850 Z`} fill={night ? '#02101F' : '#04253F'} opacity={0.1} /><path d={line} fill="none" stroke={night ? '#A9C4F0' : '#FFFFFF'} strokeWidth={1 + 1.6 * p} opacity={(night ? 0.16 : 0.34) * (1 - 0.45 * p)} /></g>;
      })}
      {/* glitter path under the sun or moon */}
      {Array.from({length: 46}, (_, i) => {
        const p = ((i * 0.618) % 1);
        const y = HORIZON + 6 + 260 * p * p;
        const f = Math.max(0, Math.sin(t * (2 + (i % 5) * 0.5) + i * 2.4));
        return <ellipse key={i} cx={lx + (((i * 71) % 100) / 50 - 1) * (22 + 120 * p)} cy={y} rx={6 + 22 * p} ry={0.9 + 1.7 * p} fill={night ? '#DCE8FF' : '#FFF8E0'} opacity={f * (night ? 0.42 : 0.6)} />;
      })}
      <rect x={-40} y={HORIZON - 26} width={1080} height={40} fill={night ? '#5574A8' : '#FFFFFF'} opacity={night ? 0.1 : 0.22} />
    </g>
  );
};

/** True inside a picture in fog: the water at the hull takes the grey of the fog. */
export const InFog = createContext(false);

/** Water closing over a hull at its waterline (local coordinates: keel at y = 0). */
export const Waterline: React.FC<{half: number; draft: number; t: number; night?: boolean; wake?: boolean}> = ({half, draft, t, night, wake = true}) => {
  const fog = useContext(InFog);
  const y = -draft;
  let top = '';
  for (let i = 0; i <= 28; i++) {
    const x = -half * 1.16 + (i / 28) * half * 2.32;
    top += `${top ? 'L' : 'M'} ${x.toFixed(1)} ${(y + 2.4 * Math.sin(x / 26 + t * 2.3) + 1.4 * Math.sin(x / 11 - t * 3.1)).toFixed(1)} `;
  }
  return (
    <g>
      <path d={`${top} L ${half * 1.16} ${draft * 0.5} Q 0 ${draft * 1.5} ${-half * 1.16} ${draft * 0.5} Z`} fill={night ? '#0B2342' : fog ? '#7E9BA8' : '#1B6890'} opacity={0.6} />
      <path d={top} fill="none" stroke="#fff" strokeWidth={night ? 2 : 4} strokeLinecap="round" opacity={night ? 0.25 : 0.75} />
      {wake ? Array.from({length: 9}, (_, i) => { const k = (t * 0.55 + i / 9) % 1; return <ellipse key={i} cx={half * (0.98 - 1.95 * k)} cy={y + 3 + 7 * k + (i % 3)} rx={8 + 30 * k} ry={2 + 2.5 * k} fill="#fff" opacity={(night ? 0.12 : 0.42) * (1 - k)} />; }) : null}
    </g>
  );
};
