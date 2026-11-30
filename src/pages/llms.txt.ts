import type { APIRoute } from 'astro';
import { SITE, nodes, states, lokSabha, rajyaSabha, coalitionCounts, houseMeta } from '../lib/data';
export const GET: APIRoute = ({ site }) => {
  const u = (p: string) => new URL(p, site).href;
  const c = (s: typeof lokSabha) => coalitionCounts(s).map((x) => `${x.coalition}: ${x.count}`).join(', ');
  const body = `# ${SITE.name}

> ${SITE.description}

Built by Aaryan Sharma (${SITE.portfolio}). Offices are shown by title, not by officeholder name. Party colour is used only for political offices. Every appointment link cites an Article of the Constitution or a section of an Act.

Current strength (from the Lok Sabha and Rajya Sabha Secretariats, fetched ${houseMeta.ls.fetchedOn}):
- Lok Sabha (543): ${c(lokSabha)}
- Rajya Sabha (245): ${c(rajyaSabha)}

## Main pages
- [Central Vista in 3D](${u('/')}): start here
- [The chain](${u('/chain/')}): animated graph of election, selection, appointment and removal
- [Parliament, seat by seat](${u('/parliament/')}): both Houses by party; committees rise from their seats
- [Committees](${u('/committees/')}): every parliamentary committee and statutory selection panel with its party split
- [States and union territories](${u('/states/')}): seats, legislatures and appointment chains
- [Delimitation](${u('/delimitation/')}): the Commission proposed by the Delimitation (Second) Bill, 2026, state by state
- [Jargon buster](${u('/glossary/')}): plain-English meanings with the Article behind each
- [Sources](${u('/sources/')}) and [Method](${u('/about/')})

## Offices
${nodes.map((n) => `- [${n.title}](${u(`/offices/${n.id}/`)})`).join('\n')}

## States and union territories
${states.map((s) => `- [${s.name}](${u(`/states/${s.slug}/`)})`).join('\n')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
