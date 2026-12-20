// On-device parser for prepared-formula nutrition panels (per 100 mL)
// Runs purely in browser memory; user always reviews & checks the box before saving.

export function parseNutritionTable(rawText = '') {
  const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  const pick = (patterns, min, max) => {
    for (const re of patterns) {
      const m = re.exec(clean);
      if (m) {
        const val = Number(m[1]);
        if (Number.isFinite(val) && val >= min && val <= max) return val;
      }
    }
    return null;
  };

  const energy = pick([
    /(?:energy|kilojoules)\s*[:-]?\s*(\d{2,4}(?:\.\d+)?)\s*kj/i,
    /(\d{3})\s*kj\s*(?:per\s*100\s*m?l)?/i,
  ], 100, 600);

  const protein = pick([
    /protein\s*(?:\(?\s*total\s*\)?)?\s*[:-]?\s*(\d+(?:\.\d+)?)\s*g/i,
  ], 0.2, 8);

  const fat = pick([
    /fat\s*,?\s*(?:\(?\s*total\s*\)?)?\s*[:-]?\s*(\d+(?:\.\d+)?)\s*g/i,
    /total\s+fat\s*[:-]?\s*(\d+(?:\.\d+)?)\s*g/i,
  ], 0.2, 10);

  const carbs = pick([
    /carbohydrates?\s*(?:\(?\s*total\s*\)?)?\s*[:-]?\s*(\d+(?:\.\d+)?)\s*g/i,
  ], 1, 20);

  if (energy == null && protein == null && fat == null && carbs == null) return null;
  return { energy, protein, fat, carbs };
}
