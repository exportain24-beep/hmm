// Which animated backdrop a scene uses, and the visual "signature" of a video, shared by the renderer and the validator.
import type {ContentSpec, Motif, SceneSpec} from './types';

const RULES: [RegExp, Motif][] = [
  [/radar|arpa|\bcpa\b|tcpa|target/, 'radar'],
  [/mooring|snap.?back|bollard|hawser|winch|berth|alongside|tug/, 'mooring'],
  [/generator|switchboard|blackout|alternator|breaker|electrical|battery|voltage/, 'generator'],
  [/pump|pipe|valve|ballast|bilge|flow|pressure/, 'pump'],
  [/fire|flame|smoke|co2|extinguish|sprinkler/, 'fire'],
  [/lifeboat|davit|abandon|survival craft|liferaft|muster/, 'lifeboat'],
  [/anchor|windlass|chain|cable|scope/, 'anchor'],
  [/cargo|container|crane|hatch|lashing|stowage|bulk/, 'cargo'],
  [/weather|storm|wind|heavy sea|swell|typhoon|cyclone|visibility|fog/, 'weather'],
  [/hours of rest|rest hours|fatigue|watch(keeping)? schedule|24.hour|hours? in any|work hours/, 'clock'],
  [/bridge team|helm|wheelhouse|watch officer|lookout|steering|autopilot|ecdis display/, 'bridge'],
  [/inspection|psc|port state|audit|survey|certificate|detention|deficienc|checklist|record book/, 'inspection'],
  [/enclosed|oxygen|atmosphere|gas test|permit|\btank|void space|rescue/, 'tank'],
  [/engine|fuel|separator|purifier|boiler|sulphur|ppm|machinery|changeover/, 'engine'],
  [/chart|contour|catzoc|passage|sounding|depth|draught|keel/, 'chart'],
  [/\bimo\b|marpol|solas|stcw|emission|\beca|regulation|convention|in force|areas/, 'globe'],
  [/danger|risk|warning|alarm|collision|night|lights?\b|who gives way|give way|keep clear/, 'lighthouse'],
];

/** Chooses a backdrop from the words of the scene when the script did not name one. */
export const pickMotif = (spec: ContentSpec, scene: SceneSpec): Motif => {
  if (scene.motif) return scene.motif;
  const s = `${scene.label ?? ''} ${scene.heading ?? ''} ${scene.narration}`.toLowerCase();
  for (const [re, m] of RULES) if (re.test(s)) return m;
  const byPillar: Partial<Record<string, Motif>> = {engine: 'engine', regulation: 'globe', environment: 'globe', safety: 'lighthouse', terminology: 'chart', equipment: 'chart', colreg: 'lighthouse', market: 'globe', news: 'voyage'};
  return byPillar[spec.pillar] ?? 'voyage';
};

/** Scene kinds that draw their own topic graphic instead of a backdrop. */
export const VISUAL_KINDS = ['colreg3d', 'contour3d', 'zoc3d', 'radar', 'ukc', 'toon'];

/** Visual element per scene (endcard excluded): the scene's own graphic kind, or its backdrop motif. */
export const visualsOf = (spec: ContentSpec): string[] =>
  spec.scenes.filter((s) => s.kind !== 'endcard').map((s) => (s.kind === 'screen' ? `screen:${s.screen?.src ?? ''}:${s.screen?.style ?? 'phone'}` : s.kind === 'diagram' || (s.kind === 'hook' && s.diagram) ? `diagram:${s.id}:${[...new Set((s.diagram?.elements ?? []).map((e) => e.type))].sort().join('+')}` : s.kind === 'toon' ? `toon:${s.toon?.set ?? 'deck'}` : VISUAL_KINDS.includes(s.kind) ? `kind:${s.kind}` : `motif:${pickMotif(spec, s)}`));

/** Problems with how a video's visuals repeat inside itself and against recent videos. */
export const varietyProblems = (spec: ContentSpec, recent: ContentSpec[]): string[] => {
  const out: string[] = [];
  const v = visualsOf(spec);
  const set = new Set(v);
  if (set.size < Math.min(4, v.length)) out.push(`only ${set.size} different visuals in ${v.length} scenes (need at least ${Math.min(4, v.length)}): give scenes different motifs`);
  const counts = new Map<string, number>();
  for (const x of v) counts.set(x, (counts.get(x) ?? 0) + 1);
  for (const [x, n] of counts) if (n > 2) out.push(`${x} used on ${n} scenes (max 2)`);
  for (const r of recent) {
    const rs = new Set(visualsOf(r));
    const inter = [...set].filter((x) => rs.has(x)).length;
    const jac = inter / new Set([...set, ...rs]).size;
    if (jac > 0.4) out.push(`visuals too similar to "${r.id}" (${Math.round(jac * 100)}% overlap, max 40%): shared ${[...set].filter((x) => rs.has(x)).join(', ')}`);
    if (v[0] === visualsOf(r)[0] && recent.indexOf(r) >= recent.length - 3) out.push(`hook uses the same visual (${v[0]}) as recent video "${r.id}"`);
  }
  return out;
};

/** Owner's rules for new videos (15 Nov 2026): no cartoon humans (toon), and every content scene shows a
 * detailed 2D picture of what the voice says (diagram) or a dedicated technical visual; text-only scenes are out. */
export const styleProblems = (spec: ContentSpec): string[] => {
  if (spec.promo) return promoProblems(spec);
  const out: string[] = [];
  const TEXT_ONLY = ['term', 'statement', 'bullets', 'qa', 'checklist', 'compare', 'stat', 'timeline'];
  spec.scenes.forEach((s, i) => {
    if (s.kind === 'toon') out.push(`scenes[${i}]: toon scenes are switched off (owner, 15 Nov 2026): use a 2D "diagram" scene`);
    if (TEXT_ONLY.includes(s.kind)) out.push(`scenes[${i}]: "${s.kind}" is a text scene: show it as a 2D "diagram" scene instead (owner: visuals must show what the voice says)`);
  });
  const diagrams = spec.scenes.filter((s) => s.kind === 'diagram').length;
  if (diagrams < 3) out.push(`only ${diagrams} diagram scenes: at least 3 detailed 2D diagrams per video`);
  // docs/CONTENT-ARCHITECT-SPEC.md: one concept, a mini lesson of 50-60 s
  const chars = spec.scenes.reduce((a, s) => a + s.narration.trim().length, 0);
  if (chars < 700 || chars > 940) out.push(`narration is ${chars} characters: a Short is 50-60 s (about 700-940 characters, aim for 800)`);
  const ORDER = ['hook', 'context', 'explain', 'example', 'mistake', 'takeaway', 'endcard'];
  const beats = spec.scenes.map((s) => s.beat);
  if (beats.some((b) => !b)) out.push('every scene needs "beat": hook, context, explain, example, mistake, takeaway or endcard');
  else {
    for (const need of ORDER) if (!beats.includes(need as never)) out.push(`lesson step "${need}" is missing (HOOK > CONTEXT > EXPLANATION > PRACTICAL EXAMPLE > COMMON MISTAKE > TAKEAWAY)`);
    for (let i = 1; i < beats.length; i++) if (ORDER.indexOf(beats[i]!) < ORDER.indexOf(beats[i - 1]!)) out.push(`scene ${i}: beat "${beats[i]}" comes after "${beats[i - 1]}" (keep the lesson order)`);
  }
  const c = spec.concept;
  const TYPES = ['Concept Explainer', 'Real Ship Scenario', 'Calculation', 'Regulation Explained', 'Common Mistake', 'Officer Tip', 'PSC Question', 'Oral Exam Question', 'Cadet Question', 'Equipment Explained', 'Difference Between Two Things', 'Troubleshooting', 'Emergency Scenario', 'Night Navigation Challenge', 'Identify the Vessel', 'What Would You Do?', 'Myth vs Reality', 'Before Departure', 'Before Arrival', 'Pre-Cargo Checklist Concept', 'Engine Room Concept', 'Cargo Hazard', 'Safety Lesson', 'Case Study', 'Accident Lesson', 'Practical Calculation', 'Maritime Quiz', 'Officer Interview Question', 'Watchkeeping Scenario', 'Ship-Type Specific Lesson'];
  if (!c) out.push('"concept" metadata is missing (domain, category, concept, contentType, audience, department, knowledgeLevel, safetyCriticality, keyTakeaway, commonMistake, relatedTopics)');
  else {
    for (const k of ['domain', 'category', 'concept', 'contentType', 'audience', 'department', 'knowledgeLevel', 'safetyCriticality', 'keyTakeaway', 'commonMistake'] as const) if (!c[k]) out.push(`concept.${k} is missing`);
    if (c.contentType && !TYPES.includes(c.contentType)) out.push(`concept.contentType "${c.contentType}" is not one of the 30 content types`);
    if (!Array.isArray(c.relatedTopics) || c.relatedTopics.length < 3 || c.relatedTopics.length > 5) out.push('concept.relatedTopics needs 3-5 next topics');
  }
  return out;
};

/** Rules for website-feature adverts (owner, 27 Dec 2026; kit/heymariner-video-maker/SKILL.md). */
export const PROMO_STYLES = ['walkthrough', 'problem-solution', 'new-feature', 'calculator', 'teaser', 'comparison', 'lesson-to-tool'] as const;
export const promoProblems = (spec: ContentSpec): string[] => {
  const out: string[] = [];
  const pr = spec.promo!;
  if (!spec.template.startsWith('site-')) out.push(`template "${spec.template}": adverts use a site-* template`);
  if (!PROMO_STYLES.includes(pr.style)) out.push(`promo.style "${pr.style}" (use ${PROMO_STYLES.join(', ')})`);
  for (const k of ['service', 'guide', 'page', 'hook', 'safety', 'freeLine', 'kitVersion'] as const) if (!pr[k]) out.push(`promo.${k} is missing`);
  if (pr.page && !/^https:\/\/heymariner\.com\//.test(pr.page)) out.push('promo.page must be a https://heymariner.com/ address');
  if (!pr.facts?.length || pr.facts.some((f) => !f.fact || !f.source)) out.push('promo.facts: every fact needs its source (brief 6.x, guide + step, or live feed + time)');
  if (spec.scenes.some((s) => s.kind === 'toon')) out.push('no toon scenes');
  const screens = spec.scenes.filter((s) => s.kind === 'screen').length;
  if (screens < 1) out.push('an advert shows the real site: at least one "screen" scene');
  const visual = spec.scenes.filter((s) => ['screen', 'diagram'].includes(s.kind)).length;
  if (visual < Math.min(2, spec.scenes.length - 2)) out.push('at least 2 screen or diagram scenes');
  const chars = spec.scenes.reduce((a, s) => a + s.narration.trim().length, 0);
  const [lo, hi] = pr.style === 'teaser' ? [170, 380] : [420, 820];
  if (chars < lo || chars > hi) out.push(`narration is ${chars} characters: a ${pr.style} advert is ${lo}-${hi} (teaser 12-20 s, others 30-45 s)`);
  const end = spec.scenes.at(-1);
  if (end?.kind !== 'endcard') out.push('last scene must be the end card');
  if (end && !/heymariner\.com/i.test(end.narration)) out.push('the end card narration must say "heymariner.com"');
  const all = spec.scenes.map((s) => `${s.narration} ${s.heading ?? ''} ${s.body ?? ''}`).join(' ');
  const BANNED = /\b(official|approved|certified|guaranteed|number one|#1|best in the world|used by thousands|100% accurate|revolutionary|game-changer|unlock|seamless|cutting-edge|ultimate|dive in|elevate|empower|download (our|the) app)\b/i;
  const m = all.match(BANNED);
  if (m) out.push(`"${m[0]}" is not allowed in HeyMariner adverts (truth rules of the kit)`);
  if (/replaces? (your )?(ecdis|navtex|radar|official charts)/i.test(all)) out.push('never say HeyMariner replaces ECDIS, charts, NAVTEX or radar');
  return out;
};
