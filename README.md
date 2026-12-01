# India Unpacked | Who Actually Picks Who Runs India

<p align="center">
  <img src="public/apple-touch-icon.png" alt="India Unpacked icon" width="76" />
</p>

**India Unpacked** is an interactive map of who appoints whom in India. Spin a 3D Central Vista, tap a building, and follow power from post to post: a ministry to the committee that examines it, the committee to the MPs on it, the MPs to the seats they hold, and every link back to the Article or Act that creates it.

**[Live site (`indiaunpacked.saaryan.com`)](https://indiaunpacked.saaryan.com)** · **[Preview](#preview)** · **[How it works](#how-it-works)** · **[Architecture](#architecture)** · **[Local Development](#local-development)**

---

## Overview

"Appointed by the President" hides who really makes the choice. The President acts on the advice of the Council of Ministers (Art. 74). The Prime Minister chairs the panels that pick the Chief Election Commissioner, the CBI Director and the Lokpal. Presiding officers fill committee seats. India Unpacked lays the full chain out for every office, counts how many of the people choosing sit on the governing side, and cites the law behind each link.

It covers the Lok Sabha (543 seats) and Rajya Sabha (245) seat by seat, 65 parliamentary committees and statutory selection panels, all 28 states and 8 union territories with their Assemblies and the six Legislative Councils, and the Delimitation Commission proposed by the Delimitation (Second) Bill, 2026.

---

## Preview

<table>
  <tr>
    <td colspan="2"><img src="docs/images/home.png" alt="The 3D Central Vista homepage with Rashtrapati Bhavan, Parliament, the Kartavya Bhavans, India Gate and the Supreme Court" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Committees rise from their seats</strong></td>
    <td align="center"><strong>One card per post, committee and ministry</strong></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/parliament.png" alt="The Defence committee rising out of Parliament into its own semicircle, coloured by party" /></td>
    <td width="50%"><img src="docs/images/committee.png" alt="The Defence committee card: party split, members by party and the rule that created it" /></td>
  </tr>
  <tr>
    <td align="center"><strong>The appointment graph</strong></td>
    <td align="center"><strong>Built for phones</strong></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/chain.png" alt="The chain: an animated graph from voters to Parliament, the executive, selection panels and appointed posts" /></td>
    <td width="50%" align="center"><img src="docs/images/phone.jpg" alt="The Sansad Bhavan card on a phone, under the 3D scene" width="300" /></td>
  </tr>
</table>

---

## Key Features

- **3D Central Vista**: low-poly models of Rashtrapati Bhavan, North and South Block, Sansad Bhavan, Samvidhan Sadan, Seva Teerth, Kartavya Bhavan 1 to 3 (with 4, 5 and 9 outlined where they are planned), India Gate and the Supreme Court, built in code with Three.js. Tap a building to open what is decided there.
- **The rabbit hole**: every office, committee and ministry has its own card showing who picks it, what it picks and who can remove it. Each link opens the next card, and a breadcrumb keeps the path you took.
- **Parliament, seat by seat**: both Houses drawn as hemicycles in party colour. Pick a committee and its members rise out of their real seats into a semicircle of their own.
- **Every link cited**: each edge carries the Article of the Constitution, the section of an Act, or the Lok Sabha or Rajya Sabha rule behind it. The build fails if one is missing.
- **States and union territories**: Lok Sabha, Rajya Sabha, Assembly and Council strength by party from each House's own roll, plus the state's appointment chain.
- **Delimitation**: the Commission proposed on 30 November 2026, who chooses each member, and every state's seats now, under the Bills and by projected population.
- **Search**: press `/` anywhere to jump to any office, committee, ministry or state. Acronyms such as CEC, LoP and CJI work.

---

## How It Works

1. **Fetch.** `scripts/fetch-sansad.mjs` pulls the sitting members and committee rosters from the Lok Sabha and Rajya Sabha Secretariats' Digital Sansad APIs, and keeps only seats, parties and roles. Raw responses, which carry personal details, stay in an ignored `.cache/`.
2. **Curate.** The appointment structure is entered by hand in `data/curated/`: 70 cited edges between offices, the state template, party colours with dated coalition announcements, the rule behind each of the 59 parliamentary committees, state rolls from each legislature's own site or the National e-Vidhan Application, and the delimitation Bills.
3. **Validate.** `scripts/validate-data.mjs` runs before every build. It fails on an uncited edge, a dangling reference, a committee with no description or rule, or seat totals that stop adding up (543, 233, 824).
4. **Build.** Astro renders 163 static pages: one card per office, committee and ministry, a page per state, the seat maps, the graph, the glossary and sources.
5. **Explore.** In the browser, Three.js draws the Central Vista, plain SVG draws the hemicycles and the graph, and a small script keeps the breadcrumb trail in session storage.

---

## Architecture

```mermaid
graph TD
    subgraph Sources["Official sources"]
        Sansad["Digital Sansad<br/>Lok Sabha and Rajya Sabha Secretariats"]
        Law["Constitution, central Acts,<br/>Rules of Procedure"]
        Rolls["State legislature rolls<br/>(NeVA and Assembly sites)"]
        PRS["PRS Legislative Research<br/>(delimitation tables)"]
    end

    subgraph Data["Data layer"]
        Fetch["fetch-sansad.mjs<br/>name-free seats and rosters"]
        Curated["data/curated/*.json<br/>offices, edges, rules, states"]
        Validate["validate-data.mjs<br/>citations and seat totals"]
    end

    subgraph Site["Astro static site"]
        Explore["lib/explore.ts<br/>one entry per office, committee, ministry"]
        Pages["163 static pages<br/>cards, seat maps, graph, states"]
        Vista["scripts/vista.ts<br/>Three.js Central Vista"]
        Disc["sitemap.xml, robots.txt,<br/>llms.txt, llms-full.txt, JSON-LD"]
    end

    Sansad --> Fetch --> Validate
    Law --> Curated
    Rolls --> Curated
    PRS --> Curated
    Curated --> Validate --> Explore
    Explore --> Pages
    Explore --> Disc
    Pages --> Vista
```

### Design decisions

| Decision | Why |
| --- | --- |
| Titles, not names | The site is about how offices are filled, not who fills them. Seats are shown by party and constituency only. |
| Party colour only on political offices | Judges, the Election Commission, the CAG and other independent posts are always drawn without party colour. |
| Formal and real appointment drawn separately | The President's signature is a dotted line; the panel or government that actually chooses is a solid one. |
| Secretariat data over election results | Only the Secretariats track by-elections, resignations and defections, so every count is current and dated. |
| Static site, no tracking | Every page is pre-rendered. No accounts, no cookies, nothing to log in to. |

---

## Tech Stack

- **Framework**: Astro 5 (static output), TypeScript
- **3D**: Three.js 0.170 with instanced meshes, dusk lighting and collision-free HTML labels
- **Charts**: hand-written SVG hemicycles and appointment graph, no chart library
- **Type**: Bricolage Grotesque, Manrope and JetBrains Mono
- **Discoverability**: per-page canonical URLs, Open Graph and Twitter cards, schema.org `WebSite`, `WebPage`, `BreadcrumbList` and `DefinedTermSet` JSON-LD, `sitemap.xml`, `robots.txt`, [`llms.txt`](https://indiaunpacked.saaryan.com/llms.txt) and [`llms-full.txt`](https://indiaunpacked.saaryan.com/llms-full.txt)
- **Hosting**: Vercel

---

## Project Structure

```plaintext
indiaunpacked/
├── data/
│   ├── curated/                 # Hand-entered, cited structure
│   │   ├── union-graph.json     # Offices and the cited edges between them
│   │   ├── committee-basis.json # What each committee does and the rule that creates it
│   │   ├── state-template.json  # The appointment chain inside a state
│   │   ├── states.json          # Seats per state and UT
│   │   ├── assemblies.json      # Assembly and Council strength from each House's roll
│   │   ├── parties.json         # Party colours and dated coalition membership
│   │   ├── delimitation.json    # The November 2026 Bills and the proposed Commission
│   │   ├── glossary.json        # Terms with the Article behind each
│   │   └── vista.json           # Central Vista landmarks and their ministries
│   └── generated/               # Name-free seats and committee rosters from Digital Sansad
├── scripts/
│   ├── fetch-sansad.mjs         # Refresh seats and rosters
│   ├── validate-data.mjs        # Runs before every build
│   └── make-images.mjs          # Favicons and the Open Graph image
├── src/
│   ├── components/              # Card, Arc, Trail, Hemicycle, Chambers, AppointmentGraph, Term
│   ├── layouts/Base.astro       # Head, metadata, JSON-LD, nav, search, footer
│   ├── lib/
│   │   ├── data.ts              # Loads and joins the data
│   │   ├── explore.ts           # Builds one card entry per office, committee and ministry
│   │   ├── seo.ts               # Descriptions, breadcrumbs, author identity
│   │   └── llms.ts              # Shared text for llms.txt and llms-full.txt
│   ├── pages/                   # Routes, plus sitemap, robots, llms and search index
│   ├── scripts/vista.ts         # The Three.js Central Vista
│   └── styles/global.css        # Design tokens and base styles
├── public/                      # Icons and the Open Graph image
└── docs/images/                 # README screenshots
```

---

## Local Development

Requires Node.js 20 or newer.

```bash
# Install dependencies
npm install

# Run the dev server (http://localhost:4321)
npm run dev

# Validate the data and build the static site to ./dist
npm run build

# Refresh seats and committee rosters from Digital Sansad
node scripts/fetch-sansad.mjs
```

Set `SITE_URL` to build for a domain other than `https://indiaunpacked.saaryan.com`; canonical URLs, the sitemap and llms.txt follow it.

---

## Sources

The Constitution of India, central Acts on India Code, the Rules of Procedure of both Houses, the Lok Sabha and Rajya Sabha Secretariats (Digital Sansad), each state legislature's own roll, the Central Vista plan, and PRS Legislative Research. The full list, with dates, is on the [Sources](https://indiaunpacked.saaryan.com/sources/) page. India Unpacked is an independent project and not a government website.

---

## Author

Designed and built by [Aaryan Sharma](https://www.saaryan.com) ([GitHub](https://github.com/sharmaaaryan4012) · [LinkedIn](https://www.linkedin.com/in/sharmaaaryan)). Corrections are welcome through [saaryan.com](https://www.saaryan.com), with the page and the official source.
