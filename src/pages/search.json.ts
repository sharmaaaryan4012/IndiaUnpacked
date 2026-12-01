import type { APIRoute } from 'astro';
import { entries } from '../lib/explore';
import { states } from '../lib/data';

// Everything you can jump to from the search box.
const ALIAS: Record<string, string> = {
  '/offices/cji/': 'cji', '/offices/pm/': 'pm', '/offices/cec/': 'cec', '/offices/election-commissioners/': 'ec ecs',
  '/offices/lop-ls/': 'lop', '/offices/lop-rs/': 'lop', '/offices/cag/': 'cag', '/offices/upsc/': 'upsc', '/offices/cic/': 'cic',
  '/offices/cvc/': 'cvc', '/offices/cbi-director/': 'cbi', '/offices/nhrc-chair/': 'nhrc', '/offices/ls-speaker/': 'speaker',
  '/offices/attorney-general/': 'ag', '/offices/vice-president/': 'vp', '/offices/lok-sabha/': 'ls', '/offices/rajya-sabha/': 'rs',
};
export const GET: APIRoute = () => {
  const items = [
    ...entries.map((e) => ({ t: e.title, k: e.eyebrow, h: e.href, s: e.search.toLowerCase(), a: ALIAS[e.href] ?? '' })),
    ...states.map((s) => ({ t: s.name, k: s.type === 'state' ? 'State' : 'Union territory', h: `/states/${s.slug}/`, s: `${s.name} ${(s.aliases ?? []).join(' ')} state`.toLowerCase() })),
    { t: 'Parliament, seat by seat', k: 'Page', h: '/parliament/', s: 'parliament lok sabha rajya sabha seats' },
    { t: 'The proposed Delimitation Commission', k: 'Page', h: '/delimitation/', s: 'delimitation commission seats 2026 bill' },
    { t: 'The chain inside a state', k: 'Page', h: '/chain/state/', s: 'state chain mla mlc governor speaker chief minister' },
    { t: 'Glossary', k: 'Page', h: '/glossary/', s: 'glossary terms meaning' },
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } });
};
