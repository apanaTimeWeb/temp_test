# Entity-first Phase 1 — review revision R3

Status: PARTIALLY_COMPLIANT / APPROVAL_REQUIRED. Original ZIP static evidence re-extracted, latest repo prompts inspected, route-level persistence reconciliation and candidate registry amendment. Existing approved registry preserved as historical baseline; this overlay is a PROPOSAL, not a physical DDL or finalized schema. Full line-level source evidence supplied separately in conversation ZIP (hash in source-discovery-summary.json). Follow V6.4 active-module freeze before inspecting/editing implementation. No source/dependency/migration writes.

## Latest rule changes and findings
- Rule 39A: platform src/core/ or single authoritative submodule; never role-core ORM. Rule 39B: physical FKs same database, logical indexed UUID cross DB.
- Rule 102: explicit domain prefix for non-shared MASTER_DB tables. Candidate physical-name mapping included; old logical IDs preserved.
- Rule 103: durable PostgreSQL idempotency_keys missing in prior 69-table registry; added required design candidate, tenant copies/ownership and replay contract remain pending.
- Rule 118/119: immutable analytics and financial ledger; reporting, historical transitions, wallet display do not automatically own new tables.
- Rule 67/V6.4: global discovery plus progressive active-module semantic freeze; no false baseline_frozen or requirements_total lock.
- Rule 77: dependency approval checkpoint unchanged; no new packages.

| Metric | Value |
| --- | --- |
| candidateTables | 76 |
| masterCandidates | 74 |
| tenantDependencyCandidates | 2 |
| conditionalCandidates | 21 |
| columns | 908 |
| relationshipCandidates | 108 |
| sameDbFkCandidates | 101 |
| crossDbLogicalCandidates | 7 |
| indexCandidates | 222 |
| constraintAndIndexNames | 522 |
| physicalNameAmendments | 52 |
| dependencyLayers | 5 |
| routeRows | 42 |
| submodules | 57 |

## Source scope
All 2,087 SA archive files inventoried and TS/TSX syntax parsed. 42 leaf route rows and 57 existing proposed leaves mapped. Actual evidence includes incomplete UI-only behavior. Full semantic freeze remains open. Frontend code preserved.
