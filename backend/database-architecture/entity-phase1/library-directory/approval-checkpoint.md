# Library identity & provisioning approval checkpoint

Phase 1 bounded source-discovery continuation, not active-module freeze or code approval.

## Recommended decisions
| Decision | Proposed resolution | Approval |
| --- | --- | --- |
| Core canonical tenant | libraries.id UUID and trusted gymId map to one identity; library code is separate; shared core only | Pending |
| Directory scope | Preserve observed GET/POST/PUT names and six-field compatibility; define complete UI read contract from approved projections; decide whether minimal POST registers draft or creates an actual tenant. | Pending |
| Provisioning scope | Separate server-authorized, idempotent resumable provisioning from browser preview; do not activate before migration/verification; secure invitation only after identity authorization. | Pending |
| Lifecycle | Separate business status, registry readiness, user activation, and branch lifecycle; no silent status collapse. | Pending |
| Sensitive actions | No impersonation, role changes, tenant switching or policy mutation until resource authorization and audit contracts approved. | Pending |
| Dependencies | Finalize Rule 77 exact pins and security/peer verification before ORM implementation. | Pending |

## Execution decision
Owner can approve the architectural direction without approving invented public API names. Full UI semantics and exact request/response contract must be agreed before coding. No new endpoint, package, DDL, runtime claims, or frontend changes in this batch.
