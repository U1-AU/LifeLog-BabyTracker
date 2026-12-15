# Contributing to LifeLog · Private Family Care

Thank you for helping improve **LifeLog · Private Family Care**.

## Privacy, Fictional Data & Clinical Rules

1. **Fictional Data Only:** Never commit real children’s names, birth dates, photos, videos, medical records, API keys, `.sqlite` databases, `.key` files, or `.private/` directories. All demo fixtures must use the fictional Bennett family (`Hazel Bennett`, `Baby Bennett`, `Alex Bennett`, `Morgan Bennett`, `River Vale`).
2. **No Surveillance or Tracking:** Do not add advertising SDKs, third-party analytics, or external image/font CDN calls loaded by the browser client.
3. **Evidence-Grounded Australian Guidance:** Health copy must remain educational and link authoritative Australian sources (`healthdirect`, `Pregnancy, Birth and Baby`, `PANDA`, `National Immunisation Program`, `FSANZ`) without automated dosing, diagnosis, or clinical inference.
4. **No Bot Bypass or Fabricated Prices:** Retail price checks must only query open product pages/feeds directly and label sourced reference prices separately from live verified checks.

## Local Development Setup

Requirements: **Node.js >= 24.0.0** and npm.

```bash
npm ci
npm run build
npm start
```

Open `http://127.0.0.1:4173/`.

## Required Verification Checks

Before opening a pull request or pushing changes, verify every check passes with zero failures:

```bash
npm run build
npm test
npx playwright install chromium firefox webkit
npm run test:ui
node tests/accessibility-audit.js
```

All PRs must preserve:
- Zero horizontal overflow at `320px` width in light and dark modes.
- Zero automated `axe-core` WCAG violations across all routes.
- Strict server-side authorization, CSRF, and AES-256-GCM encryption boundaries.
