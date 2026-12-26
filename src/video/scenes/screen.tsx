// kind "screen": a real HeyMariner screenshot (585 x 840, from the site's video kit) in a phone,
// with a slow camera move to the part that matters and orange marks that land on the spoken word.
// The screenshot is never changed or covered: marks are drawn as outlines around it, and words stay off it.
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import type {ScreenSpec} from '../../shared/types';
import {Title, useScene, type SceneProps} from '../components/SceneShell';
import {C, clamp01, enter, FONT_HEAD, ramp} from '../theme';

const IW = 585;
const IH = 840;
const ORANGE = '#C2410C';
const KIT = {navy: '#072240', blue: '#0A4D7C', teal: '#0B7482', light: '#EAF5FA', magenta: '#B3126E', land: '#F2DB9A'};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Seconds from scene start at which `phrase` is first spoken (at or after `after`). */
export const spokenAt = (phrase: string | undefined, words: {text: string; start: number}[], sceneStart: number, after = 0): number | null => {
  if (!phrase) return null;
  const target = norm(phrase.split(/\s+/)[0] ?? '');
  const w = words.find((x) => x.start - sceneStart >= after - 1e-6 && norm(x.text) === target);
  return w ? w.start - sceneStart : null;
};

/** A calm sea-chart ground in the kit colours: navy to blue, a thin grid, one slow track line. */
const KitGround: React.FC<{t: number; width: number; height: number; tone: ScreenSpec['tone']}> = ({t, width, height, tone}) => {
  const light = tone === 'light';
  const top = light ? KIT.light : KIT.navy;
  const bottom = light ? '#CFE6F0' : KIT.blue;
  const line = light ? 'rgba(11,116,130,0.16)' : 'rgba(234,245,250,0.07)';
  const step = 90;
  return (
    <AbsoluteFill>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id="kg" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
          <radialGradient id="kglow" cx="0.5" cy="0.52" r="0.5"><stop offset="0" stopColor={light ? '#FFFFFF' : '#2DD4BF'} stopOpacity={light ? 0.7 : 0.16} /><stop offset="1" stopColor={top} stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={width} height={height} fill="url(#kg)" />
        {Array.from({length: Math.ceil(width / step) + 2}, (_, i) => <line key={`v${i}`} x1={i * step - ((t * 6) % step)} y1={0} x2={i * step - ((t * 6) % step)} y2={height} stroke={line} strokeWidth={1.5} />)}
        {Array.from({length: Math.ceil(height / step) + 2}, (_, i) => <line key={`h${i}`} x1={0} y1={i * step} x2={width} y2={i * step} stroke={line} strokeWidth={1.5} />)}
        <ellipse cx={width / 2} cy={height * 0.55} rx={width * 0.62} ry={height * 0.36} fill="url(#kglow)" />
        <path d={`M ${-40} ${height * 0.86} C ${width * 0.3} ${height * 0.78}, ${width * 0.55} ${height * 0.95}, ${width + 40} ${height * 0.8}`} fill="none" stroke={KIT.teal} strokeWidth={4} strokeDasharray="18 16" strokeDashoffset={-t * 30} opacity={light ? 0.5 : 0.55} />
      </svg>
    </AbsoluteFill>
  );
};

export const ScreenScene: React.FC<SceneProps> = ({scene, timing, accent}) => {
  const {frame, fps, t, L, vis, width, height, seconds} = useScene(timing);
  const s = scene.screen as ScreenSpec;
  const style = s.style ?? 'phone';
  const marks = s.marks ?? [];

  // when each mark appears (spoken word, in order)
  let after = 0;
  const markAt = marks.map((m, i) => {
    const at = spokenAt(m.on, timing.words, timing.start, after) ?? 0.6 + i * 0.9;
    after = at;
    return Math.max(0.1, at - 0.1);
  });

  // camera: a calm push towards the focus point, starting on its word (or after the first second)
  const fx = s.focus?.x ?? IW / 2;
  const fy = s.focus?.y ?? IH / 2;
  const zoom = Math.min(1.9, Math.max(1, s.focus?.zoom ?? 1.15));
  const camStart = spokenAt(s.focus?.on, timing.words, timing.start) ?? Math.min(1, seconds * 0.2);
  const k = ramp(frame, fps, camStart, Math.min(seconds - 0.3, camStart + Math.max(1.2, seconds * 0.55)));
  const z = 1 + (zoom - 1) * k;
  const ox = (IW / 2 - fx) * (z - 1) * k;
  const oy = (IH / 2 - fy) * (z - 1) * k;

  // phone size: the kit asks for 600 to 700 px wide in a 1080 video, never larger
  const content = L.content;
  const bezel = 18 * L.u;
  const sw = Math.min(L.vertical ? 560 * L.u : 470 * L.u, ((content.h + 40 * L.u) - 2 * bezel) * (IW / IH));
  const sh = sw * (IH / IW);
  const pw = sw + 2 * bezel;
  const ph = sh + 2 * bezel;
  const px = L.vertical ? (width - pw) / 2 : (s.side === 'left' ? width * 0.3 - pw / 2 : width * 0.68 - pw / 2);
  const py = content.y - 14 * L.u;
  const sc = sw / IW;

  const inK = enter(frame, fps, 0.05, 0.7);
  const float = Math.sin(t * 0.9) * 6 * L.u;
  const tilt = style === 'tilt' ? (1 - inK) * 24 + 9 - 4 * k : 0;
  const lift = style === 'float' ? 1 : 0;
  const light = s.tone === 'light';
  // on a phone-shaped video the step tags sit in a strip under the heading, never over the screenshot
  const tagsTop = L.vertical && marks.some((m) => m.label);

  return (
    <AbsoluteFill style={{opacity: vis}}>
      <KitGround t={t} width={width} height={height} tone={s.tone} />
      {scene.heading ? <TitleTone light={light}><Title scene={scene} accent={light ? KIT.teal : accent} L={tagsTop ? {...L, title: {...L.title, h: 150 * L.u}} : L} frame={frame} fps={fps} size={tagsTop ? 62 : 70} align={L.vertical ? 'center' : 'left'} /></TitleTone> : null}
      <div style={{position: 'absolute', left: px, top: py + (1 - inK) * 120 * L.u + float, width: pw, height: ph, perspective: 1800, opacity: clamp01(inK * 1.4)}}>
        <div style={{position: 'absolute', inset: 0, transform: `rotateY(${-tilt}deg) rotateX(${tilt * 0.35}deg)`, transformOrigin: '50% 60%'}}>
          {/* body */}
          <div style={{position: 'absolute', inset: 0, borderRadius: 64 * L.u, background: style === 'float' ? 'transparent' : 'linear-gradient(145deg,#1C2B40,#05101F 60%,#22344C)', boxShadow: `0 ${40 * L.u}px ${90 * L.u}px rgba(0,8,20,${light ? 0.32 : 0.6}), 0 0 0 ${2 * L.u}px rgba(255,255,255,0.10) inset`}} />
          {/* screen */}
          <div style={{position: 'absolute', left: bezel, top: bezel, width: sw, height: sh, borderRadius: (style === 'float' ? 28 : 48) * L.u, overflow: 'hidden', background: '#fff', boxShadow: lift ? `0 0 0 ${3 * L.u}px ${KIT.teal}, 0 30px 80px rgba(11,116,130,0.45)` : undefined}}>
            <div style={{position: 'absolute', left: 0, top: 0, width: IW, height: IH, transformOrigin: '0 0', transform: `scale(${sc}) translate(${IW / 2}px, ${IH / 2}px) scale(${z}) translate(${-IW / 2 + ox / z}px, ${-IH / 2 + oy / z}px)`}}>
              <Img src={staticFile(s.src)} style={{width: IW, height: IH, display: 'block'}} />
              {marks.map((m, i) => {
                const a = enter(frame, fps, markAt[i], 0.45);
                if (a <= 0) return null;
                const pulse = 1 + 0.03 * Math.sin((t - markAt[i]) * 5) * (1 - clamp01((t - markAt[i] - 1.5) / 1));
                return (
                  <div key={i} style={{position: 'absolute', left: m.x - 8, top: m.y - 8, width: m.w + 16, height: m.h + 16, borderRadius: 18, border: `${5 / Math.max(1, z)}px solid ${ORANGE}`, boxShadow: `0 0 0 ${Math.max(0, 1 - a) * 30}px rgba(194,65,12,0.25)`, opacity: a, transform: `scale(${(0.85 + 0.15 * a) * pulse})`, transformOrigin: 'center'}} />
                );
              })}
            </div>
          </div>
          {/* notch */}
          {style === 'float' ? null : <div style={{position: 'absolute', left: pw / 2 - 60 * L.u, top: bezel + 10 * L.u, width: 120 * L.u, height: 30 * L.u, borderRadius: 20 * L.u, background: '#05101F'}} />}
        </div>
      </div>
      {/* step tags beside the phone, never on the screenshot */}
      {marks.map((m, i) => {
        if (!m.label) return null;
        const a = enter(frame, fps, markAt[i] + 0.12, 0.45);
        const gone = i < marks.length - 1 ? 1 - enter(frame, fps, markAt[i + 1] ?? 999, 0.3) : 1;
        if (a <= 0 || gone <= 0) return null;
        const yScreen = py + bezel + ((m.y + m.h / 2 - IH / 2) * z + IH / 2 + oy) * sc;
        const y = tagsTop ? L.title.y + 158 * L.u : Math.max(py + 40 * L.u, Math.min(py + ph - 120 * L.u, yScreen - 50 * L.u));
        const leftSide = tagsTop ? true : s.side !== 'left';
        const tagX = tagsTop ? 0 : leftSide ? px - 30 * L.u : px + pw + 30 * L.u;
        if (tagsTop) return (
          <div key={i} style={{position: 'absolute', top: y, left: 0, width, display: 'flex', justifyContent: 'center', opacity: a * gone, transform: `translateY(${(1 - a) * 24}px)`}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 16 * L.u, maxWidth: width - 2 * L.margin}}>
              <div style={{flex: '0 0 auto', width: 70 * L.u, height: 70 * L.u, borderRadius: 40 * L.u, background: ORANGE, color: '#fff', fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 38 * L.u, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{m.step ?? i + 1}</div>
              <div style={{background: light ? '#FFFFFF' : 'rgba(7,34,64,0.92)', color: light ? KIT.navy : C.white, border: `2px solid ${light ? KIT.teal : 'rgba(45,212,191,0.6)'}`, borderRadius: 18 * L.u, padding: `${12 * L.u}px ${22 * L.u}px`, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 36 * L.u, lineHeight: 1.15}}>{m.label}</div>
            </div>
          </div>
        );
        return (
          <div key={i} style={{position: 'absolute', top: y, ...(leftSide ? {left: tagX} : {right: width - tagX}), opacity: a * gone, transform: `translateX(${(1 - a) * (leftSide ? -40 : 40)}px)`, display: 'flex', alignItems: 'center', gap: 14 * L.u, flexDirection: leftSide ? 'row' : 'row-reverse', maxWidth: L.vertical ? 330 * L.u : 520 * L.u}}>
            <div style={{flex: '0 0 auto', width: 74 * L.u, height: 74 * L.u, borderRadius: 40 * L.u, background: ORANGE, color: '#fff', fontFamily: FONT_HEAD, fontWeight: 800, fontSize: 40 * L.u, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.35)'}}>{m.step ?? i + 1}</div>
            <div style={{background: light ? '#FFFFFF' : 'rgba(7,34,64,0.92)', color: light ? KIT.navy : C.white, border: `2px solid ${light ? KIT.teal : 'rgba(45,212,191,0.6)'}`, borderRadius: 18 * L.u, padding: `${12 * L.u}px ${18 * L.u}px`, fontFamily: FONT_HEAD, fontWeight: 700, fontSize: 32 * L.u, lineHeight: 1.15, boxShadow: '0 10px 30px rgba(0,8,20,0.35)'}}>{m.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const TitleTone: React.FC<{light: boolean; children: React.ReactNode}> = ({light, children}) =>
  light ? <div style={{filter: 'none'}} className="tone-light"><style>{`.tone-light div{color:${KIT.navy} !important}`}</style>{children}</div> : <>{children}</>;
