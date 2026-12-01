// Loads curated and generated data and derives everything the pages render.
import partiesFile from '../../data/curated/parties.json';
import graph from '../../data/curated/union-graph.json';
import statesFile from '../../data/curated/states.json';
import stateTemplate from '../../data/curated/state-template.json';
import delimitation from '../../data/curated/delimitation.json';
import lsFile from '../../data/generated/lok-sabha.json';
import rsFile from '../../data/generated/rajya-sabha.json';
import committeesFile from '../../data/generated/committees.json';
import assembliesFile from '../../data/curated/assemblies.json';

export { graph, stateTemplate, delimitation, statesFile, partiesFile, assembliesFile };

// ---------- Parties ----------
export type CoalitionId = 'nda' | 'india' | 'other' | 'independent' | 'nominated' | 'vacant';
export interface Party { code: string; name: string; coalition: CoalitionId; color: string; note?: string }

const partyMap: Record<string, Party> = {};
for (const [code, p] of Object.entries({ ...partiesFile.parties, ...statesFile.extraParties })) {
  partyMap[code] = { code, ...(p as Omit<Party, 'code'>) } as Party;
}
export const VACANT: Party = { code: 'VACANT', name: 'Vacant', coalition: 'vacant', color: 'transparent' };

export function normaliseParty(code: string): string {
  return (partiesFile.aliases as Record<string, string>)[code] ?? code;
}
export function party(code: string): Party {
  const c = normaliseParty(code);
  const p = partyMap[c];
  if (!p) throw new Error(`Unknown party code "${code}". Add it to data/curated/parties.json.`);
  return p;
}
export const coalitions = partiesFile.coalitions as Record<string, { name: string; short: string; role: string }>;

// ---------- States ----------
export interface StateInfo {
  slug: string; name: string; type: 'state' | 'ut-legislature' | 'ut';
  ls: number; lsProposed: number; lsByPopulation?: number; rs: number; assembly?: number; council?: number;
  assemblyNominated?: string; governing?: string; head?: string; headCitation?: string;
  aliases?: string[]; sansadNames?: string[]; nameNote?: string; nameSource?: { label: string; url: string };
  delimitationThirdMember?: string;
}
export const states = statesFile.states as StateInfo[];

const stateLookup = new Map<string, string>();
for (const s of states) {
  for (const n of [s.name, ...(s.aliases ?? []), ...(s.sansadNames ?? [])]) stateLookup.set(n.toLowerCase(), s.slug);
}
export function stateSlug(name: string): string {
  const slug = stateLookup.get(name.trim().toLowerCase());
  if (!slug) throw new Error(`Unknown state name from Sansad: "${name}"`);
  return slug;
}
export const stateBySlug = (slug: string) => states.find((s) => s.slug === slug)!;

// ---------- Seats ----------
export interface Seat {
  id: string; house: 'ls' | 'rs'; state: string; constituency?: string;
  party: Party; nominated?: boolean; termEnds?: string | null;
}

function buildHouse(house: 'ls' | 'rs'): Seat[] {
  const file = house === 'ls' ? lsFile : rsFile;
  const seats: Seat[] = [];
  const sitting = new Map<string, number>();
  for (const s of file.seats as any[]) {
    const nominated = house === 'rs' && /^nominated$/i.test(s.state);
    const st = nominated ? 'nominated' : stateSlug(s.state);
    sitting.set(st, (sitting.get(st) ?? 0) + 1);
    seats.push({
      id: s.id, house, state: st, constituency: s.constituency,
      party: party(s.party), nominated, termEnds: s.termEnds ?? undefined,
    });
  }
  // Vacancies: allotted seats minus sitting members, per state.
  const allot: [string, number][] = states.map((s) => [s.slug, house === 'ls' ? s.ls : s.rs]);
  if (house === 'rs') allot.push(['nominated', 12]);
  for (const [slug, n] of allot) {
    const v = n - (sitting.get(slug) ?? 0);
    if (v < 0) throw new Error(`${house} ${slug}: more sitting members than seats`);
    for (let i = 0; i < v; i++) seats.push({ id: `${house}-vacant-${slug}-${i}`, house, state: slug, party: VACANT, nominated: slug === 'nominated' });
  }
  return seats;
}

const COALITION_ORDER: CoalitionId[] = ['india', 'other', 'independent', 'nominated', 'vacant', 'nda'];

/** Orders seats left to right: opposition, neither, independents, nominated, vacant, governing. Big parties sit at the outer ends. */
export function orderSeats(seats: Seat[]): Seat[] {
  const size = new Map<string, number>();
  for (const s of seats) size.set(s.party.code, (size.get(s.party.code) ?? 0) + 1);
  return [...seats].sort((a, b) => {
    const ca = COALITION_ORDER.indexOf(a.party.coalition), cb = COALITION_ORDER.indexOf(b.party.coalition);
    if (ca !== cb) return ca - cb;
    const sa = size.get(a.party.code)!, sb = size.get(b.party.code)!;
    if (sa !== sb) return a.party.coalition === 'nda' ? sa - sb : sb - sa;
    if (a.party.code !== b.party.code) return a.party.code.localeCompare(b.party.code);
    return a.state.localeCompare(b.state) || a.id.localeCompare(b.id);
  });
}

export const lokSabha = orderSeats(buildHouse('ls'));
export const rajyaSabha = orderSeats(buildHouse('rs'));
export const houseMeta = {
  ls: { title: 'Lok Sabha', total: lsFile.totalSeats, fetchedOn: lsFile.fetchedOn, source: lsFile.source },
  rs: { title: 'Rajya Sabha', total: rsFile.totalSeats, fetchedOn: rsFile.fetchedOn, source: rsFile.source },
};

export interface PartyCount { party: Party; count: number }
export function partyCounts(seats: Seat[]): PartyCount[] {
  const m = new Map<string, PartyCount>();
  for (const s of seats) {
    const c = m.get(s.party.code) ?? { party: s.party, count: 0 };
    c.count++; m.set(s.party.code, c);
  }
  const order = orderSeats(seats).map((s) => s.party.code);
  return [...m.values()].sort((a, b) => order.indexOf(a.party.code) - order.indexOf(b.party.code));
}
export function coalitionCounts(seats: Seat[]) {
  const m = new Map<CoalitionId, number>();
  for (const s of seats) m.set(s.party.coalition, (m.get(s.party.coalition) ?? 0) + 1);
  return COALITION_ORDER.filter((c) => m.has(c)).map((c) => ({ coalition: c, count: m.get(c)! }));
}

// ---------- Citations ----------
export interface Citation { label: string; url: string; detail: string }
export function cite(ref: string): Citation {
  const i = ref.indexOf(':');
  const key = ref.slice(0, i), detail = ref.slice(i + 1).trim();
  const src = (graph.sources as Record<string, { label: string; url: string }>)[key];
  if (!src) throw new Error(`Unknown citation source "${key}"`);
  return { ...src, detail };
}

// ---------- Graph helpers ----------
export type GNode = (typeof graph.nodes)[number] & { seat?: string; committee?: string; href?: string; status?: string; measure?: string; tenure?: string; removal?: string };
export type GEdge = (typeof graph.edges)[number] & { formal?: boolean; condition?: string; status?: string; role?: string };
export const nodes = graph.nodes as GNode[];
export const edges = graph.edges as GEdge[];
export const nodeById = (id: string) => nodes.find((n) => n.id === id);

export const EDGE_LABEL: Record<string, string> = {
  elects: 'elects', appoints: 'appoints', selects: 'selects', recommends: 'recommends', nominates: 'nominates',
  member: 'sits on', removes: 'can remove', confidence: 'must keep the confidence of', advises: 'advises',
  recognises: 'recognises',
};

/** Phrase an edge from the target's point of view, e.g. "Chosen by". */
export function incomingVerb(e: GEdge): string {
  switch (e.type) {
    case 'elects': return 'Elected by';
    case 'appoints': return e.formal ? 'Formally appointed by' : 'Appointed by';
    case 'selects': return 'Selected by';
    case 'recommends': return 'Recommended by';
    case 'nominates': return 'Nominated by';
    case 'member': return 'Members include';
    case 'removes': return 'Can be removed by';
    case 'confidence': return 'Depends on the confidence of';
    case 'advises': return 'Advised by';
    case 'recognises': return 'Recognised by';
    default: return e.type;
  }
}

// ---------- Committees ----------
export interface CommitteeMember { seat: string | null; house: 'ls' | 'rs' | 'off'; role: 'chair' | 'member'; label?: string; political?: boolean; office?: string }
export interface Committee {
  id: string; name: string; type: string; group: string; servicedBy?: string; constitutedOn?: string | null;
  source?: string; members: CommitteeMember[]; statutory?: boolean; selects?: string; citation?: Citation[]; summary?: string;
}

const groupOf = (type: string) =>
  type === 'Departmentally Related Standing Committees' ? 'Departmentally related standing committees'
  : type === 'Financial Committees' ? 'Financial committees'
  : type === 'Other Committees' ? 'Joint and select committees on Bills'
  : 'Other standing committees';

const generated: Committee[] = (committeesFile.committees as any[]).map((c) => ({
  ...c, group: groupOf(c.type),
}));

// Statutory selection panels, built from the graph so they always match the cited edges.
const statutory: Committee[] = nodes
  .filter((n) => n.committee)
  .map((n) => {
    const ins = edges.filter((e) => e.to === n.id && (e.type === 'member' || e.type === 'nominates'));
    const members: CommitteeMember[] = ins.map((e) => {
      const src = nodeById(e.from)!;
      if (e.type === 'nominates') {
        return { seat: null, house: 'off', role: 'member', label: 'Union Cabinet Minister chosen by the PM', political: true, office: 'council-of-ministers' };
      }
      const seat = src.seat ?? null;
      return {
        seat, house: seat ? (seat.startsWith('ls') ? 'ls' : 'rs') : 'off',
        role: e.role === 'Chair' ? 'chair' : 'member', label: src.title, political: !!src.political, office: src.id,
      };
    });
    const out = edges.find((e) => e.from === n.id && e.type === 'selects');
    return {
      id: n.committee!, name: n.title, type: 'Statutory selection panels', group: 'Statutory selection panels',
      members, statutory: true, selects: out ? nodeById(out.to)!.title : undefined,
      citation: ins.flatMap((e) => e.citation.map(cite)).filter((c, i, a) => a.findIndex((x) => x.detail === c.detail && x.url === c.url) === i),
      summary: n.summary,
    };
  });

export const committees: Committee[] = [...statutory, ...generated];
export const committeeGroups = [
  'Statutory selection panels', 'Departmentally related standing committees', 'Financial committees',
  'Other standing committees', 'Joint and select committees on Bills',
];
export const committeesFetchedOn = committeesFile.fetchedOn;

const allSeats = new Map<string, Seat>([...lokSabha, ...rajyaSabha].map((s) => [s.id, s]));
export const seatById = (id: string | null) => (id ? allSeats.get(id) : undefined);

export function committeeSplit(c: Committee) {
  const m = new Map<string, { label: string; color: string; count: number; coalition: string }>();
  for (const mem of c.members) {
    const seat = seatById(mem.seat);
    let key: string, label: string, color: string, coalition: string;
    if (seat) { key = seat.party.code; label = seat.party.name; color = seat.party.color; coalition = seat.party.coalition; }
    else if (mem.label?.includes('Cabinet Minister')) { key = 'gov'; label = 'Governing side (minister not fixed)'; color = '#F4993E'; coalition = 'nda'; }
    else if (mem.house === 'off') { key = 'nonpol'; label = 'Non-political office'; color = '#FFFFFF00'; coalition = 'none'; }
    else { key = 'unmatched'; label = 'Seat not matched (member may have retired)'; color = '#FFFFFF00'; coalition = 'none'; }
    const v = m.get(key) ?? { label, color, count: 0, coalition };
    v.count++; m.set(key, v);
  }
  return [...m.values()].sort((a, b) => b.count - a.count);
}

export function governingShare(c: Committee) {
  let gov = 0, total = 0;
  for (const mem of c.members) {
    const seat = seatById(mem.seat);
    if (seat) { total++; if (seat.party.coalition === 'nda') gov++; }
    else if (mem.label?.includes('Cabinet Minister')) { total++; gov++; }
  }
  return { gov, total };
}

// ---------- Hemicycle geometry ----------
export interface Pt { x: number; y: number; r: number }
/** Classic parliament layout: concentric arcs, seats filled in order of angle from left to right. */
export function hemicycle(n: number, width = 600): { pts: Pt[]; height: number } {
  const rows = n <= 12 ? 1 : n <= 34 ? 2 : Math.max(3, Math.ceil(Math.sqrt(n / 4.2)));
  const R = width / 2 - 6;
  const inner = rows === 1 ? R * 0.62 : R * 0.36;
  const radii = rows === 1 ? [R * 0.8] : Array.from({ length: rows }, (_, i) => inner + ((R - inner) * i) / (rows - 1));
  const totalLen = radii.reduce((a, r) => a + Math.PI * r, 0);
  let counts = radii.map((r) => Math.max(1, Math.round((n * Math.PI * r) / totalLen)));
  let diff = n - counts.reduce((a, b) => a + b, 0);
  for (let i = rows - 1; diff !== 0; i = (i - 1 + rows) % rows) {
    if (diff < 0 && counts[i] <= 1) continue;
    counts[i] += Math.sign(diff); diff -= Math.sign(diff);
  }
  const spacing = rows === 1 ? R * 0.3 : (R - inner) / (rows - 1);
  const arcGap = Math.min(...radii.map((r, i) => (counts[i] > 1 ? (Math.PI * r) / (counts[i] - 1) : R)));
  const dot = Math.min(spacing * 0.42, arcGap * 0.42, R * 0.09);
  const pts: (Pt & { a: number })[] = [];
  radii.forEach((r, i) => {
    const k = counts[i];
    for (let j = 0; j < k; j++) {
      const a = k === 1 ? Math.PI / 2 : Math.PI - (Math.PI * j) / (k - 1);
      pts.push({ x: width / 2 + r * Math.cos(a), y: R + 6 - r * Math.sin(a), r: dot, a });
    }
  });
  pts.sort((p, q) => q.a - p.a || Math.hypot(p.x - width / 2, p.y - R) - Math.hypot(q.x - width / 2, q.y - R));
  return { pts: pts.map(({ x, y, r }) => ({ x: +x.toFixed(2), y: +y.toFixed(2), r: +r.toFixed(2) })), height: R + 12 };
}

export const SITE = {
  name: 'India Unpacked',
  url: 'https://indiaunpacked.saaryan.com',
  description: 'Who appoints whom in India, explored in 3D: Parliament seat by seat, every committee, all 36 states and UTs, each link cited to the law.',
  author: 'Aaryan Sharma',
  portfolio: 'https://saaryan.com',
  reportForm: 'https://forms.gle/DhX5a49dQepxGaiL6',
};

// The bug form, opened with the page's address already in its Page URL question.
export const reportHref = (pageUrl: string) =>
  `https://docs.google.com/forms/d/e/1FAIpQLSc9YOgFPUFY_vrbV-IluqFzpPSN3KXYIvFDbYb4b6c96jna-Q/viewform?usp=pp_url&entry.1175174658=${encodeURIComponent(pageUrl)}`;

// ---------- State legislatures (party strength from each House's own roll) ----------
export const NOT_LISTED: Party = { code: 'NOTLISTED', name: 'Not listed on the roll (vacant or missing)', coalition: 'vacant', color: 'transparent' };
type Roll = { source: string; via: string; parties: Record<string, number>; vacant?: number };
function rollSeats(slug: string, total: number, roll: Roll | undefined, prefix: string): { seats: Seat[]; verified: boolean } {
  if (!roll) return { seats: [], verified: false };
  const seats: Seat[] = [];
  for (const [code, n] of Object.entries(roll.parties)) for (let i = 0; i < n; i++) seats.push({ id: `${prefix}-${slug}-${code}-${i}`, house: 'ls', state: slug, party: party(code) });
  const gap = total - seats.length;
  for (let i = 0; i < gap; i++) seats.push({ id: `${prefix}-${slug}-x-${i}`, house: 'ls', state: slug, party: roll.vacant && i < roll.vacant ? VACANT : NOT_LISTED });
  return { seats: orderSeats(seats), verified: true };
}
export function assemblySeats(slug: string, total: number) {
  return rollSeats(slug, total, (assembliesFile.assemblies as Record<string, Roll>)[slug], 'la');
}
export function councilSeats(slug: string, total: number) {
  return rollSeats(slug, total, (assembliesFile.councils as Record<string, Roll>)[slug], 'lc');
}
export const assemblyRoll = (slug: string) => (assembliesFile.assemblies as Record<string, Roll>)[slug];
export const councilRoll = (slug: string) => (assembliesFile.councils as Record<string, Roll>)[slug];
export const assemblyUnverified = (slug: string) => (assembliesFile.unverified as Record<string, string>)[slug];
