# RBG PLAN — TypeORM entity implementation approval checkpoint

Status: APPROVAL_REQUIRED. This phase commits design documents only, not TypeORM code. No RBG closure or 14-gate release claim.

## RBG F-DB1: shared database foundation (8 bounded work packages)
| WP | Scope | Deliverable / acceptance |
| --- | --- | --- |
| 1 | Host dependency verification (Rule 77) | Inspect current backend package manifest/lock; approve NestJS, TypeORM, pg and test dependency versions; no npm install before approval. |
| 2 | Base entity metadata | Approved UUID/UTC/soft-delete base and immutable base; unit metadata tests; no business entity duplication. |
| 3 | Master DataSource | Central config, validated secrets from env/provider, explicit pool/timeouts; synchronize=false. |
| 4 | Tenant registry boundary | Approved core tenant owner and lifecycle; no credential exposure; master-only registry. |
| 5 | Trusted tenant DataSource router | JWT-authorized TenantContext and bounded pool cache; reject untrusted tenant headers; tests. |
| 6 | Tenant-aware repository contract | Scope enforcement and AST predicates for tenant/branch; master query separation; negative isolation tests. |
| 7 | Migration orchestration | Separate master/tenant registration and resumable provisioning; safe recovery plan; no live DDL. |
| 8 | Evidence and standalone harness | Compile/test using approved pg-mem, PostgreSQL Testcontainers or mocked DataSource; explicit unavailable runtime; tracker and ledger. |

## Subsequent entity RBG cohorts (proposal, size bounded at execution)
| Cohort | Dependency | Scope | Prerequisite |
| --- | --- | --- | --- |
| E1 | F-DB1 | Global users, libraries, tenant registry, audit/events/outbox | D01/D02 and foundation approval |
| E2 | E1 | Platform roles, permissions, assignments, sessions; MFA/policies | D02/D05; Rule 67 |
| E3 | E1 | SaaS plans/promotions, subscriptions, library profiles/onboarding | D01/D04; active module freeze |
| E4 | E1/E3 | Invoices and approved journal/ledger design | D04 financial approval; no payment provider assumed |
| E5 | E1/E3 | Features, tenant overrides, quotas, settings and branding | D05/D09/D11 |
| E6 | E1 | Backup/snapshot, restore, import/export, archival/legal holds | D07; no live destructive operations |
| E7 | E1/E3 | Providers, plan access, API keys, limits, webhooks/retries | D08 |
| E8 | E1/E4/E7 | Notices, notifications, templates, delivery logs and support | D06/D07; exclude unapproved wallet writes |
| E9 | Tenant owner approval | Branch and manager assignment dependencies only; tenant operational tables not SA-owned | D03/D10 |
| E10 | All relevant owners | Read projections, cross-DB references, global ERD and migration verification | D09/D11; no duplicate DDL |

Each cohort must be subdivided into approved dependency-ready RBGs within current execution workload limits; this list is not blanket authorization. In each actual RBG: owner + API freeze → owner entity + pure domain + mapper → safe migration + indexes/FKs → genuine tests → physical change ledger + runtime evidence. Cross-module imports forbidden; register physical FK using approved schema/metadata without importing sibling business internals. Read projections do not get entities by default.

## Approval options
Approve F-DB1 scope and D01/D02 core ownership decisions (recommended), or revise proposal. Before E1+ confirm D03–D12 as applicable. No actual packages installed, source changed or migrations generated here.
