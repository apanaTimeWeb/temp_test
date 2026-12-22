# Forbidden Rules: navigation-shell

- Do NOT invent fake fallback user names, emails, or tenant IDs when auth context is missing.
- Do NOT query `public.users` with a non-existent `library_id` column.
- Do NOT drop `deleted_at IS NULL` or `library_id` filters on `public.admin_notifications`, `public.branches`, or `public.libraries`.
- Do NOT skip unwrapping TypeORM `[rows, affectedCount]` tuples on `UPDATE ... RETURNING`.
- Do NOT import sibling feature modules, repositories, or services directly.
- Do NOT add barrel `index.ts` files, `console.*`, `any`, or raw `process.env` reads.
