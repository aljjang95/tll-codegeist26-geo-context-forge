/**
 * Atlassian Forge `manifest.yml` Deterministic Structural & "Runs on Atlassian" Validator
 * Verifies module wiring, Rovo Agent + Atlassian MCP parity, least-privilege scopes,
 * and zero unauthorized external egress for Codegeist 2026 eligibility.
 */
const ALLOWED_LEAST_PRIVILEGE_SCOPES = new Set([
  "read:page:confluence",
  "read:confluence-content.summary",
  "read:jira-work",
  "storage:app"
]);

export function validateForgeManifestText(yamlText) {
  const errors = [];
  const requiredBlocks = [
    "confluence:contentAction:",
    "jira:issueContext:",
    "rovo:agent:",
    "rovo:mcp:",
    "action:",
    "function:",
    "permissions:",
    "scopes:",
    "runtime:"
  ];

  for (const block of requiredBlocks) {
    if (!yamlText.includes(block)) {
      errors.push(`MISSING_REQUIRED_BLOCK:${block.replace(":", "")}`);
    }
  }

  // Extract declared function keys under `function:` and referenced `function: <key>` entries
  const funcSection = yamlText.split(/\n\s*function:\s*\n/)[1]?.split(/\npermissions:/)[0] || "";
  const declaredFns = new Set(
    Array.from(funcSection.matchAll(/-\s*key:\s*([A-Za-z0-9_-]+)/g), (m) => m[1])
  );

  const referencedFns = Array.from(yamlText.matchAll(/^\s+function:\s*([A-Za-z0-9_-]+)\s*$/gm), (m) => m[1]);
  for (const refFn of referencedFns) {
    if (!declaredFns.has(refFn)) {
      errors.push(`UNRESOLVED_FUNCTION_REF:${refFn}`);
    }
  }

  // Verify zero wildcard external egress ("Runs on Atlassian" badge compliance)
  if (/external:\s*[\s\S]*?\*/m.test(yamlText)) {
    errors.push("WILDCARD_EGRESS_DISALLOWED_FOR_RUNS_ON_ATLASSIAN");
  }

  // Verify least-privilege OAuth scopes
  const scopeSection = yamlText.split(/scopes:\s*\n/)[1]?.split(/\napp:/)[0] || "";
  const scopes = Array.from(scopeSection.matchAll(/-\s*([a-z0-9:._-]+)/gi), (m) => m[1]);
  if (scopes.length === 0) {
    errors.push("NO_OAUTH_SCOPES_DECLARED");
  }
  for (const sc of scopes) {
    if (!ALLOWED_LEAST_PRIVILEGE_SCOPES.has(sc)) {
      errors.push(`EXCESSIVE_OR_UNAPPROVED_SCOPE:${sc}`);
    }
  }

  // Verify runtime is supported Forge Node runtime (nodejs20.x / nodejs22.x / nodejs24.x)
  const runtimeMatch = yamlText.match(/name:\s*(nodejs(?:20|22|24)\.x)/);
  if (!runtimeMatch) {
    errors.push("UNSUPPORTED_FORGE_NODE_RUNTIME");
  }

  return {
    valid: errors.length === 0,
    runsOnAtlassianEligible: !yamlText.includes("external:"),
    declaredFunctions: Array.from(declaredFns),
    scopes,
    runtime: runtimeMatch ? runtimeMatch[1] : null,
    errors
  };
}
