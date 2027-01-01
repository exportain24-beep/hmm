// An engine cylinder cut open, moving: trunk-piston four-stroke (generator) or crosshead two-stroke (main engine, uniflow scavenged).
// Every part is placed by the crank angle, so piston, rod, valves, ports and gas always agree. 0 deg = piston at the top, start of the cycle.
import React from 'react';
import type {DiagramEl} from '../../shared/types';
import {FONT_HEAD} from '../theme';
import {smoother, sway} from './realism';

const ink = '#0B1A2C';
const rad = Math.PI / 180;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** Opens over `soft` degrees, closes over `soft` degrees. */
const lift = (d: number, open: number, close: number, soft = 34) => smoother((d - open) / soft) * (1 - smoother((d - close + soft) / soft));

const isTwo = (e: DiagramEl) => e.variant === '2stroke';
type Geo = {crank: number; r: number; rod: number; pin: number; crown: number; bore: number; head: number; liner: number; top: number};
// heights above the floor plates for a total height of 600
const FOUR: Geo = {crank: 112, r: 60, rod: 186, pin: 0, crown: 42, bore: 64, head: 412, liner: 226, top: 560};
const TWO: Geo = {crank: 90, r: 58, rod: 118, pin: 146, crown: 32, bore: 56, head: 454, liner: 290, top: 585};
const geo = (e: DiagramEl) => (isTwo(e) ? TWO : FOUR);
/** Height of the piston crown at a crank angle. */
export const crownAt = (e: DiagramEl, deg: number): number => {
  const g = geo(e);
  return g.crank + g.r * Math.cos(deg * rad) + Math.sqrt(g.rod ** 2 - (g.r * Math.sin(deg * rad)) ** 2) + g.pin + g.crown;
};
const WATER = 62; // water standing on the crown at level 1

export type CylinderRun = {deg: number; bend: number; water: number; spray?: boolean};
/** Crank angle, bent rod (0-1) and water left at scene time t. Strokes run on their spoken words, then the engine turns on by itself. */
export const cylinderAt = (e: DiagramEl, at: number, t: number, word: (w: string | undefined, after?: number) => number | null): CylinderRun => {
  const two = isTwo(e);
  const age = Math.max(0, t - at);
  if (e.level) {
    // barred over towards the top: with the cock open the water leaves through it, with the cock shut the piston stops against it
    const full = e.level * WATER;
    let stop = 200;
    while (stop < 359 && crownAt(e, stop) + full < geo(e).head) stop += 1;
    if (e.cock) {
      const go = word(e.strokes?.[0]) ?? at + 0.5; // the word on which she is turned and the water comes out
      const q = smoother((t - go + 0.5) / 3);
      const room = geo(e).head - crownAt(e, 200 + 154 * q);
      return {deg: 200 + 154 * q, bend: 0, water: q > 0.97 ? 0 : Math.min(full, room), spray: room < full && q < 0.96};
    }
    const k = smoother((age - 0.3) / 3.2);
    const b = e.bendOn ? word(e.bendOn) : null;
    return {deg: 200 + (stop - 200) * k, bend: b == null ? 0 : smoother((t - b) / 0.5), water: full};
  }
  const turn = two ? 0.42 : 0.72; // turns per second, slow enough to follow; the four-stroke is the fast one
  const run = (x: number) => 360 * turn * (x <= 0 ? 0 : x < 1 ? (x * x) / 2 : x - 0.5);
  const words: number[] = [];
  for (const w of e.strokes ?? []) { const q = word(w, words[words.length - 1] ?? 0); if (q == null) break; words.push(q); }
  const all = two ? 2 : 4;
  if (!words.length || words.length < (two ? 1 : all)) return {deg: 360 * turn * age + 20, bend: 0, water: 0};
  let deg = -run(words[0] - t); // she turns until the explanation starts and comes to rest at the top just for the first word
  let done = 0;
  words.slice(0, all).forEach((w, i) => {
    done = Math.min(w + 1.15, words[i + 1] ?? w + 1.15);
    deg += 180 * smoother((t - w) / Math.max(0.35, done - w));
  });
  if (two && words.length < 2) done += 1.6; // the gas exchange stays in view for a moment
  return {deg: deg + run(t - done), bend: 0, water: 0};
};

const Hatch: React.FC<{d: string; fill: string; id: string}> = ({d, fill, id}) => <g><path d={d} fill={fill} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" /><path d={d} fill={`url(#${id}h)`} /></g>;
const rect = (x: number, y: number, w: number, h: number) => `M ${x} ${-y} h ${w} v ${h} h ${-w} Z`; // y = height of the top edge
/** Arrows that travel along a duct. */
const Flow: React.FC<{pts: [number, number][]; t: number; o: number; c: string}> = ({pts, t, o, c}) => {
  if (o < 0.03) return null;
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  return <g opacity={o}>{[0, 1, 2, 3].map((n) => {
    const k = (t * 0.9 + n / 4) % 1;
    let s = k * total;
    let i = 0;
    while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
    const q = s / seg[i];
    const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q;
    const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q;
    const a = Math.atan2(-(pts[i + 1][1] - pts[i][1]), pts[i + 1][0] - pts[i][0]) / rad;
    return <path key={n} d="M -11 -8 L 1 0 L -11 8" transform={`translate(${x} ${-y}) rotate(${a})`} fill="none" stroke={c} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={Math.sin(Math.PI * k)} />;
  })}</g>;
};

export const NAMES4 = ['INTAKE', 'COMPRESSION', 'POWER', 'EXHAUST'];
export const NAMES2 = ['POWER', 'EXHAUST + AIR', 'COMPRESSION'];
/** Which row of the read-out is lit, and how many crankshaft turns this cycle has made (in halves). */
export const readout = (e: DiagramEl, deg: number): {row: number; turns: number} => {
  if (isTwo(e)) { const d = deg % 360; return {row: d < 112 ? 0 : d < 250 ? 1 : 2, turns: deg > 1 && d < 1 ? 1 : Math.round((d / 360) * 2) / 2}; }
  const d = deg > 0 && deg % 720 === 0 ? 720 : deg % 720;
  return {row: Math.min(3, Math.floor(Math.max(0, d - 0.5) / 180)), turns: Math.round((d / 360) * 2) / 2};
};

/** x = middle of the cylinder, y = floor. h = total height (600). */
export const CutCylinder: React.FC<{e: DiagramEl; run: CylinderRun; t: number; accent: string}> = ({e, run, t, accent}) => {
  const two = isTwo(e);
  const g = geo(e);
  const u = (e.h ?? 600) / 600;
  const id = `cy${Math.round(e.x)}-${Math.round(e.y)}`;
  const cast = e.color ?? '#3F7F78';
  const cut = mix(cast, '#DDE6E8', 0.42);
  const {bend, water} = run;
  const cyc = two ? 360 : 720;
  const d = ((run.deg % cyc) + cyc) % cyc;
  const a = run.deg * rad;
  const crown = crownAt(e, run.deg);
  const pin = crown - g.crown - g.pin; // gudgeon pin (four-stroke) or crosshead (two-stroke)
  const cx = g.r * Math.sin(a);
  const cy = g.crank + g.r * Math.cos(a);
  // valves: degrees after the start of the cycle
  const still = Math.abs(run.deg) < 1; // stands at the top: nothing flows yet
  const inl = two || still ? 0 : Math.max(lift(d, -24, 212), lift(d, 696, 940));
  const exh = two ? lift(d, 108, 252) : still ? 0 : Math.max(lift(d, 496, 738), lift(d, -224, 18));
  const portTop = 352;
  const ports = two ? clamp((portTop - crown) / 22) : 0;
  const fire = e.level ? 0 : two ? Math.max(smoother((d - 350) / 10), d < 90 ? 1 - smoother(d / 82) : 0) : d > 348 && d < 460 ? smoother((d - 348) / 12) * (1 - smoother((d - 372) / 82)) : 0;
  const squeeze = clamp(1 - (g.head - crown) / (2 * g.r));
  const burnt = two ? (d < 180 ? 1 - smoother((d - 130) / 50) : 0) : d > 360 && d < 720 ? 1 : 0;
  const gas = mix(mix('#BFE3F5', '#4B8FC4', squeeze), mix('#F2A24A', '#8D8A86', two ? smoother((d - 60) / 70) : smoother((d - 440) / 90)), burnt);
  const B = g.bore;
  const wall = 20;
  const body = two ? 118 : 138; // half width of the crankcase
  const bow = bend * 30;
  return (
    <g transform={`scale(${u}) translate(${0.6 * Math.sin(t * 41) * (e.level ? 0 : 1)} 0)`}>
      <defs>
        <pattern id={`${id}h`} width={11} height={11} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1={0} y1={0} x2={0} y2={11} stroke={ink} strokeOpacity={0.28} strokeWidth={2.4} /></pattern>
        <radialGradient id={`${id}f`} cx="0.5" cy="0" r="1"><stop offset="0" stopColor="#FFF8D8" /><stop offset="0.35" stopColor="#FFC53D" /><stop offset="0.75" stopColor="#F2661B" stopOpacity={0.9} /><stop offset="1" stopColor="#C62A10" stopOpacity={0.2} /></radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#33444F" /><stop offset="1" stopColor="#101A22" /></linearGradient>
        <clipPath id={`${id}b`}><rect x={-B} y={-g.head} width={B * 2} height={g.head - g.liner} /></clipPath>
      </defs>
      <ellipse cx={0} cy={4} rx={body * 1.35} ry={18} fill="url(#rx-shadow)" />
      {/* frame and crankcase, cut open in front */}
      <Hatch id={id} fill={cut} d={`M ${-body - 20} 0 V ${-(g.liner - 30)} L ${-B - wall - 16} ${-(g.liner + 8)} H ${B + wall + 16} L ${body + 20} ${-(g.liner - 30)} V 0 Z`} />
      <path d={`M ${-body} -14 V ${-(g.liner - 38)} L ${-B - 8} ${-(g.liner - 8)} H ${B + 8} L ${body} ${-(g.liner - 38)} V -14 Z`} fill={`url(#${id}c)`} stroke={ink} strokeWidth={2} />
      {/* lubricating oil in the sump */}
      <path d={`M ${-body} -14 V ${-26 - 2 * Math.sin(t * 3)} Q 0 ${-26 + 4 * Math.sin(t * 2.2)} ${body} ${-26 + 2 * Math.sin(t * 3)} V -14 Z`} fill="#B9892B" opacity={0.85} />
      <rect x={-body - 34} y={-12} width={body * 2 + 68} height={14} fill="#2C4A52" stroke={ink} strokeWidth={2} />
      {two ? <g>
        {/* crosshead guides, diaphragm with stuffing box, scavenge air space */}
        {[-1, 1].map((s) => <rect key={s} x={s * 46 - 7} y={-(g.liner - 26)} width={14} height={g.liner - 26 - 120} fill="#8FA0AA" stroke={ink} strokeWidth={2} />)}
        {[-1, 1].map((s) => <g key={s}><Hatch id={id} fill={cut} d={s < 0 ? rect(-176, 372, 176 - B - 10, 88) : rect(B + 10, 372, 176 - B - 10, 88)} /><path d={s < 0 ? rect(-164, 360, 164 - B - 8, 62) : rect(B + 8, 360, 164 - B - 8, 62)} fill="#5FB4E6" stroke={ink} strokeWidth={2} /></g>)}
      </g> : null}
      {/* liner with its cooling water space */}
      {[-1, 1].map((s) => <g key={s}>
        {two ? <rect x={s < 0 ? -B - wall - 16 : B + 8} y={-g.head + 6} width={wall + 8} height={g.head - 388} fill="#2F7FB8" stroke={ink} strokeWidth={2} /> : <g><Hatch id={id} fill={cut} d={rect(s < 0 ? -B - 46 : B, g.head, 46, g.head - g.liner)} /><rect x={s < 0 ? -B - 36 : B + 14} y={-g.head + 16} width={22} height={g.head - g.liner - 50} rx={6} fill="#2F7FB8" stroke={ink} strokeWidth={2} /></g>}
        <rect x={s < 0 ? -B - 11 : B} y={-g.head} width={11} height={g.head - g.liner} fill="#C3CDD3" stroke={ink} strokeWidth={2} />
        {two ? <g>{[0, 1].map((n) => <rect key={n} x={s < 0 ? -B - 13 : B - 2} y={-portTop + n * 13} width={15} height={9} fill="#BFE3F5" stroke={ink} strokeWidth={1.5} />)}</g> : null}
      </g>)}
      {/* the working space: gas, flame, water */}
      <g clipPath={`url(#${id}b)`}>
        <rect x={-B} y={-g.head} width={B * 2} height={g.head - g.liner + 4} fill="#1A242C" />
        <rect x={-B} y={-g.head} width={B * 2} height={Math.max(0, g.head - crown)} fill={gas} />
        {fire > 0.02 ? <rect x={-B} y={-g.head} width={B * 2} height={Math.max(8, g.head - crown)} fill={`url(#${id}f)`} opacity={fire * (0.92 + 0.08 * sway(t * 9, 2))} /> : null}
        {two && ports > 0.05 ? <g><Flow t={t} o={ports} c="#1F6FA8" pts={[[-34, portTop - 16], [-30, g.head - 50], [-8, g.head - 12]]} /><Flow t={t + 0.13} o={ports} c="#1F6FA8" pts={[[34, portTop - 16], [30, g.head - 50], [8, g.head - 12]]} /></g> : null}
        {water > 0.5 ? <g><rect x={-B} y={-(crown + water)} width={B * 2} height={water} fill="#1E88D2" /><path d={`M ${-B} ${-(crown + water)} Q ${-B / 2} ${-(crown + water) - 4 * Math.sin(t * 4)} 0 ${-(crown + water)} T ${B} ${-(crown + water)}`} fill="none" stroke="#DFF3FF" strokeWidth={4} /></g> : null}
      </g>
      {two ? <g><Flow t={t} o={ports} c="#F4FAFF" pts={[[-156, 330], [-B - 4, 342]]} /><Flow t={t} o={ports} c="#F4FAFF" pts={[[156, 330], [B + 4, 342]]} /></g> : null}
      {/* piston with rings; crosshead engines carry it on a piston rod */}
      {two ? <g><rect x={-8} y={-(crown - g.crown + 4)} width={16} height={g.pin} fill="#D5DCE1" stroke={ink} strokeWidth={2} /><rect x={-8} y={-(crown - g.crown + 4)} width={16} height={g.pin} fill="url(#rx-cyl)" /></g> : null}
      {two ? <g><Hatch id={id} fill={cut} d={rect(-B - wall - 14, g.liner + 6, B + wall, 16)} /><Hatch id={id} fill={cut} d={rect(14, g.liner + 6, B + wall, 16)} />{[-1, 1].map((s) => <rect key={s} x={s < 0 ? -20 : 8} y={-g.liner - 12} width={12} height={28} rx={2} fill="#C6A23A" stroke={ink} strokeWidth={2} />)}</g> : null}
      <path d={`M ${-B + 2} ${-crown + 5} Q 0 ${-crown - 3} ${B - 2} ${-crown + 5} V ${-crown + (two ? g.crown : g.crown + 34)} H ${-B + 2} Z`} fill="#AAB5BD" stroke={ink} strokeWidth={2.5} />
      <path d={`M ${-B + 2} ${-crown + 5} Q 0 ${-crown - 3} ${B - 2} ${-crown + 5} V ${-crown + (two ? g.crown : g.crown + 34)} H ${-B + 2} Z`} fill="url(#rx-cyl)" />
      {[11, 18, 25].map((q) => <rect key={q} x={-B + 1} y={-crown + q} width={B * 2 - 2} height={3.6} fill="#27323A" />)}
      {/* connecting rod and crank */}
      <circle cx={0} cy={-g.crank} r={g.r + 30} fill="#000" opacity={0.18} />
      <g transform={`translate(0 ${-g.crank}) rotate(${run.deg})`}>
        <path d={`M -22 8 L -17 ${-g.r - 10} A 17 17 0 0 1 17 ${-g.r - 10} L 22 8 L 46 34 A 58 58 0 0 1 -46 34 Z`} fill="#6E7D88" stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
        <circle r={19} fill="#C3CDD3" stroke={ink} strokeWidth={2.5} /><circle r={19} fill="url(#rx-ball)" />
      </g>
      {(() => {
        const [x1, y1, x2, y2] = [cx, -cy, 0, -pin];
        const len = Math.hypot(x2 - x1, y2 - y1);
        const [nx, ny] = [-(y2 - y1) / len, (x2 - x1) / len];
        const m = [(x1 + x2) / 2 + nx * bow * 2, (y1 + y2) / 2 + ny * bow * 2];
        const p = `M ${x1} ${y1} Q ${m[0]} ${m[1]} ${x2} ${y2}`;
        return <g fill="none" strokeLinecap="round"><path d={p} stroke={ink} strokeWidth={27} /><path d={p} stroke={bend > 0.2 ? '#E2564A' : '#98A6B0'} strokeWidth={22} /><path d={p} stroke="#fff" strokeOpacity={0.35} strokeWidth={6} />
          <circle cx={x1} cy={y1} r={21} fill="#7C8B96" stroke={ink} strokeWidth={2.5} /><circle cx={x1} cy={y1} r={9} fill="#D9E0E4" stroke={ink} strokeWidth={2} /></g>;
      })()}
      {two ? <g><rect x={-38} y={-pin - 17} width={76} height={34} rx={5} fill="#7C8B96" stroke={ink} strokeWidth={2.5} /><rect x={-38} y={-pin - 17} width={76} height={34} rx={5} fill="url(#rx-cylv)" opacity={0.7} /></g> : null}
      <circle cx={0} cy={-pin} r={two ? 12 : 15} fill="#D9E0E4" stroke={ink} strokeWidth={2.5} /><circle cx={0} cy={-pin} r={5} fill="#5B6973" />
      {/* cylinder head, ducts, valves, injector */}
      {two ? <g>
        <Hatch id={id} fill={cut} d={`M ${-B - 30} ${-g.head} V ${-g.head - 34} H -52 V ${-g.head - 78} H 52 V ${-g.head - 92} H 150 V ${-g.head - 30} H ${B + 30} V ${-g.head} Z`} />
        <path d={`M -30 ${-g.head} V ${-g.head - 40} Q -30 ${-g.head - 64} 0 ${-g.head - 68} L 152 ${-g.head - 80} V ${-g.head - 42} L 44 ${-g.head - 34} Q 30 ${-g.head - 30} 30 ${-g.head} Z`} fill={mix('#39434A', '#8D8A86', exh)} stroke={ink} strokeWidth={2} />
        <Flow t={t} o={exh} c="#FFD9A0" pts={[[0, g.head + 14], [20, g.head + 48], [140, g.head + 61]]} />
        {(e.cock != null ? [1] : [-1, 1]).map((s) => <g key={s} transform={`translate(${s * (B + 2)} ${-g.head - 24}) rotate(${s * 34})`}><rect x={-6} y={-30} width={12} height={46} fill="#C6A23A" stroke={ink} strokeWidth={2} /></g>)}
        <Valve x={0} head={g.head} lift={exh * 17} r={29} stem={104} c="#C94A3A" />
      </g> : <g>
        <Hatch id={id} fill={cut} d={rect(-B - 46, g.head + 62, (B + 46) * 2, 62)} />
        <path d={`M -52 ${-g.head} Q -50 ${-g.head - 34} ${-B - 48} ${-g.head - 46} V ${-g.head - 14} Q -26 ${-g.head - 14} -14 ${-g.head} Z`} fill={mix('#2C4A5E', '#7CC4EA', inl)} stroke={ink} strokeWidth={2} />
        <path d={`M 52 ${-g.head} Q 50 ${-g.head - 34} ${B + 48} ${-g.head - 46} V ${-g.head - 14} Q 26 ${-g.head - 14} 14 ${-g.head} Z`} fill={mix('#39434A', '#9A958E', exh)} stroke={ink} strokeWidth={2} />
        <Flow t={t} o={inl} c="#F4FAFF" pts={[[-B - 84, g.head + 30], [-60, g.head + 28], [-32, g.head - 8], [-26, g.head - 60]]} />
        <Flow t={t} o={exh} c="#FFD9A0" pts={[[26, g.head - 50], [32, g.head + 2], [62, g.head + 28], [B + 88, g.head + 32]]} />
        <Valve x={-33} head={g.head} lift={inl * 17} r={22} stem={110} c="#3E8FC4" /><Valve x={33} head={g.head} lift={exh * 17} r={22} stem={110} c="#C94A3A" />
        <path d={`M -7 ${-g.head - 4} L -7 ${-g.head - 92} H 7 L 7 ${-g.head - 4} L 0 ${-g.head + 7} Z`} fill="#C6A23A" stroke={ink} strokeWidth={2} />
      </g>}
      {/* fuel spray just before the top */}
      {!e.level && fire > 0.02 && fire < 0.98 && (two ? d > 300 : d < 372) ? <path d={`M 0 ${-g.head} L ${-B * 0.7} ${-g.head + 26} M 0 ${-g.head} L ${B * 0.7} ${-g.head + 26}`} stroke="#FFF3B0" strokeWidth={6} strokeLinecap="round" opacity={0.9} /> : null}
      {/* indicator cock on the cylinder cover */}
      {e.cock != null ? <g transform={`translate(${-B - 30} ${-g.head - (two ? 14 : 62)})`}>
        <path d={two ? 'M 30 0 H -26' : 'M 0 0 V -16 H -40'} fill="none" stroke="#C6A23A" strokeWidth={12} /><g transform={two ? 'translate(-26 0)' : 'translate(-40 -16)'}><circle r={11} fill="#C6A23A" stroke={ink} strokeWidth={2} /><rect x={-4} y={-30} width={8} height={30} fill="#C94A3A" stroke={ink} strokeWidth={1.5} transform={`rotate(${e.cock ? -90 : 0})`} />
          {e.cock ? Array.from({length: 16}, (_, i) => { const k = (t * 1.9 + i / 16) % 1; const wet = run.spray ? 1 : 0; const on = e.level ? wet : clamp(squeeze * 1.6 - 0.4); return <circle key={i} cx={-14 - 120 * k} cy={(wet ? 74 * k * k : -10 * k) + ((i * 37) % 23 - 11) * k * 1.3} r={wet ? 6.5 - 3 * k : 7 + 13 * k} fill={wet ? '#7CCBFA' : '#DDE6EA'} opacity={on * (1 - k) * (wet ? 1 : 0.5)} />; }) : null}</g>
      </g> : null}
      {bend > 0.05 ? <circle cx={cx / 2 + bow} cy={-(cy + pin) / 2} r={62 + 5 * Math.sin(t * 6)} fill="none" stroke="#EF4444" strokeWidth={8} opacity={bend} /> : null}
      {e.strokes?.length && !e.level ? <ReadOut e={e} deg={run.deg} accent={accent} x={two ? 200 : 176} /> : null}
    </g>
  );
};

const Valve: React.FC<{x: number; head: number; lift: number; r: number; stem: number; c: string}> = ({x, head, lift: l, r, stem, c}) => (
  <g>
    <g transform={`translate(${x} ${-head + l})`}><path d={`M ${-r} 0 Q -6 -6 -4.5 -24 V ${-stem} H 4.5 V -24 Q 6 -6 ${r} 0 V 6 H ${-r} Z`} fill="#D5DCE1" stroke={ink} strokeWidth={2} /><rect x={-14} y={-stem - 6} width={28} height={10} rx={3} fill={c} stroke={ink} strokeWidth={2} /></g>
    {[0, 1, 2, 3].map((i) => { const a = head + 66; const b = head + stem - l; const y = a + ((b - a) * (i + 0.5)) / 4; return <path key={i} d={`M ${x - 12} ${-y + 3} L ${x + 12} ${-y - 3}`} stroke="#9FB0BB" strokeWidth={4} strokeLinecap="round" />; })}
  </g>
);

/** The strokes as a list, the running one lit, with the crankshaft turns of this cycle below. */
const ReadOut: React.FC<{e: DiagramEl; deg: number; accent: string; x: number}> = ({e, deg, accent, x}) => {
  const names = isTwo(e) ? NAMES2 : NAMES4;
  const {row} = readout(e, deg);
  const cycle = isTwo(e) ? 1 : 2;
  const turns = deg < 0 ? 0 : deg >= cycle * 360 - 1 ? cycle : readout(e, deg).turns; // one full cycle counted: the answer stays there
  return (
    <g transform={`translate(${x} ${-400})`} fontFamily={FONT_HEAD} fontWeight={800}>
      {names.map((n, i) => { const on = i === row && deg > 0.5; return <g key={n} transform={`translate(0 ${i * 60})`}><rect width={264} height={50} rx={10} fill={on ? accent : '#0B1A2C'} opacity={on ? 1 : 0.72} stroke="#FFFFFF" strokeOpacity={on ? 0.9 : 0.25} strokeWidth={2.5} /><text x={18} y={35} fontSize={28} fill={on ? '#06202B' : '#C9D6E0'}>{`${i + 1} ${n}`}</text></g>; })}
      <g transform={`translate(0 ${names.length * 60 + 52})`}><text fontSize={54} fill="#FDE047" stroke={ink} strokeWidth={5} paintOrder="stroke">{turns.toFixed(1).replace('.0', '')}<tspan fontSize={28} dx={10}>{turns === 1 || turns === 0.5 ? 'CRANK TURN' : 'CRANK TURNS'}</tspan></text></g>
    </g>
  );
};
