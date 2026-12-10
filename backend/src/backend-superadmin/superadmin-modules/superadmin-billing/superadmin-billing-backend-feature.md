---
feature: "superadmin-billing"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-billing Domain Backend Feature Map

## Domain Purpose
superadmin-billing is a Tier-3 aggregator (`superadmin-billing.module.ts`) that imports 3 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `billing-invoices` | 7 | `superadmin_billing_invoices`, `superadmin_billing_invoice_items`, `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies` (+2 more) | `BILLING.INVOICE.CREATED`, `BILLING.INVOICE.UPDATED`, `BILLING.CREDIT_NOTE.ISSUED`, `BILLING.FAILURE_POLICY.UPDATED` | 3 / 8 |
| `billing-outstanding-revenue-reports` | 1 | none | none | 1 / 2 |
| `billing-transactions-ledger` | 1 | none | none | 1 / 2 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| billing-invoices | POST | `/api/v1/superadmin/billing/invoices` |
| billing-invoices | PATCH | `/api/v1/superadmin/billing/invoices/:invoiceId` |
| billing-invoices | POST | `/api/v1/superadmin/billing/invoices/credit-notes` |
| billing-invoices | PUT | `/api/v1/superadmin/billing/invoices/failure-policy` |
| billing-invoices | GET | `/api/v1/superadmin/billing/invoices` |
| billing-invoices | GET | `/api/v1/superadmin/billing/invoices/failure-policy` |
| billing-invoices | GET | `/api/v1/superadmin/billing/invoices/:invoiceId` |
| billing-outstanding-revenue-reports | GET | `/api/v1/superadmin/billing/outstanding-revenue-reports` |
| billing-transactions-ledger | GET | `/api/v1/superadmin/billing/transactions-ledger` |

## Edge Cases / AI Warnings
- Sub-modules `billing-invoices`, `billing-outstanding-revenue-reports`, `billing-transactions-ledger` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-billing/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
