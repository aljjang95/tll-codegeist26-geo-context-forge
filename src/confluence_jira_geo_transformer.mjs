/**
 * Confluence ADF / Storage Document + Jira Issue -> GEO `llms.txt` v2,
 * Schema.org JSON-LD (`TechArticle` + `FAQPage`), and Teamwork Graph Context Schema Transformer.
 */
export function extractPlainTextFromAdf(adfNode) {
  if (!adfNode || typeof adfNode !== "object") return "";
  if (adfNode.type === "text") return adfNode.text || "";
  const children = Array.isArray(adfNode.content) ? adfNode.content.map(extractPlainTextFromAdf) : [];
  const sep = ["doc", "paragraph", "heading", "listItem", "tableRow"].includes(adfNode.type) ? "\n" : " ";
  return children.join(sep).replace(/[ \t]+/g, " ").trim();
}

export function transformConfluencePageToGeo({
  pageId,
  title,
  canonicalUrl,
  updatedIso = "2026-12-10",
  authorName = "Product Architecture Team",
  adfDoc,
  linkedJiraKeys = []
}) {
  const plain = extractPlainTextFromAdf(adfDoc);
  const paragraphs = plain.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const answerFirstLead = paragraphs[0] || `${title} technical specification.`;

  const faqs = [];
  for (let i = 0; i < paragraphs.length - 1; i++) {
    if (paragraphs[i].endsWith("?")) {
      faqs.push({ question: paragraphs[i], answer: paragraphs[i + 1] });
    }
  }

  const llmsTxt = [
    `# ${title}`,
    "",
    `> ${answerFirstLead}`,
    "",
    `- Confluence Page ID: ${pageId}`,
    `- Canonical URL: ${canonicalUrl}`,
    `- Last Updated: ${updatedIso}`,
    `- Linked Jira Delivery Context: ${linkedJiraKeys.length ? linkedJiraKeys.join(", ") : "NONE"}`,
    "",
    "## Verified Specification Excerpts",
    ...paragraphs.slice(0, 6).map((p) => `- ${p}`),
    ""
  ].join("\n");

  const graph = [
    {
      "@type": "TechArticle",
      "@id": `${canonicalUrl}#article`,
      headline: title,
      dateModified: updatedIso,
      author: { "@type": "Organization", name: authorName },
      description: answerFirstLead,
      url: canonicalUrl,
      about: linkedJiraKeys.map((k) => ({ "@type": "Thing", identifier: k }))
    }
  ];

  if (faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${canonicalUrl}#faq`,
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer }
      }))
    });
  }

  const jsonLd = JSON.stringify({ "@context": "https://schema.org", "@graph": graph })
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");

  return { pageId, llmsTxt, jsonLd, extractedFaqCount: faqs.length, answerFirstLead };
}

export function buildJiraTeamworkContextSchema({
  issueKey,
  summary,
  status,
  priority,
  assignee,
  epicKey = null,
  blockers = [],
  linkedConfluencePages = [],
  acceptanceCriteria = []
}) {
  const unresolvedBlockers = blockers.filter((b) => b.status !== "Done");
  let readinessScore = 100;
  if (unresolvedBlockers.length > 0) readinessScore -= Math.min(45, unresolvedBlockers.length * 20);
  if (linkedConfluencePages.length === 0) readinessScore -= 20;
  if (acceptanceCriteria.length === 0) readinessScore -= 20;

  return {
    schemaVersion: "atlassian.teamwork.context.v1",
    issueKey,
    epicKey,
    summary,
    workflowState: { status, priority, assignee },
    blockerSummary: {
      total: blockers.length,
      unresolvedCount: unresolvedBlockers.length,
      unresolvedKeys: unresolvedBlockers.map((b) => b.key)
    },
    knowledgeGraphLinks: linkedConfluencePages.map((p) => ({
      relation: "SPECIFIED_BY_CONFLUENCE",
      pageId: p.pageId,
      title: p.title
    })),
    acceptanceCriteriaCount: acceptanceCriteria.length,
    contextReadinessScore: Math.max(0, readinessScore),
    shipConfidence: readinessScore >= 85 && unresolvedBlockers.length === 0 ? "READY_TO_SHIP" : "NEEDS_CONTEXT_OR_UNBLOCK"
  };
}
