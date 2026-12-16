# LifeLog · Private Family Care

**LifeLog · Private Family Care** is a security-first, local-first Australian family and pregnancy care web workspace spanning conception through adulthood. Built with React, Vite, Three.js, Node.js 24+, and AES-256-GCM encrypted SQLite storage, it uses fictional demonstration data (`Hazel Bennett`, 1 week old, and `Baby Bennett`, 24 weeks) so caregivers and developers can evaluate every workflow privately on loopback without third-party trackers, ads, or cloud data collection.

> [!IMPORTANT]
> This repository is an offline/local prototype using fictional demonstration data only. It requires independent security, privacy, and clinical validation before public deployment or production family use. See [SECURITY.md](SECURITY.md) and [`docs/release-validation.md`](docs/release-validation.md).

## Product Walkthrough Video

Watch the narrated 720p product walkthrough of the fictional workspace: **[LifeLog · Private Family Care Presentation (MP4)](docs/LifeLog-Presentation.mp4)** (`1:22`, 1280×720 H.264/AAC).

---

## Core Capabilities

| Area | Features |
| --- | --- |
| **Today & Family Handoff** | One-glance summary of last feed, active sleep timer, next due reminder, live Australian city clock & weather pill, 24-hour rhythm plot, one-tap Quick Bottle / Log Nappy / Time Sleep, immediate Undo, and caregiver-specific **"Since you last checked"** handoff checkpoints with exclusive task claims. |
| **Animated Aurora UI** | Living pastel aurora mesh backdrop, frosted glass navigation shell, tactile animated cards, radiant actions, responsive phone navigation dock, 25 illustrated avatars, and full light + dark WCAG AA themes (`320px+`). |
| **Pregnancy Studio** | Interactive **3D depth-relief WebGL stage** & studio illustrations across **weeks 3–42**, parallax orbit/zoom, trimester navigation, side-by-side Compare Weeks, fallback local stills on WebGL context loss, due-date countdown, movement journal, contraction timer, and published NHS length + WHO weight/head/femur population medians. |
| **Health Visits & Doctor Linking** | Encrypted household/profile **doctor & clinic linking** (`POST /api/doctor`, `POST /api/doctor-remove`), searchable directory of major Australian children’s hospitals, maternity clinics & helplines (`healthdirect`, `HotDoc`, `HealthEngine`, `AHPRA`, Maps), 1-tap appointment/visit prefill, and separate Immunisation + Appointment logs tied to the Australian National Immunisation Program. |
| **Feeding Lab** | Breastfeeding/pumping side timer, bottle & repeat-bottle logging, scoop tracking, nutritional totals from confirmed prepared-formula labels, **105 Coles / Woolworths / Chemist Warehouse formulas** with auto-search & tin previews, and optional on-device barcode/OCR camera scanning (`LIFELOG_DEMO_CAMERA=1`, browser memory only). |
| **Sleep Studio & Sounds** | Persistent nap/night timers across reloads, pre-sleep feed type (`breastfeed`, `formula`, `expressed`, `solids`), vomit/sickness check & sleep notes, 7-day midnight-split analytics, synthesized soothing audio (white noise, pink rain, ocean swells, womb heartbeat, original lullaby), and Kids Bible bedtime stories. |
| **Australian Baby Catalogue** | Features **Chemist Warehouse**, **Woolworths**, and **Coles** as Main Shops alongside 12 Australian retailers, locally bundled product photos, on-demand live Shopify/Schema SKU price checks (`/api/prices`), sourced AUD reference prices, 1-hour stale-offer protection, auto-detect search across 140+ items, and local suburb maps lookup. |
| **Growth, Reports & Assistant** | Weight/height charting without automated clinical diagnosis, browser-generated **PDF health reports** (`pdf-lib`), per-profile scoped caregiver roles (`owner`, `editor`, `viewer`), passphrase-encrypted `.json` backups (`scrypt` + AES-256-GCM), audit logs, and a local rules-based LifeLog Assistant citing Australian guidance (`healthdirect`, `PANDA`, `Pregnancy, Birth and Baby`). |

---

## Quick Start (Local Demo)

Requires **Node.js 24+** (`node --version`).

```bash
npm ci
npm run build
npm start
```

Open **`http://127.0.0.1:4173/`**. Opening the demo automatically provisions an isolated local workspace sealed in `.private/family.sqlite`.

### Optional Local Modes

- **On-device camera scanning demo:** `LIFELOG_DEMO_CAMERA=1 npm start` (keeps all frames in browser memory only).
- **Mutual-TLS Private LAN Transport:** `npm run start:trusted` with `LIFELOG_LAN_IP`, `LIFELOG_TLS_CERT`, `LIFELOG_TLS_KEY`, `LIFELOG_CLIENT_CA`, and `LIFELOG_DEVICE_ALLOWLIST`.
- **Automatic GitHub Sync:** `npm run watch:github` watches the workspace and automatically commits/pushes non-sensitive source & doc changes to `origin/main` (ignoring `.private/`, `*.sqlite`, `*.key`, `node_modules/`, and `dist/`). Run `npm run sync:github` for a one-shot sync, and `.git/hooks/post-commit` pushes manual commits automatically.
- **Separate Mobile & PC Builds + Installable Apps:** LifeLog builds two tailored targets via `npm run build`: the Browser/PC workspace (`npm run build:web` -> `dist/` at `/`) and a dedicated Mobile App UI (`npm run build:mobile` -> `dist-mobile/` at `/mobile/` with 4-tab bottom bar, pastel mobile cards, vertical daily rail, and Capacitor `webDir` sync). Works as a standalone PWA, Electron PC app (`desktop/`), or Capacitor iOS/Android app (`capacitor.config.json`). See [`docs/native-apps.md`](docs/native-apps.md).

---

## Verification & Automated Tests

```bash
# Unit & encrypted API tests
npm test

# Install browsers once, then run Playwright UI suite
npx playwright install chromium firefox webkit
npm run test:ui

# Accessibility (axe-core) & 320px overflow sweep (requires running server on :4173)
node tests/accessibility-audit.js
```

---

## Architecture & Documentation

- Frontend (`src/`): React 19, Vite 8, Three.js, `pdf-lib`, `tesseract.js` / `@zxing/browser`, `lucide-react`
- Backend (`server/`): Native Node.js HTTP server + `node:sqlite` + Node `crypto` AES-256-GCM
- Detailed engineering audit & roadmap: [`docs/product-audit.md`](docs/product-audit.md)
- Pre-release clinical & security gate checklist: [`docs/release-validation.md`](docs/release-validation.md)
- Security architecture & disclosure policy: [`SECURITY.md`](SECURITY.md)

## License

Released under the [MIT License](LICENSE).
