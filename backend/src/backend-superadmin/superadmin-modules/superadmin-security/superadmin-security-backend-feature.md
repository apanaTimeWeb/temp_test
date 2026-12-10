---
feature: "superadmin-security"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-security Domain Backend Feature Map

## Domain Purpose
superadmin-security is a Tier-3 aggregator (`superadmin-security.module.ts`) that imports 8 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `security-active-sessions` | 2 | `superadmin_security_active_sessions_records` | none | 1 / 6 |
| `security-audit-logs` | 1 | none | none | 1 / 1 |
| `security-ip-firewall` | 2 | `superadmin_security_ip_firewall_records` | none | 2 / 8 |
| `security-login-security` | 2 | none | none | 2 / 8 |
| `security-mfa` | 2 | none | none | 2 / 8 |
| `security-overview` | 1 | none | none | 1 / 6 |
| `security-password-policy` | 2 | none | none | 2 / 8 |
| `security-threats` | 2 | `superadmin_security_threats_records` | none | 2 / 8 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| security-active-sessions | DELETE | `/api/v1/superadmin/security/active-sessions/:sessionId` |
| security-active-sessions | GET | `/api/v1/superadmin/security/active-sessions` |
| security-audit-logs | GET | `/api/v1/superadmin/security/audit-logs` |
| security-ip-firewall | POST | `/api/v1/superadmin/security/ip-firewall` |
| security-ip-firewall | GET | `/api/v1/superadmin/security/ip-firewall` |
| security-login-security | PUT | `/api/v1/superadmin/security/login-security` |
| security-login-security | GET | `/api/v1/superadmin/security/login-security` |
| security-mfa | PUT | `/api/v1/superadmin/security/mfa` |
| security-mfa | GET | `/api/v1/superadmin/security/mfa` |
| security-overview | GET | `/api/v1/superadmin/security/overview` |
| security-password-policy | PUT | `/api/v1/superadmin/security/password-policy` |
| security-password-policy | GET | `/api/v1/superadmin/security/password-policy` |
| security-threats | POST | `/api/v1/superadmin/security/threats` |
| security-threats | GET | `/api/v1/superadmin/security/threats` |

## Edge Cases / AI Warnings
- Sub-modules `security-active-sessions`, `security-audit-logs`, `security-ip-firewall`, `security-login-security`, `security-mfa`, `security-overview`, `security-password-policy`, `security-threats` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-security/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
