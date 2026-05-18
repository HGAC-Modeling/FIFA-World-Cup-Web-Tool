# H-GAC FIFA 2026 Transportation Planning Web App

Static web application for the Houston-Galveston Area Council (H-GAC) FIFA World Cup transportation planning workflow. The app supports demand and supply scenario inputs, model scenario visualization, prior/post event analysis, and stakeholder game-plan navigation.

There is **no build step** (no Node/npm bundler). Pages are plain HTML, CSS, and JavaScript served as static files.

---

## Table of contents

- [Application modules](#application-modules)
- [Repository structure](#repository-structure)
- [Technology stack](#technology-stack)
- [Local development](#local-development)
- [Hosting on GitHub Pages](#hosting-on-github-pages)
- [Alternative hosting (Docker / nginx)](#alternative-hosting-docker--nginx)
- [Embedded maps (ArcGIS) on hosted sites](#embedded-maps-arcgis-on-hosted-sites)
- [Large files and Git LFS](#large-files-and-git-lfs)
- [Contributing](#contributing)

---

## Application modules

| Tab / page | File | Purpose |
|------------|------|---------|
| **Overview** | `fifaweb/index.html` | Landing page and navigation cards into major modules |
| **Prior Events Analysis** | `fifaweb/big-data-analysis.html` | Historical NRG/event maps (Felt embeds), OD chord diagrams, arrival/departure profiles |
| **Demand Inputs** | `fifaweb/demand-scenario.html` | Configure demand scenarios (NRG / Fan Fest, profiles, mode share, TDM, import/export CSV) |
| **Supply Inputs** | `fifaweb/tmp-scenario.html` | Supply-side inputs: roads, transit, parking, TDM, airports, bike network, hotels map |
| **Model Scenarios** | `fifaweb/traffic-analysis-summary.html` | Baseline weekday/weekend outputs, incidents, TDM narrative, transit scenario (mega-menu from all pages) |
| **Game Plan** | `fifaweb/game-plan.html` | Grid of stakeholder entity cards |
| **Post Event Analysis** | `fifaweb/post-event-analysis.html` | Per-match ArcGIS dashboards with Travel Time / Congestion toggle |

The **Model Scenarios** menu is shared via `fifaweb/js/performance-measures-menu.js` on every page that includes the header mega-menu.

---

## Repository structure

```
fifawebapp/                          # Git repository root
├── README.md                        # This file
├── Dockerfile                       # nginx image: copies fifaweb/ to web root
├── OD.ipynb                         # Offline analysis notebook (not used at runtime)
├── refrenceTDMscenario.html         # Reference / prototype HTML (not linked in app nav)
│
└── fifaweb/                         # ★ Web application root — serve THIS folder
    ├── index.html                   # Overview (entry point)
    ├── big-data-analysis.html       # Prior Events Analysis
    ├── demand-scenario.html         # Demand Inputs
    ├── tmp-scenario.html            # Supply Inputs
    ├── traffic-analysis-summary.html # Model Scenarios
    ├── game-plan.html               # Game Plan
    ├── post-event-analysis.html     # Post Event Analysis
    │
    ├── css/
    │   ├── styles.css               # Global layout, cards, maps, TDM, PM panels
    │   └── leaflet.css              # Leaflet map styling
    │
    ├── js/
    │   ├── performance-measures-menu.js  # Shared Model Scenarios mega-menu
    │   ├── demand-scenario.js       # Demand Inputs logic
    │   ├── tmp-scenario.js          # Supply Inputs + Leaflet maps
    │   ├── traffic-analysis-summary.js   # Route/OD helpers (partial; much logic inline in HTML)
    │   ├── big-data-analysis.js     # Prior Events charts and map switching
    │   ├── post-event-analysis.js   # Post Event map URLs + tab state
    │   ├── main.js                  # Overview utilities
    │   ├── d3.v7.min.js             # D3 (charts) — required where referenced
    │   └── leaflet.js               # Leaflet — required for map pages
    │
    ├── assets/                      # Images (logos, maps); paths vary by page
    │   ├── wc_logo 2.png            # (referenced in HTML as assets/...)
    │   └── image 2023.png           # H-GAC logo
    │
    ├── data/                        # Static CSV, GeoJSON, PNG/JPG scenario assets
    │   ├── baseline_weekday/        # WC trips, bottlenecks, routes, corridors
    │   ├── baseline_weekend/
    │   ├── TDM Scenario/            # TDM maps and figures
    │   ├── incident_scenario/       # Incident scenario images
    │   ├── priorEvents/             # Prior event CSVs used by Demand / Prior Events
    │   ├── Preloaded Demand Scenarios/
    │   ├── hotels/                  # Hotel GeoJSON for Supply Inputs map
    │   ├── parkingFacility/
    │   ├── Priority Routes/
    │   └── ...                      # Additional CSV/GeoJSON at data/ root
    │
    ├── maps/                        # Standalone Deck.gl / Mapbox HTML exports
    ├── schema/                      # Demand scenario CSV schema documentation
    └── specs/                       # Feature specs and implementation notes (reference)
```

### Important path note

All HTML pages use **relative** links (`css/styles.css`, `js/...`, `data/...`). The browser’s base URL must be the `fifaweb/` directory. If you publish the repository root instead of `fifaweb/`, pages will 404 unless you add a redirect or move files.

---

## Technology stack

| Layer | Details |
|-------|---------|
| **UI** | HTML5, CSS3, vanilla JavaScript |
| **Charts** | D3.js v7 (`js/d3.v7.min.js`) on Prior Events, Demand-related flows, Post Event |
| **Maps** | Leaflet (`js/leaflet.js`) for Supply Inputs / some Model Scenario views |
| **Embedded analytics** | ArcGIS Dashboards / Instant Apps, Felt embeds, Power BI iframe (where configured) |
| **Data** | Static files under `fifaweb/data/` loaded via `fetch()` |

---

## Local development

### Option 1: VS Code Live Server (recommended)

1. Open the `fifaweb` folder in VS Code.
2. Right-click `index.html` → **Open with Live Server**.
3. Confirm the URL looks like `http://127.0.0.1:5500/index.html` (not the repo root).

### Option 2: Python built-in server

From the **`fifaweb`** directory:

```bash
cd fifaweb
python -m http.server 8080
```

Open: `http://localhost:8080/index.html`

### Option 3: Node `serve`

```bash
npx serve fifaweb -p 8080
```

### Why not open HTML files directly?

`file://` URLs often block `fetch()` for local CSV/GeoJSON and can break iframe or map behavior. Always use a local HTTP server.

---

## Hosting on GitHub Pages

GitHub Pages serves static sites from a branch or from **GitHub Actions**. This project should publish the **`fifaweb`** folder as the site root.

### Prerequisites

1. A GitHub repository containing this project.
2. Push access to `main` (or your default branch).
3. Ensure large binaries (hundreds of images under `data/`) are committed or use [Git LFS](#large-files-and-git-lfs) if you hit size limits.

### Method A: GitHub Pages from `/fifaweb` (Settings UI)

GitHub now supports publishing from a **subfolder** in many setups via Actions. The most reliable approach is **Method B** below.

If your repo only contains the app under `fifaweb/` and you are okay maintaining a `gh-pages` branch that *is* the contents of `fifaweb`:

```bash
# From repo root — example: publish fifaweb contents to gh-pages branch
git subtree push --prefix fifaweb origin gh-pages
```

Then in GitHub:

1. **Settings** → **Pages**
2. **Source**: Deploy from branch
3. **Branch**: `gh-pages` / `/ (root)`
4. Save

Site URL: `https://<username>.github.io/<repo>/`  
Entry: `https://<username>.github.io/<repo>/index.html`

### Method B: GitHub Actions workflow (recommended)

Create `.github/workflows/deploy-pages.yml` in the **repository root**:

```yaml
name: Deploy GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: fifaweb

      - name: Deploy to GitHub Pages
        uses: actions/deploy-pages@v4
```

Then enable Pages:

1. **Settings** → **Pages**
2. **Source**: **GitHub Actions**
3. Push to `main`; the workflow deploys `fifaweb/` as the site root.

### Custom domain (optional)

Under **Pages** → **Custom domain**, add your domain and configure DNS per GitHub’s instructions.

### Verify deployment

- [ ] `index.html` loads with styles and logos
- [ ] Navigation between all tabs works
- [ ] `fetch('data/...')` requests return 200 (check browser Network tab)
- [ ] ArcGIS iframes load (see [troubleshooting](#embedded-maps-arcgis-on-hosted-sites))

---

## Alternative hosting (Docker / nginx)

The included `Dockerfile` copies `fifaweb` into nginx’s html root:

```dockerfile
FROM crcitdevprd001.azurecr.io/base/nginx:latest
COPY /fifaweb /usr/share/nginx/html/
```

Build and run (adjust registry/image as needed for your environment):

```bash
docker build -t fifa-webapp .
docker run -p 8080:80 fifa-webapp
```

Open `http://localhost:8080/index.html`.

For Azure Container Registry or internal hosting, use the same pattern: **document root = contents of `fifaweb/`**.

---

## Embedded maps (ArcGIS) on hosted sites

ArcGIS Dashboards and Instant Apps are embedded in:

- **Model Scenarios** → Baseline volume / Baseline congestion (`traffic-analysis-summary.html`)
- **Post Event Analysis** → Travel Time / Congestion (`post-event-analysis.html`)

If maps work locally but fail when hosted, check:

1. **Sharing** — App and **all** dependent layers must be shared to **Everyone (public)** if users are not signing in.
2. **HTTPS** — Host the site over HTTPS (GitHub Pages does this automatically).
3. **Popups / third-party cookies** — ArcGIS Identity Manager may show errors such as `Missing translation "errors.identity-manager:popup-blocked"` when auth popups are blocked in iframes. This is an ArcGIS/browser policy issue, not a missing string in this repo.
4. **Content-Security-Policy** — If you add CSP headers on a custom host, allow:
   - `frame-src https://*.arcgis.com https://*.arcgisonline.com https://www.arcgis.com;`
   - Plus any other embed domains you use (e.g. `felt.com`, Power BI).

Map URLs are configured in:

- `fifaweb/js/post-event-analysis.js` — `POST_EVENT_MAPS`, `POST_EVENT_CONGESTION_MAPS`
- `fifaweb/traffic-analysis-summary.html` — inline `PM_TREE` / baseline iframe URL map
- `fifaweb/js/performance-measures-menu.js` — menu structure (navigation only)

---

## Large files and Git LFS

The `fifaweb/data/` tree contains many images and geospatial sidecar files. GitHub warns on files **> 50 MB** and blocks files **> 100 MB**.

- Prefer keeping scenario assets in the repo only if total size is acceptable for your team.
- For very large datasets, use **Git LFS** or host assets on blob storage/CDN and update paths in JS/HTML.

Example `.gitattributes` (optional):

```
fifaweb/data/** filter=lfs diff=lfs merge=lfs -text
```

---

## Configuration reference

| What | Where to change |
|------|------------------|
| Post Event match list & map URLs | `fifaweb/post-event-analysis.html`, `fifaweb/js/post-event-analysis.js` |
| Model Scenarios menu tree | `fifaweb/traffic-analysis-summary.html` (`PM_TREE`), `fifaweb/js/performance-measures-menu.js` |
| Baseline ArcGIS iframe URLs | `traffic-analysis-summary.html` (`BASELINE_IFRAME_URLS` or equivalent inline map) |
| Demand scenario defaults | `fifaweb/js/demand-scenario.js` |
| Supply / transit map GeoJSON | `fifaweb/js/tmp-scenario.js`, paths under `fifaweb/data/` |
| Global styles | `fifaweb/css/styles.css` |
| Demand CSV import format | `fifaweb/schema/README.md` |

---

## Contributing

1. Create a feature branch from `main`.
2. Run changes locally with a static server rooted at `fifaweb/`.
3. Test navigation, data loading, and embedded maps on localhost.
4. Open a pull request; after merge, GitHub Actions (if configured) redeploys Pages.

---

## License and attribution

Transportation planning tool for H-GAC FIFA 2026 planning. Logos and data are property of their respective organizations. Confirm sharing and usage rights for ArcGIS items and third-party embeds before public deployment.
