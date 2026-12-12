/**
 * Atlassian Rovo Agent Deterministic Release Readiness & Citation Fidelity Scorer
 */
export function evaluateReleaseReadiness({ jiraIssues = [], confluenceSpecs = [], testPassRatePct = 100, hasRollbackPlan = true }) {
  let score = 100;
  const blockers = [];
  const openP0 = jiraIssues.filter(i => /p0|blocker|critical/i.test(i.priority || "") && !/done|closed|resolved/i.test(i.status || ""));
  if (openP0.length > 0) {
    score -= openP0.length * 25;
    blockers.push("OPEN_P0_ISSUES: " + openP0.map(i => i.key).join(", "));
  }
  const unlinkedSpecs = confluenceSpecs.filter(s => !s.jiraKey || !s.acceptanceCriteriaCount);
  if (unlinkedSpecs.length > 0) {
    score -= unlinkedSpecs.length * 10;
    blockers.push("UNLINKED_CONFLUENCE_SPECS: " + unlinkedSpecs.length);
  }
  if (Number(testPassRatePct) < 100) {
    score -= Math.round((100 - Number(testPassRatePct)) * 1.5);
    blockers.push("TEST_SUITE_INCOMPLETE: " + testPassRatePct + "%");
  }
  if (!hasRollbackPlan) {
    score -= 18;
    blockers.push("MISSING_ROLLBACK_RUNBOOK");
  }
  score = Math.max(0, Math.min(100, score));
  return {
    approved: score >= 92 && openP0.length === 0,
    score,
    openP0Count: openP0.length,
    blockers,
    rovoActionRecommendation: score >= 92 ? "TRANSITION_TO_READY_FOR_PROD" : "HOLD_RELEASE_AND_ASSIGN_REMEDIATION"
  };
}
