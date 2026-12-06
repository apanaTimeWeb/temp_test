# billing-invoices dependencies

Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts

Relevant client functions: fetchSuperadminBillingInvoices, createSuperadminBillingInvoice, updateSuperadminBillingInvoice.

Existing invoice API owner; transactions and outstanding reports derive from the same invoice data.

Rule 49: host and event contracts NOT_VERIFIED; no cross-sibling imports or new dependencies authorized.

## Phase 6 continuation — internal draft persistence and archive reconciliation
- Actual owner-local read/write repositories, draft create service and typed authorization/transaction ports; no public API or NestJS registration. Shared platform idempotency adapter uses existing MASTER_DB idempotency_keys, INSERT ON CONFLICT, SELECT FOR UPDATE and one transaction with draft header/line writes; unchanged key/fingerprint replays id/revision, changed payload conflicts, rollback removes reservation. No new table/migration. Canonical lowercase library UUID; explicit library and subscription predicates, exact currency policy via host port; no direct sibling mutation/import. Host must supply verified signed-principal authorization and supported ISO currencies; do not use request headers, fake adapters, or client-submitted payment/issued state.
- Original library-frotnend.zip re-opened: billing adapter lines 13,17–34,108–134 declares GET/POST/PUT and writes invoiceNumber/paymentStatus/issuedAt, no explicit libraryId; URL config lines 20–25 gives /api/v1/superadmin/billing/invoices and /:id. Current repository adapter disabled. Original client tax fallback lines 58–60 is not authoritative. Record SOURCE_CONFLICT / CONTRACT_CONFLICT, not CONTRACT_MISSING for known client declarations. Original member-invoice/receipt aliases need distinction from SaaS platform invoices. Do not re-enable frontend.
- Rule 39A (lines 2358–2363), Rule 39B (2365–2368), Rule 119 (4183–4190) and Accounting ownership (2252): ledger_accounts/journals/entries deferred because R3 proposes a master core ledger without gym_id while the normative ledger_entries example is TENANT_DB. No superadmin Accounting domain in original ZIP. Proposed distinct platform SaaS accounting vs tenant accounting owner and chart recorded in backend/database-architecture/entity-phase1/phase6/draft-persistence-verification.json; no unapproved owner or posting schema. Provider/credit-note/issuance authority remains blocked.
- Local verification: 8 exact Git blob hashes matched; 6 TS files transpiled with syntax diagnostics only, 7/7 mock port tests passed on Node 22.16.0. No full semantic typecheck, TypeORM, Jest, live PostgreSQL or NestJS runtime. Build then run npm run test:phase6-draft-persistence and npm run test:core-idempotency-transaction. New test:phase6-draft-postgres uses LIBRARY_INVOICE_DRAFT_TEST_DB and explicit empty disposable DB/TLS opt-in. Test source written not run.


## Phase 13 — persisted invoice quote basis and post-lock authorization repair

Source commit `754b3230c0c3356fa92dd4ecf975b19787bcc4f3`. Billing owner now locks the exact draft invoice by library, invoice and revision and verifies complete line arithmetic, currency, subscription linkage and zero prior discount. Promotions owner uses only the structural read port, checks resource-specific authorization before and after invoice/promotion locks, and returns a non-binding pre-tax quote. No tax, eligibility, financial posting, redemption consumption or public route is activated. Invoice-first/promotion-second lock order must be coordinated with future financial writers. Shared idempotency repository reauthorizes after reservation/row-lock waits and before completion, denying stale replay and rolling back all same-transaction effects on denial. No direct sibling source imports. 72/72 isolated tests (63 regression and nine new), strict modified closure compilation with temporary TypeORM shape; eight source/test blob hashes match. No dependency, frontend, entity or migration changes. Actual host authorization composition, full dependency build, live PG/Redis/Nest/JWT and canonical frontend contracts remain unverified; DNS resolution failed. Draft-only invoice constraints and conditional redemption write block remain intact. Earlier Phase12 gates remain open. See `backend/database-architecture/entity-phase1/phase13/plans-invoice-basis-retry-security-verification.json`. Formal closure NOT_VERIFIED; no cumulative ZIP because full checkout unavailable.
