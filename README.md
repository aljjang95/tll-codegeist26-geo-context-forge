# GEO & Teamwork Context Schema Architect (Atlassian Forge)

**Live Interactive Browser Playground:** https://aljjang95.github.io/tll-codegeist26-geo-context-forge/

Built natively on **Atlassian Forge (`nodejs22.x`)** for **Codegeist 2026**:
- **Primary Category:** Apps for Business Teams
- **Bonus Prizes Targeted:** Best Rovo Agents · Best Atlassian MCP App · Best Teamwork Graph Integration
- **Security Posture:** **100% Runs on Atlassian** — zero `external:` egress domains, least-privilege read-only scopes (`read:page:confluence`, `read:jira-work`, `storage:app`).

## Problem & Solution
Product Marketing, GTM, Operations, and Documentation teams maintain authoritative launch specifications in **Confluence** and track release blockers in **Jira**. However, AI answer engines (ChatGPT, Gemini, Perplexity) and internal **Rovo / MCP** workflows struggle with unstructured wiki prose and stale launch status.

**GEO & Teamwork Context Schema Architect** adds:
1. `confluence:contentAction` — 1-click compilation of any Confluence ADF page into answer-first `llms.txt` v2 and XSS-hardened `Schema.org @graph` (`TechArticle` + auto-extracted `FAQPage`) JSON-LD.
2. `jira:issueContext` — Deterministic Teamwork Graph Context Schema scoring epic/issue delivery readiness, unresolved blockers, and linked Confluence specification coverage (`READY_TO_SHIP` vs `NEEDS_CONTEXT_OR_UNBLOCK`).
3. `rovo:agent` & `rovo:mcp` — Exposes `transform-confluence-to-geo`, `extract-jira-context-schema`, and `audit-context-completeness` identically to Rovo Chat and Atlassian MCP clients.

## Quick Verification
```bash
node --test test/codegeist_geo_context.test.mjs
```
All **10/10** deterministic unit tests pass with zero external dependencies.

## License
MIT
