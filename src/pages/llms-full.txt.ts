import type { APIRoute } from 'astro';
import { SITE, states, party, delimitation } from '../lib/data';
import { entries, type Entry } from '../lib/explore';
import { header } from '../lib/llms';
import glossary from '../../data/curated/glossary.json';

// Everything on the site as plain Markdown, for crawlers and assistants that do not run JavaScript.
export const GET: APIRoute = ({ site }) => {
  const u = (p: string) => new URL(p, site).href;
  const line = (e: Entry) => {
    const picked = e.pickedBy.map((g) => `${g.verb}: ${g.links.map((l) => l.title).join(', ')}`).join('. ');
    const decides = e.decides.map((g) => `${g.verb}: ${g.links.map((l) => l.title).join(', ')}`).join('. ');
    const removed = e.removedBy.length ? `Can be removed by: ${e.removedBy.map((l) => l.title).join(', ')}` : '';
    const facts = e.facts.map((f) => `${f.label}: ${f.value}`).join('; ');
    const law = [...(e.basis ?? []), ...e.law].map((c) => c.detail).filter((d, i, a) => d && a.indexOf(d) === i).slice(0, 6).join('; ');
    return [`### [${e.title}](${u(e.href)})`, e.lede, facts && `Facts: ${facts}.`, picked && `${picked}.`, decides && `${decides}.`, removed && `${removed}.`, law && `Law: ${law}.`]
      .filter(Boolean).join('\n');
  };
  const group = (k: Entry['kind'][]) => entries.filter((e) => k.includes(e.kind)).map(line).join('\n\n');
  const stateLine = (s: (typeof states)[number]) => {
    const gov = s.governing ? party(s.governing).name : null;
    return `- [${s.name}](${u(`/states/${s.slug}/`)}): ${s.ls} Lok Sabha seats (${s.lsProposed} under the Delimitation Bills${s.lsByPopulation != null ? `, ${s.lsByPopulation} by 2027 population` : ''})${s.rs ? `, ${s.rs} Rajya Sabha` : ''}${s.assembly ? `, Assembly of ${s.assembly}` : ''}${s.council ? `, Legislative Council of ${s.council}` : ''}${gov ? `. Chief Minister's party: ${gov}` : ''}.`;
  };
  const body = `${header(u)}

## What it is
Category: interactive civic reference and explainer on Indian government and politics (Indian polity).

India Unpacked maps who elects, selects, appoints and can remove each top office in India. Start in a 3D model of the Central Vista in New Delhi, tap a building, and follow the chain from post to post: from a ministry to the parliamentary committee that examines it, to the MPs on that committee and the seats they hold, to the presiding officer who put them there.

## Who it is for
Politically curious readers, students preparing for the UPSC civil services exam or civics courses, journalists and anyone who wants to know who really chooses India's officeholders.

## The problem it solves
"Appointed by the President" hides who actually makes the choice. The President acts on the advice of the Council of Ministers (Art. 74), selection panels are chaired by the Prime Minister, and committee seats are filled by presiding officers. India Unpacked lays the full chain out, with how many choosers sit on the governing side, and cites the Article or Act behind every link.

## How it works
1. Spin the 3D Central Vista and tap a building, or search for any office, committee, ministry or state.
2. Each card shows who picks the office, what it picks, who can remove it and the law behind each link.
3. Tap any link to go one step further. A trail keeps the path you took.
4. On the Parliament page, pick a committee and watch its members rise from their seats.

## Pages
- [Home: Central Vista in 3D](${u('/')})
- [The chain](${u('/chain/')}) and [the chain inside a state](${u('/chain/state/')})
- [Parliament, seat by seat](${u('/parliament/')})
- [Committees](${u('/committees/')})
- [States and union territories](${u('/states/')})
- [Delimitation](${u('/delimitation/')})
- [Glossary](${u('/glossary/')}), [Sources](${u('/sources/')}), [How it works](${u('/about/')})

## Offices, Houses and selection panels
${group(['people', 'house', 'post', 'panel'])}

## Parliamentary committees
${group(['committee'])}

## Ministries and the committees that examine them
${group(['ministry'])}

## States and union territories
${states.map(stateLine).join('\n')}

## The proposed Delimitation Commission
${delimitation.status}
${(delimitation.bills as { title: string; role: string }[]).map((b) => `- ${b.title}: ${b.role}`).join('\n')}

Members of the Commission:
${(delimitation.commission as { title: string; who: string; chosenBy: string }[]).map((m) => `- ${m.title}: ${m.who}. ${m.chosenBy}.`).join('\n')}

## Glossary
${[...glossary.terms].sort((a, b) => a.term.localeCompare(b.term)).map((t) => `- ${t.term}: ${t.short}${t.cite ? ` (${t.cite})` : ''}`).join('\n')}

## Links
- Site: ${u('/')}
- Maker: Aaryan Sharma, ${SITE.portfolio}
- GitHub: https://github.com/sharmaaaryan4012
- LinkedIn: https://www.linkedin.com/in/sharmaaaryan
`;
  return new Response(body.replace(/\.\./g, '.'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
