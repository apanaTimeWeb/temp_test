# manager_assets_register — Forbidden Rules

- Keep all owned code, locales, mocks, schemas, types, hooks, and tests inside `assets_register/`.
- Do not import from sibling submodules or parent business buckets; only approved zero-business `@/lib/*` infrastructure is allowed.
- Do not send composite strings (`${id}:${uuid}`) as `Idempotency-Key`; always send a pure UUIDv4.
- Do not use `manager.manager_assets` (shared legacy namespace); always use `manager.manager_assets_register`.
- Do not leak raw `error.message`, stack traces, or backend SQL/internal details to UI or toasts.
- Do not use `placeholderData: keepPreviousData` across tenant/branch/user session scopes.
- Do not hardcode fake asset locations, categories, hex colors, `rgba()` glows, or unapproved Tailwind tokens (`text-micro`, `shadow-xs`, `backdrop-blur-xs`, `bg-primary-soft`, `ring-focus-ring`).
- Do not import `ManagerLoader` from parent role directories.
- Do not use `window.alert`/`window.confirm` or single-click destructive deletes.
- Do not claim live runtime/browser verification passed unless actually executed (`DEFERRED_TO_HOST_RUNTIME`).
