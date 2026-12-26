// Platform-specific titles, captions and hashtags. Never the same text everywhere.
import type {ContentSpec, Metadata, PlatformId, PlatformMeta, Timeline} from '../shared/types.ts';
import {TEMPLATES} from '../shared/templates.ts';
import {config} from './lib.ts';
import {engagementQuestion, hasLink, hashtagsFor, intentOf, keywordsFor, playlistFor, sanitizeSocialCaption, youtubeCategory} from './seo.ts';
import {narrationText} from './spec.ts';

type Social = {website: string; handles: Record<string, string>};
type Brand = {ctas: string[]; name: string};

const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');
const firstLine = (spec: ContentSpec) => {
  const h = spec.scenes[0].heading ?? spec.title;
  return /\?$/.test(h) ? h : spec.title.includes('?') ? spec.title.split('?')[0] + '?' : h;
};
const keyPoints = (spec: ContentSpec) =>
  spec.scenes.filter((s) => !['hook', 'endcard'].includes(s.kind)).flatMap((s) => (s.items?.length ? s.items.map((i) => i.title) : [s.heading ?? ''])).filter(Boolean).slice(0, 6);

export type FullMetadata = Metadata & {seo: {primary: string; secondary: string[]; semantic: string[]; intent: string; tags: string[]; playlists: string[]; categoryId: string; titleCandidates: string[]}};

export const buildMetadata = (spec: ContentSpec, timeline: Timeline, voiceId: string | null, publishSchedule: string | null): FullMetadata => {
  const social = config<Social>('social');
  const brand = config<Brand>('brand');
  const tpl = TEMPLATES[spec.template];
  const kw = keywordsFor(spec);
  const cta = brand.ctas[spec.id.length % brand.ctas.length];
  const q = engagementQuestion(spec);
  const hook = firstLine(spec);
  const isShort = spec.aspect === '9:16' && timeline.totalSeconds <= 180;
  const points = keyPoints(spec);
  const src = spec.sources.map((s) => `${s.publisher ?? s.title}: ${s.url}`).join('\n');

  const titleCandidates = [spec.title, `${kw.primary} explained: ${spec.thumbnailText.toLowerCase()}`, `${spec.title.split(':')[0]} | ${tpl.series ?? tpl.badge.toLowerCase()}`].map((t) => clip(t, 90));
  // strongest = the one that starts with the primary topic words and stays under 70 characters
  const best = [...titleCandidates].sort((a, b) => Number(b.toLowerCase().includes(kw.primary.toLowerCase().split(' ')[0])) - Number(a.toLowerCase().includes(kw.primary.toLowerCase().split(' ')[0])) || Math.abs(a.length - 60) - Math.abs(b.length - 60))[0];

  const ytTags = hashtagsFor(spec, 5);
  const youtubeDesc = [
    spec.meta.description, '',
    'In this video:', ...points.map((p) => `• ${p}`), '',
    `Who should watch: ${spec.audience.join(', ')}.`, '',
    ...(src ? ['Sources:', src, ''] : []),
    `${cta}`, `More maritime knowledge: ${social.website}`, '',
    ytTags.join(' '),
  ].join('\n');

  const fb = sanitizeSocialCaption('facebook', [hook, '', spec.meta.description, '', q, '', hashtagsFor(spec, 4).join(' ')].join('\n'));
  const ig = sanitizeSocialCaption('instagram', [hook, '', clip(spec.meta.description, 320), '', `${cta} Follow ${social.handles.instagram}.`, '', q, '.', hashtagsFor(spec, 10).join(' ')].join('\n'));
  const tt = clip(`${hook} ${spec.thumbnailText.toLowerCase()} ${hashtagsFor(spec, 12, ['#FYP', '#ForYou', '#LearnOnTikTok']).join(' ')}`, 2000);
  const li = [spec.title, '', spec.meta.description, '', `Relevant for: ${spec.audience.join(', ')}.`, '', `Source: ${spec.sources.map((s) => s.publisher ?? s.title).join('; ')}`, `More practical maritime knowledge: ${social.website}`, '', hashtagsFor(spec, 4).join(' ')].join('\n');
  const x = clip(`${clip(hook, 180)} ${hashtagsFor(spec, 2).join(' ')}`, 270);

  if (spec.promo) return promoMetadata(spec, timeline, voiceId, publishSchedule, social.website);
  if (hasLink(fb) || hasLink(ig)) throw new Error('link found in a Facebook/Instagram caption after sanitising');

  const platforms: Record<PlatformId, PlatformMeta> = {
    youtube: {title: clip(`${best}${isShort ? ' #Shorts' : ''}`, 100), caption: youtubeDesc, hashtags: ytTags, keywords: kw.tags},
    facebook: {title: clip(best, 90), caption: fb, hashtags: hashtagsFor(spec, 4), keywords: spec.meta.keywords.slice(0, 8)},
    instagram: {title: clip(best, 90), caption: ig, hashtags: hashtagsFor(spec, 10), keywords: spec.meta.keywords.slice(0, 8)},
    tiktok: {title: clip(spec.thumbnailText, 90), caption: tt, hashtags: hashtagsFor(spec, 12, ['#FYP', '#ForYou']), keywords: spec.meta.keywords.slice(0, 5)},
    linkedin: {title: clip(best, 90), caption: li, hashtags: hashtagsFor(spec, 4), keywords: spec.meta.keywords.slice(0, 8)},
    x: {title: clip(best, 90), caption: x, hashtags: hashtagsFor(spec, 2), keywords: spec.meta.keywords.slice(0, 4)},
  };
  return {
    id: spec.id, title: best, description: spec.meta.description, category: spec.pillar, template: spec.template,
    targetAudience: spec.audience, source: spec.sources, sourceDate: spec.origin.sourceDate ?? spec.sources[0]?.date ?? null,
    script: narrationText(spec), voiceId, duration: timeline.totalSeconds, publishSchedule, platforms,
    seo: {primary: kw.primary, secondary: kw.secondary, semantic: kw.semantic, intent: intentOf(spec), tags: kw.tags, playlists: playlistFor(spec), categoryId: youtubeCategory(spec.pillar), titleCandidates},
  };
};

/** Website-feature adverts: copy rules of kit/heymariner-video-maker (section 9) plus the owner's platform rules.
 * Facebook / Instagram / TikTok: no link and no "heymariner.com" in the caption; the page and guide go in the first comment.
 * YouTube, LinkedIn and X carry the page link (owner: links are fine there). */
const promoMetadata = (spec: ContentSpec, timeline: Timeline, voiceId: string | null, publishSchedule: string | null, website: string): FullMetadata => {
  const pr = spec.promo!;
  const kw = keywordsFor(spec);
  const sentences = spec.meta.description.trim();
  const tags = [...new Set(['#HeyMariner', '#Seafarers', ...spec.meta.hashtags.map((h) => (h.startsWith('#') ? h : '#' + h).replace(/[^#A-Za-z0-9]/g, ''))])].slice(0, 5);
  const isShort = spec.aspect === '9:16' && timeline.totalSeconds <= 180;
  const comment = [pr.page, ...(pr.guideUrl && pr.guideUrl !== pr.page ? [`Step by step guide: ${pr.guideUrl}`] : [])].join('\n');
  const noLink = (t: string) => sanitizeSocialCaption('facebook', t).replace(/heymariner\.com/gi, 'HeyMariner');
  const social = noLink([pr.hook, '', sentences, '', `${pr.freeLine} Link in the comments.`, '', tags.join(' ')].join('\n'));
  const yt = [sentences, '', `Open it: ${pr.page}`, ...(pr.guideUrl ? [`Guide: ${pr.guideUrl}`] : []), '', `${pr.freeLine} Works in the browser on phone, tablet and computer.`, '', pr.safety, '', 'Facts in this video:', ...pr.facts.map((f) => `• ${f.fact} (${f.source})`), '', `More: ${website}`, '', tags.join(' ')].join('\n');
  const title = clip(spec.title, 90);
  const platforms: Record<PlatformId, PlatformMeta> = {
    youtube: {title: clip(`${spec.title}${isShort ? ' #Shorts' : ''}`, 100), caption: yt, hashtags: tags, keywords: kw.tags},
    facebook: {title, caption: social, hashtags: tags, keywords: spec.meta.keywords.slice(0, 8), firstComment: comment},
    instagram: {title, caption: social, hashtags: tags, keywords: spec.meta.keywords.slice(0, 8), firstComment: comment},
    tiktok: {title: clip(spec.thumbnailText, 90), caption: clip(noLink(`${pr.hook} ${pr.freeLine} Link in bio. ${tags.join(' ')}`), 2000), hashtags: tags, keywords: spec.meta.keywords.slice(0, 5)},
    linkedin: {title, caption: [spec.title, '', sentences, '', `${pr.freeLine} ${pr.page}`, '', pr.safety, '', tags.slice(0, 4).join(' ')].join('\n'), hashtags: tags, keywords: spec.meta.keywords.slice(0, 8)},
    x: {title, caption: clip(`${clip(pr.hook, 150)} ${pr.freeLine} ${pr.page} ${tags.slice(0, 2).join(' ')}`, 270), hashtags: tags.slice(0, 2), keywords: spec.meta.keywords.slice(0, 4)},
  };
  if (hasLink(platforms.facebook.caption) || hasLink(platforms.instagram.caption) || hasLink(platforms.tiktok.caption)) throw new Error('link found in an advert caption for Facebook/Instagram/TikTok');
  return {
    id: spec.id, title, description: sentences, category: spec.pillar, template: spec.template, targetAudience: spec.audience, source: spec.sources,
    sourceDate: spec.origin.sourceDate ?? null, script: narrationText(spec), voiceId, duration: timeline.totalSeconds, publishSchedule, platforms,
    seo: {primary: kw.primary, secondary: kw.secondary, semantic: kw.semantic, intent: 'Navigational', tags: kw.tags, playlists: ['HeyMariner Tools'], categoryId: '28', titleCandidates: [spec.title]},
  };
};

/** Copy-paste kit for a manual upload: one block per platform. */
export const uploadKit = (m: Metadata | FullMetadata): string => {
  const P: [string, PlatformId][] = [['YouTube Shorts', 'youtube'], ['Facebook Reel', 'facebook'], ['Instagram Reel', 'instagram'], ['TikTok', 'tiktok'], ['LinkedIn', 'linkedin'], ['X', 'x']];
  const seo = (m as FullMetadata).seo;
  return [`# Upload kit: ${m.title}`, '', `Duration ${m.duration.toFixed(1)} s.`,
    ...(seo ? [`YouTube playlist: ${seo.playlists.join(' + ')} · category id ${seo.categoryId} (27 = Education) · audience: not made for kids · intent: ${seo.intent}`] : []), '',
    ...P.flatMap(([name, k]) => {
      const x = m.platforms[k];
      return [`## ${name}`, '', '**Title**', '', '```', x.title, '```', '', '**Description / caption**', '', '```', x.caption, '```', '', ...(k === 'youtube' ? ['**Tags**', '', '```', x.keywords.join(', '), '```', ''] : [])];
    })].join('\n');
};
