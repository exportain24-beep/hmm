// Fog for the side-view scenes (sea, night, deck): contrast fades with distance, the sun is gone, banks drift past the ship.
// Labels, marks and measurements are drawn after the fog, so they stay sharp. Pure gradients, no filters.
import React from 'react';
import type {ContentSpec, DiagramSpec} from '../../shared/types';
import {HORIZON, sway} from './realism';

const FOG = /\bfog(gy|bound)?\b|restricted visibility/i;
const OUTSIDE = ['sea', 'night', 'deck'];
export const isFoggy = (d: Pick<DiagramSpec, 'bg' | 'weather'>): boolean => d.weather === 'fog' && OUTSIDE.includes(d.bg ?? 'blueprint');

/** A video whose title or hook is about fog plays in fog: every outside picture without its own `weather` gets it. */
export const withWeather = (spec: ContentSpec): ContentSpec => {
  const h = spec.scenes[0];
  if (!FOG.test([spec.title, h?.heading, h?.label, h?.narration].filter(Boolean).join(' '))) return spec;
  return {...spec, scenes: spec.scenes.map((s) => (s.diagram && !s.diagram.weather && OUTSIDE.includes(s.diagram.bg ?? '') ? {...s, diagram: {...s.diagram, weather: 'fog' as const}} : s))};
};

const tone = (night: boolean) => (night ? {far: '#3A4A63', near: '#26344A', bank: '#7C8CA6'} : {far: '#C9D2D6', near: '#A9B6BC', bank: '#EDF1F2'});

/** Behind the ship: sky, sun and horizon disappear, only the water close by keeps a little colour. */
export const FogFar: React.FC<{night: boolean; t: number}> = ({night, t}) => {
  const c = tone(night);
  return (
    <g>
      <defs>
        <linearGradient id="fog-far" x1="0" y1="-40" x2="0" y2="840" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={c.near} stopOpacity={0.93} /><stop offset="0.45" stopColor={c.far} stopOpacity={0.97} /><stop offset={(HORIZON + 40) / 880} stopColor={c.far} stopOpacity={0.96} />
          <stop offset="0.74" stopColor={c.far} stopOpacity={0.5} /><stop offset="0.86" stopColor={c.far} stopOpacity={0.3} /><stop offset="1" stopColor={c.near} stopOpacity={0.12} />
        </linearGradient>
        <radialGradient id="fog-bank"><stop offset="0" stopColor={c.bank} stopOpacity={0.62} /><stop offset="0.55" stopColor={c.bank} stopOpacity={0.26} /><stop offset="1" stopColor={c.bank} stopOpacity={0} /></radialGradient>
        <linearGradient id="fog-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={c.far} stopOpacity={0.14} /><stop offset="0.45" stopColor={c.far} stopOpacity={0.2} /><stop offset="1" stopColor={c.far} stopOpacity={0.74} /></linearGradient>
      </defs>
      <rect x={-40} y={-40} width={1080} height={880} fill="url(#fog-far)" />
      <Banks t={t} list={[[180, 300, 420, 90, 7], [760, 210, 480, 110, 5], [420, 470, 520, 70, 10]]} o={night ? 0.4 : 0.7} />
    </g>
  );
};

/** In front of the ship: she pales towards the bow, thin banks drift along the water and hide parts of the hull. */
export const FogNear: React.FC<{night: boolean; t: number}> = ({night, t}) => (
  <g>
    <rect x={-40} y={-40} width={1080} height={880} fill="url(#fog-side)" opacity={night ? 0.7 : 1} />
    <Banks t={t} list={[[240, 575, 420, 40, 16], [860, 540, 420, 80, 12], [600, 600, 560, 44, 22], [980, 330, 300, 120, 9]]} o={night ? 0.5 : 0.95} />
  </g>
);

const Banks: React.FC<{t: number; o: number; list: number[][]}> = ({t, o, list}) => (
  <g>{list.map(([x, y, rx, ry, v], i) => {
    const span = 1000 + rx * 2;
    const cx = ((((x + rx + t * v) % span) + span) % span) - rx;
    return <ellipse key={i} cx={cx} cy={y + 5 * sway(t * 0.5, i)} rx={rx} ry={ry} fill="url(#fog-bank)" opacity={o * (0.9 + 0.1 * sway(t * 0.7, i * 2))} />;
  })}</g>
);
