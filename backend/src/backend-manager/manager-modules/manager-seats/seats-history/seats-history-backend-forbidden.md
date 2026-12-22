# Manager seats-history Forbidden Practices

1. Never import sibling sub-modules (`seats-matrix`).
2. Never add mutating writes or invent events in this read-only history module.
3. Never accept unvalidated `status` strings without checking `ACTIVE|COMPLETED|RELEASED` and casting `::public.manager_seat_allocation_history_status_enum`.
4. Never trust client `libraryId` / `x-library-id` or allow cross-branch history reads (`403` required).
5. Never expose `studentName`, `smartId`, or `libraryId` in `?format=rag` responses.
6. Never rewrite applied migration `1796600000028` (document drift in `ADR-001`).
7. Never use relative imports, barrel `index.ts`, `any`, `@ts-ignore`, `console.*`, `process.env`, raw HTTP status literals, or Devanagari in locale JSONs.
8. Never exceed 200 lines in non-test `.ts` files or omit 2-line headers.
