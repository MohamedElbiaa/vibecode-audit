/**
 * Deterministic Weighted Audit Scorer
 * Category weights: Security 35%, A11y 25%, RTL 20%, SEO 20%.
 */

export const CATEGORY_WEIGHTS = {
  security: 0.35,
  a11y: 0.25,
  rtl: 0.20,
  seo: 0.20
};

export const SEVERITY_PENALTIES = {
  critical: 32,
  high: 18,
  medium: 10,
  low: 4
};

const SEVERITY_RANK = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3
};

export function getGrade(score) {
  if (score >= 95) return 'A+';
  if (score >= 88) return 'A';
  if (score >= 78) return 'B';
  if (score >= 65) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

export function computeScore(findings) {
  const categories = {
    security: { score: 100, count: 0, weight: CATEGORY_WEIGHTS.security },
    a11y: { score: 100, count: 0, weight: CATEGORY_WEIGHTS.a11y },
    rtl: { score: 100, count: 0, weight: CATEGORY_WEIGHTS.rtl },
    seo: { score: 100, count: 0, weight: CATEGORY_WEIGHTS.seo }
  };

  const severityCounts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0
  };

  for (const finding of findings) {
    const cat = categories[finding.category];
    const penalty = SEVERITY_PENALTIES[finding.severity] ?? 5;
    if (cat) {
      cat.count += 1;
      cat.score = Math.max(0, cat.score - penalty);
    }
    if (finding.severity in severityCounts) {
      severityCounts[finding.severity] += 1;
    }
  }

  let overall = Math.round(
    categories.security.score * CATEGORY_WEIGHTS.security +
    categories.a11y.score * CATEGORY_WEIGHTS.a11y +
    categories.rtl.score * CATEGORY_WEIGHTS.rtl +
    categories.seo.score * CATEGORY_WEIGHTS.seo
  );

  // Hard cap: any Critical security finding prevents an A-tier score
  if (severityCounts.critical > 0) {
    overall = Math.min(overall, 64);
  }

  const sortedFindings = [...findings].sort((a, b) => {
    const sevDiff = (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9);
    return sevDiff !== 0 ? sevDiff : a.line - b.line;
  });

  return {
    overallScore: overall,
    grade: getGrade(overall),
    categories,
    severityCounts,
    totalFindings: sortedFindings.length,
    findings: sortedFindings
  };
}
