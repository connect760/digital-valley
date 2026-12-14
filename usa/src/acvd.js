// ACAI-X ACVD v0.1 — transparent, deterministic demonstration scoring.
// Eligibility is a hard gate. A high score never overrides rights or integrity checks.
export const WEIGHTS = Object.freeze({
  culturalRelevance: 0.25,
  historicalSignificance: 0.20,
  educationalValue: 0.20,
  evidenceQuality: 0.15,
  accessibility: 0.10,
  communityValidation: 0.10
});

export function isEligible(record) {
  return Boolean(record &&
    record.rightsCleared === true &&
    record.sourceVerified === true &&
    record.consentCleared === true &&
    record.privacyCleared === true);
}

export function culturalScore(record) {
  const dimensions = Object.keys(WEIGHTS);
  for (const key of dimensions) {
    const value = record?.[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(`Invalid ${key}: expected a finite number from 0 to 1`);
    }
  }
  return 100 * dimensions.reduce((sum, key) => sum + record[key] * WEIGHTS[key], 0);
}

export function suitabilityScore(record) {
  if (!isEligible(record)) return null;
  const confidence = record.confidence;
  if (typeof confidence !== "number" || !Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    throw new RangeError("Invalid confidence: expected a finite number from 0 to 1");
  }
  return culturalScore(record) * confidence;
}

export function rankExperiences(records, { state = "", category = "", query = "" } = {}) {
  const q = query.trim().toLocaleLowerCase();
  return records
    .filter(isEligible)
    .filter(r => !state || r.state === state)
    .filter(r => !category || r.category === category)
    .filter(r => !q || [r.title, r.summary, r.place, r.state, r.category].join(" ").toLocaleLowerCase().includes(q))
    .map(r => ({ ...r, acvdScore: culturalScore(r), suitability: suitabilityScore(r) }))
    .sort((a, b) => b.suitability - a.suitability || a.title.localeCompare(b.title));
}

// Greedy diversity reranker. Similarity is a simple category/state overlap proxy for v0.1.
export function diversify(ranked, limit = 10, lambda = 0.7) {
  const pool = [...ranked], chosen = [];
  while (pool.length && chosen.length < limit) {
    let bestIndex = 0, bestValue = -Infinity;
    pool.forEach((candidate, i) => {
      const relevance = candidate.suitability / 100;
      const redundancy = chosen.length ? Math.max(...chosen.map(s =>
        (s.category === candidate.category ? 0.65 : 0) +
        (s.state === candidate.state ? 0.35 : 0))) : 0;
      const value = lambda * relevance - (1 - lambda) * redundancy;
      if (value > bestValue) { bestValue = value; bestIndex = i; }
    });
    chosen.push(pool.splice(bestIndex, 1)[0]);
  }
  return chosen;
}
