// Fails the build if any edge lacks a citation, any reference dangles, or seat totals do not add up.
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url), 'utf8'));
const graph = read('curated/union-graph.json');
const tmpl = read('curated/state-template.json');
const states = read('curated/states.json');
const parties = read('curated/parties.json');
const ls = read('generated/lok-sabha.json');
const rs = read('generated/rajya-sabha.json');
const comm = read('generated/committees.json');

const errors = [];
const err = (m) => errors.push(m);

// Edges: endpoints exist and every edge cites a known source with a detail.
const ids = new Set(graph.nodes.map((n) => n.id));
const externalIds = new Set(['president-union', 'sc-collegium-union', 'parliament-union', 'union-com']);
const tmplIds = new Set(tmpl.nodes.map((n) => n.id));
function checkEdges(edges, known, where) {
  for (const e of edges) {
    const tag = `${where}: ${e.from} -> ${e.to} (${e.type})`;
    if (!known.has(e.from) && !externalIds.has(e.from)) err(`${tag}: unknown source node`);
    if (!known.has(e.to)) err(`${tag}: unknown target node`);
    if (!Array.isArray(e.citation) || e.citation.length === 0) err(`${tag}: no citation`);
    for (const c of e.citation ?? []) {
      const [key, ...rest] = c.split(':');
      if (!graph.sources[key]) err(`${tag}: citation source "${key}" not defined`);
      if (!rest.join(':').trim()) err(`${tag}: citation "${c}" has no article or section`);
      if (!/^https:\/\//.test(graph.sources[key]?.url ?? '')) err(`${tag}: citation source "${key}" has no https URL`);
    }
  }
}
checkEdges(graph.edges, ids, 'union');
checkEdges(tmpl.edges, tmplIds, 'state template');

// Party colour rule: non-political nodes never carry a party seat.
for (const n of graph.nodes) if (!n.political && n.seat) err(`${n.id}: non-political office has a party seat`);

// Party codes.
const known = new Set([...Object.keys(parties.parties), ...Object.keys(states.extraParties)]);
const norm = (c) => parties.aliases[c] ?? c;
for (const s of [...ls.seats, ...rs.seats]) if (!known.has(norm(s.party))) err(`Unknown party code ${s.party}`);
for (const s of states.states) if (s.governing && !known.has(s.governing)) err(`${s.slug}: unknown governing party ${s.governing}`);

// Seat totals.
const sum = (k) => states.states.reduce((a, s) => a + (s[k] ?? 0), 0);
if (sum('ls') !== 543) err(`Lok Sabha seats by state add to ${sum('ls')}, expected 543`);
if (sum('rs') !== 233) err(`Elected Rajya Sabha seats by state add to ${sum('rs')}, expected 233`);
if (sum('lsProposed') !== 824) err(`Proposed Lok Sabha seats add to ${sum('lsProposed')}, expected 824 (PRS Table 1)`);
if (ls.seats.length > 543) err('More Lok Sabha members than seats');
if (rs.seats.length > 245) err('More Rajya Sabha members than seats');

// State legislatures: known parties, no more members than seats, every roll has an official source.
const rolls = read('curated/assemblies.json');
for (const [kind, key] of [['assembly', 'assemblies'], ['council', 'councils']]) {
  for (const [slug, r] of Object.entries(rolls[key])) {
    const st = states.states.find((x) => x.slug === slug);
    if (!st) { err(`${kind} roll for unknown state ${slug}`); continue; }
    const seats = kind === 'assembly' ? st.assembly : st.council;
    const n = Object.values(r.parties).reduce((a, b) => a + b, 0) + (r.vacant ?? 0);
    if (n > seats) err(`${slug} ${kind}: ${n} members listed but only ${seats} seats`);
    if (!/^https:\/\//.test(r.source)) err(`${slug} ${kind}: no https source`);
    for (const c of Object.keys(r.parties)) if (!known.has(norm(c))) err(`${slug} ${kind}: unknown party ${c}`);
  }
}

// Committees: every committee states what it does and cites the rule or law that creates it.
const basis = read('curated/committee-basis.json').committees;
for (const c of comm.committees) {
  const b = basis[c.id];
  if (!b) { err(`Committee ${c.id} (${c.name}) has no description or legal basis`); continue; }
  if (!b.does || !b.basis?.length || b.basis.some((x) => !/^https:\/\//.test(x.url) || !x.detail)) err(`Committee ${c.id}: incomplete basis`);
}

// Committees: chair present.
for (const c of comm.committees) {
  if (!c.members.some((m) => m.role === 'chair')) err(`Committee ${c.name} has no chair`);
}

// Seats referenced by offices must exist.
const seatIds = new Set([...ls.seats, ...rs.seats].map((s) => s.id));
for (const n of graph.nodes) if (n.seat && !seatIds.has(n.seat)) err(`${n.id}: seat ${n.seat} is not a sitting member`);

if (errors.length) {
  console.error(`Data validation failed (${errors.length}):`);
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}
console.log(`Data OK: ${graph.edges.length + tmpl.edges.length} cited edges, ${ls.seats.length} LS and ${rs.seats.length} RS sitting members, ${comm.committees.length} committees.`);
