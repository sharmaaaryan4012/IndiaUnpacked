// Pulls current seat and committee data from the official Digital Sansad APIs
// (Lok Sabha and Rajya Sabha Secretariats) and writes name-free derived files.
// Raw responses (which include personal details) stay in .cache/ and are never committed.
import { mkdir, writeFile } from 'node:fs/promises';
import dns from 'node:dns';

// sansad.in times out over IPv6 from some networks.
dns.setDefaultResultOrder('ipv4first');

const UA = { 'User-Agent': 'india-unpacked-data/0.1 (civic reference site)' };
const RS_COMM = 'https://integration.rajyasabha.digital/committee-integration/api/v1/web';
const today = new Date().toISOString().slice(0, 10);

async function get(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) throw e;
      await new Promise((res) => setTimeout(res, 1000 * 2 ** i));
    }
  }
}

const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const normName = (s) =>
  clean(s).toLowerCase().replace(/\b(shri|smt|dr|kumari|km|adv|prof|sushri|ms|mr)\b\.?/g, '').replace(/[^a-z]/g, '');

await mkdir('.cache', { recursive: true });

// ---------- Lok Sabha members ----------
const lsUrl =
  'https://sansad.in/api_ls/member?loksabha=18&state=&party=&gender=&ageFrom=&ageTo=&noOfTerms=&page=1&size=700&searchText=&constituency=&sitting=1&locale=en&month=&profession=&otherProfession=&constituencyCategory=&positionCode=&qualification=&noOfChildren=&isFreedomFighter=&memberStatus=s';
const lsRaw = await get(lsUrl);
await writeFile('.cache/ls-members.json', JSON.stringify(lsRaw));
const lsMembers = lsRaw.membersDtoList.map((m) => ({
  id: `ls-${m.mpsno}`,
  state: clean(m.stateName),
  constituency: clean(m.constName),
  party: clean(m.partySname),
  partyName: clean(m.partyFname),
}));

// ---------- Rajya Sabha members ----------
const rsUrl =
  'https://sansad.in/api_rs/member/sitting-members?state=&party=&gender=&page=1&size=400&mpFlag=1&ageFrom=&ageTo=&terms=&search=&locale=en&month=&ministership=&membershipFrom=&membershipTo=&educationLevelCode=&degreeCode=&subjectCode=&profession1=&profession2=&profession3=&noOfChildren=&nominated=';
const rsRaw = await get(rsUrl);
await writeFile('.cache/rs-members.json', JSON.stringify(rsRaw));
const rsMembers = rsRaw.records.map((m) => ({
  id: `rs-${m.mpsno}`,
  state: clean(m.state),
  party: clean(m.partyCode),
  partyName: clean(m.party),
  termEnds: m.expirationDate ? m.expirationDate.split('/').reverse().join('-') : null,
}));

// Internal lookups for joining committee rosters (names never leave this script).
const lsByNo = new Map(lsRaw.membersDtoList.map((m) => [String(m.mpsno), `ls-${m.mpsno}`]));
const rsByNo = new Map(rsRaw.records.map((m) => [String(m.mpsno), `rs-${m.mpsno}`]));
const lsByName = new Map(lsRaw.membersDtoList.map((m) => [normName(`${m.firstName} ${m.lastName}`), `ls-${m.mpsno}`]));
const rsByName = new Map(
  rsRaw.records.map((m) => {
    const [last, first] = m.name.split(',');
    return [normName(`${first ?? ''} ${last ?? ''}`), `rs-${m.mpsno}`];
  })
);
const lsNameAlt = new Map(lsRaw.membersDtoList.map((m) => {
  const [last, first] = (m.mpLastFirstName ?? '').split(',');
  return [normName(`${first ?? ''} ${last ?? ''}`), `ls-${m.mpsno}`];
}));
function resolveByName(name, house) {
  // Sansad lists names as "Last, Title First"; try both orders.
  const [a, b] = name.split(',');
  const keys = [normName(`${b ?? ''} ${a ?? ''}`), normName(`${a ?? ''} ${b ?? ''}`), normName(name)];
  const maps = house === 'ls' ? [lsByName, lsNameAlt] : [rsByName];
  for (const k of keys) for (const m of maps) if (m.has(k)) return m.get(k);
  return null;
}

// ---------- Lok Sabha-serviced committees ----------
const KEEP_LS_TYPES = new Set([
  'Departmentally Related Standing Committees',
  'Financial Committees',
  'Other Parliamentary Standing Committees',
  'Other Committees',
]);
const lsList = await get('https://sansad.in/api_ls/committee/global-search?search=');
const committees = [];
const unresolved = [];
for (const c of lsList) {
  if (!KEEP_LS_TYPES.has(c.committeeType)) continue;
  const recon = c.reconstDate?.slice(0, 10);
  // Skip long-dissolved bill committees: keep "Other Committees" only if constituted in the 18th Lok Sabha.
  if (c.committeeType === 'Other Committees' && recon < '2024-06-24') continue;
  const dates = await get(`https://sansad.in/api_ls/committee/cons-dates?committeeCode=${c.committeeCode}&loksabha=18`).catch(() => []);
  const current = dates.find((d) => !d.endDate) ?? dates[0];
  if (!current) continue;
  const comp = await get(
    `https://sansad.in/api_ls/committee/composition?commCode=${c.committeeCode}&lsno=18&fromDate=${current.startDate}&toDate=&page=1&size=200&sortOn=house&sortBy=asc`
  ).catch(() => ({ compositionDtoList: [] }));
  const members = [];
  for (const m of comp.compositionDtoList ?? []) {
    if (m.dateTo) continue;
    const house = /rajya/i.test(m.house) ? 'rs' : 'ls';
    let seat = house === 'ls' ? lsByNo.get(String(m.memberId)) : null;
    seat ??= resolveByName(m.memberName, house);
    if (!seat) unresolved.push(`${c.committeeName}: ${house}`);
    members.push({ seat, house, role: /chair/i.test(m.status) ? 'chair' : 'member' });
  }
  committees.push({
    id: `ls-${c.committeeCode}`,
    name: clean(c.committeeName),
    type: c.committeeType,
    servicedBy: 'Lok Sabha Secretariat',
    constitutedOn: current.startDate.split('/').reverse().join('-'),
    source: `https://sansad.in/ls/committee/all-committees`,
    members,
  });
}

// ---------- Rajya Sabha-serviced committees ----------
for (const [catid, type] of [
  [2, 'Departmentally Related Standing Committees'],
  [1, 'Standing Committees of Rajya Sabha'],
]) {
  const list = (await get(`${RS_COMM}/GetMastercommittee?catid=${catid}`)).data ?? [];
  for (const c of list) {
    const comp = (await get(`${RS_COMM}/composition?maincomid=${c.nMstcomid}`).catch(() => ({ data: [] }))).data ?? [];
    const members = [];
    for (const m of comp) {
      if (m.vstatus && m.vstatus !== 'A') continue;
      const house = /lok/i.test(m.vhouse) ? 'ls' : 'rs';
      let seat = house === 'rs' ? rsByNo.get(String(m.vmember_id)) : null;
      seat ??= resolveByName(m.vmember_name, house);
      if (!seat) unresolved.push(`${c.vMstcomName}: ${house}`);
      members.push({ seat, house, role: String(m.vmember_id) === String(c.vchair_id) ? 'chair' : 'member' });
    }
    committees.push({
      id: `rs-${c.nMstcomid}`,
      name: clean(c.vMstcomName),
      type,
      servicedBy: 'Rajya Sabha Secretariat',
      constitutedOn: c.constituteddate ? new Date(c.constituteddate + ' UTC').toISOString().slice(0, 10) : null,
      source: 'https://sansad.in/rs/committees/departmentally-related-standing-committees',
      members,
    });
  }
}

const meta = (source) => ({ fetchedOn: today, source });
await writeFile(
  'data/generated/lok-sabha.json',
  JSON.stringify({ ...meta('https://sansad.in/ls/members'), totalSeats: 543, seats: lsMembers }, null, 1)
);
await writeFile(
  'data/generated/rajya-sabha.json',
  JSON.stringify({ ...meta('https://sansad.in/rs/members'), totalSeats: 245, seats: rsMembers }, null, 1)
);
await writeFile(
  'data/generated/committees.json',
  JSON.stringify({ ...meta('https://sansad.in'), committees }, null, 1)
);
console.log(`LS ${lsMembers.length} sitting, RS ${rsMembers.length} sitting, ${committees.length} committees`);
console.log(`Unresolved committee members: ${unresolved.length}`);
for (const u of unresolved.slice(0, 40)) console.log('  ', u);
