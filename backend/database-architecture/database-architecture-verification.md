# Verification ledger — Phase 1

| Check | Result |
| --- | --- |
| Original ZIP CRC / SHA | PASS (local archive inspection) |
| Latest rules SHA | Recorded |
| Backend branch base | VERIFIED 24d47b7010fdc2bb08b25911a251ab80d7f789ab |
| Frontend routes represented | 42/42 |
| Backend submodule data plan | 57/57 |
| Current entity reservations mapped | 37/37 |
| Proposed tables unique | PASS |
| References resolve to candidate registry | PASS |
| Same-DB FK graph topological layers | PASS; self refs deferred |
| Cross-database FK violations | 0 in proposed graph |
| Physical owner / schema / API freeze | NOT_VERIFIED |
| Actual runtime / migrations / tests | NOT_RUN |
| Full all-role schema | NOT_VERIFIED — SA scope only |

Design verification is not production readiness. Recheck committed tree after update. Each proposed name, type, key, check, index and cardinality needs approval.
