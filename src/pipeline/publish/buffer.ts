// Buffer GraphQL API (https://api.buffer.com) for TikTok, LinkedIn and X.
// Buffer has no binary upload: it pulls the video from a public URL (see hosting.ts).
import {env, fetchRetry, okJson, PipelineError} from '../lib.ts';
import type {PlatformId} from '../../shared/types.ts';
import type {Publisher} from './index.ts';
import {ensurePublicUrl} from './hosting.ts';

const gql = async <T>(query: string, variables: Record<string, unknown>, retries: number): Promise<T> => {
  const res = await fetchRetry('https://api.buffer.com', {
    method: 'POST',
    headers: {authorization: `Bearer ${env('BUFFER_ACCESS_TOKEN')}`, 'content-type': 'application/json'},
    body: JSON.stringify({query, variables}),
  }, {stage: 'buffer', retries});
  if (res.status === 401 || res.status === 403) throw new PipelineError('buffer', 'Buffer rejected the API key (expired or wrong account).');
  const j = await okJson<{data?: T; errors?: {message: string}[]}>(res, 'buffer');
  if (j.errors?.length) throw new PipelineError('buffer', j.errors.map((e) => e.message).join('; ').slice(0, 400));
  return j.data as T;
};

type Channel = {id: string; name: string; service: string};
const SERVICE: Record<string, string[]> = {tiktok: ['tiktok'], linkedin: ['linkedin'], x: ['twitter', 'x'], facebook: ['facebook'], instagram: ['instagram']};

export const listChannels = async (): Promise<Channel[]> => {
  const acc = await gql<{account: {organizations: {id: string}[]}}>('query { account { organizations { id } } }', {}, 1);
  const out: Channel[] = [];
  for (const org of acc.account.organizations) {
    const d = await gql<{channels: Channel[]}>('query Channels($input: ChannelsInput!) { channels(input: $input) { id name service } }', {input: {organizationId: org.id}}, 1);
    out.push(...d.channels);
  }
  return out;
};

const channelId = async (platform: string, channelVar: string): Promise<string> => {
  if (env(channelVar)) return env(channelVar);
  const found = (await listChannels()).filter((c) => SERVICE[platform]?.includes(c.service.toLowerCase()));
  if (found.length === 1) return found[0].id;
  throw new PipelineError('buffer', found.length ? `several ${platform} channels in Buffer: set the ${channelVar} variable` : `no ${platform} channel is connected in this Buffer account`);
};

const CREATE = `mutation CreatePost($input: CreatePostInput!) {
  createPost(input: $input) {
    ... on PostActionSuccess { post { id } }
    ... on MutationError { message }
  }
}`;

const make = (platform: 'tiktok' | 'linkedin' | 'x'): Publisher => ({
  id: platform as PlatformId,
  requiredEnv: ['BUFFER_ACCESS_TOKEN'],
  async health() {
    const ch = await listChannels();
    const mine = ch.filter((c) => SERVICE[platform].includes(c.service.toLowerCase()));
    for (const c of mine) {
      // a channel can be listed and still be disconnected: posts are refused until the owner reconnects it
      const st = await gql<{channel: {isDisconnected?: boolean}}>('query C($input: ChannelInput!) { channel(input: $input) { isDisconnected } }', {input: {id: c.id}}, 1).catch((e) => ({channel: {isDisconnected: false}, err: (e as Error).message}));
      if (st.channel?.isDisconnected) throw new PipelineError('buffer', `${platform} channel ${c.name} is DISCONNECTED: reconnect it in Buffer`);
      if ('err' in st) return `channel: ${c.name} (connection state unknown: ${String(st.err).slice(0, 120)})`;
    }
    return mine.length ? `channel: ${mine.map((c) => c.name).join(', ')}` : `NO ${platform} channel connected (found: ${ch.map((c) => c.service).join(', ') || 'none'})`;
  },
  async publish({file, meta, cfg, id}) {
    const url = await ensurePublicUrl(file, `${id}.mp4`);
    const m = meta.platforms[platform as PlatformId];
    const metadata: Record<string, unknown> = platform === 'tiktok' ? {tiktok: {title: m.title}} : {};
    const input = {
      text: m.caption,
      channelId: await channelId(platform, String(cfg.channelVar ?? '')),
      schedulingType: 'automatic',
      mode: String(cfg.bufferMode ?? 'shareNow'),
      needsApproval: false,
      assets: [{video: {url}}],
      ...(Object.keys(metadata).length ? {metadata} : {}),
    };
    // not retried: createPost is not idempotent
    const d = await gql<{createPost: {post?: {id: string}; message?: string}}>(CREATE, {input}, 0);
    if (!d.createPost.post?.id) throw new PipelineError('buffer', `createPost refused: ${d.createPost.message ?? 'unknown error'}`);
    return {id: d.createPost.post.id};
  },
});

export const TikTokPublisher = make('tiktok');
export const LinkedInPublisher = make('linkedin');
export const XPublisher = make('x');
