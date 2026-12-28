// Scene change: the next picture pushes the last one out, like a camera moving on. Before, each scene faded to the empty
// background first, so the frame stood empty for about a third of a second at every change while the voice went on.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {THREE_D_KINDS} from '../../shared/templates';
import type {SceneKind} from '../../shared/types';
import {Carried} from '../components/SceneShell';
import {smoother} from './realism';

export const HANDOVER = 0.5; // seconds both scenes are drawn
type Way = 'dip' | 'push' | 'rise' | 'dissolve';

/** How scene b takes over from scene a. 3D scenes keep the short dip: two WebGL pictures at once would be slow to render. */
export const handover = (a: SceneKind | undefined, b: SceneKind | undefined): Way => {
  if (!a || !b || THREE_D_KINDS.includes(a) || THREE_D_KINDS.includes(b)) return 'dip';
  return b === 'endcard' ? 'dissolve' : b === 'takeaway' ? 'rise' : 'push';
};

export const Handover: React.FC<{enter: Way; leave: Way; seconds: number; children: React.ReactNode}> = ({enter, leave, seconds, children}) => {
  const {fps, width, height} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const a = enter === 'dip' ? 1 : smoother((t + 1 / fps) / HANDOVER);
  const b = leave === 'dip' ? 0 : smoother((t - seconds + 1 / fps) / HANDOVER);
  const x = (enter === 'push' ? (1 - a) * width : 0) - (leave === 'push' ? b * width : 0);
  const y = (enter === 'rise' ? (1 - a) * height : 0) - (leave === 'rise' ? b * height : 0);
  return (
    <Carried.Provider value={{in: enter !== 'dip', out: leave !== 'dip'}}>
      <AbsoluteFill style={{transform: x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : undefined, opacity: enter === 'dissolve' ? a : 1}}>{children}</AbsoluteFill>
    </Carried.Provider>
  );
};
