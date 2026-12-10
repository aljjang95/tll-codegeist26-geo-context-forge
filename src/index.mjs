/**
 * Atlassian Forge Runtime Entrypoint (nodejs22.x — Zero External Egress / "Runs on Atlassian")
 * Handlers wired to manifest.yml:
 *  - index.exportConfluenceGeo
 *  - index.extractJiraContext
 *  - index.auditContextCompleteness
 */
import {
  transformConfluencePageToGeo,
  buildJiraTeamworkContextSchema
} from './confluence_jira_geo_transformer.mjs';

export async function exportConfluenceGeo(event) {
  const payload = event?.payload || event || {};
  return transformConfluencePageToGeo({
    pageId: String(payload.pageId || '983041'),
    title: payload.title || 'Enterprise Product Launch & GEO Specification',
    canonicalUrl: payload.canonicalUrl || 'https://example.atlassian.net/wiki/spaces/GTM/pages/983041',
    updatedIso: payload.updatedIso || '2026-12-10',
    authorName: payload.authorName || 'Business & Product GTM Team',
    adfDoc: payload.adfDoc || {
      type: 'doc',
      version: 1,
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'GEO Context Schema Architect compiles internal Confluence GTM docs into deterministic llms.txt v2 and Schema.org JSON-LD inside Atlassian Cloud.' }] },
        { type: 'heading', content: [{ type: 'text', text: 'Does any customer data leave Atlassian Cloud?' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'No. Zero external fetch egress is declared in manifest.yml, qualifying for Runs on Atlassian.' }] }
      ]
    },
    linkedJiraKeys: Array.isArray(payload.linkedJiraKeys) ? payload.linkedJiraKeys : ['GTM-101', 'LEGAL-12']
  });
}

export async function extractJiraContext(event) {
  const payload = event?.payload || event || {};
  return buildJiraTeamworkContextSchema({
    issueKey: String(payload.issueKey || 'GTM-101'),
    epicKey: payload.epicKey || 'GTM-1',
    summary: payload.summary || 'Q1 Enterprise AI Search Launch Readiness',
    status: payload.status || 'In Review',
    priority: payload.priority || 'High',
    assignee: payload.assignee || 'PM Lead',
    blockers: Array.isArray(payload.blockers) ? payload.blockers : [{ key: 'LEGAL-12', status: 'Done' }],
    linkedConfluencePages: Array.isArray(payload.linkedConfluencePages)
      ? payload.linkedConfluencePages
      : [{ pageId: '983041', title: 'Enterprise Product Launch & GEO Specification' }],
    acceptanceCriteria: Array.isArray(payload.acceptanceCriteria)
      ? payload.acceptanceCriteria
      : ['Answer-first lead <= 240 chars', 'XSS-safe Schema.org @graph JSON-LD', 'Zero unresolved Jira blockers']
  });
}

export async function auditContextCompleteness(event) {
  const geo = await exportConfluenceGeo(event);
  const jira = await extractJiraContext(event);
  const answerFirstBonus = geo.answerFirstLead.length >= 40 && geo.answerFirstLead.length <= 260 ? 10 : 0;
  const faqBonus = geo.extractedFaqCount > 0 ? 10 : 0;
  const compositeScore = Math.min(100, Math.round(jira.contextReadinessScore * 0.8 + answerFirstBonus + faqBonus));
  return {
    issueKey: jira.issueKey,
    pageId: geo.pageId,
    compositeReadinessScore: compositeScore,
    shipConfidence: compositeScore >= 90 && jira.blockerSummary.unresolvedCount === 0 ? 'CERTIFIED_FOR_RELEASE' : 'ACTION_REQUIRED',
    extractedFaqCount: geo.extractedFaqCount,
    unresolvedBlockers: jira.blockerSummary.unresolvedKeys
  };
}
