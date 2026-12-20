# LifeLog private rebuild

The working preview uses fictional profiles only. The full scope lives in [the rebuild brief](ASTRA-6.3-LIFELOG-REBUILD.md). This is a development build. Public release requires independent clinical and security validation.

## Working changes

| Area | How to check | Boundary |
| --- | --- | --- |
| Today | Choose an earlier day, inspect its totals and return to today. Open a bottle, correct it and undo. | Dots indicate entries by event date. Sleep totals include overlap from adjacent days. Live priorities and handover continue to show current information. |
| Family | Review all handoff updates, inspect one and mark checked. Ask “What changed since my shift?” | The default window is eight hours until the first check. The assistant links up to four matching events. |
| Widgets | Expand Live widgets, hide a tile, move another up and reload. Restore defaults. | Only order and visibility preferences use browser storage scoped to the member. Weather is requested on tap. These panels run inside LifeLog. |
| Assistant | Enter “Log a bottle of 47 mL”, review, then dismiss. Test a sleep summary across midnight. | A limited local grammar creates bottle drafts. No automatic save. Local dictation requires explicit browser support. Speech output requires a local English voice. |
| Appearance | Switch Aurora, Moonrise, Tideline and Baby Days. Check landscape previews, header art and logo motifs. | Decorations follow the motion preference. Navigation and layout changes depend on viewport. |
| Pregnancy | Select a pregnancy profile and move the week selector. Inspect dates and open a visit draft. | Pick the actual appointment time yourself. Weeks 3–11 use illustrations. Weeks 12–42 use a rotatable, zoomable Three.js sculpture with an illustrated fallback. The curved torso, joint positions, facial shading and proportions are artistic and require specialist review. |
| Sleep | Open Sleep Studio, Sounds. Use the play icon beside any track or select a title and press Play sound. Pick a second track before starting and adjust the mix during playback. Changing tracks keeps the remaining timer. Open Storybooks to read. | A post-mix audio check must detect samples before the timer appears. This cannot detect a muted device or disconnected speaker. Foreground audio stops on backgrounding. Automatic fade lasts eight seconds. |
| Catalogue | Add exact products to the shopping list, change quantities and check list prices. | Session only. A total requires a fresh in-stock offer for each item at that retailer. Prices exclude delivery. Test offers use fixtures. |

## Verification and remaining work

Run npm test and npm run build. Playwright launches a separate synthetic server. Run the family-rebuild, assistant-dock, workflows, upgrades, visit-growth and notifications suites. For the accessibility sweep set LIFELOG_AUDIT_ORIGIN to the loopback demo URL with 127.0.0.1 and run node tests/accessibility-audit.js. Inspect every output row for issues and overflow. Automated checks do not establish accessibility conformance.

The original heart mark in src/Identity.jsx uses inline vector paths and palette colours. Existing nursery artwork and existing audio generators are reused. Platform icon exports, native widgets, complete visual regression coverage, independent review and physical-device testing remain open. Browser tests are emulations. Review device provisioning, signing, backend connectivity and closed-app notifications separately before private distribution. No production OAuth, billing, live Owlet connection or child media assessment is claimed. See [release validation](release-validation.md).

The loopback demo has an explicit fictional-data entry button. It does not authenticate with social providers. Feeding Lab uses logged volumes for its recent average. The app does not derive a feeding target from weight.
