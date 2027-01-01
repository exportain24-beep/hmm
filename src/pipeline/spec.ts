import {existsSync} from 'node:fs';
// Validation of a ContentSpec before any money (voice) or CPU (render) is spent.
import type {ContentSpec, SceneSpec} from '../shared/types.ts';
import {MOTIFS} from '../shared/types.ts';
import {BUDGET, SCENE_KINDS, TEMPLATES} from '../shared/templates.ts';
import {config, p} from './lib.ts';
import {aground, COASTS} from '../video/scenes/coast.ts';

const NEEDS_ITEMS = new Set(['bullets', 'checklist', 'compare', 'timeline']);
const VISUAL_FOR: Record<string, string> = {colreg3d: 'colreg', contour3d: 'safety-contour', zoc3d: 'zoc', radar: 'radar', ukc: 'ukc'};

export const validateSpec = (s: ContentSpec): string[] => {
  const e: string[] = [];
  const voice = config<{maxCharsPerVideo: number; placeholderCharsPerSecond: number}>('voice');
  if (!/^[a-z0-9][a-z0-9-]{2,80}$/.test(s.id ?? '')) e.push('id must be a lowercase slug');
  const tpl = TEMPLATES[s.template];
  if (!tpl) e.push(`unknown template "${s.template}"`);
  if (s.aspect !== '9:16' && s.aspect !== '16:9') e.push('aspect must be 9:16 or 16:9');
  if (!s.title || s.title.length > BUDGET.title) e.push(`title missing or longer than ${BUDGET.title}`);
  if (!s.thumbnailText || s.thumbnailText.length > BUDGET.thumbnailText) e.push(`thumbnailText missing or longer than ${BUDGET.thumbnailText}`);
  if (!Array.isArray(s.audience) || !s.audience.length) e.push('audience missing');
  if (!Array.isArray(s.sources) || !s.sources.length) e.push('at least one source is required');
  for (const src of s.sources ?? []) if (!/^https?:\/\//.test(src.url ?? '')) e.push(`source url invalid: ${src.title}`);
  if (!s.meta?.description || !Array.isArray(s.meta?.hashtags) || !Array.isArray(s.meta?.keywords)) e.push('meta.description / hashtags / keywords missing');
  if (!s.factCheck || !['verified', 'unverified'].includes(s.factCheck.status)) e.push('factCheck.status missing');
  const sc = s.scenes ?? [];
  if (sc.length < 3 || sc.length > 12) e.push('scenes: need 3 to 12');
  if (!['calm', 'hopeful', 'upbeat', 'warm', 'curious', 'tense', 'epic'].includes(s.mood)) e.push(`mood "${s.mood}" (use calm, hopeful, upbeat, warm, curious, tense or epic)`);
  if (sc[0]?.kind !== 'hook' && !(s.promo && ['diagram', 'screen'].includes(sc[0]?.kind ?? ''))) e.push('first scene must be a hook (no logo intro)');
  if (sc[sc.length - 1]?.kind !== 'endcard') e.push('last scene must be an endcard');
  const ids = new Set<string>();
  let chars = 0;
  sc.forEach((x: SceneSpec, i) => {
    const at = `scene ${i} (${x.kind})`;
    if (!SCENE_KINDS.includes(x.kind)) e.push(`${at}: unknown kind`);
    if (!x.id || ids.has(x.id)) e.push(`${at}: id missing or duplicated`);
    ids.add(x.id);
    const n = (x.narration ?? '').trim();
    chars += n.length;
    if (x.kind !== 'endcard' && n.length < 20) e.push(`${at}: narration too short`);
    if (n.length > 420) e.push(`${at}: narration longer than 420 chars, split the scene`);
    if (x.kind === 'hook' && n.length > 170) e.push(`${at}: hook narration must be under 170 chars (about 3-10 s)`);
    if ((x.heading ?? '').length > (x.kind === 'hook' ? BUDGET.hookHeading : BUDGET.heading)) e.push(`${at}: heading too long`);
    if (x.kind !== 'endcard' && !x.heading) e.push(`${at}: heading missing`);
    if ((x.label ?? '').length > BUDGET.label) e.push(`${at}: label too long`);
    if ((x.body ?? '').length > BUDGET.body) e.push(`${at}: body too long`);
    if (NEEDS_ITEMS.has(x.kind) && !(x.items?.length)) e.push(`${at}: items required`);
    if ((x.items?.length ?? 0) > BUDGET.items) e.push(`${at}: more than ${BUDGET.items} items`);
    for (const it of x.items ?? []) {
      if (!it.title || it.title.length > BUDGET.itemTitle) e.push(`${at}: item title missing/too long: "${it.title}"`);
      if ((it.text ?? '').length > BUDGET.itemText) e.push(`${at}: item text too long: "${it.title}"`);
      if ((it.value ?? '').length > BUDGET.itemValue) e.push(`${at}: item value too long: "${it.title}"`);
    }
    if (x.motif && !MOTIFS.includes(x.motif)) e.push(`${at}: unknown motif "${x.motif}" (use one of: ${MOTIFS.join(', ')})`);
    if (x.diagram && !['diagram', 'hook', 'takeaway'].includes(x.kind)) e.push(`${at}: "diagram" belongs to a diagram, hook or takeaway scene`);
    if (x.kind === 'diagram' || (x.diagram && ['hook', 'takeaway'].includes(x.kind))) {
      const full = x.kind === 'diagram';
      const TYPES = ['ship', 'section', 'wtdoor', 'cylinder', 'piston', 'hull', 'quay', 'seabed', 'ladder', 'person', 'lifeboat', 'davit', 'liferaft', 'lifebuoy', 'anchor', 'bollard', 'winch', 'engine', 'pump', 'valve', 'pipe', 'tank', 'gauge', 'detector', 'extinguisher', 'fire', 'smoke', 'buoy', 'light', 'sector', 'compass', 'radar', 'clock', 'doc', 'container', 'hatch', 'ecdis', 'nightvessel', 'dayshape', 'eq', 'arrow', 'dim', 'label', 'text', 'zone', 'ring', 'tick', 'cross', 'badge', 'value', 'path'];
      const els = x.diagram?.elements ?? [];
      if (els.length < (full ? 4 : 1)) e.push(`${at}: diagram needs at least ${full ? 4 : 1} elements (a real picture, not a title)`);
      if (els.length > 30) e.push(`${at}: diagram has more than 30 elements`);
      if (x.diagram?.bg && !['sea', 'night', 'deck', 'engine', 'chart', 'blueprint'].includes(x.diagram.bg)) e.push(`${at}: diagram bg "${x.diagram.bg}"`);
      if (x.diagram?.weather && !['clear', 'fog'].includes(x.diagram.weather)) e.push(`${at}: diagram weather "${x.diagram.weather}" (use clear, fog)`);
      if (x.diagram?.coast) {
        const c = COASTS.find((q) => q === x.diagram?.coast);
        if (!c) e.push(`${at}: diagram coast "${x.diagram.coast}" (use ${COASTS.join(', ')})`);
        else if (x.diagram.bg !== 'chart') e.push(`${at}: "coast" belongs to bg "chart"`);
        else if (aground(c, els) >= 0) e.push(`${at}: diagram element ${aground(c, els)} (${els[aground(c, els)].type}) lies on land with coast "${c}"; move it to the water or choose another coast`);
      }
      const words = n.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/);
      let wpos = 0;
      els.forEach((el, j) => {
        if (!TYPES.includes(el.type)) e.push(`${at}: diagram element ${j} type "${el.type}" (use ${TYPES.join(', ')})`);
        if (!Number.isFinite(el.x) || !Number.isFinite(el.y) || el.x < -150 || el.x > 1150 || el.y < -150 || el.y > 950) e.push(`${at}: diagram element ${j} position outside the 1000x800 canvas`);
        if (el.on) {
          const w0 = el.on.toLowerCase().replace(/[^a-z0-9']/g, ' ').trim().split(/\s+/)[0] ?? '';
          const k = words.indexOf(w0, Math.max(0, wpos - 1));
          if (k < 0) e.push(`${at}: diagram element ${j} "on": "${el.on}" is not a word of the narration (elements must follow the narration order)`);
          else wpos = k;
        }
        if (el.move && !words.includes(el.move.on.toLowerCase().replace(/[^a-z0-9']/g, ''))) e.push(`${at}: diagram element ${j} move.on "${el.move.on}" is not in the narration`);
        if (['label', 'text', 'dim', 'value', 'badge'].includes(el.type) && el.type !== 'value' && el.type !== 'dim' && !el.text) e.push(`${at}: diagram element ${j} (${el.type}) needs "text"`);
        if (el.text && el.text.length > (el.type === 'eq' ? 44 : 28)) e.push(`${at}: diagram element ${j} text longer than ${el.type === 'eq' ? 44 : 28} characters`);
        if (el.type === 'eq' && !el.text) e.push(`${at}: diagram element ${j} (eq) needs "text"`);
        if (el.type === 'nightvessel' && el.status && !['power', 'sailing', 'nuc', 'ram', 'cbd', 'anchored', 'aground', 'trawling', 'fishing', 'pilot', 'towing', 'towing-long'].includes(el.status)) e.push(`${at}: nightvessel status "${el.status}"`);
        if (el.type === 'nightvessel' && (el.bearing == null || el.bearing < 0 || el.bearing > 360)) e.push(`${at}: nightvessel needs "bearing" 0-360 (observer's relative bearing from her head)`);
        if (el.type === 'section') {
          if (el.variant && !['bulk', 'tanker', 'container', 'general'].includes(el.variant)) e.push(`${at}: section variant "${el.variant}" (bulk, tanker, container, general)`);
          if (el.heel != null && !(Math.abs(el.heel) <= 40)) e.push(`${at}: section heel must be -40 to 40 degrees`);
          if (el.heelOn && !words.includes(el.heelOn.toLowerCase().replace(/[^a-z0-9']/g, ''))) e.push(`${at}: section heelOn "${el.heelOn}" is not in the narration`);
        }
        if (el.type === 'wtdoor' && el.shutOn && !words.includes(el.shutOn.toLowerCase().replace(/[^a-z0-9']/g, ''))) e.push(`${at}: wtdoor shutOn "${el.shutOn}" is not in the narration`);
        if (el.type === 'piston') {
          if (!['4stroke', '2stroke'].includes(el.variant ?? '')) e.push(`${at}: piston needs variant "4stroke" or "2stroke"`);
          const n4 = el.strokes?.length ?? 0;
          if (n4 && (el.level ? n4 > 1 || !el.cock : el.variant === '2stroke' ? n4 > 2 : n4 !== 4)) e.push(`${at}: piston strokes: four words for a 4stroke (intake, compression, power, exhaust), one or two for a 2stroke (air coming in, power), one (the water coming out) with level + cock`);
          let from = 0;
          for (const w of [...(el.strokes ?? [])]) { const q = words.indexOf(w.toLowerCase().replace(/[^a-z0-9' ]/g, '').split(' ')[0], from); if (q < 0) e.push(`${at}: piston stroke "${w}" is not in the narration (in spoken order)`); else from = q + 1; }
          if (el.bendOn && !words.includes(el.bendOn.toLowerCase().replace(/[^a-z0-9']/g, ''))) e.push(`${at}: piston bendOn "${el.bendOn}" is not in the narration`);
          if (el.bendOn && (!el.level || el.cock)) e.push(`${at}: piston bendOn needs water ("level") and a shut cock`);
        }
        if (el.type === 'dayshape' && !(el.shapes ?? []).every((x) => ['ball', 'cone-up', 'cone-down', 'cylinder', 'diamond'].includes(x))) e.push(`${at}: dayshape shapes must be ball, cone-up, cone-down, cylinder, diamond`);
      });
      if (full && els.filter((el) => el.on).length < 3) e.push(`${at}: diagram needs at least 3 elements timed to spoken words ("on")`);
    }
    if (x.kind === 'toon') {
      const tn = x.toon;
      const SETS = ['deck', 'bridge', 'engineroom', 'quay', 'lifeboat', 'office'];
      const ROLES = ['master', 'officer', 'cadet', 'engineer', 'rating', 'pilot', 'inspector'];
      const FACES = ['neutral', 'happy', 'grin', 'laugh', 'surprised', 'shocked', 'worried', 'sad', 'angry', 'smug', 'confused', 'thinking', 'sleepy', 'determined'];
      const ARMS = ['idle', 'wave', 'point', 'armsUp', 'shrug', 'hips', 'hold', 'think', 'cross', 'reach', 'clap', 'facepalm'];
      const FX = ['smoke', 'steam', 'splash', 'sparkle', 'ring', 'dust', 'exclaim', 'question', 'stars', 'sweat', 'burst'];
      if (!tn || !SETS.includes(tn.set)) e.push(`${at}: toon.set must be one of ${SETS.join(', ')}`);
      if ((tn?.cast?.length ?? 0) > 3) e.push(`${at}: toon.cast has more than 3 characters`);
      for (const c of tn?.cast ?? []) {
        if (!ROLES.includes(c.role)) e.push(`${at}: toon role "${c.role}" (use ${ROLES.join(', ')})`);
        if (c.face && !FACES.includes(c.face)) e.push(`${at}: toon face "${c.face}"`);
        if (c.arms && !ARMS.includes(c.arms)) e.push(`${at}: toon arms "${c.arms}"`);
      }
      const words = n.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/);
      let wpos = 0;
      for (const b of tn?.beats ?? []) {
        const w0 = (b.on ?? '').toLowerCase().replace(/[^a-z0-9']/g, ' ').trim().split(/\s+/)[0] ?? '';
        const j = words.indexOf(w0, wpos);
        if (!w0 || j < 0) e.push(`${at}: toon beat "${b.on}" is not a word of the narration (in order)`);
        else wpos = j + 1;
        if (b.face && !FACES.includes(b.face)) e.push(`${at}: toon beat face "${b.face}"`);
        if (b.arms && !ARMS.includes(b.arms)) e.push(`${at}: toon beat arms "${b.arms}"`);
        if (b.fx && !FX.includes(b.fx)) e.push(`${at}: toon beat fx "${b.fx}"`);
        if ((b.who ?? 0) >= Math.max(1, tn?.cast?.length ?? 1)) e.push(`${at}: toon beat who=${b.who} has no cast member`);
      }
    }
    if (x.kind === 'screen') {
      const sc2 = x.screen;
      if (!sc2?.src || !/^kit\/screens\/[a-z0-9-]+\.webp$/.test(sc2.src)) e.push(`${at}: screen.src must be "kit/screens/<name>.webp" (a real screenshot from the kit or the daily site pull)`);
      else if (!existsSync(p('public', sc2.src))) e.push(`${at}: screenshot ${sc2.src} is not in public/ (run the HeyMariner site pull, or pick one that is there)`);
      if (sc2?.style && !['phone', 'tilt', 'float'].includes(sc2.style)) e.push(`${at}: screen.style "${sc2.style}"`);
      const inImg = (o: {x: number; y: number; w?: number; h?: number}) => o.x >= 0 && o.y >= 0 && o.x + (o.w ?? 0) <= 585 && o.y + (o.h ?? 0) <= 840;
      if (sc2?.focus && (!inImg(sc2.focus) || (sc2.focus.zoom ?? 1) > 1.9)) e.push(`${at}: screen.focus must be inside 585x840 with zoom <= 1.9`);
      const words = n.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/);
      let wpos = 0;
      for (const [j, m] of (sc2?.marks ?? []).entries()) {
        if (!inImg(m)) e.push(`${at}: screen mark ${j} is outside the 585x840 screenshot`);
        const w0 = (m.on ?? '').toLowerCase().replace(/[^a-z0-9']/g, ' ').trim().split(/\s+/)[0] ?? '';
        const k = words.indexOf(w0, wpos);
        if (!w0 || k < 0) e.push(`${at}: screen mark ${j} "on": "${m.on}" is not a word of the narration (in order)`);
        else wpos = k + 1;
        if ((m.label ?? '').length > 26) e.push(`${at}: screen mark ${j} label longer than 26 characters`);
      }
      if ((sc2?.marks?.length ?? 0) > 4) e.push(`${at}: more than 4 marks on one screen`);
    }
    const want = VISUAL_FOR[x.kind];
    if (want && x.visual?.type !== want) e.push(`${at}: needs visual.type "${want}"`);
    let pos = 0;
    for (const cue of x.cues ?? []) {
      const j = n.indexOf(cue, pos);
      if (j < 0) e.push(`${at}: cue "${cue}" is not in the narration (in order)`);
      else pos = j + cue.length;
    }
  });
  if (sc.filter((x) => x.kind === 'toon').length > 2) e.push('more than 2 toon scenes (render time): use other visuals for the rest');
  if (chars > voice.maxCharsPerVideo) e.push(`narration is ${chars} chars, limit ${voice.maxCharsPerVideo}`);
  const est = chars / voice.placeholderCharsPerSecond;
  if (tpl && (est < tpl.seconds[0] * 0.7 || est > tpl.seconds[1] * 1.35)) e.push(`estimated ${est.toFixed(0)} s is outside the ${tpl.id} range ${tpl.seconds[0]}-${tpl.seconds[1]} s`);
  return e;
};

export const narrationText = (s: ContentSpec) => s.scenes.map((x) => x.narration.trim()).filter(Boolean).join(' ');
