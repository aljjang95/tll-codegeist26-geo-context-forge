import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { validateForgeManifestText } from "../src/forge_manifest_validator.mjs";
import {
  extractPlainTextFromAdf,
  transformConfluencePageToGeo,
  buildJiraTeamworkContextSchema
} from "../src/confluence_jira_geo_transformer.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_PATH = path.resolve(__dirname, "..", "manifest.yml");

test("1. Forge manifest.yml passes structural validation and 'Runs on Atlassian' zero-egress check", () => {
  const yaml = fs.readFileSync(MANIFEST_PATH, "utf8");
  const res = validateForgeManifestText(yaml);
  assert.equal(res.valid, true, `Manifest errors: ${res.errors.join(", ")}`);
  assert.equal(res.runsOnAtlassianEligible, true);
  assert.equal(res.runtime, "nodejs22.x");
  assert.deepEqual(res.scopes, ["read:page:confluence", "read:jira-work", "storage:app"]);
});

test("2. Forge manifest validator blocks unresolved handler refs and wildcard external egress", () => {
  const broken = fs.readFileSync(MANIFEST_PATH, "utf8")
    .replace("function: exportConfluenceGeoFn", "function: missingGhostFn") +
    "\n  external:\n    fetch:\n      backend:\n        - '*'\n";
  const res = validateForgeManifestText(broken);
  assert.equal(res.valid, false);
  assert.equal(res.errors.includes("UNRESOLVED_FUNCTION_REF:missingGhostFn"), true);
  assert.equal(res.errors.includes("WILDCARD_EGRESS_DISALLOWED_FOR_RUNS_ON_ATLASSIAN"), true);
});

test("3.Forge manifest validator rejects excessive write/admin OAuth scopes", () => {
  const overScoped = fs.readFileSync(MANIFEST_PATH, "utf8").replace(
    "- storage:app",
    "- storage:app\n    - manage:jira-configuration"
  );
  const res = validateForgeManifestText(overScoped);
  assert.equal(res.valid, false);
  assert.equal(res.errors.includes("EXCESSIVE_OR_UNAPPROVED_SCOPE:manage:jira-configuration"), true);
});

test("4. extractPlainTextFromAdf flattens nested Atlassian Document Format paragraphs and headings", () => {
  const adf = {
    type: "doc",
    version: 1,
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Context Schema Bridge unifies Confluence specs and Jira issues in 15ms." }] },
      { type: "heading", content: [{ type: "text", text: "How does Rovo consume Teamwork context?" }] },
      { type: "paragraph", content: [{ type: "text", text: "Via typed MCP actions backed by Forge read-only scopes." }] }
    ]
  };
  const txt = extractPlainTextFromAdf(adf);
  assert.equal(txt.includes("15ms."), true);
  assert.equal(txt.includes("How does Rovo consume Teamwork context?"), true);
});

test("5. transformConfluencePageToGeo emits llms.txt v2 + TechArticle & FAQPage JSON-LD with Jira links", () => {
  const adf = {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Forge GEO Exporter compiles enterprise Confluence pages into AI-citable Markdown." }] },
      { type: "heading", content: [{ type: "text", text: "Does data ever leave Atlassian Cloud?" }] },
      { type: "paragraph", content: [{ type: "text", text: "No, 100% of processing runs inside Forge nodejs22.x with zero external egress." }] }
    ]
  };
  const out = transformConfluencePageToGeo({
    pageId: "983041",
    title: "Enterprise GEO Architecture",
    canonicalUrl: "https://example.atlassian.net/wiki/spaces/ARCH/pages/983041",
    adfDoc: adf,
    linkedJiraKeys: ["PLAT-104", "PLAT-109"]
  });
  assert.equal(out.extractedFaqCount, 1);
  assert.equal(out.llmsTxt.includes("PLAT-104, PLAT-109"), true);
  const parsed = JSON.parse(out.jsonLd);
  assert.equal(parsed["@graph"].length, 2);
  assert.equal(parsed["@graph"][0]["@type"], "TechArticle");
  assert.equal(parsed["@graph"][1]["@type"], "FAQPage");
});

test("6. transformConfluencePageToGeo escapes XSS script tags inside JSON-LD", () => {
  const adf = {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Payload </script><script>evil()</script>" }] }]
  };
  const out = transformConfluencePageToGeo({
    pageId: "12",
    title: "XSS Check",
    canonicalUrl: "https://example.atlassian.net/wiki/pages/12",
    adfDoc: adf
  });
  assert.equal(out.jsonLd.includes("</script>"), false);
  assert.equal(out.jsonLd.includes("\\u003c/script\\u003e"), true);
});

test("7. buildJiraTeamworkContextSchema marks unblocked, Confluence-linked issue READY_TO_SHIP", () => {
  const ctx = buildJiraTeamworkContextSchema({
    issueKey: "GTM-42",
    epicKey: "GTM-1",
    summary: "Publish Q1 Enterprise Launch Docs",
    status: "In Review",
    priority: "High",
    assignee: "Alex",
    blockers: [{ key: "SEC-9", status: "Done" }],
    linkedConfluencePages: [{ pageId: "983041", title: "Enterprise GEO Architecture" }],
    acceptanceCriteria: ["Schema.org JSON-LD validated", "Zero unresolved blockers"]
  });
  assert.equal(ctx.contextReadinessScore, 100);
  assert.equal(ctx.shipConfidence, "READY_TO_SHIP");
});

test("8. buildJiraTeamworkContextSchema flags unresolved blockers and missing Confluence specs", () => {
  const ctx = buildJiraTeamworkContextSchema({
    issueKey: "GTM-99",
    summary: "Unscoped launch",
    status: "To Do",
    priority: "Medium",
    assignee: "Unassigned",
    blockers: [{ key: "LEGAL-4", status: "In Progress" }],
    linkedConfluencePages: [],
    acceptanceCriteria: []
  });
  assert.equal(ctx.shipConfidence, "NEEDS_CONTEXT_OR_UNBLOCK");
  assert.equal(ctx.contextReadinessScore <= 40, true);
});

import { exportConfluenceGeo, extractJiraContext, auditContextCompleteness } from "../src/index.mjs";

test("9. Forge runtime handlers exportConfluenceGeo & auditContextCompleteness certify unblocked GTM release", async () => {
  const audit = await auditContextCompleteness({ pageId: "983041", issueKey: "GTM-101" });
  assert.equal(audit.compositeReadinessScore >= 90, true);
  assert.equal(audit.shipConfidence, "CERTIFIED_FOR_RELEASE");
});

test("10. Interactive GitHub Pages playground index.html is bundled and references ES module transformers", () => {
  const htmlPath = path.resolve(__dirname, "..", "index.html");
  assert.equal(fs.existsSync(htmlPath), true);
  const html = fs.readFileSync(htmlPath, "utf8");
  assert.equal(html.includes("./src/confluence_jira_geo_transformer.mjs"), true);
  assert.equal(html.includes("./src/forge_manifest_validator.mjs"), true);
});
