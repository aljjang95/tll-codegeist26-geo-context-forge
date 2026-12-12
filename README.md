# GEO Context Forge & Rovo 92-Point Release Gate — Atlassian Forge App (Codegeist 2026)

[![Atlassian Forge](https://img.shields.io/badge/Atlassian_Forge-Rovo_Agent_%2B_Jira_%2B_Confluence-0052CC)](https://codegeist2026.devpost.com/)
[![Live Interactive Studio](https://img.shields.io/badge/Live_Demo-GitHub_Pages-2ea44f)](https://aljjang95.github.io/tll-codegeist26-geo-context-forge/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

**GEO Context Forge** is a native **Atlassian Forge + Rovo AI Agent** application built for **Codegeist 2026 ($120,000)**. Engineering organizations store critical architectural decisions inside **Confluence** and acceptance criteria inside **Jira**, yet AI coding assistants, external documentation portals, and release managers routinely suffer from ungrounded wiki summaries, leaked internal identifiers, and premature production deploys.

GEO Context Forge solves both engineering bottlenecks inside native Atlassian-hosted Forge (`manifest.yml`):

1. **Confluence & Jira to Structured `llms.txt` Context Compiler (`src/confluence_jira_geo_transformer.mjs`)**: Transforms Confluence Storage Format XHTML and linked Jira Epic/Issue acceptance criteria into PII-redacted, citation-anchored Markdown and `/llms.txt` discovery manifests.
2. **Least-Privilege Forge Manifest Auditor (`src/forge_manifest_validator.mjs`)**: Verifies OAuth 2.0 scopes, Rovo action definitions, and zero unauthorized external egress domains.
3. **Rovo Deterministic 92-Point Release Gate (`src/rovo_release_gate.mjs`)**: Cross-audits open P0/Critical Jira issues, Confluence spec linkage, automated test pass rates, and rollback runbooks before approving production transitions.

- **Interactive Rovo & Forge Studio Demo**: https://aljjang95.github.io/tll-codegeist26-geo-context-forge/

## Architecture

```
+-----------------------------------------------------------------------------------+
| Atlassian Cloud Workspace (Confluence Pages + Jira Epics / Release Versions)      |
+-----------------------------------------+-----------------------------------------+
                                          | Forge App Triggers & Rovo Agent Actions
                                          v
+-----------------------------------------------------------------------------------+
| Atlassian Forge Node.js Runtime (manifest.yml / src/index.mjs)                    |
|  - confluence_jira_geo_transformer.mjs : PII Scrubbing + Citation-Anchored MD     |
|  - forge_manifest_validator.mjs        : Least-Privilege Scope & Egress Verifier  |
|  - rovo_release_gate.mjs               : Deterministic 92-Point Release Gate      |
+-----------------------------------------------------------------------------------+
```

## Forge Modules & Rovo Agent Actions

| Module Key | Atlassian Surface | Function |
| :--- | :--- | :--- |
| `rovo:agent` | Atlassian Rovo Chat & Studio | Answers spec-traceability & release-readiness queries with Confluence/Jira citations |
| `action` (`compile-geo-context`) | Rovo Action | Compiles selected Confluence pages + Jira Epics into PII-redacted `llms.txt` bundles |
| `action` (`audit-release-gate`) | Rovo Action | Evaluates release score (`0-100`, `>= 92` required) and blocks open P0s |
| `confluence:contentBylineItem` | Confluence Page Header | Shows real-time AI Context Readiness & PII-Hygiene status badge |

## Quickstart & Automated Test Verification

```bash
git clone https://github.com/aljjang95/tll-codegeist26-geo-context-forge.git
cd tll-codegeist26-geo-context-forge
npm test
```

## Deploying to Atlassian Cloud via Forge CLI

```bash
npm install -g @forge/cli
forge login
forge register
forge deploy --environment production
forge install --product confluence
forge install --product jira
```

## Security & Runs-on-Atlassian Compliance

- **Zero External Data Egress**: Executes 100% inside Atlassian Forge compute with zero external analytics or third-party LLM egress.
- **Deterministic Secret & PII Scrubbing**: Automatically redacts bearer tokens, API keys, internal email addresses, and private IPv4 blocks prior to context export.

## License

MIT © TLL HOUSE (Gyeongryeol Yang)
