// Search and AI-discovery helpers: short descriptions, breadcrumbs, and the maker's identity.
import { SITE } from './data';

/** Trim to a search-snippet length at a word boundary, ending cleanly. */
export function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sentence = cut.lastIndexOf('. ');
  if (sentence > max * 0.55) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '') + '…';
}

/** The first sentence of a passage. */
export const firstSentence = (s: string) => (s.match(/^.*?[.?!](\s|$)/)?.[0] ?? s).trim();

export const PERSON = {
  '@type': 'Person',
  '@id': `${SITE.portfolio}/#person`,
  name: SITE.author,
  url: SITE.portfolio,
  sameAs: ['https://github.com/sharmaaaryan4012', 'https://www.linkedin.com/in/sharmaaaryan'],
};

export function breadcrumbs(site: URL, trail: [string, string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['India Unpacked', '/'] as [string, string], ...trail].map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: new URL(path, site).href,
    })),
  };
}
