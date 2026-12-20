# Feeding, growth and assistant validation

Feeding Lab counts bottle and breastfeed logs independently over seven Melbourne calendar days. The bottle total reflects entered volume. Breastfeeding duration and expressed milk are not inferred as consumption. A clinician-supplied target can be entered for an arithmetic comparison with the latest recorded weight. It is local to the open Feeding Lab screen. LifeLog does not set targets, interpret trends as a diagnosis, or propose formula recipes, doses, or volume increases.

The growth chart shows recorded weight and height or length, with time-spaced measurements, a keyboard-friendly inspection control, and a table. It does not estimate percentiles or account for prematurity. Visit briefs are created in the browser and include only opted-in observations, the optional latest growth values, and the draft questions. Downloads leave encrypted LifeLog storage.

Family achievements reflect recorded milestones, activity, a care note, and a recorded visit. They are derived for the selected profile. There are no health targets, public standings, or completion streaks.

The shared assistant uses a fixed classifier to classify questions and resolve eligible dates and record types in the browser. Its health answers are curated links and handoffs to clinicians. It cannot guarantee answers to arbitrary questions, predict care needs, or diagnose symptoms. The assistant clears chat on profile change or when leaving.

An optional creative AI panel supports a local Ollama model on the same host. Start Ollama on loopback with cloud disabled (`OLLAMA_NO_CLOUD=1`), install a supported local model, and set `LIFELOG_LOCAL_IDEAS_MODEL=qwen2.5:1.5b` before starting LifeLog. Supported values also include `qwen2.5:3b`, `llama3.2:1b`, and `llama3.2:3b`. The route requires an authenticated session and CSRF token. It sends one fixed creative template to loopback. User questions, identifiers, photos and family records are excluded. Model output can be inaccurate and is restricted in product scope to creative presets. The adapter has a simulated contract test. Real inference requires an installed model.

Independent clinical and security validation is required before public release. Include growth interpretation, infant feeding, emergency handoffs, provider push delivery, access control, and the local AI boundary.

## Assistant across LifeLog

The assistant panel is available from every browser and mobile page. Suggested questions reflect the current page, and answers use only the selected profile's visible records and reminders. It reuses the same local care-answer rules as the full assistant screen. Questions in the panel remain in browser memory and clear when a profile changes or the page reloads. The panel links directly to supporting care records and Australian guidance where available.
