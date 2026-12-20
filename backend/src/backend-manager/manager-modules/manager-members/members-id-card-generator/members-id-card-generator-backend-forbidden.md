# Manager members-id-card-generator Forbidden Practices

1. Never import sibling sub-modules (`members-alumni`, `members-directory`, `members-enquiries`, `members-group-admission`, `members-new-admission`, `members-referral-bonus`).
2. Never use relative imports, barrel `index.ts`, `any`, `@ts-ignore`, `require()`, `console.*`, `process.env`, or raw numeric HTTP status literals.
3. Never trust client `libraryId` / `x-library-id` or allow cross-branch card reads, generation, or print increments (`403` required).
4. Never exceed live PG column widths (`card_number <= 40`, `template_code <= 40`, `qr_payload <= 255`) or cast `due_amount_minor` to `int`.
5. Never use server UTC clock directly for `issued_date`; always resolve tenant `businessDate` from `public.libraries.timezone`.
6. Never write fake `revision` updates on `manager_member_id_cards` (column absent in live PG) or omit `::public.manager_member_id_cards_status_enum` cast.
7. Never rewrite applied migration `1796600000027` (document drift in `ADR-001`).
8. Never emit unregistered event names (`manager.members.id_card.*`).
9. Never expose `wifiPassword`, `wifiSsid`, `phone`, `memberName`, `qrPayload`, `emergencyPhone`, `helpdeskPhone`, or `libraryId` in `?format=rag` responses or `audit_logs`.
10. Never use Devanagari in locale JSONs, exceed 200 lines in non-test `.ts` files, or omit 2-line headers.
