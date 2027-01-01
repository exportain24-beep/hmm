// "diagram" scene: a detailed, ship-related 2D explainer drawn from a list of elements on a 1000x800 canvas.
// Each element appears on the spoken word in its "on" field, so the picture builds up exactly as the voice explains.
import React, {useContext} from 'react';
import {AbsoluteFill} from 'remotion';
import type {ContentSpec, DiagramEl, DiagramSpec, SceneSpec, SceneTiming} from '../../shared/types';
import {Carried, Title, useScene, type SceneProps} from '../components/SceneShell';
import {C, clamp01, FONT_BODY, FONT_HEAD} from '../theme';
import {ChartGround} from './chart';
import {Cylinders, WatertightDoor} from './equipment';
import {CutCylinder, cylinderAt, type CylinderRun} from './cylinder';
import {badgeWidth, dimPlate, keepIn, viewAt, viewKeys} from './framing';
import {sectionSize, ShipSection} from './section';
import {FogFar, FogNear, isFoggy} from './weather';
import {glowId, InFog, Lamp, RealismDefs, SeaScape, Shadow, smoother, springy, sway, Waterline} from './realism';

const VW = 1000;
const VH = 800;
const ink = '#0B1A2C';
const ease = smoother;
/** Text colour for a coloured plate: dark on light colours, white on red, blue and other deep ones. */
const inkOn = (c: string): string => {
  const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c) ? c.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3') : 'ffffff';
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.3 * r + 0.59 * g + 0.11 * b < 0.52 ? '#FFFFFF' : ink;
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');

/** Things that explain a picture but are no picture themselves. */
const NOTES = ['arrow', 'dim', 'label', 'text', 'zone', 'ring', 'tick', 'cross', 'badge', 'value', 'path', 'eq', 'doc'];
export const isObject = (e: DiagramEl) => !NOTES.includes(e.type);

/** Time (scene-local seconds) of each element's "on" word, matched in narration order. When every drawn object waits for a word
 *  later than the first second, the first one stands there from the start: the voice never talks over an empty panel. */
export const diagramTimes = (els: DiagramEl[], timing: SceneTiming): number[] => {
  const times = spokenTimes(els, timing);
  if (els.some((e, i) => times[i] < 1 && isObject(e))) return times;
  const objects = els.map((e, i) => (isObject(e) ? i : -1)).filter((i) => i >= 0);
  if (!objects.length) return times;
  const first = objects.reduce((a, b) => (times[b] < times[a] ? b : a));
  // things named on the same word belong together (a stack, a pair of pumps)
  return times.map((x, i) => (isObject(els[i]) && Math.abs(x - times[first]) < 0.05 ? 0.15 : x));
};
const spokenTimes = (els: DiagramEl[], timing: SceneTiming): number[] => {
  let from = 0;
  return els.map((e, i) => {
    if (!e.on) return 0.15 + i * 0.04;
    const target = norm(e.on.split(/\s+/)[0] ?? '');
    const w = timing.words.find((x) => x.start - timing.start >= from - 1e-6 && norm(x.text) === target);
    const at = w ? w.start - timing.start : from + 0.5;
    from = at;
    return Math.max(0, at - 0.08);
  });
};
const wordTime = (word: string | undefined, timing: SceneTiming, after = 0): number | null => {
  if (!word) return null;
  const target = norm(word.split(/\s+/)[0] ?? '');
  const w = timing.words.find((x) => x.start - timing.start >= after - 1e-6 && norm(x.text) === target);
  return w ? w.start - timing.start : null;
};

// ---------- backgrounds ----------
const Backdrop: React.FC<{bg: string; t: number; coast?: string; elements: DiagramEl[]}> = ({bg, t, coast, elements}) => {
  if (bg === 'sea' || bg === 'night') return <SeaScape night={bg === 'night'} t={t} />;
  if (bg === 'chart') return <ChartGround coast={coast} elements={elements} />;
  if (bg === 'engine') return (
    <g>
      <defs>
        <linearGradient id="dbulk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2C3E4E" /><stop offset="0.6" stopColor="#1C2A37" /><stop offset="1" stopColor="#121C26" /></linearGradient>
        <linearGradient id="dfloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3A4C5B" /><stop offset="1" stopColor="#18242F" /></linearGradient>
        <radialGradient id="dlamp"><stop offset="0" stopColor="#FFE9B8" stopOpacity="0.34" /><stop offset="1" stopColor="#FFE9B8" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={-40} y={-40} width={VW + 80} height={VH + 80} fill="url(#dbulk)" />
      {[100, 300, 500, 700, 900].map((x) => <g key={x}><rect x={x - 11} y={-40} width={22} height={740} fill="#2A3A48" /><rect x={x - 11} y={-40} width={22} height={740} fill="url(#rx-cyl)" opacity={0.7} /></g>)}
      {[210, 455].map((y) => <g key={y}>{Array.from({length: 26}, (_, i) => <circle key={i} cx={20 + i * 40} cy={y} r={2.6} fill="#0E1720" />)}<line x1={-40} x2={1040} y1={y + 7} y2={y + 7} stroke="#0E1720" strokeWidth={2} /></g>)}
      {[[34, 24, '#6B7F3C'], [66, 16, '#8A4B3A']].map(([y, h, c]) => <g key={String(y)}><rect x={-40} y={Number(y)} width={1080} height={Number(h)} fill={String(c)} /><rect x={-40} y={Number(y)} width={1080} height={Number(h)} fill="url(#rx-cylv)" /></g>)}
      <rect x={-40} y={700} width={1080} height={140} fill="url(#dfloor)" />
      {Array.from({length: 30}, (_, i) => <line key={i} x1={500 + (i - 14.5) * 40} y1={700} x2={500 + (i - 14.5) * 66} y2={840} stroke="#0F1922" strokeOpacity={0.6} strokeWidth={2} />)}
      {[715, 738, 772].map((y) => <line key={y} x1={-40} x2={1040} y1={y} y2={y} stroke="#0F1922" strokeOpacity={0.5} strokeWidth={2} />)}
      {[200, 800].map((x, i) => <circle key={x} cx={x} cy={90} r={360} fill="url(#dlamp)" opacity={0.92 + 0.08 * sway(t * 2, i)} />)}
    </g>
  );
  if (bg === 'deck') return (
    <g>
      <SeaScape night={false} t={t} />
      <defs><linearGradient id="ddeck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7E9B84" /><stop offset="0.3" stopColor="#5C7C64" /><stop offset="1" stopColor="#36503F" /></linearGradient></defs>
      <rect x={-40} y={430} width={VW + 80} height={420} fill="url(#ddeck)" />
      {Array.from({length: 17}, (_, i) => <line key={i} x1={500 + (i - 8) * 75} y1={432} x2={500 + (i - 8) * 170} y2={840} stroke="#2C4435" strokeOpacity={0.45} strokeWidth={2} />)}
      {[455, 500, 575, 690].map((y) => <line key={y} x1={-40} x2={1040} y1={y} y2={y} stroke="#2C4435" strokeOpacity={0.35} strokeWidth={2} />)}
      {/* bulwark rail */}
      {[352, 378, 404].map((y) => <g key={y}><rect x={-40} y={y} width={1080} height={6} fill="#EEF2F4" /><rect x={-40} y={y} width={1080} height={6} fill="url(#rx-cylv)" /></g>)}
      {Array.from({length: 12}, (_, i) => <g key={i}><rect x={i * 92 - 10} y={350} width={8} height={84} fill="#EEF2F4" /><rect x={i * 92 - 10} y={350} width={8} height={84} fill="url(#rx-cyl)" /></g>)}
      <rect x={-40} y={426} width={1080} height={12} fill="#DDE4E7" /><rect x={-40} y={438} width={1080} height={26} fill="#000" opacity={0.14} />
    </g>
  );
  // blueprint (default)
  return (
    <g>
      <defs><radialGradient id="dblue" cx="0.5" cy="0.4" r="0.8"><stop offset="0" stopColor="#1B4B7C" /><stop offset="0.6" stopColor="#0E2D50" /><stop offset="1" stopColor="#071A31" /></radialGradient></defs>
      <rect x={-40} y={-40} width={VW + 80} height={VH + 80} fill="url(#dblue)" />
      <rect x={((t * 90) % 1900) - 500} y={-40} width={260} height={VH + 80} fill="url(#rx-glass)" opacity={0.18} transform="skewX(-14)" />
      {Array.from({length: 21}, (_, i) => <line key={i} x1={i * 50} y1={0} x2={i * 50} y2={VH} stroke="#FFFFFF" strokeOpacity={i % 4 ? 0.05 : 0.12} />)}
      {Array.from({length: 17}, (_, i) => <line key={i} x1={0} y1={i * 50} x2={VW} y2={i * 50} stroke="#FFFFFF" strokeOpacity={i % 4 ? 0.05 : 0.12} />)}
    </g>
  );
};

// ---------- shapes (drawn at local origin, scaled by s) ----------
type Draw = (e: DiagramEl & {_bg?: string; _heel?: number; _run?: CylinderRun}, k: number, t: number, accent: string) => React.ReactNode;

const Shaded: React.FC<{d: string; fill: string; shade?: string; sw?: number}> = ({d, fill, shade = 'rx-shade', sw = 2}) => <g><path d={d} fill={fill} stroke={ink} strokeWidth={sw} strokeOpacity={0.75} strokeLinejoin="round" /><path d={d} fill={`url(#${shade})`} /></g>;
const box = (x: number, y: number, w: number, h: number) => `M ${x} ${y} h ${w} v ${h} h ${-w} Z`;

/** Ship seen from her starboard side: BOW ON THE RIGHT (+x), accommodation and funnel AFT (left), keel at y = 0. */
const shipSide = (variant: string, len: number, color: string, t: number, bg?: string) => {
  const L = len;
  const H = L * 0.16;
  const small = variant === 'pilotboat' || variant === 'tug';
  const sheer = small ? 1.35 : 1.18;
  const hull = `M ${-L / 2} ${-H} L ${L * 0.36} ${-H} Q ${L * 0.44} ${-H * 1.02} ${L / 2} ${-H * sheer} Q ${L * 0.475} ${-H * 0.6} ${L * 0.46} ${-H * 0.3} ${small ? '' : `Q ${L * 0.495} ${-H * 0.24} ${L * 0.49} ${-H * 0.12} L ${L * 0.47} 0 `}L ${L * 0.44} 0 L ${-L * 0.43} 0 Q ${-L * 0.47} ${-H * 0.2} ${-L / 2} ${-H * 0.42} Z`;
  const deckY = -H;
  const afloat = bg === 'sea' || bg === 'night' || bg === 'deck';
  const boot = -H * 0.32;
  const x0 = small ? -L * 0.18 : -L * 0.47;
  const w = small ? L * 0.36 : L * 0.12;
  const h = small ? H * 1.0 : H * 1.45;
  const floors = small ? 2 : 5;
  const cid = `rx-hull-${variant}-${Math.round(L)}`;
  let cargo: React.ReactNode = null;
  if (variant === 'container') {
    const cols = ['#B3402F', '#2B63A3', '#C98E27', '#2F7A4C', '#7A4C8C', '#C4C9CF'];
    const cw = L * 0.052;
    const ch = H * 0.3;
    cargo = Array.from({length: 14}, (_, c) => Array.from({length: c > 11 ? 2 : 4}, (_, r) => { const x = -L * 0.33 + c * cw * 1.04; const y = deckY - (r + 1) * ch; return <g key={`${c}-${r}`}><rect x={x} y={y} width={cw} height={ch * 0.96} fill={cols[(c * 5 + r * 3) % 6]} stroke={ink} strokeWidth={1} strokeOpacity={0.6} />{[1, 2, 3, 4].map((q) => <line key={q} x1={x + (q * cw) / 5} x2={x + (q * cw) / 5} y1={y + 1} y2={y + ch * 0.92} stroke="#000" strokeOpacity={0.22} strokeWidth={1} />)}<rect x={x} y={y} width={cw} height={ch * 0.96} fill="url(#rx-shade)" opacity={0.8} /></g>; }));
  } else if (variant === 'tanker') {
    cargo = <g><rect x={-L * 0.33} y={deckY - H * 0.12} width={L * 0.7} height={H * 0.07} fill="#A9B2BA" /><rect x={-L * 0.33} y={deckY - H * 0.12} width={L * 0.7} height={H * 0.07} fill="url(#rx-cylv)" />{Array.from({length: 7}, (_, i) => <rect key={i} x={-L * 0.3 + i * L * 0.1} y={deckY - H * 0.34} width={L * 0.008} height={H * 0.34} fill="#C94A3A" />)}<g transform={`translate(${L * 0.03} ${deckY})`} stroke="#D9DEE3" strokeWidth={Math.max(2, L * 0.007)} fill="none"><path d={`M 0 0 V ${-H * 0.85} L ${L * 0.1} ${-H * 0.5} M 0 ${-H * 0.6} L ${L * 0.05} ${-H * 0.67}`} /></g></g>;
  } else if (variant === 'bulk' || variant === 'general') {
    cargo = <g>{Array.from({length: 6}, (_, i) => <Shaded key={i} d={box(-L * 0.32 + i * L * 0.115, deckY - H * 0.2, L * 0.09, H * 0.2)} fill="#8C4634" sw={1.5} />)}{variant === 'general' ? [0, 1, 2].map((i) => <g key={i} transform={`translate(${-L * 0.217 + i * L * 0.23} ${deckY})`}><rect x={-L * 0.008} y={-H * 0.8} width={L * 0.016} height={H * 0.8} fill="#E3B23A" /><rect x={-L * 0.008} y={-H * 0.8} width={L * 0.016} height={H * 0.8} fill="url(#rx-cyl)" /><path d={`M 0 ${-H * 0.74} L ${L * 0.095} ${-H * 0.52}`} stroke="#E3B23A" strokeWidth={Math.max(2.5, L * 0.009)} /></g>) : null}</g>;
  }
  const bob = afloat ? 2.4 * sway(t * 1.2, L) : 0;
  return (
    <g transform={`translate(0 ${bob}) rotate(${afloat ? 0.45 * sway(t * 0.9, L + 2) : 0})`}>
      <defs><clipPath id={cid}><path d={hull} /></clipPath></defs>
      {/* funnel + heat haze */}
      {small ? null : <g>{Array.from({length: 6}, (_, i) => { const k = (t * 0.22 + i / 6) % 1; return <ellipse key={i} cx={x0 + w * 0.2 - L * 0.16 * k} cy={deckY - h - H * 0.7 - H * 0.55 * k} rx={L * (0.012 + 0.05 * k)} ry={L * (0.01 + 0.028 * k)} fill="url(#rx-puff)" opacity={0.42 * (1 - k)} />; })}<Shaded d={`M ${x0 + w * 0.06} ${deckY - h * 0.7} L ${x0 + w * 0.1} ${deckY - h - H * 0.5} L ${x0 + w * 0.34} ${deckY - h - H * 0.5} L ${x0 + w * 0.42} ${deckY - h * 0.7} Z`} fill="#C8402F" shade="rx-cyl" /><rect x={x0 + w * 0.09} y={deckY - h - H * 0.5} width={w * 0.26} height={H * 0.12} fill="#1B232C" /></g>}
      {cargo}
      {/* accommodation block */}
      <Shaded d={box(x0, deckY - h, w, h)} fill="#EEF1F3" shade="rx-side" />
      {Array.from({length: floors}, (_, f) => { const fh = h / floors; const y = deckY - h + f * fh; const n = small ? 5 : 4; return <g key={f}><line x1={x0} x2={x0 + w} y1={y + fh} y2={y + fh} stroke="#7F8C98" strokeWidth={1.4} />{Array.from({length: n}, (_, i) => <rect key={i} x={x0 + (w * (i + 0.24)) / n} y={y + fh * 0.26} width={(w * 0.52) / n} height={fh * (f === 0 ? 0.5 : 0.36)} fill="url(#rx-window)" />)}</g>; })}
      {small ? null : <g><Shaded d={box(x0 - w * 0.05, deckY - h - H * 0.09, w * 1.22, H * 0.09)} fill="#F7F9FA" sw={1.5} /><rect x={x0 + w * 0.68} y={deckY - h - H * 0.55} width={L * 0.006} height={H * 0.5} fill="#DDE3E8" /></g>}
      <g transform={`translate(${x0 + w * (small ? 0.5 : 0.7)} ${deckY - h - H * (small ? 0.35 : 0.56)})`}>{small ? <rect x={-1.5} y={0} width={3} height={H * 0.35} fill="#DDE3E8" /> : null}<rect x={-L * 0.03 * Math.cos(t * 2.4)} y={-3} width={Math.abs(L * 0.06 * Math.cos(t * 2.4)) || 1} height={4} fill="#F8FAFC" transform={Math.cos(t * 2.4) < 0 ? 'scale(-1 1)' : undefined} /></g>
      {/* hull: paint, plating, weathering, boot-topping, light */}
      <path d={hull} fill={color} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
      <g clipPath={`url(#${cid})`}>
        <rect x={-L / 2} y={boot} width={L} height={-boot} fill="#8E2F25" />
        <rect x={-L / 2} y={boot - H * 0.03} width={L} height={H * 0.04} fill="#E9EDF0" opacity={0.85} />
        {Array.from({length: 13}, (_, i) => <line key={i} x1={-L * 0.46 + i * L * 0.075} x2={-L * 0.46 + i * L * 0.075} y1={-H * 1.3} y2={0} stroke="#000" strokeOpacity={0.16} strokeWidth={1.2} />)}
        {[0.62, 0.82].map((q) => <line key={q} x1={-L / 2} x2={L / 2} y1={-H * q} y2={-H * q} stroke="#fff" strokeOpacity={0.07} strokeWidth={1.4} />)}
        {Array.from({length: 9}, (_, i) => <rect key={i} x={-L * 0.42 + ((i * 0.618) % 1) * L * 0.84} y={-H * (0.98 - (i % 3) * 0.1)} width={L * 0.004} height={H * (0.18 + 0.12 * (i % 4))} fill="#8A5230" opacity={0.28} />)}
        <path d={hull} fill="url(#rx-shade)" /><rect x={-L / 2} y={-H * 1.4} width={L} height={H * 1.4} fill="url(#rx-side)" opacity={0.55} />
        {Array.from({length: 5}, (_, i) => <rect key={`d${i}`} x={L * 0.415} y={-H * (0.42 + i * 0.09)} width={L * 0.012} height={1.6} fill="#fff" opacity={0.8} />)}
        <ellipse cx={L * 0.4} cy={-H * 0.86} rx={L * 0.007} ry={L * 0.009} fill="#0B1220" />
      </g>
      {/* deck rail */}
      {small ? null : <g stroke="#E6EBEF" strokeWidth={1.3} opacity={0.85}><line x1={L * 0.36} x2={L * 0.485} y1={-H * 1.12} y2={-H * 1.3} />{[0.37, 0.4, 0.43, 0.46, 0.483].map((q) => <line key={q} x1={L * q} x2={L * q} y1={-H * (1.0 + Math.max(0, q - 0.4) * 1.8)} y2={-H * (1.13 + Math.max(0, q - 0.37) * 1.45)} />)}</g>}
      {variant === 'pilotboat' ? <text x={-L * 0.36} y={-H * 0.5} fontFamily={FONT_HEAD} fontWeight={800} fontSize={H * 0.42} fill="#fff">PILOT</text> : null}
      {afloat ? <Waterline half={L / 2} draft={H * 0.26} t={t} night={bg === 'night'} /> : null}
    </g>
  );
};

const shipTop = (len: number, color: string) => {
  const L = len;
  const B = L * 0.18;
  const hull = `M ${L / 2} 0 Q ${L * 0.34} ${-B / 2} ${L * 0.15} ${-B / 2} L ${-L * 0.46} ${-B / 2} Q ${-L / 2} ${-B / 2} ${-L / 2} ${-B * 0.3} L ${-L / 2} ${B * 0.3} Q ${-L / 2} ${B / 2} ${-L * 0.46} ${B / 2} L ${L * 0.15} ${B / 2} Q ${L * 0.34} ${B / 2} ${L / 2} 0 Z`;
  return (
    <g>
      <path d={hull} fill="#000" opacity={0.22} transform={`translate(${L * 0.012} ${L * 0.02})`} />
      <path d={hull} fill={color} stroke={ink} strokeWidth={2.5} />
      <path d={hull} fill="#7C4436" transform="scale(0.95 0.86)" /><path d={hull} fill="url(#rx-shade)" />
      {Array.from({length: 5}, (_, i) => <g key={i}><rect x={-L * 0.2 + i * L * 0.105} y={-B * 0.28} width={L * 0.085} height={B * 0.56} fill="#4F6F8C" stroke={ink} strokeWidth={1.2} /><line x1={-L * 0.2 + i * L * 0.105} x2={-L * 0.115 + i * L * 0.105} y1={0} y2={0} stroke={ink} strokeOpacity={0.5} /></g>)}
      <Shaded d={box(-L * 0.42, -B * 0.42, L * 0.14, B * 0.84)} fill="#F2F4F6" sw={1.5} />
      <rect x={-L * 0.31} y={-B * 0.56} width={L * 0.03} height={B * 1.12} fill="#fff" stroke={ink} strokeWidth={1.2} />
      <rect x={-L * 0.46} y={-B * 0.14} width={L * 0.05} height={B * 0.28} rx={3} fill="#C8402F" stroke={ink} strokeWidth={1} />
    </g>
  );
};


/** COLREG Part C light sets for a vessel 50 m or more in length (Rules 23-30); explicit fields override. */
const lightPreset = (status: string | undefined, makingWay: boolean): Partial<DiagramEl> => {
  const way = {sidelights: makingWay, stern: makingWay};
  switch (status) {
    case 'power': return {masthead: 2, sidelights: true, stern: true};
    case 'sailing': return {masthead: 0, sidelights: true, stern: true};
    case 'nuc': return {masthead: 0, allround: ['red', 'red'], ...way};
    case 'ram': return {masthead: makingWay ? 2 : 0, allround: ['red', 'white', 'red'], ...way};
    case 'cbd': return {masthead: 2, sidelights: true, stern: true, allround: ['red', 'red', 'red']};
    case 'anchored': return {masthead: 0, sidelights: false, stern: false, anchor: 2};
    case 'aground': return {masthead: 0, sidelights: false, stern: false, anchor: 2, allround: ['red', 'red']};
    case 'trawling': return {masthead: 2, allround: ['green', 'white'], ...way};
    case 'fishing': return {masthead: 0, allround: ['red', 'white'], ...way};
    case 'pilot': return {masthead: 0, allround: ['white', 'red'], sidelights: true, stern: true};
    case 'towing': return {masthead: 0, mastheadVertical: 2, sidelights: true, stern: true, towing: true};
    case 'towing-long': return {masthead: 0, mastheadVertical: 3, sidelights: true, stern: true, towing: true};
    default: return {};
  }
};

const SHAPES: Record<string, Draw> = {
  ship: (e, _k, t) => (e.view === 'top' ? shipTop(e.len ?? 300, e.color ?? '#20324F') : shipSide(e.variant ?? 'general', e.len ?? 520, e.color ?? '#20324F', t, e._bg)),
  wtdoor: (e, _k, t) => <WatertightDoor e={e} open={e._heel ?? 0} t={t} />,
  cylinder: (e, _k, t) => <Cylinders e={e} t={t} />,
  piston: (e, _k, t, accent) => <CutCylinder e={e} run={e._run ?? {deg: 20, bend: 0, water: 0}} t={t} accent={accent} />,
  section: (e, k, t) => <ShipSection e={e} k={k} t={t} heel={e._heel ?? 0} />,
  hull: (e) => {
    const w = e.w ?? 260;
    const h = e.h ?? 600;
    return (
      <g>
        <rect x={0} y={0} width={w} height={h} fill={e.color ?? '#20324F'} stroke={ink} strokeWidth={3} />
        <rect x={0} y={h * 0.82} width={w} height={h * 0.18} fill="#A8382C" />
        <rect x={0} y={h * 0.81} width={w} height={h * 0.012} fill="#E9EDF0" />
        <rect x={0} y={-14} width={w} height={14} fill="#E8EEF2" stroke={ink} strokeWidth={2} /><rect x={0} y={-14} width={w} height={14} fill="url(#rx-cylv)" opacity={0.6} />
        {[0.2, 0.4, 0.6, 0.8].map((q) => <line key={q} x1={w * q} x2={w * q} y1={0} y2={h} stroke="#000" strokeOpacity={0.2} strokeWidth={1.5} />)}
        {Array.from({length: 7}, (_, i) => <rect key={`r${i}`} x={w * ((i * 0.618) % 1)} y={h * 0.02} width={3} height={h * (0.08 + 0.05 * (i % 4))} fill="#8A5230" opacity={0.35} />)}
        <rect x={0} y={0} width={w} height={h} fill="url(#rx-side)" /><rect x={0} y={0} width={w} height={h} fill="url(#rx-shade)" opacity={0.7} />
        {Array.from({length: 8}, (_, i) => <line key={i} x1={0} y1={h * 0.1 * (i + 1)} x2={w} y2={h * 0.1 * (i + 1)} stroke="#FFFFFF" strokeOpacity={0.06} strokeWidth={2} />)}
      </g>
    );
  },
  quay: (e) => <g><rect x={0} y={0} width={e.w ?? 400} height={e.h ?? 160} fill="#9AA0A6" stroke={ink} strokeWidth={3} /><rect x={0} y={0} width={e.w ?? 400} height={e.h ?? 160} fill="url(#rx-shade)" /><rect x={0} y={0} width={e.w ?? 400} height={10} fill="#F5C518" />{Array.from({length: Math.floor((e.w ?? 400) / 90)}, (_, i) => <g key={i}><rect x={30 + i * 90} y={26} width={26} height={(e.h ?? 160) * 0.5} rx={8} fill="#1B2129" /><rect x={30 + i * 90} y={26} width={26} height={(e.h ?? 160) * 0.5} rx={8} fill="url(#rx-cyl)" /></g>)}</g>,
  seabed: (e) => {
    const h = e.h ?? 30;
    const d = `M -60 0 C 200 ${-h} 400 ${h} 600 0 S 900 ${-h} 1060 0 L 1060 260 L -60 260 Z`;
    return <g><path d={d} fill="#9A7D51" /><path d={d} fill="url(#rx-shade)" />{Array.from({length: 60}, (_, i) => <ellipse key={i} cx={(i * 173.3) % 1000} cy={34 + ((i * 47) % 150)} rx={2 + (i % 5) * 1.6} ry={1.4 + (i % 3)} fill={i % 3 ? '#5E4A2C' : '#D3B987'} opacity={0.5} />)}<path d={`M -60 0 C 200 ${-h} 400 ${h} 600 0 S 900 ${-h} 1060 0`} fill="none" stroke="#E2CC9B" strokeWidth={4} opacity={0.7} /></g>;
  },
  ladder: (e, k) => {
    const len = e.len ?? 320;
    const rungs = Math.floor(len / 31);
    const shown = Math.round(rungs * clamp01(k * 1.15));
    return (
      <g>
        <line x1={0} y1={0} x2={0} y2={len} stroke="#C9A26B" strokeWidth={6} />
        <line x1={48} y1={0} x2={48} y2={len} stroke="#C9A26B" strokeWidth={6} />
        {Array.from({length: shown}, (_, i) => {
          const spreader = (i + 1) % 9 === 5;
          return <rect key={i} x={spreader ? -40 : -6} y={i * 31 + 12} width={spreader ? 128 : 60} height={spreader ? 10 : 8} rx={3} fill={spreader ? '#E0A32E' : '#8A5A36'} stroke={ink} strokeWidth={1.5} />;
        })}
      </g>
    );
  },
  person: (e, _k, t) => {
    const suit = e.color ?? '#E8641B';
    const breathe = 1 + 0.008 * Math.sin(t * 2.2);
    return (
      <g>
        <Shadow w={34} y={34} h={7} />
        {[-12, 2].map((x) => <g key={x}><path d={`M ${x} -8 h 10 l 1 34 h -11 Z`} fill={suit} /><path d={`M ${x} -8 h 10 l 1 34 h -11 Z`} fill="url(#rx-cyl)" opacity={0.7} /><rect x={x - 0.5} y={12} width={11} height={4} fill="#E9EEF1" /><path d={`M ${x - 1} 26 h 13 q 3 5 0 7 h -13 Z`} fill="#20262D" /></g>)}
        <g transform={`scale(${breathe})`}>
          {[[-1, -14], [1, 14]].map(([m, x]) => <g key={m} transform={`rotate(${m * -9} ${x} -44)`}><rect x={x - 4.5} y={-46} width={9} height={34} rx={4.5} fill={suit} /><rect x={x - 4.5} y={-46} width={9} height={34} rx={4.5} fill="url(#rx-cyl)" opacity={0.7} /><circle cx={x} cy={-10} r={4.6} fill="#2B3138" /></g>)}
          <path d="M -13 -48 Q 0 -53 13 -48 L 12 -4 H -12 Z" fill={suit} /><path d="M -13 -48 Q 0 -53 13 -48 L 12 -4 H -12 Z" fill="url(#rx-cyl)" opacity={0.7} />
          <path d="M -11 -47 L -4 -50 L -3 -16 H -11 Z M 11 -47 L 4 -50 L 3 -16 H 11 Z" fill="#F5C518" /><rect x={-13} y={-22} width={26} height={4.5} fill="#E9EEF1" />
          <rect x={-3.5} y={-55} width={7} height={8} fill="#A8714B" /><ellipse cx={0} cy={-61} rx={8.6} ry={10} fill="#BC835A" /><ellipse cx={0} cy={-61} rx={8.6} ry={10} fill="url(#rx-ball)" opacity={0.7} />
          <path d="M -11 -64 Q -11 -78 0 -78 Q 11 -78 11 -64 L 14 -62.5 H -12 Z" fill="#F4F6F7" stroke={ink} strokeWidth={1} /><path d="M -11 -64 Q -11 -78 0 -78 Q 11 -78 11 -64 Z" fill="url(#rx-ball)" />
        </g>
      </g>
    );
  },
  lifeboat: (e, _k, t) => (
    <g transform={`rotate(${e.r ? 0 : 1.5 * Math.sin(t * 1.3)})`}>
      <path d="M -120 -30 Q 0 -80 120 -30 L 128 22 Q 0 52 -128 22 Z" fill={e.color ?? '#F26B1D'} stroke={ink} strokeWidth={2.5} />
      <rect x={-118} y={8} width={236} height={10} fill="#F4F4F0" />
      <path d="M -120 -30 Q 0 -80 120 -30 L 128 22 Q 0 52 -128 22 Z" fill="url(#rx-shade)" />
      <path d="M -108 -34 Q 0 -72 108 -34" fill="none" stroke="#fff" strokeWidth={3} opacity={0.45} />
      {[0, 1, 2, 3].map((i) => <g key={i}><circle cx={-66 + i * 44} cy={-18} r={9} fill="#D9DEE2" /><circle cx={-66 + i * 44} cy={-18} r={6.6} fill="url(#rx-window)" /></g>)}
      <rect x={-12} y={-70} width={24} height={10} fill="#E8B93A" />
    </g>
  ),
  davit: () => <g fill="none" stroke="#DFE3E8" strokeWidth={14} strokeLinecap="round"><path d="M 0 0 L 0 -140 Q 0 -170 40 -170 L 120 -170" /><line x1={120} y1={-170} x2={120} y2={-120} strokeWidth={3} /></g>,
  liferaft: () => <g><rect x={-60} y={-30} width={120} height={60} rx={30} fill="#F4F4F0" stroke={ink} strokeWidth={3} /><line x1={-60} y1={0} x2={60} y2={0} stroke={ink} strokeWidth={2} /><rect x={-14} y={-38} width={28} height={10} fill="#F26B1D" /></g>,
  lifebuoy: () => <g><circle r={40} fill="none" stroke="#F26B1D" strokeWidth={18} /><circle r={40} fill="none" stroke="#fff" strokeWidth={18} strokeDasharray="31.4 31.4" /></g>,
  anchor: (e) => (
    <g>
      {e.chain ? Array.from({length: Math.floor(e.chain / 22)}, (_, i) => <ellipse key={i} cx={0} cy={-e.chain! + i * 22} rx={i % 2 ? 4 : 8} ry={11} fill="none" stroke="#94A3B8" strokeWidth={4} />) : null}
      <rect x={-6} y={0} width={12} height={70} fill="#475569" />
      <rect x={-34} y={12} width={68} height={10} fill="#475569" />
      <path d="M -60 52 Q 0 110 60 52 L 46 46 Q 0 88 -46 46 Z" fill="#475569" stroke={ink} strokeWidth={2} />
    </g>
  ),
  bollard: () => <g fill="#2B2F36" stroke={ink} strokeWidth={2}><rect x={-40} y={-6} width={80} height={12} /><rect x={-30} y={-46} width={18} height={40} rx={4} /><rect x={12} y={-46} width={18} height={40} rx={4} /></g>,
  winch: () => <g stroke={ink} strokeWidth={2}><rect x={-60} y={-30} width={120} height={50} fill="#2F5F8A" /><circle cx={0} cy={-5} r={34} fill="#94A3B8" /><circle cx={0} cy={-5} r={12} fill="#2B2F36" /></g>,
  engine: (e, _k, t) => {
    const c = e.color ?? '#3F7F78';
    return (
      <g transform={`translate(${0.7 * Math.sin(t * 47)} ${0.5 * Math.sin(t * 61)})`}>
        <Shadow w={250} y={12} h={20} />
        <path d="M -190 -222 H 190" stroke="#8D979F" strokeWidth={22} strokeLinecap="round" /><path d="M -190 -222 H 190" stroke="#DDE3E7" strokeWidth={6} strokeLinecap="round" transform="translate(0 -5)" opacity={0.7} />
        {Array.from({length: 6}, (_, i) => <g key={i}><Shaded d={box(-185 + i * 64, -200, 50, 52)} fill="#A3ADB5" shade="rx-cyl" /><Shaded d={box(-168 + i * 64, -224 - 3 * Math.max(0, Math.sin(t * 9 + i * 1.05)), 16, 26)} fill="#C94A3A" shade="rx-cyl" sw={1.5} />{[-178, -142].map((x) => <circle key={x} cx={x + i * 64} cy={-156} r={3} fill="#4B555D" />)}</g>)}
        <Shaded d={box(-200, -150, 400, 142)} fill={c} />
        {Array.from({length: 6}, (_, i) => <g key={i}><Shaded d={box(-184 + i * 64, -84, 48, 58)} fill={c} shade="rx-side" sw={2} /><circle cx={-160 + i * 64} cy={-55} r={5} fill="#D5DBE0" stroke={ink} strokeWidth={1} /></g>)}
        <Shaded d={box(-150, -136, 110, 34)} fill="#E8E2C8" sw={1.5} />{[0, 1, 2].map((i) => <circle key={i} cx={-130 + i * 34} cy={-119} r={9} fill="#fff" stroke={ink} strokeWidth={1.5} />)}
        <path d="M 20 -120 H 180" stroke="#C6A23A" strokeWidth={9} /><path d="M 20 -122 H 180" stroke="#fff" strokeWidth={2} opacity={0.6} />
        <Shaded d={box(-212, -10, 424, 20)} fill="#2C4A52" />
        <circle cx={222} cy={-60} r={44} fill="#58656F" stroke={ink} strokeWidth={2} /><circle cx={222} cy={-60} r={44} fill="url(#rx-ball)" /><g transform={`translate(222 -60) rotate(${t * 420})`}>{[0, 60, 120].map((a) => <rect key={a} x={-34} y={-2.5} width={68} height={5} fill="#2A333B" transform={`rotate(${a})`} />)}</g>
      </g>
    );
  },
  pump: (_e, _k, t) => (
    <g>
      <Shadow w={84} y={66} h={12} />
      <Shaded d={box(-62, 46, 124, 18)} fill="#3C4A57" /><Shaded d="M -34 48 L -24 20 H 24 L 34 48 Z" fill="#2F5F8A" />
      <Shaded d={box(26, -58, 34, 34)} fill="#2F5F8A" shade="rx-cylv" /><Shaded d={box(56, -64, 9, 46)} fill="#8E99A3" shade="rx-cylv" sw={1.5} />
      <circle r={52} fill="#2F5F8A" stroke={ink} strokeWidth={2} /><circle r={52} fill="url(#rx-ball)" /><circle r={38} fill="#0E1B28" stroke="#8FA2B3" strokeWidth={3} />
      {/* impeller with motion-blur trails */}
      {[0, 1, 2, 3].map((b) => <g key={b} transform={`rotate(${t * 520 - b * 9})`} opacity={[1, 0.34, 0.2, 0.1][b]}>{[0, 1, 2, 3, 4].map((i) => <path key={i} d="M 0 0 Q 17 -14 34 -6" stroke="#D5DEE6" strokeWidth={6.5} strokeLinecap="round" fill="none" transform={`rotate(${i * 72})`} />)}</g>)}
      <circle r={9} fill="#D5DEE6" /><circle r={9} fill="url(#rx-ball)" />
      {Array.from({length: 10}, (_, i) => <circle key={i} cx={45 * Math.cos((i / 10) * 6.283)} cy={45 * Math.sin((i / 10) * 6.283)} r={2.8} fill="#B8C4CE" />)}
      <circle r={38} fill="url(#rx-glass)" />
    </g>
  ),
  valve: (e, k) => {
    const c = e.color ?? '#DC2626';
    return <g><Shaded d={box(-34, -21, 9, 42)} fill="#8E99A3" shade="rx-cylv" sw={1.5} /><Shaded d={box(25, -21, 9, 42)} fill="#8E99A3" shade="rx-cylv" sw={1.5} /><Shaded d="M -26 -16 Q 0 -30 26 -16 L 26 16 Q 0 30 -26 16 Z" fill="#6C7884" shade="rx-cylv" /><Shaded d={box(-4, -54, 8, 34)} fill="#C3CCD4" shade="rx-cyl" sw={1} /><g transform={`translate(0 -56) scale(${0.55 + 0.45 * Math.abs(Math.cos(ease(clamp01(k)) * 6.28))} 1)`}><ellipse rx={30} ry={9} fill="none" stroke={ink} strokeWidth={9} /><ellipse rx={30} ry={9} fill="none" stroke={c} strokeWidth={6} /><path d="M -30 0 H 30" stroke={c} strokeWidth={5} /></g></g>;
  },
  pipe: (e, _k, t) => {
    const pts = e.points ?? [[0, 0], [200, 0]];
    const d = pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ');
    const base = {d, fill: 'none', strokeLinejoin: 'round' as const, strokeLinecap: 'butt' as const};
    return (
      <g>
        <path {...base} stroke="#000" strokeOpacity={0.25} strokeWidth={34} transform="translate(5 8)" />
        <path {...base} stroke="#2B3743" strokeWidth={32} /><path {...base} stroke="#5B6B7A" strokeWidth={26} /><path {...base} stroke="#8D9DAC" strokeWidth={12} transform="translate(-3 -4)" /><path {...base} stroke="#E3EAF0" strokeWidth={3.5} transform="translate(-4 -7)" opacity={0.8} />
        {pts.slice(1, -1).map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={19} fill="#6C7B89" stroke="#2B3743" strokeWidth={3} />)}
        {e.flow ? <g><path {...base} stroke="#06121E" strokeWidth={12} opacity={0.65} /><path {...base} stroke={e.color ?? '#38BDF8'} strokeWidth={10} strokeDasharray="26 16" strokeDashoffset={-t * 150} strokeLinecap="round" opacity={0.55} /><path {...base} stroke="#fff" strokeWidth={3} strokeDasharray="10 32" strokeDashoffset={-t * 150} opacity={0.75} /></g> : null}
      </g>
    );
  },
  tank: (e, k, t) => {
    const w = e.w ?? 260;
    const h = e.h ?? 320;
    const lvl = clamp01(e.level ?? 0.5) * ease(k);
    const c = e.color ?? '#38BDF8';
    const y = h - 8 - (h - 16) * lvl;
    const slosh = 5 * (1 - 0.6 * k);
    let top = '';
    for (let i = 0; i <= 14; i++) top += `${top ? 'L' : 'M'} ${(8 + (i / 14) * (w - 16)).toFixed(1)} ${(y + slosh * Math.sin(i * 0.8 + t * 3) + 1.5 * Math.sin(i * 2.1 - t * 4)).toFixed(1)} `;
    return (
      <g>
        <rect x={6} y={10} width={w} height={h} rx={18} fill="#000" opacity={0.25} />
        <rect x={0} y={0} width={w} height={h} rx={18} fill="#1A2733" stroke="#7D8D9B" strokeWidth={6} />
        {lvl > 0.01 ? <g><path d={`${top} L ${w - 8} ${h - 20} Q ${w - 8} ${h - 8} ${w - 20} ${h - 8} L 20 ${h - 8} Q 8 ${h - 8} 8 ${h - 20} Z`} fill={c} opacity={0.82} /><path d={top} fill="none" stroke="#fff" strokeWidth={4} opacity={0.6} />{Array.from({length: 8}, (_, i) => { const q = (t * 0.3 + i / 8) % 1; return <circle key={i} cx={24 + ((i * 61) % (w - 48))} cy={h - 16 - (h - 24) * lvl * q} r={2 + (i % 3)} fill="#fff" opacity={0.4 * (1 - q)} />; })}</g> : null}
        <rect x={3} y={3} width={w - 6} height={h - 6} rx={16} fill="url(#rx-cyl)" opacity={0.5} /><rect x={w * 0.09} y={16} width={w * 0.05} height={h - 32} rx={6} fill="#fff" opacity={0.16} />
        {[0.25, 0.5, 0.75].map((q) => <line key={q} x1={w - 30} x2={w - 10} y1={h * q} y2={h * q} stroke="#E6EDF3" strokeWidth={3} opacity={0.7} />)}
        <Shaded d={box(w / 2 - 30, -24, 60, 24)} fill="#5B6B7A" shade="rx-cyl" />
      </g>
    );
  },
  gauge: (e, k, t) => {
    const v = clamp01(e.value ?? 0.6) * springy(k * 1.4, 1.3, 0.55) + 0.004 * sway(t * 6, e.x);
    const A = (q: number) => -Math.PI * 1.2 + Math.PI * 1.4 * q;
    const a = A(v);
    return (
      <g>
        <circle cx={5} cy={8} r={76} fill="#000" opacity={0.28} />
        <circle r={76} fill="#9AA7B3" /><circle r={76} fill="url(#rx-ball)" /><circle r={66} fill="#F7F8F5" stroke="#3B4650" strokeWidth={3} />
        {e.danger != null ? <path d={`M ${54 * Math.cos(A(e.danger))} ${54 * Math.sin(A(e.danger))} A 54 54 0 0 1 ${54 * Math.cos(Math.PI * 0.2)} ${54 * Math.sin(Math.PI * 0.2)}`} stroke="#E23B34" strokeWidth={9} fill="none" /> : null}
        {Array.from({length: 21}, (_, i) => { const b = A(i / 20); const r0 = i % 5 ? 53 : 47; return <line key={i} x1={60 * Math.cos(b)} y1={60 * Math.sin(b)} x2={r0 * Math.cos(b)} y2={r0 * Math.sin(b)} stroke="#1B2530" strokeWidth={i % 5 ? 1.8 : 3.4} />; })}
        <line x1={3 - 12 * Math.cos(a)} y1={4 - 12 * Math.sin(a)} x2={3 + 48 * Math.cos(a)} y2={4 + 48 * Math.sin(a)} stroke="#000" strokeWidth={5} strokeLinecap="round" opacity={0.2} />
        <line x1={-12 * Math.cos(a)} y1={-12 * Math.sin(a)} x2={50 * Math.cos(a)} y2={50 * Math.sin(a)} stroke="#C8201C" strokeWidth={5} strokeLinecap="round" />
        <circle r={8} fill="#2A333B" /><circle r={8} fill="url(#rx-ball)" /><circle r={66} fill="url(#rx-glass)" />
        {e.text ? <g><rect x={-(e.text.length * 11 + 18) / 2} y={80} width={e.text.length * 11 + 18} height={28} rx={7} fill="#0B1522" stroke="#8FA2B3" strokeWidth={1.5} /><text y={101} textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={800} fontSize={18} fill="#F1F5F9">{e.text}</text></g> : null}
      </g>
    );
  },
  detector: (e, _k, t) => (
    <g>
      <rect x={-50} y={-80} width={100} height={160} rx={16} fill="#F5C518" stroke={ink} strokeWidth={3} />
      <rect x={-38} y={-62} width={76} height={50} rx={6} fill="#0B2236" />
      <text x={0} y={-28} textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={800} fontSize={Math.min(24, 98 / Math.max(1, (e.text ?? '20.9%').length))} fill={e.color ?? '#3FD38A'}>{e.text ?? '20.9%'}</text>
      <circle cx={0} cy={30} r={14} fill={e.color === '#EF4444' && Math.sin(t * 10) > 0 ? '#EF4444' : '#334155'} />
    </g>
  ),
  extinguisher: () => <g stroke={ink} strokeWidth={2}><rect x={-22} y={-90} width={44} height={110} rx={18} fill="#C62828" /><rect x={-10} y={-108} width={20} height={20} fill="#334155" /><path d="M 10 -100 Q 40 -110 44 -80" stroke="#334155" strokeWidth={6} fill="none" /></g>,
  fire: (e, _k, t) => {
    const s = e.size ?? 100;
    const tongue = (x: number, w: number, h0: number, seed: number) => {
      const h = h0 * (1 + 0.16 * sway(t * 7, seed));
      const l = w * 0.35 * sway(t * 4.3, seed + 3);
      return <path key={seed} d={`M ${x - w} 0 C ${x - w * 1.25} ${-h * 0.42} ${x - w * 0.35 + l * 0.5} ${-h * 0.55} ${x + l} ${-h} C ${x + w * 0.45 + l * 0.5} ${-h * 0.6} ${x + w * 1.3} ${-h * 0.42} ${x + w} 0 Z`} fill="url(#rx-flame)" />;
    };
    return (
      <g>
        <circle cy={-s * 0.4} r={s * 1.5} fill="url(#rx-glow-yellow)" opacity={0.3 + 0.05 * sway(t * 8)} />
        {tongue(-s * 0.28, s * 0.2, s * 0.8, 1)}{tongue(s * 0.3, s * 0.19, s * 0.72, 5)}{tongue(0, s * 0.34, s * 1.25, 9)}{tongue(s * 0.05, s * 0.18, s * 0.7, 13)}
        {Array.from({length: 9}, (_, i) => { const k = (t * 0.8 + i / 9) % 1; return <circle key={i} cx={s * 0.6 * Math.sin(i * 2.3 + k * 3)} cy={-s * (0.4 + 1.5 * k)} r={2.6 * (1 - k)} fill="#FFD98A" opacity={1 - k} />; })}
      </g>
    );
  },
  smoke: (_e, _k, t) => <g>{Array.from({length: 18}, (_, i) => { const k = (t * 0.17 + i / 18) % 1; return <circle key={i} cx={34 * Math.sin(i * 2.1) + 80 * k * k + 22 * k * sway(t, i)} cy={-k * 300} r={26 + 78 * k} fill="url(#rx-puff)" opacity={0.72 * Math.min(1, k * 6) * (1 - k)} />; })}</g>,
  buoy: (e, _k, t) => {
    const k = e.variant ?? 'port';
    const col = k === 'starboard' ? '#16A34A' : k === 'port' ? '#DC2626' : k === 'special' ? '#EAB308' : '#111827';
    const top = k === 'starboard' ? <path d="M -16 -96 L 16 -96 L 0 -122 Z" fill={col} /> : k === 'port' ? <rect x={-14} y={-118} width={28} height={22} fill={col} /> : k.startsWith('n') ? <g fill="#111827"><path d="M -14 -100 L 14 -100 L 0 -122 Z" /><path d="M -14 -124 L 14 -124 L 0 -146 Z" /></g> : null;
    const body = k === 'north' || k === 'south' || k === 'east' || k === 'west' ? <g><rect x={-26} y={-90} width={52} height={45} fill={k === 'north' || k === 'east' ? '#111827' : '#EAB308'} /><rect x={-26} y={-45} width={52} height={45} fill={k === 'north' || k === 'east' ? '#EAB308' : '#111827'} /></g> : <path d="M -28 0 L -18 -90 L 18 -90 L 28 0 Z" fill={col} stroke={ink} strokeWidth={2} />;
    const lit = Math.max(0, Math.sin(t * 3)) ** 6;
    return <g transform={`rotate(${3.2 * sway(t * 1.3, e.x)})`}>{body}<path d="M -28 0 L -18 -90 L 18 -90 L 28 0 Z" fill="url(#rx-cyl)" /><rect x={-3} y={-96} width={6} height={10} fill="#334155" />{top}<circle cy={-92} r={26 * lit} fill={`url(#${glowId(col)})`} />{e._bg === 'sea' || e._bg === 'night' ? <Waterline half={34} draft={8} t={t} wake={false} night={e._bg === 'night'} /> : null}</g>;
  },
  light: (e, _k, t) => <g><Lamp r={15} color={e.color ?? '#FDE047'} t={t} /><circle r={18 + 30 * ((t * 0.8) % 1)} fill="none" stroke={e.color ?? '#FDE047'} strokeWidth={3} opacity={1 - ((t * 0.8) % 1)} /></g>,
  sector: (e) => {
    const r = e.r2 ?? 220;
    const a0 = (Number(e.from ?? -112.5) - 90) * Math.PI / 180;
    const a1 = (Number(e.to ?? 112.5) - 90) * Math.PI / 180;
    const big = Math.abs(Number(e.to ?? 112.5) - Number(e.from ?? -112.5)) > 180 ? 1 : 0;
    return <path d={`M 0 0 L ${r * Math.cos(a0)} ${r * Math.sin(a0)} A ${r} ${r} 0 ${big} 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)} Z`} fill={e.color ?? '#FDE047'} opacity={0.28} stroke={e.color ?? '#FDE047'} strokeWidth={2} />;
  },
  compass: (_e, _k, t) => <g><circle cx={5} cy={8} r={98} fill="#000" opacity={0.25} /><circle r={98} fill="#A88A4C" /><circle r={98} fill="url(#rx-ball)" /><circle r={88} fill="#F8FAFC" stroke={ink} strokeWidth={2} />{Array.from({length: 36}, (_, i) => <line key={i} x1={86 * Math.cos(i * 0.17453)} y1={86 * Math.sin(i * 0.17453)} x2={(i % 9 ? 80 : 76) * Math.cos(i * 0.17453)} y2={(i % 9 ? 80 : 76) * Math.sin(i * 0.17453)} stroke={ink} strokeWidth={i % 9 ? 1.5 : 3} />)}{['N', 'E', 'S', 'W'].map((d, i) => <text key={d} x={68 * Math.sin(i * Math.PI / 2)} y={-68 * Math.cos(i * Math.PI / 2) + 9} textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={800} fontSize={24} fill={i ? ink : '#DC2626'}>{d}</text>)}<g transform={`rotate(${7 * sway(t * 1.1, 1)})`}><path d="M 0 -50 L 10 0 L 0 50 L -10 0 Z" fill="#DC2626" /><path d="M 0 0 L 10 0 L 0 50 L -10 0 Z" fill={ink} /></g></g>,
  radar: (_e, _k, t) => <g><circle r={120} fill="#022C22" stroke="#14532D" strokeWidth={5} />{[40, 80].map((r) => <circle key={r} r={r} fill="none" stroke="#2BD46B" strokeOpacity={0.35} />)}<line x1={0} y1={0} x2={120 * Math.sin(t * 2)} y2={-120 * Math.cos(t * 2)} stroke="#4ADE80" strokeWidth={4} /><circle cx={50} cy={-40} r={6} fill="#86EFAC" /><circle cx={-30} cy={60} r={6} fill="#86EFAC" /></g>,
  clock: (e, k) => {
    const h = (e.value ?? 0.5) * 24 * ease(clamp01(k));
    const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
    return <g><circle r={90} fill="#0F172A" stroke="#CBD5E1" strokeWidth={6} />{Array.from({length: 24}, (_, i) => { const b = (i / 24) * Math.PI * 2 - Math.PI / 2; return <line key={i} x1={78 * Math.cos(b)} y1={78 * Math.sin(b)} x2={(i % 6 ? 70 : 62) * Math.cos(b)} y2={(i % 6 ? 70 : 62) * Math.sin(b)} stroke="#94A3B8" strokeWidth={i % 6 ? 2 : 4} />; })}<line x1={0} y1={0} x2={60 * Math.cos(a)} y2={60 * Math.sin(a)} stroke="#F8FAFC" strokeWidth={6} strokeLinecap="round" /><circle r={8} fill="#F8FAFC" /></g>;
  },
  doc: (e) => <g><rect x={-72} y={-90} width={160} height={200} rx={8} fill="#000" opacity={0.25} /><rect x={-80} y={-100} width={160} height={200} rx={5} fill="#FDFBF3" stroke="#B9B2A0" strokeWidth={1.5} /><rect x={-80} y={-100} width={160} height={200} rx={5} fill="url(#rx-shade)" opacity={0.22} />{Array.from({length: 6}, (_, i) => <rect key={i} x={-58} y={-60 + i * 24} width={i % 2 ? 90 : 116} height={8} rx={4} fill="#C3C8CC" />)}<text x={0} y={-74} textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={800} fontSize={Math.min(18, 205 / Math.max(1, (e.text ?? 'CERTIFICATE').length))} fill="#1F3A5C">{e.text ?? 'CERTIFICATE'}</text></g>,
  container: (e) => <g><rect x={-80} y={-40} width={160} height={80} fill={e.color ?? '#C8463A'} stroke={ink} strokeWidth={3} /><rect x={-80} y={-40} width={160} height={80} fill="url(#rx-shade)" />{Array.from({length: 7}, (_, i) => <line key={i} x1={-70 + i * 23} y1={-34} x2={-70 + i * 23} y2={34} stroke={ink} strokeOpacity={0.3} strokeWidth={3} />)}</g>,
  hatch: () => <g><rect x={-140} y={-30} width={280} height={30} fill="#2F5F8A" stroke={ink} strokeWidth={3} /><rect x={-150} y={0} width={300} height={14} fill="#334155" /></g>,
  ecdis: (e, _k, t) => <g><rect x={-170} y={-120} width={340} height={240} rx={14} fill="#020617" stroke="#334155" strokeWidth={6} /><rect x={-155} y={-105} width={310} height={210} fill="#0C4A6E" /><path d="M -155 60 C -60 20 0 90 155 30 L 155 105 L -155 105 Z" fill="#E9D8A6" /><path d="M -130 -70 L 120 0" stroke="#FF4FA3" strokeWidth={4} strokeDasharray="12 8" /><path d="M -155 40 C -60 0 0 70 155 10" stroke={e.color ?? '#38BDF8'} strokeWidth={4} fill="none" /><circle cx={-130 + ((t * 25) % 250)} cy={-70 + ((t * 25) % 250) * 0.28} r={8} fill="#F97316" /></g>,

  // COLREG: a vessel at night seen from a relative bearing (0 = from right ahead, 90 = her starboard beam,
  // 180 = right astern, 270 = her port beam). Which lights show is computed from the COLREG arcs:
  // masthead and sidelights 112.5 deg from ahead, sternlight 135 deg astern, all-round lights always.
  nightvessel: (e0, k, t) => {
    const e = {...lightPreset(e0.status, e0.makingWay !== false), ...Object.fromEntries(Object.entries(e0).filter(([, v]) => v !== undefined))} as DiagramEl;
    const b = (((e.bearing ?? 0) % 360) + 360) % 360;
    const L = e.len ?? 420;
    const fore = b <= 112.5 || b >= 247.5;
    const showGreen = b <= 112.5;
    const showRed = b >= 247.5 || b === 0;
    const showStern = b >= 112.5 && b <= 247.5;
    // foreshortening: side-on at the beam, a narrow silhouette head-on or from astern
    const side = Math.abs(Math.sin((b * Math.PI) / 180));
    const half = (L / 2) * Math.max(0.16, side);
    const bowRight = b < 180; // her starboard side faces us: bow on the right
    const bowX = (bowRight ? 1 : -1) * half;
    const sternX = -bowX;
    const H = L * 0.13;
    const glow = (x: number, y: number, c: string, key: string, r = 13) => (
      <g key={key}>
        {/* broken reflection on the water */}
        {Array.from({length: 7}, (_, i) => <ellipse key={i} cx={x + 5 * Math.sin(t * 2.6 + i * 1.7)} cy={14 + i * 13} rx={r * (0.5 + 0.12 * i) * (0.75 + 0.25 * Math.sin(t * 3.4 + i * 2))} ry={2.4} fill={c} opacity={0.5 * (1 - i / 7)} />)}
        <circle cx={x} cy={y} r={r * (4.4 + 0.2 * sway(t * 3, x))} fill={`url(#${glowId(c)})`} /><circle cx={x} cy={y} r={r * 0.6} fill={c} /><circle cx={x} cy={y} r={r * 0.3} fill="#FFFFFF" />
      </g>
    );
    const col: Record<string, string> = {white: '#F8FAFC', red: '#FF3B3B', green: '#22E06B', yellow: '#FFD23F', blue: '#4FA3FF'};
    const lights: React.ReactNode[] = [];
    const mastX = bowX * 0.45;
    const mast2X = sternX * 0.25;
    if (e.mastheadVertical) { if (fore) for (let i = 0; i < e.mastheadVertical; i++) lights.push(glow(mastX, -H - 70 - i * 44, col.white, `mv${i}`)); }
    else {
      if (fore && (e.masthead ?? 1) >= 1) lights.push(glow(mastX, -H - 70, col.white, 'm1'));
      if (fore && (e.masthead ?? 1) >= 2) lights.push(glow(mast2X, -H - 120, col.white, 'm2'));
    }
    const sideY = -H - 18;
    if (e.sidelights !== false) {
      if (b === 0 || b === 360) { lights.push(glow(-half * 0.9 - 14, sideY, col.green, 'g')); lights.push(glow(half * 0.9 + 14, sideY, col.red, 'r')); }
      else {
        if (showGreen) lights.push(glow(bowX * 0.55, sideY, col.green, 'g'));
        if (showRed) lights.push(glow(bowX * 0.55, sideY, col.red, 'r'));
      }
    }
    if (showStern && e.stern !== false) lights.push(glow(sternX * 0.9, -H * 0.6, col.white, 's'));
    if (showStern && e.towing) lights.push(glow(sternX * 0.9, -H * 0.6 - 40, col.yellow, 'tw'));
    // all-round signal lights in a vertical line on their own mast, clear above the masthead lights
    const ar = e.allround ?? [];
    const arX = (mastX + mast2X) / 2;
    ar.forEach((c, i) => lights.push(glow(arX, -H - 175 - (ar.length - 1 - i) * 46, col[c] ?? c, `a${i}`)));
    if ((e.anchor ?? 0) >= 1) lights.push(glow(bowX * 0.85, -H - 40, col.white, 'an1'));
    if ((e.anchor ?? 0) >= 2) lights.push(glow(sternX * 0.85, -H - 10, col.white, 'an2', 11));
    return (
      <g opacity={0.35 + 0.65 * ease(clamp01(k * 1.5))}>
        <path d={`M ${-half} ${-H} L ${half} ${-H} L ${half * 0.92} 0 L ${-half * 0.92} 0 Z`} fill="#0A111D" stroke="#2C3D55" strokeWidth={2} />
        <path d={`M ${-half * 0.98} ${-H} L ${half * 0.98} ${-H}`} stroke="#6E8BB5" strokeOpacity={0.5} strokeWidth={2} />
        <rect x={sternX * 0.62 - half * 0.13} y={-H - 34} width={half * 0.26} height={34} fill="#0D1624" stroke="#2C3D55" strokeWidth={1.5} />
        {[0, 1, 2].map((i) => <rect key={i} x={sternX * 0.62 - half * 0.1 + i * half * 0.075} y={-H - 26} width={half * 0.045} height={7} fill="#FFD98A" opacity={0.55} />)}
        <rect x={mast2X - 4} y={-H - 130} width={8} height={130} fill="#111827" />
        <rect x={mastX - 3} y={-H - 80} width={6} height={80} fill="#111827" />
        {(e.allround ?? []).length ? <rect x={(mastX + mast2X) / 2 - 4} y={-H - 190 - ((e.allround ?? []).length - 1) * 46} width={8} height={190 + ((e.allround ?? []).length - 1) * 46} fill="#111827" /> : null}
        {lights}
        <path d={`M ${-half * 1.4} 6 Q 0 18 ${half * 1.4} 6`} stroke="#FFFFFF" strokeOpacity={0.12} strokeWidth={3} fill="none" />
      </g>
    );
  },
  // COLREG day shapes, top to bottom: ball, cone-up, cone-down, cylinder, diamond
  dayshape: (e) => (
    <g>
      <line x1={0} y1={-10} x2={0} y2={(e.shapes?.length ?? 1) * 70 + 10} stroke="#334155" strokeWidth={4} />
      {(e.shapes ?? ['ball']).map((sh, i) => {
        const y = 30 + i * 70;
        const f = '#0B0F14';
        if (sh === 'ball') return <circle key={i} cx={0} cy={y} r={28} fill={f} />;
        if (sh === 'cone-up') return <path key={i} d={`M -30 ${y + 26} L 30 ${y + 26} L 0 ${y - 28} Z`} fill={f} />;
        if (sh === 'cone-down') return <path key={i} d={`M -30 ${y - 26} L 30 ${y - 26} L 0 ${y + 28} Z`} fill={f} />;
        if (sh === 'cylinder') return <rect key={i} x={-22} y={y - 30} width={44} height={60} rx={6} fill={f} />;
        return <path key={i} d={`M 0 ${y - 32} L 28 ${y} L 0 ${y + 32} L -28 ${y} Z`} fill={f} />;
      })}
    </g>
  ),
  // one line of a calculation (formula, substitution or result)
  eq: (e, k, _t, accent) => {
    const text = e.text ?? '';
    const w = Math.max(120, text.length * 19.5 + 52);
    const result = e.variant === 'result';
    return (
      <g transform={`translate(${(1 - springy(k * 0.9)) * -46} 0)`}>
        <rect x={-w / 2 + 4} y={-26} width={w} height={64} rx={14} fill="#000" opacity={0.35} /><rect x={-w / 2} y={-34} width={w} height={64} rx={14} fill={result ? (e.color ?? accent) : '#0B1A2C'} stroke={e.color ?? accent} strokeWidth={3} />
        <text y={10} textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={800} fontSize={32} fill={result ? inkOn(e.color ?? accent) : '#F8FAFC'}>{text}</text>
      </g>
    );
  },

  // ---------- annotations ----------
  arrow: (e, k, _t, accent) => {
    const [x2, y2] = e.to ?? [e.x + 100, e.y];
    const dx = x2 - e.x;
    const dy = y2 - e.y;
    const len = Math.hypot(dx, dy) || 1;
    const p = ease(clamp01(k * 1.6));
    const ex = dx * p;
    const ey = dy * p;
    const ux = dx / len;
    const uy = dy / len;
    const c = e.color ?? accent;
    return <g><line x1={0} y1={0} x2={ex} y2={ey} stroke={c} strokeWidth={e.w ?? 8} strokeLinecap="round" /><path d={`M ${ex} ${ey} L ${ex - ux * 26 - uy * 15} ${ey - uy * 26 + ux * 15} L ${ex - ux * 26 + uy * 15} ${ey - uy * 26 - ux * 15} Z`} fill={c} opacity={p > 0.2 ? 1 : 0} /></g>;
  },
  dim: (e, k) => {
    const [x2, y2] = e.to ?? [e.x, e.y + 100];
    const dx = x2 - e.x;
    const dy = y2 - e.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * 14;
    const ny = dx / len * 14;
    const p = ease(clamp01(k * 1.6));
    const c = e.color ?? '#FDE047';
    const plate = dimPlate(e);
    return (
      <g>
        <line x1={-nx} y1={-ny} x2={nx} y2={ny} stroke={c} strokeWidth={4} />
        <line x1={dx - nx} y1={dy - ny} x2={dx + nx} y2={dy + ny} stroke={c} strokeWidth={4} opacity={p > 0.95 ? 1 : 0} />
        <line x1={0} y1={0} x2={dx * p} y2={dy * p} stroke={c} strokeWidth={4} strokeDasharray="12 7" />
        {e.text ? <g transform={`translate(${plate.x} ${plate.y})`} opacity={clamp01(k * 2 - 0.6)}><rect x={-plate.w / 2} y={-plate.h / 2 - 2} width={plate.w} height={plate.h} rx={10} fill={c} />{plate.lines.map((q, i) => <text key={i} y={9 + (i - (plate.lines.length - 1) / 2) * 29} textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={800} fontSize={26} fill={inkOn(c)}>{q}</text>)}</g> : null}
      </g>
    );
  },
  label: (e, k, _t, accent) => {
    const text = e.text ?? '';
    const w = Math.max(70, text.length * 18.5 + 40);
    const lead = e.to ? <line x1={0} y1={0} x2={(e.to[0] - e.x) * ease(clamp01(k * 1.6))} y2={(e.to[1] - e.y) * ease(clamp01(k * 1.6))} stroke={e.color ?? accent} strokeWidth={4} /> : null;
    return <g>{lead}{e.to ? <circle cx={e.to[0] - e.x} cy={e.to[1] - e.y} r={8} fill={e.color ?? accent} opacity={clamp01(k * 2 - 0.8)} /> : null}<rect x={-w / 2 + 3} y={-21} width={w} height={52} rx={13} fill="#000" opacity={0.32} /><rect x={-w / 2} y={-28} width={w} height={52} rx={13} fill={e.color ?? accent} /><rect x={-w / 2} y={-28} width={w} height={52} rx={13} fill="url(#rx-shade)" opacity={0.38} /><rect x={-w / 2 + 1} y={-27} width={w - 2} height={50} rx={12} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={1.6} /><text y={10} textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={800} fontSize={28} fill={inkOn(e.color ?? accent)}>{text}</text></g>;
  },
  text: (e) => <text textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={900} fontSize={e.size ?? 56} fill={e.color ?? '#FFFFFF'} stroke={ink} strokeWidth={2} paintOrder="stroke">{e.text}</text>,
  zone: (e, _k, t) => {
    const c = e.color ?? '#EF4444';
    const pulse = 0.22 + 0.1 * Math.sin(t * 4);
    if (e.points) return <path d={e.points.map((p, i) => `${i ? 'L' : 'M'} ${p[0] - e.x} ${p[1] - e.y}`).join(' ') + ' Z'} fill={c} opacity={pulse} stroke={c} strokeWidth={4} strokeDasharray="14 8" />;
    return <circle r={e.r2 ?? 80} fill={c} opacity={pulse} stroke={c} strokeWidth={4} strokeDasharray="14 8" />;
  },
  ring: (e, k, t, accent) => <circle r={(e.r2 ?? 60) * (0.6 + 0.4 * ease(clamp01(k * 2))) + 4 * Math.sin(t * 5)} fill="none" stroke={e.color ?? accent} strokeWidth={7} />,
  tick: (_e, k) => <g transform={`scale(${0.4 + 0.6 * springy(k * 0.9, 1.9, 0.5)})`}><circle cx={3} cy={6} r={35} fill="#000" opacity={0.3} /><circle r={34} fill="#16A34A" /><circle r={34} fill="url(#rx-ball)" opacity={0.6} /><path d="M -15 2 L -4 14 L 17 -12" stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" /></g>,
  cross: (_e, k) => <g transform={`scale(${0.4 + 0.6 * springy(k * 0.9, 1.9, 0.5)})`}><circle cx={3} cy={6} r={35} fill="#000" opacity={0.3} /><circle r={34} fill="#DC2626" /><circle r={34} fill="url(#rx-ball)" opacity={0.6} /><path d="M -13 -13 L 13 13 M 13 -13 L -13 13" stroke="#fff" strokeWidth={8} strokeLinecap="round" /></g>,
  badge: (e, k, _t, accent) => {
    const text = e.text ?? '1';
    const c = e.color ?? accent;
    const w = badgeWidth(text);
    // one or two signs sit in a disc, words get a plate of their own length (they used to run out of the disc)
    return <g transform={`scale(${0.4 + 0.6 * springy(k * 0.9, 1.9, 0.5)})`}>{w ? <g><rect x={-w / 2 + 3} y={-22} width={w} height={56} rx={28} fill="#000" opacity={0.32} /><rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill={c} stroke={ink} strokeWidth={3} /><rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill="url(#rx-shade)" opacity={0.34} /></g> : <circle r={30} fill={c} stroke={ink} strokeWidth={3} />}<text y={w ? 10 : 11} textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={w ? 800 : 900} fontSize={w ? 28 : 32} fill={inkOn(c)}>{text}</text></g>;
  },
  value: (e, k) => {
    // the voice has just said the number, so a wrong one must not stand there: a small number appears finished, a large one counts fast
    const from = e.from ?? 0;
    const to = e.to2 ?? 100;
    const v = from === 0 && Math.abs(to) <= 12 ? to : from + (to - from) * ease(clamp01(k * (from === 0 ? 1.9 : 1)));
    const s = v.toFixed(e.decimals ?? 0);
    return <g><text textAnchor="middle" fontFamily={FONT_HEAD} fontWeight={900} fontSize={e.size ?? 84} fill={e.color ?? '#FDE047'} stroke={ink} strokeWidth={3} paintOrder="stroke">{s}<tspan fontSize={(e.size ?? 84) * 0.5}>{e.unit ?? ''}</tspan></text></g>;
  },
  path: (e, k, _t, accent) => {
    const pts = (e.points ?? [[0, 0], [200, 0]]).map((p) => [p[0] - e.x, p[1] - e.y]);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ');
    const p = ease(k);
    const seg = Math.max(0, Math.min(pts.length - 1.0001, p * (pts.length - 1)));
    const i = Math.floor(seg);
    const f = seg - i;
    const mx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f;
    const my = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
    const ang = (Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) * 180) / Math.PI;
    return <g><path d={d} stroke={e.color ?? accent} strokeWidth={5} fill="none" strokeDasharray="16 10" />{e.mover ? <g transform={`translate(${mx} ${my}) rotate(${ang})`}>{e.mover === 'ship' ? shipTop(110, '#20324F') : <circle r={12} fill={e.color ?? accent} />}</g> : null}</g>;
  },
};

export const DIAGRAM_TYPES = Object.keys(SHAPES);

/** List of a section in degrees at scene time t: she heels over on her word, or lies like that from the start. */
const heelAt = (e: DiagramEl, at: number, timing: SceneTiming, t: number): number => {
  if (!e.heel) return 0;
  const ht = e.heelOn ? wordTime(e.heelOn, timing, 0) ?? at + 1.5 : -9;
  return t < ht ? 0 : e.heel * springy((t - ht) * 0.55, 1.1, 0.5);
};
/** How far a watertight door is open at scene time t: `value` at first, shut from its `shutOn` word on (a power door takes a few seconds). */
const openAt = (e: DiagramEl, at: number, timing: SceneTiming, t: number): number => {
  const v = clamp01(e.value ?? 0);
  const w = e.shutOn ? wordTime(e.shutOn, timing, 0) ?? at + 1.5 : null;
  return w == null ? v : v * (1 - smoother((t - w) / 1.8));
};
const MARKS = ['ring', 'badge', 'tick', 'cross'];
/** Where a point of the upright ship is after she has heeled (about the middle of her waterline). Points away from her stay. */
export const carry = (sec: DiagramEl, heel: number, x: number, y: number): [number, number] => {
  const {w, h} = sectionSize(sec);
  if (!heel || x < sec.x - w * 0.6 || x > sec.x + w * (sec.crane ? 0.95 : 0.6) || y > sec.y + 20 || y < sec.y - h * (sec.crane ? 1.95 : 1.25)) return [x, y];
  const a = (heel * Math.PI) / 180;
  const cy = sec.y - h * (sec.value ?? 0.6);
  return [sec.x + (x - sec.x) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - sec.x) * Math.sin(a) + (y - cy) * Math.cos(a)];
};

const Element: React.FC<{e: DiagramEl; t: number; at: number; timing: SceneTiming; accent: string; bg: string; carrier?: {e: DiagramEl; at: number}}> = ({e: raw, t, at, timing, accent, bg, carrier}) => {
  let e = raw;
  // progress of the element's own animation: counters and movers take longer than a simple appear
  const dur = e.type === 'path' ? 2.6 : e.type === 'value' ? 1.4 : e.type === 'ladder' || e.type === 'section' || e.type === 'tank' || e.type === 'gauge' ? 1.2 : 0.9;
  const k = clamp01((t - at) / dur);
  if (t < at) return null;
  const off = wordTime(e.off, timing, at);
  const fadeOut = off != null ? 1 - clamp01((t - off) / 0.4) : 1;
  if (fadeOut <= 0) return null;
  // optional move to a new position on a later word
  let x = e.x;
  let y = e.y;
  if (e.move) {
    const mt = wordTime(e.move.on, timing, at) ?? at + 1.5;
    const mk = ease(clamp01((t - mt) / (e.move.dur ?? 1.4)));
    x = x + (e.move.to[0] - x) * mk;
    y = y + (e.move.to[1] - y) * mk;
  }
  const heel = e.type === 'section' ? heelAt(e, at, timing, t) : e.type === 'wtdoor' ? openAt(e, at, timing, t) : 0;
  // marks on the ship (positions given for her upright) go over with her
  if (carrier && MARKS.includes(e.type)) [x, y] = carry(carrier.e, heelAt(carrier.e, carrier.at, timing, t), x, y);
  if (carrier && e.type === 'label' && e.to) e = {...e, to: carry(carrier.e, heelAt(carrier.e, carrier.at, timing, t), e.to[0], e.to[1])};
  const age = t - at;
  const appear = e.anim === 'none' ? 1 : smoother(age / 0.36);
  const sp = springy(age, 1.35, 0.7); // position and size follow a damped spring, opacity a short fade
  const pop = e.anim === 'pop' ? 0.62 + 0.38 * springy(age, 1.7, 0.55) : 1;
  const slide = e.anim === 'slide' ? (1 - sp) * 90 : e.anim === 'none' || e.anim === 'pop' ? 0 : (1 - sp) * 16;
  const pulse = e.pulse ? 1 + 0.05 * Math.sin(t * 5) : 1;
  const s = (e.s ?? 1) * pop * pulse;
  const draw = SHAPES[e.type];
  if (!draw) return null;
  return (
    <g transform={`translate(${x} ${y + slide}) rotate(${e.r ?? 0}) scale(${(e.flip ? -1 : 1) * s} ${s})`} opacity={appear * fadeOut}>
      {draw({...e, _bg: bg, _heel: heel, ...(e.type === 'piston' ? {_run: cylinderAt(e, at, t, (w, after) => wordTime(w, timing, after))} : {})}, k, t, accent)}
    </g>
  );
};

// ---------- foundations: machinery in an engine room stands on something ----------
const FEET: Record<string, [left: number, right: number, foot: number]> = {engine: [-212, 212, 10], pump: [-62, 62, 64], extinguisher: [-26, 26, 28]};
const FLOOR = 738;
type Stand = {x0: number; x1: number; y: number; at: number; feet: number[]; heavy: boolean};
/** Machines drawn above the floor plates get a bed frame (low) or a grating platform on legs (high); machines side by side share one. */
export const standsFor = (els: DiagramEl[], times: number[]): Stand[] => {
  const out: Stand[] = [];
  els.forEach((e, i) => {
    const f = FEET[e.type];
    if (!f || e.move || e.off || e.r) return;
    const s = e.s ?? 1;
    const y = e.y + f[2] * s;
    if (y > FLOOR - 14 || y < 330) return;
    const [l, r] = e.flip ? [-f[1], -f[0]] : [f[0], f[1]];
    const one: Stand = {x0: e.x + l * s - 16, x1: e.x + r * s + 16, y, at: times[i], feet: [e.x], heavy: e.type === 'engine'};
    const same = out.find((o) => Math.abs(o.y - y) < 14 && one.x0 - o.x1 < 150 && o.x0 - one.x1 < 150);
    if (same) { same.x0 = Math.min(same.x0, one.x0); same.x1 = Math.max(same.x1, one.x1); same.at = Math.min(same.at, one.at); same.feet.push(e.x); same.heavy ||= one.heavy; }
    else out.push(one);
  });
  return out;
};
const StandArt: React.FC<{s: Stand}> = ({s}) => {
  const {x0, x1, y} = s;
  const w = x1 - x0;
  const h = FLOOR - y;
  const low = s.heavy || h < 92; // an engine sits on a solid bed frame, never on table legs
  const n = Math.max(2, Math.round(w / 210) + 1);
  const legs = Array.from({length: n}, (_, i) => x0 + 12 + ((w - 24) * i) / (n - 1));
  return (
    <g>
      <ellipse cx={(x0 + x1) / 2} cy={FLOOR} rx={w * 0.6} ry={18} fill="url(#rx-shadow)" />
      {low ? <g>
        <Shaded d={`M ${x0 + 8} ${y} H ${x1 - 8} L ${x1 + 6} ${FLOOR} H ${x0 - 6} Z`} fill="#46545F" />
        {legs.slice(1).map((x, i) => { const a = legs[i] + 16; const b = x - 16; const q = Math.min(18, h * 0.22); return h > 46 ? <g key={i}><path d={`M ${a} ${y + 14 + q} H ${b} V ${FLOOR - q} H ${a} Z`} fill="#26323C" stroke={ink} strokeOpacity={0.6} strokeWidth={1.5} /><path d={`M ${a} ${FLOOR - q} H ${b}`} stroke="#fff" strokeOpacity={0.16} strokeWidth={2} /></g> : null; })}
        {legs.map((x, i) => <circle key={i} cx={x} cy={FLOOR - 8} r={3.4} fill="#AEB9C1" />)}
      </g> : <g>
        {legs.slice(1).map((x, i) => <path key={i} d={`M ${legs[i]} ${y + 14} L ${x} ${FLOOR - 26} M ${x} ${y + 14} L ${legs[i]} ${FLOOR - 26}`} stroke="#2E3C48" strokeWidth={5} />)}
        {legs.map((x, i) => <g key={i}><Shaded d={box(x - 8, y + 8, 16, h - 12)} fill="#54636F" shade="rx-cyl" sw={1.5} /><Shaded d={box(x - 17, FLOOR - 8, 34, 8)} fill="#3C4A55" sw={1.5} /></g>)}
      </g>}
      {/* grating edge with the yellow kick strip */}
      <Shaded d={box(x0, y, w, 14)} fill="#66757F" sw={1.5} />
      <rect x={x0} y={y + 3} width={w} height={4} fill="#E3B23A" opacity={0.85} />
      {s.feet.map((x, i) => <ellipse key={i} cx={x} cy={y + 1} rx={46} ry={5} fill="#000" opacity={0.28} />)}
    </g>
  );
};

const WHOLE = {cx: VW / 2, cy: VH / 2, zoom: 1};
const NO_WORDS: SceneTiming = {id: 'still', start: 0, end: 6, cueTimes: [], words: []};
/** The finished picture of a diagram: everything drawn and moved to its last place, nothing that had left the frame. */
const settle = (els: DiagramEl[]): DiagramEl[] => els.filter((e) => !e.off).map((e) => (e.move ? {...e, x: e.move.to[0], y: e.move.to[1], move: undefined} : e));

/** The video's own drawing for a scene without a picture. Hook: what the first diagram shows, without its notes. Takeaway: the
 *  finished picture of the worked example (or of the last explanation), as a recap of what the viewer has just learned. */
export const ownPicture = (spec: ContentSpec, scene: SceneSpec): DiagramSpec | null => {
  if (scene.diagram?.elements?.length) return scene.diagram;
  if (spec.promo) return null;
  const all = spec.scenes.filter((x) => x.kind === 'diagram' && x.diagram?.elements?.length);
  if (scene.kind === 'hook') {
    const d = all[0]?.diagram;
    const els = d ? settle(d.elements).filter(isObject).map((e) => ({...e, on: undefined})) : [];
    return d && els.length ? {bg: d.bg, coast: d.coast, weather: d.weather, elements: els} : null;
  }
  // the right way, not the fault: a picture that ends on a red cross is only used when there is no other
  const order = [...all.filter((x) => x.beat === 'example').reverse(), ...all.filter((x) => x.beat !== 'mistake' && x.beat !== 'example').reverse(), ...all];
  const d = (order.find((x) => !settle(x.diagram!.elements).some((e) => e.type === 'cross')) ?? order[0])?.diagram;
  return d ? {bg: d.bg, coast: d.coast, weather: d.weather, elements: settle(d.elements)} : null;
};

/** The picture of a hook (melting into the background) or a takeaway (framed, below the card). */
export const OpenPicture: React.FC<{d: DiagramSpec; t: number; timing: SceneTiming | null; accent: string; top: number; width: number; left?: number; push?: number}> = ({d, t, timing, accent, top, width, left = 0, push = 0}) => {
  const h = Math.round((width * VH) / VW);
  // full width: melts into the background; with a left margin: a framed panel like every other diagram
  const mask = 'linear-gradient(180deg, transparent 0%, #000 20%, #000 82%, transparent 100%)';
  const look: React.CSSProperties = left ? {borderRadius: 34, border: `3px solid ${C.white}2E`, boxShadow: '0 30px 80px rgba(0,0,0,0.5)', boxSizing: 'border-box'} : {maskImage: mask, WebkitMaskImage: mask};
  return (
    <div style={{position: 'absolute', left, top, width, height: h, overflow: 'hidden', ...look}}>
      <div style={{transform: `scale(${1 + push})`, transformOrigin: '50% 60%'}}>
        <DiagramSvg d={d} t={t} timing={timing ?? NO_WORDS} accent={accent} width={width} height={h} settled={!timing} />
      </div>
    </div>
  );
};

/** A tank's x,y is its top-left corner. Specs that meant its centre pushed the tank out of the picture: then all tanks of that picture
 *  are placed by their centre. */
export const placeTanks = (els: DiagramEl[]): DiagramEl[] =>
  els.some((e) => e.type === 'tank' && e.x + (e.w ?? 260) * (e.s ?? 1) > VW + 20)
    ? els.map((e) => (e.type === 'tank' ? {...e, x: e.x - ((e.w ?? 260) * (e.s ?? 1)) / 2, y: e.y - ((e.h ?? 320) * (e.s ?? 1)) / 2} : e))
    : els;

/** The diagram picture itself (also used for previews). */
export const DiagramSvg: React.FC<{d: {bg?: string; coast?: string; weather?: DiagramSpec['weather']; elements: DiagramEl[]}; t: number; timing: SceneTiming; accent: string; width: number; height: number; settled?: boolean}> = ({d: raw, t, timing, accent, width, height, settled}) => {
  const d = {...raw, elements: keepIn(placeTanks(raw.elements))};
  // a scene that is pushed in brings its picture along: what waits for no word stands there already, it does not pop up on the way
  const carried = useContext(Carried).in;
  const times = settled ? d.elements.map(() => -9) : diagramTimes(d.elements, timing).map((at, i) => (carried && (at <= 0.2 || (at < 1 && !d.elements[i].on)) ? -0.4 : at));
  const bg = d.bg ?? 'blueprint';
  const sections = d.elements.flatMap((e, i) => (e.type === 'section' && e.heel ? [i] : []));
  // a named coast is part of the lesson (the bend, the entrance): then the whole chart stays in view
  const view = bg === 'chart' && d.coast && d.coast !== 'open' ? WHOLE : viewAt(viewKeys(d.elements, times), t);
  const fog = isFoggy({bg: bg as DiagramSpec['bg'], weather: d.weather});
  const cam = 1.004 + 0.026 * smoother(t / Math.max(1, timing.end - timing.start));
  return (
    <svg width={width} height={height} viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <RealismDefs />
      {/* the voice leads the camera (framing.ts); on top of it a slow push-in with a breath of hand-held drift: the frame is never dead, and never shakes */}
      <g transform={`translate(${VW / 2 + 2.2 * sway(t * 0.6, 1)} ${VH / 2 + 1.6 * sway(t * 0.5, 4)}) scale(${cam * view.zoom}) translate(${-view.cx} ${-view.cy})`}>
        <Backdrop bg={bg} t={t} coast={d.coast} elements={raw.elements} />
        {bg === 'engine' ? standsFor(d.elements, times).map((s, i) => <g key={`s${i}`} opacity={smoother((t - s.at) / 0.36)}><StandArt s={s} /></g>) : null}
        {fog ? <FogFar night={bg === 'night'} t={t} /> : null}
        {/* in fog the things are drawn first, then the near fog, then what explains them */}
        <InFog.Provider value={fog}>{(fog ? [true, false] : [null]).map((objects) => <React.Fragment key={String(objects)}>
          {d.elements.map((e, i) => objects != null && isObject(e) !== objects ? null : <Element key={i} e={e} t={t} at={times[i]} timing={timing} accent={accent} bg={bg} carrier={sections.map((q) => ({e: d.elements[q], at: times[q]})).sort((a, b) => Math.abs(a.e.x - (e.to?.[0] ?? e.x)) - Math.abs(b.e.x - (e.to?.[0] ?? e.x)))[0]} />)}
          {objects ? <FogNear night={bg === 'night'} t={t} /> : null}
        </React.Fragment>)}</InFog.Provider>
      </g>
      <rect width={VW} height={VH} fill="url(#rx-vignette)" />
    </svg>
  );
};

export const DiagramScene: React.FC<SceneProps> = ({scene, timing, accent}) => {
  const {frame, fps, t, L, vis} = useScene(timing);
  const d = scene.diagram ?? {elements: []};
  return (
    <AbsoluteFill style={{opacity: vis}}>
      <Title scene={scene} accent={accent} L={L} frame={frame} fps={fps} />
      <div style={{position: 'absolute', left: L.panel.x, top: L.panel.y, width: L.panel.w, height: L.panel.h, borderRadius: 34 * L.u, overflow: 'hidden', border: `3px solid ${C.white}2E`, boxShadow: '0 30px 80px rgba(0,0,0,0.5)'}}>
        <DiagramSvg d={d} t={t} timing={timing} accent={accent} width={L.panel.w} height={L.panel.h} />
      </div>
    </AbsoluteFill>
  );
};

export type {SceneSpec};
