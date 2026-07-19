# CascadeWater — Project Understanding Report

**Generated:** 19 July 2026
**Location:** `/Users/grest/cascadewater`
**Status:** Complete, production build passing, demo-ready

---

## 1. What This Project Is

CascadeWater is a **decision-support platform for cascading water reuse planning** in a circular economy context. It is a hackathon-grade prototype — fully functional and visually polished, but scoped as a desktop study/matching tool, not a physical control system.

**The core idea (cascading water use):** Not all water uses need drinking-quality water. Treated wastewater from one user can serve another user with lower quality requirements. Water "cascades" down through 6 quality tiers — from potable (Tier 1) down to environmental discharge (Tier 6) — with each unit of water reused at the highest possible tier before stepping down. The platform maps who has water, who needs water, matches them by quality + proximity, and quantifies the freshwater savings.

**Demo pilot zone:** Peenya Industrial Estate, Bengaluru — seeded with 23 realistic entities (STPs, industries, hospitals, apartments, parks, recharge zones).

---

## 2. Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router), TypeScript |
| Styling | Tailwind CSS v4, custom dark theme (slate/teal palette) |
| UI components | Hand-built shadcn-style components in `components/ui/` |
| Charts | Recharts (overview bar chart) |
| Flow diagram | `@xyflow/react` (React Flow) — cascade visualizer |
| Maps | Leaflet + CARTO dark tiles (dynamically imported, client-only) |
| PDF export | jsPDF + html2canvas |
| CSV import | PapaParse |
| Data | **In-memory store seeded from static data — no database required.** Supabase was planned but the app runs entirely on seed data so it's demo-ready with zero setup. |

---

## 3. The 6-Tier Quality Framework

Defined in `lib/tier-standards.ts`, based on CPHEEO Manual / WHO reuse guidelines:

| Tier | Name | End Use | Max BOD | Max TSS | Max Pathogen | Color |
|------|------|---------|---------|---------|--------------|-------|
| 1 | Potable | Drinking | 2 mg/L | 5 mg/L | 0 | Blue |
| 2 | Non-Potable High | Flushing / food processing | 10 | 20 | 10 | Sky |
| 3 | Non-Potable Medium | Cooling / industrial | 30 | 50 | 100 | Teal |
| 4 | Unrestricted Irrigation | Parks / agriculture | 100 | 100 | 1,000 | Green |
| 5 | Restricted Reuse | Groundwater recharge | 300 | 200 | 10,000 | Yellow |
| 6 | Environmental Discharge | Surface discharge | 30 | 100 | — | Amber |

Two classification functions drive everything:
- `classifySourceTier(quality)` — given a source's measured BOD/TSS/pathogen/salinity, returns the best tier its water qualifies for.
- `classifyUserTier(endUse)` — given a user's declared end use (drinking, flushing, cooling…), returns the minimum tier they require.

A match is viable when **source output tier ≤ user required tier** (numerically — better or equal quality).

---

## 4. Architecture & Data Flow

```
lib/seed-data.ts (23 entities, 10 matches, connection requests)
        │
        ▼
lib/store.ts  ←— in-memory store, deep-cloned from seed at boot
        │           (getEntities, addEntity, recomputeMatches, getStats, …)
        ▼
app/api/*  ←— 4 REST routes (thin wrappers over the store)
        │
        ▼
app/*/page.tsx  ←— 7 client pages fetch from the APIs
```

### Key library files

| File | Lines | Purpose |
|------|-------|---------|
| `types/index.ts` | 91 | All shared types: `Entity`, `WaterQuality`, `Match`, `TierStandard`, `ConnectionRequest`, `Stats` |
| `lib/tier-standards.ts` | ~120 | The 6 tier definitions + classification functions + end-use labels |
| `lib/seed-data.ts` | 454 | Peenya demo data: 4 sources, 17 users, 2 dischargers, pre-computed matches, sample connection requests |
| `lib/matching-engine.ts` | 71 | `haversineDistance`, `computeMatches(entities, radiusKm)`, `treatmentStepsNeeded(srcTier, usrTier)` |
| `lib/store.ts` | 90 | Mutable in-memory data layer (persists within one server process) |
| `lib/utils.ts` | 72 | `cn`, `formatKLD`, `formatDistance`, tier colors, `estimateSavings` (₹45/KL, 0.3 kg CO₂/KL) |

### The matching algorithm (`lib/matching-engine.ts`)

For each source with surplus treated water:
1. Find all users within the configurable radius (haversine distance, default 2 km).
2. Keep only users whose required tier can be served by the source's output tier.
3. Score each pair on three dimensions:
   - **Distance** (closer = better)
   - **Volume match %** (how well source supply covers user demand)
   - **Treatment gap** (0–1; how far source quality is from what's needed — smaller = cheaper to bridge)
4. Attach the specific treatment steps needed to close any gap (e.g., sand filtration, chlorination).

At 5 km radius the engine finds **66 candidate matches** in the seed zone.

---

## 5. API Routes

| Route | Methods | What it does |
|-------|---------|--------------|
| `/api/entities` | GET, POST | List all entities; add one (tier auto-classified on save) |
| `/api/matches?radius=2&recompute=true` | GET | Return matches; optionally re-run the engine at a new radius |
| `/api/registry` | GET, POST, PATCH | Connection requests: list, create ("Express Interest"), update status |
| `/api/stats` | GET | Dashboard summary: entity counts, supply/demand/effluent KLD, match count, savings |

Current seed stats: 23 entities · 9,900 KLD supply · 3,095 KLD demand · 1,200 KLD effluent · ~1,275 KLD estimated savings/day.

---

## 6. The 7 Pages

| Route | Module | What the user sees |
|-------|--------|--------------------|
| `/` | **Overview** | Hero + animated tier diagram, live stat cards (entities, matches, KLD saved), supply-vs-demand bar chart by tier, quick-action cards |
| `/entities` | **Water Balance Mapping** | Sortable/filterable entity table + Leaflet map view (tabs). Add-entity form dialog with auto tier classification. CSV bulk import with preview (PapaParse) |
| `/matching` | **Quality-Demand Matching** | Tier standards reference table, all entities with color-coded tier badges, filters by type/tier |
| `/symbiosis` | **Proximity Matching** | Radius slider (0.5–10 km), ranked match cards (distance / volume fit / treatment gap), side-by-side dark Leaflet map with dashed match lines, sort toggle, summary bar with ₹ savings |
| `/visualizer` | **Cascade Design** | React Flow diagram — entities placed in 6 tier swim lanes, node size ∝ volume, edges labeled with treatment steps ("✓ direct" when none), draggable nodes, click node/edge for detail side panel, PNG export |
| `/registry` | **Digital Exchange** | Two-column marketplace (Suppliers | Seekers), search + tier filter, "Express Interest" dialog → logs a connection request, Admin Inbox table with status badges |
| `/reports` | **Reports & Policy** | Full pilot report (executive summary, water balance, tier table, match table, savings estimate, recommendations) → one-click PDF download. Second tab: CPHEEO/WHO policy guidelines in markdown, editable and saved to localStorage |

Shared UI: dark sidebar navigation (`components/layout/Sidebar.tsx`), tier badges (`components/TierBadge.tsx`), skeleton loaders on every data fetch, empty states with guidance.

---

## 7. Savings Model (Indicative)

From `lib/utils.ts` — deliberately simple and clearly labeled as indicative in the report:

- **Water saved** = matched KLD × 365 days
- **Cost avoided** = annual KL × ₹45/KL (representative Bengaluru industrial freshwater tariff)
- **CO₂ avoided** = annual KL × 0.3 kg (treatment + pumping energy equivalent)

---

## 8. Build History & Current State

The project was built across interrupted sessions (usage limits + a power cut):
1. A background agent scaffolded the project and installed all packages.
2. A second session built the foundation (types, tier standards, seed data, matching engine, store, API routes, UI components, layout) and 3 pages (overview, entities, matching).
3. The final session (post power cut) built the remaining 4 pages (symbiosis, visualizer, registry, reports), fixed 4 TypeScript errors, and verified everything.

**Verified working:**
- `npx tsc --noEmit` — clean
- `npm run build` — production build succeeds; all 7 pages + 4 API routes compile
- All pages return HTTP 200; APIs return correct seed data

## 9. How to Run & Deploy

```bash
cd /Users/grest/cascadewater
npm run dev        # → http://localhost:3000  (no env vars, no DB needed)
npm run build      # production build (passes)
vercel --prod      # deploy — works as-is since data is in-memory
```

**One caveat:** because the store is in-memory, entities/requests added at runtime reset when the server restarts (and on Vercel, per serverless invocation). Fine for a hackathon demo; wiring the store to Supabase is the natural next step if persistence is ever needed.

## 10. Explicitly Out of Scope (by design)

- Real-time sensor/IoT integration
- Payments/transactions in the registry
- Multi-tenant auth (single demo admin view only)
- Physical treatment process simulation
- AI recommendation layer (Gemini) — planned as optional, not wired
