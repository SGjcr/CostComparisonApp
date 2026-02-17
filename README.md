# Cost Analytics Model Interactive

React + Vite + Mapbox + Three.js app that shows treatment parts on a map with analytics. Select a part from the tabs to view its 3D model at the job site and its stats, specs, and technical summary.

## Setup

```bash
npm install
npm run dev
```

Add `VITE_MAPBOX_ACCESS_TOKEN` to `.env.local` (or set in your environment) to display the map. Get a token at [Mapbox](https://account.mapbox.com/).

---

## Next steps (when you return)

### 1. Adjust models so they are flush with the floor

**Current behavior**

- [constants.ts](constants.ts) is not involved in geometry.
- [components/MapWithModel.tsx](components/MapWithModel.tsx): `createPartGeometry()` builds geometry, then `geom.center()` is called (line 75). After the mesh is rotated, `flushMeshToFloor(mesh)` (lines 82–87) sets `mesh.position.y = -box.min.y` so the bottom of the AABB sits at `y = 0` (floor plane).

**What to do when you return**

- If any part still clips or floats: check floor height (floor mesh is at `y = -0.002` in the same file; you can align to that instead of `0`), or add a small per-part or per–model-type Y offset in `flushMeshToFloor` or in the mesh position after it.
- If you add new geometry types, keep using `geom.center()` and `flushMeshToFloor(mesh)` after setting rotation so new models stay flush by default.

---

### 2. Quick way to update buttons, models, and data from a single CSV or folder with metadata

**Current state**

- **Buttons and analytics data:** [constants.ts](constants.ts) — `JOB_SITE_CENTER` and `TREATMENT_PARTS` (id, name, category, description, detailedSpecs, stats, technicalSummary, recommendation).
- **Map:** Uses `JOB_SITE_CENTER`; [MapWithModel.tsx](components/MapWithModel.tsx) uses `partId` to choose geometry in `createPartGeometry(partId)` and color in `getPartColor(partId)` (hardcoded by id).

**Target**

One source of truth (CSV or folder of metadata files) that drives:

- Map center
- List of parts (tabs/buttons)
- All part copy and stats (analytics)
- Which 3D model (and optionally color) each part uses

Implementing one of the options below will let you update map location, buttons, copy, stats, and 3D models by editing the CSV or metadata files only. Refactor [constants.ts](constants.ts) and [MapWithModel.tsx](components/MapWithModel.tsx) to read from the generated or loaded config.

**Option A – Single CSV**

- Columns: `map_lng`, `map_lat`, `id`, `name`, `category`, `description`, `detailed_specs` (e.g. pipe-separated or JSON string), `cost`, `efficacy`, `install_time`, `durability`, `maintenance_freq`, `technical_summary`, `recommendation`, `model_type` (e.g. cylinder, box, torus, cone), `model_params` (optional JSON string), `model_color` (optional hex or name).
- Build step (e.g. Node script run before or during `vite build`) or runtime fetch: parse CSV → generate or populate a config (e.g. `TREATMENT_PARTS` + `JOB_SITE_CENTER`) and optionally a small `modelConfig` by id.
- App and MapWithModel read from that config; MapWithModel uses `model_type` (+ params/color) instead of a switch on `partId` so new parts need no code changes.

**Option B – Folder with metadata**

- e.g. `data/site.json` with `{ "mapCenter": [lng, lat] }` and `data/parts/*.json` (or one `parts.json` array) with the same fields as above per part.
- Build or runtime: load site + parts, optionally merge model_type/params/color into each part; export as the single config. Same consumption as Option A.
