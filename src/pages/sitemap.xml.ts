import type { APIRoute } from 'astro';
import { states, houseMeta, committeesFetchedOn } from '../lib/data';
import { entries } from '../lib/explore';

// Every real page, plus the two plain-text files for AI search.
export const GET: APIRoute = ({ site }) => {
  const data = houseMeta.ls.fetchedOn;
  const pages: [string, string, string][] = [
    ['/', data, '1.0'], ['/parliament/', data, '0.9'], ['/chain/', data, '0.9'], ['/committees/', committeesFetchedOn, '0.9'],
    ['/states/', data, '0.9'], ['/delimitation/', data, '0.9'], ['/chain/state/', data, '0.7'], ['/glossary/', data, '0.7'],
    ['/sources/', data, '0.5'], ['/about/', data, '0.5'], ['/terms/', data, '0.2'], ['/privacy/', data, '0.2'],
    ...states.map((s) => [`/states/${s.slug}/`, data, '0.8'] as [string, string, string]),
    ...entries.map((e) => [e.href, e.kind === 'committee' ? committeesFetchedOn : data, '0.7'] as [string, string, string]),
    ['/llms.txt', data, '0.3'], ['/llms-full.txt', data, '0.3'],
  ];
  const seen = new Set<string>();
  const urls = pages.filter(([p]) => !seen.has(p) && seen.add(p))
    .map(([p, d, pr]) => `  <url><loc>${new URL(p, site).href}</loc><lastmod>${d}</lastmod><priority>${pr}</priority></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
