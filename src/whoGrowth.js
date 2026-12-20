// WHO Child Growth Standards (0–24 months) LMS reference checkpoints
// Source: World Health Organization Child Growth Standards (weight-for-age & length-for-age, 2006)
// Interpolated by exact month age (0–24m). Descriptive educational comparison only — not a diagnosis.

const WHO_WEIGHT_BOYS = [
  [0, 0.3487, 3.3464, 0.14602],
  [1, 0.2297, 4.4709, 0.13395],
  [2, 0.1970, 5.5675, 0.12385],
  [3, 0.1738, 6.3762, 0.11727],
  [4, 0.1553, 7.0023, 0.11316],
  [6, 0.1257, 7.9340, 0.10958],
  [9, 0.0882, 8.9022, 0.10786],
  [12, 0.0558, 9.6479, 0.10802],
  [18, -0.0056, 10.9410, 0.11021],
  [24, -0.0497, 12.1515, 0.11284],
];

const WHO_WEIGHT_GIRLS = [
  [0, 0.3809, 3.2322, 0.14171],
  [1, 0.1714, 4.1873, 0.13724],
  [2, 0.0962, 5.1282, 0.13000],
  [3, 0.0402, 5.8458, 0.12619],
  [4, -0.0050, 6.4237, 0.12402],
  [6, -0.0756, 7.2970, 0.12164],
  [9, -0.1519, 8.2254, 0.11977],
  [12, -0.2098, 8.9481, 0.11872],
  [18, -0.2899, 10.2286, 0.11764],
  [24, -0.3401, 11.4775, 0.11727],
];

const WHO_LENGTH_BOYS = [
  [0, 1, 49.8842, 0.03795],
  [1, 1, 54.7244, 0.03557],
  [2, 1, 58.4249, 0.03424],
  [3, 1, 61.4292, 0.03328],
  [4, 1, 63.8860, 0.03257],
  [6, 1, 67.6236, 0.03165],
  [9, 1, 71.9687, 0.03117],
  [12, 1, 75.7488, 0.03125],
  [18, 1, 82.2587, 0.03227],
  [24, 1, 87.8161, 0.03376],
];

const WHO_LENGTH_GIRLS = [
  [0, 1, 49.1477, 0.03790],
  [1, 1, 53.6872, 0.03640],
  [2, 1, 57.0673, 0.03568],
  [3, 1, 59.8029, 0.03520],
  [4, 1, 62.0899, 0.03486],
  [6, 1, 65.7311, 0.03448],
  [9, 1, 70.1435, 0.03435],
  [12, 1, 74.0150, 0.03456],
  [18, 1, 80.7079, 0.03553],
  [24, 1, 86.4153, 0.03686],
];

function normCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

function interpolateLms(table, ageMonths) {
  if (ageMonths <= table[0][0]) return table[0];
  if (ageMonths >= table[table.length - 1][0]) return table[table.length - 1];
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (ageMonths >= a[0] && ageMonths <= b[0]) {
      const ratio = (ageMonths - a[0]) / (b[0] - a[0]);
      return [
        ageMonths,
        a[1] + (b[1] - a[1]) * ratio,
        a[2] + (b[2] - a[2]) * ratio,
        a[3] + (b[3] - a[3]) * ratio,
      ];
    }
  }
  return table[table.length - 1];
}

export function correctedAgeDays(chronologicalDays, gestationalWeeks = 40) {
  const weeks = Math.min(42, Math.max(22, Number(gestationalWeeks) || 40));
  if (weeks >= 37) return Math.max(0, chronologicalDays);
  const premDays = (40 - weeks) * 7;
  return Math.max(0, chronologicalDays - premDays);
}

export function whoReferenceForMeasurement({ metric, value, chronologicalDays, sex = 'female', gestationalWeeks = 40 }) {
  if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(chronologicalDays) || chronologicalDays < 0) return null;
  const effDays = correctedAgeDays(chronologicalDays, gestationalWeeks);
  const ageMonths = effDays / 30.4375;
  if (ageMonths > 24.5) return null;

  const isGirl = sex !== 'male';
  const table = metric === 'weight'
    ? (isGirl ? WHO_WEIGHT_GIRLS : WHO_WEIGHT_BOYS)
    : (metric === 'height' ? (isGirl ? WHO_LENGTH_GIRLS : WHO_LENGTH_BOYS) : null);
  if (!table) return null;

  const [, L, M, S] = interpolateLms(table, ageMonths);
  const z = Math.abs(L) < 1e-6
    ? Math.log(value / M) / S
    : (Math.pow(value / M, L) - 1) / (L * S);
  const clampedZ = Math.max(-4.5, Math.min(4.5, z));
  const percentile = Math.max(1, Math.min(99, Math.round(normCdf(clampedZ) * 100)));

  return {
    median: Number(M.toFixed(metric === 'weight' ? 2 : 1)),
    zScore: Number(clampedZ.toFixed(2)),
    percentile,
    correctedDays: effDays,
    isCorrected: gestationalWeeks < 37,
  };
}
