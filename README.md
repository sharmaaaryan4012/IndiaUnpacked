# India Unpacked

Who appoints whom across India's institutions: an animated appointment graph, both Houses of Parliament seat by seat, every committee rising from its seats, all 36 states and union territories, and the Delimitation Commission proposed on 30 November 2026. Titles, not names. Every link is cited.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # validates data, then builds to dist/
```

## Data

- `data/curated/`: hand-entered structure. `union-graph.json` (offices and cited edges), `state-template.json`, `states.json`, `parties.json` (party colours and dated coalition membership), `delimitation.json`.
- `data/generated/`: name-free seat and committee data from the Lok Sabha and Rajya Sabha Secretariats. Refresh with `node scripts/fetch-sansad.mjs`. Raw responses go to `.cache/` (ignored), because they hold members' personal details.
- `scripts/validate-data.mjs` runs before every build and fails if an edge has no citation, a reference dangles, or seat totals stop adding up (543, 233, 824).
- `scripts/make-images.mjs` renders the favicons and the Open Graph image with local Chrome after a build.

## Before launch

- Set `SITE_URL` once the domain is chosen; canonical URLs, the sitemap and llms.txt follow it.
- Enter party-wise strength for each Assembly and Legislative Council from the Assemblies' own rolls (drawn without party colour until then).
- Confirm each state's governing party against the state government's site.
- Replace India Code home links with section-level links for the central Acts.
