import type { APIRoute } from 'astro';
import { SITE } from '../lib/data';
import { header } from '../lib/llms';

export const GET: APIRoute = ({ site }) => {
  const u = (p: string) => new URL(p, site).href;
  const body = `${header(u)}

## Explore
- [Central Vista in 3D](${u('/')}): spin Raisina Hill and tap Rashtrapati Bhavan, Parliament, the Supreme Court, Seva Teerth or a Kartavya Bhavan to start
- [The chain](${u('/chain/')}): animated graph of who elects, selects, appoints and can remove each top office
- [Parliament, seat by seat](${u('/parliament/')}): both Houses by party; pick a committee and its members rise out of the chamber
- [Committees](${u('/committees/')}): every committee and selection panel with its party split and the rule that created it
- [States and union territories](${u('/states/')}): seats in Parliament, the Assembly and Council by party, and the state's appointment chain
- [Delimitation](${u('/delimitation/')}): the Commission proposed by the Delimitation (Second) Bill, 2026, and seats state by state
- [Glossary](${u('/glossary/')}): collegium, LoP, special majority and more, each with its Article
- [Full description](${u('/llms-full.txt')}): every office, committee, ministry and state in one plain-text file

## Key features
- Every office has its own page: who picks it, what it picks, who can remove it, and the law behind each link
- Committee members rise from their real seats in the Lok Sabha and Rajya Sabha seat maps
- Each ministry links to the committee that scrutinises it, and on to the MPs on that committee
- Search across offices, committees, ministries and states (press /)
- Works on phones

## Sources
- [Sources and method](${u('/sources/')}): the Constitution, central Acts, the Lok Sabha and Rajya Sabha Secretariats, state legislature rolls and PRS Legislative Research
- [How it works](${u('/about/')})

## About the maker
- [Aaryan Sharma, portfolio](${SITE.portfolio})
- [GitHub](https://github.com/sharmaaaryan4012)
- [LinkedIn](https://www.linkedin.com/in/sharmaaaryan)
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
