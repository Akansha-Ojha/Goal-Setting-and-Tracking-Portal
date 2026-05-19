/**
 * Compute progress score based on UoM type
 * Returns a percentage (0-100)
 */
function computeScore(uomType, targetValue, actualValue) {
  if (actualValue === null || actualValue === undefined || actualValue === '') {
    return 0;
  }

  const target = parseFloat(targetValue);
  const actual = parseFloat(actualValue);

  switch (uomType) {
    case 'numeric_min':
    case 'percentage_min':
      // Higher is better: Achievement ÷ Target
      if (target === 0) return actual > 0 ? 100 : 0;
      return Math.min(Math.round((actual / target) * 100), 100);

    case 'numeric_max':
    case 'percentage_max':
      // Lower is better: Target ÷ Achievement
      if (actual === 0) return 100;
      return Math.min(Math.round((target / actual) * 100), 100);

    case 'timeline': {
      // Compare completion date vs deadline
      const deadline = new Date(targetValue);
      const completed = new Date(actualValue);
      if (completed <= deadline) return 100;
      // Deduct based on days late (each day late = -5%)
      const daysLate = Math.ceil((completed - deadline) / (1000 * 60 * 60 * 24));
      return Math.max(0, 100 - daysLate * 5);
    }

    case 'zero':
      // Zero = Success (0 → 100%, else 0%)
      return actual === 0 ? 100 : 0;

    default:
      return 0;
  }
}

/**
 * Compute weighted score for a goal
 */
function computeWeightedScore(uomType, targetValue, actualValue, weightage) {
  const score = computeScore(uomType, targetValue, actualValue);
  return Math.round((score * weightage) / 100);
}

module.exports = { computeScore, computeWeightedScore };
