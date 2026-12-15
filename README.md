# Vedic Divine Astro — Prescription Pad

Standalone Next.js prescription-pad application adapted from the supplied starter project. Unrelated public website pages and modules have been removed.

## Local setup
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `MONGODB_URI`, `MONGODB_DB`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_SECRET`.
5. Run `npm run dev` and open `http://localhost:3000`.

## Vercel deployment
Import this folder as a new Vercel project. Add the same environment variables in **Project → Settings → Environment Variables**, then redeploy.

Use MongoDB Atlas for persistent records. Vercel's serverless filesystem is not persistent, so do not rely on the local JSON fallback in production.

## Access
- `/prescription-pad` — protected prescription workspace
- `/prescription-pad/admin` — protected prescription settings/admin
- `/rx-login` — login page

Both pages and all prescription record API operations require the secure HttpOnly admin session cookie.

## Database
Default database name: `tathastu_prescriptions`. Existing collections are retained from the module: prescription consultations and configurable pad content. Configure a separate MongoDB database for this client; do not reuse another client’s database.

## Calculation engine (merged build)
- Lahiri ayanamsa matches Swiss Ephemeris (<0.0005°). Mean Rahu is default; `rahuMode: "true"` uses the osculating node (`lib/node.ts`).
- `lib/varga.ts` — 16 Shodashavarga mappings. `lib/aspects.ts` — Parashari aspects. `computeKundli()` returns a `settings` snapshot.
- Tests: `npm test` (34 tests). Typecheck: `npm run typecheck`.
- Lal Kitab: standard cyclic age map is seeded as approved; remedy rules are never seeded (admin adds them).

## Charts section (Stage 3)
- `components/prescription/VargaCharts.tsx`: all 16 vargas listed under the kundali form; click opens a modal (North/South toggle, planet table, Esc closes, focus trapped, mobile bottom-sheet). The PDF tick boxes feed `pdfVargas` state (D1, D9 always on). The PDF itself is not built yet (Stage 4).
- `lib/vargaChart.ts`: pure data builder. `lib/varga.ts`: D30 degree-in-sign now uses its unequal parts.
