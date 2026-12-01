// The rabbit hole: every post, House, panel, committee and ministry as one card,
// with the links that lead one level deeper ("who picks this?") and one level out ("what does it pick?").
import {
  nodes, edges, cite, nodeById, committees, committeeSplit, governingShare, seatById, coalitions,
  lokSabha, rajyaSabha, coalitionCounts, type Citation, type Committee,
} from './data';
import vista from '../../data/curated/vista.json';
import basisFile from '../../data/curated/committee-basis.json';

export type Kind = 'post' | 'house' | 'panel' | 'committee' | 'ministry' | 'people';
export interface Link { href: string; title: string; sub?: string; formal?: boolean; status?: string; party?: string }
export interface Group { verb: string; hint?: string; links: Link[] }
export interface Fact { value: string; label: string }
export interface ArcMember { color: string; label: string; chair?: boolean; hollow?: boolean; href?: string }
export interface Entry {
  href: string; kind: Kind; eyebrow: string; title: string; lede: string;
  facts: Fact[]; arc?: ArcMember[]; hemi?: 'ls' | 'rs';
  pickedBy: Group[]; decides: Group[]; removedBy: Link[];
  law: Citation[]; search: string; basis?: Citation[];
}

const officeHref = (id: string) => `/offices/${id}/`;
const KIND: Record<string, Kind> = { electorate: 'people', house: 'house', collective: 'panel', office: 'post' };
const EYEBROW: Record<Kind, string> = {
  post: 'Post', house: 'House', panel: 'Panel', committee: 'Parliamentary committee', ministry: 'Ministry', people: 'Voters',
};
const uniqCites = (cs: Citation[]) => cs.filter((c, i, a) => a.findIndex((x) => x.url === c.url && x.detail === c.detail) === i);

// Verbs, phrased from the point of view of the card you are on. Order sets the reading order.
const UP: [string, string, string?][] = [
  ['elects', 'Elected by'], ['selects', 'Chosen by'], ['recommends', 'Put forward by'], ['nominates', 'One member picked by'],
  ['confidence', 'Stays in office while it has the support of'], ['recognises', 'Recognised by'],
  ['member', 'Sitting on this panel', 'Tap a member to see who picks them'],
  ['appoints', 'Formally appointed by', 'Signs the appointment, on advice'], ['advises', 'Advised by'],
];
const DOWN: [string, string][] = [
  ['elects', 'Elects'], ['selects', 'Chooses'], ['recommends', 'Puts forward'], ['nominates', 'Picks one member of'],
  ['appoints', 'Formally appoints'], ['member', 'Sits on'], ['recognises', 'Recognises'], ['advises', 'Advises'], ['confidence', 'Keeps in office'],
];

function nodeEntries(): Entry[] {
  return nodes.map((n) => {
    const ins = edges.filter((e) => e.to === n.id);
    const outs = edges.filter((e) => e.from === n.id && e.type !== 'removes');
    const pickedBy: Group[] = UP.map(([t, verb, hint]) => ({
      verb, hint,
      links: ins.filter((e) => e.type === t).map((e) => {
        const src = nodeById(e.from)!;
        return { href: officeHref(src.id), title: src.title, sub: e.condition, formal: !!e.formal, status: e.status };
      }),
    })).filter((g) => g.links.length);
    // A panel's "nominates" edge (the PM's pick of a minister) reads better as a member.
    const decides: Group[] = DOWN.map(([t, verb]) => ({
      verb,
      links: outs.filter((e) => e.type === t).map((e) => {
        const dst = nodeById(e.to)!;
        return { href: officeHref(dst.id), title: dst.title, formal: !!e.formal, status: e.status };
      }),
    })).filter((g) => g.links.length);
    const removedBy = ins.filter((e) => e.type === 'removes').map((e) => ({ href: officeHref(e.from), title: nodeById(e.from)!.title, sub: e.condition }));
    const facts: Fact[] = [];
    const m = n.measure?.match(/^(\d+ of \d+) (.*)$/);
    if (m) facts.push({ value: m[1], label: m[2] });
    if (n.id === 'lok-sabha' || n.id === 'rajya-sabha') facts.push(...houseFacts(n.id === 'lok-sabha' ? 'ls' : 'rs'));
    const short = (t?: string) => t?.split(':')[0].split(' (')[0];
    if (n.tenure && short(n.tenure)!.length <= 34) facts.push({ value: short(n.tenure)!, label: 'Tenure' });
    if (n.removal && short(n.removal)!.length <= 34) facts.push({ value: short(n.removal)!, label: 'How it can be removed' });
    let arc: ArcMember[] | undefined;
    if (n.committee) {
      const c = committees.find((x) => x.id === n.committee)!;
      arc = membersArc(c);
    }
    const kind = KIND[n.kind] ?? 'post';
    return {
      href: officeHref(n.id), kind, eyebrow: n.status === 'proposed' ? `${EYEBROW[kind]} · proposed` : EYEBROW[kind],
      title: n.title, lede: n.summary, facts: facts.slice(0, 3), arc,
      hemi: n.id === 'lok-sabha' ? 'ls' : n.id === 'rajya-sabha' ? 'rs' : undefined,
      pickedBy, decides, removedBy,
      law: uniqCites([...ins, ...outs].flatMap((e) => e.citation.map(cite))),
      search: `${n.title} ${n.summary}`,
    };
  });
}

function membersArc(c: Committee): ArcMember[] {
  const order = ['india', 'other', 'independent', 'nominated', 'vacant', 'nda', 'none'];
  return c.members
    .map((m) => {
      const s = seatById(m.seat);
      const color = s ? s.party.color : m.label?.includes('Cabinet Minister') ? '#F4993E' : 'transparent';
      const co = s ? s.party.coalition : m.label?.includes('Cabinet Minister') ? 'nda' : 'none';
      const who = m.label || (m.role === 'chair' ? 'Chairperson' : 'Member');
      const where = s ? `${s.party.name}${s.constituency ? `, ${s.constituency}` : ''}` : m.seat ? 'Seat not matched to a sitting member' : 'Not an MP';
      return {
        color, co, chair: m.role === 'chair', hollow: !s && !m.label?.includes('Cabinet'),
        label: `${who} · ${where}`,
        href: m.office ? officeHref(m.office) : s ? officeHref(s.house === 'ls' ? 'lok-sabha' : 'rajya-sabha') : undefined,
      };
    })
    .sort((a, b) => order.indexOf(a.co) - order.indexOf(b.co))
    .map(({ co, ...rest }) => rest);
}

// How members of each kind of parliamentary committee get there.
function committeeOrigin(c: Committee): { pickedBy: Group[]; law: Citation[] } {
  const law = [cite('lsRules:Rules of Procedure and Conduct of Business in Lok Sabha; Rules of Procedure, Rajya Sabha')];
  const speaker = { href: officeHref('ls-speaker'), title: 'Speaker, Lok Sabha' };
  const chairman = { href: officeHref('vice-president'), title: 'Chairman, Rajya Sabha', sub: 'The Vice-President' };
  const ls = { href: officeHref('lok-sabha'), title: 'Lok Sabha' }, rs = { href: officeHref('rajya-sabha'), title: 'Rajya Sabha' };
  const hasRs = c.members.some((m) => m.house === 'rs'), hasLs = c.members.some((m) => m.house === 'ls');
  const lsRun = c.servicedBy?.startsWith('Lok');
  if (c.group === 'Departmentally related standing committees') {
    return { law, pickedBy: [
      { verb: 'Members nominated by', links: [{ ...speaker, sub: 'Lok Sabha members' }, { ...chairman, sub: 'Rajya Sabha members' }] },
      { verb: 'Chair appointed by', links: [lsRun ? speaker : chairman] },
    ] };
  }
  if (c.group === 'Financial committees') {
    return { law, pickedBy: [
      { verb: 'Lok Sabha members elected by', hint: 'Each year, by proportional representation', links: [ls] },
      ...(hasRs ? [{ verb: 'Rajya Sabha members nominated by', links: [rs] }] : []),
      { verb: 'Chair appointed by', links: [speaker] },
    ] };
  }
  if (c.group === 'Joint and select committees on Bills') {
    return { law, pickedBy: [{ verb: 'Set up by a motion of', links: [...(hasLs ? [ls] : []), ...(hasRs ? [rs] : [])] }] };
  }
  return { law, pickedBy: [{ verb: 'Members nominated by', links: [lsRun ? speaker : chairman] }] };
}

// Ministries examined by each committee, from the ministry map in the 3D scene.
type Min = { name: string; committee: string; building: string; buildingId: string };
const ministries: Min[] = (vista.landmarks as any[]).flatMap((l) =>
  (l.ministries ?? []).map(([name, committee]: [string, string]) => ({ name, committee, building: l.title, buildingId: l.id })),
);
export const ministrySlug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

export const committeeHref = (id: string) => {
  const c = committees.find((x) => x.id === id);
  if (c?.statutory) return officeHref(nodes.find((n) => n.committee === id)!.id);
  return `/committees/${id}/`;
};

function committeeEntries(): Entry[] {
  return committees.filter((c) => !c.statutory).map((c) => {
    const split = committeeSplit(c);
    const { gov, total } = governingShare(c);
    const top = split[0];
    const origin = committeeOrigin(c);
    const mins = ministries.filter((m, i, a) => m.committee === c.id && a.findIndex((x) => x.name === m.name) === i);
    const b = (basisFile.committees as Record<string, { does: string; basis: Citation[] }>)[c.id];
    return {
      href: committeeHref(c.id), kind: 'committee', eyebrow: c.group.replace(/s$/, '').replace(/committees on Bills$/, 'committee on a Bill'),
      title: c.name,
      lede: b ? `${b.does}${mins.length ? ` The ministries it examines include the Ministry of ${mins.map((m) => m.name).join(' and the Ministry of ')}.` : ''}` : `${c.members.length} members${c.servicedBy ? `, run by the ${c.servicedBy}` : ''}.`,
      basis: b?.basis,
      facts: [
        { value: `${gov} of ${total}`, label: 'members from the governing NDA' },
        { value: String(c.members.length), label: 'members' },
        ...(top ? [{ value: `${top.count}`, label: `from ${top.label}` }] : []),
      ],
      arc: membersArc(c),
      pickedBy: origin.pickedBy,
      decides: mins.length ? [{ verb: 'Examines', links: mins.map((m) => ({ href: `/ministries/${ministrySlug(m.name)}/`, title: `Ministry of ${m.name}` })) }] : [],
      removedBy: [],
      law: b?.basis ?? origin.law,
      search: `${c.name} committee ${mins.map((m) => m.name).join(' ')}`,
    };
  });
}

function ministryEntries(): Entry[] {
  const seen = new Set<string>();
  const where = (name: string) => {
    const b = [...new Set(ministries.filter((x) => x.name === name).map((x) => x.building))];
    return b.length > 1 ? `${b.join(' or ')}` : b[0];
  };
  return ministries.filter((m) => !seen.has(m.name) && seen.add(m.name)).map((m) => {
    const c = committees.find((x) => x.id === m.committee)!;
    const { gov, total } = governingShare(c);
    return {
      href: `/ministries/${ministrySlug(m.name)}/`, kind: 'ministry', eyebrow: 'Ministry', title: `Ministry of ${m.name}`,
      lede: `Run by a Union minister. Its budget and Bills go to the ${c.name} committee, whose members are drawn below by party.`,
      facts: [
        { value: `${gov} of ${total}`, label: 'committee members from the governing NDA' },
        { value: where(m.name), label: where(m.name).includes(' or ') ? 'where it sits (announced for the pair)' : 'where it sits' },
      ],
      arc: membersArc(c),
      pickedBy: [
        { verb: 'Examined by', hint: 'The committee that scrutinises this ministry', links: [{ href: committeeHref(c.id), title: c.name, sub: `${c.members.length} MPs` }] },
        { verb: 'Minister appointed on the advice of', links: [{ href: officeHref('pm'), title: 'Prime Minister' }] },
      ],
      decides: [],
      removedBy: [],
      law: [cite('constitution:Art. 75(1)'), ...committeeOrigin(c).law],
      search: `${m.name} ministry ${c.name}`,
    };
  });
}

export const entries: Entry[] = [...nodeEntries(), ...committeeEntries(), ...ministryEntries()];
export const entryByHref = (href: string) => entries.find((e) => e.href === href);

// House summary for the house cards.
export function houseFacts(h: 'ls' | 'rs'): Fact[] {
  const cc = coalitionCounts(h === 'ls' ? lokSabha : rajyaSabha);
  const get = (c: string) => cc.find((x) => x.coalition === c)?.count ?? 0;
  const total = h === 'ls' ? 543 : 245;
  return [
    { value: `${get('nda')} of ${total}`, label: `seats held by the ${coalitions.nda.short}` },
    { value: String(get('india')), label: `${coalitions.india.short} seats` },
    { value: String(h === 'ls' ? 272 : 123), label: 'needed for a majority' },
  ];
}
