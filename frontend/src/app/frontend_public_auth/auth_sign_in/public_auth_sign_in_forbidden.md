# Public Auth Sign In — Forbidden Patterns

- Do not import business code from sibling auth submodules, parent buckets, or other roles.
- Do not add barrel files (`index.ts`, `*Export.ts`, `*Facade.ts`).
- Do not store credentials, tokens, or session entities in URLs, `localStorage`, `sessionStorage`, logs, or analytics.
- Do not add custom module `.css` files, `!important` overrides, raw hex/RGB colors, or semantic opacity modifiers (`bg-primary/20`).
- Do not infer or hardcode API endpoint paths outside `config/public_auth_sign_in.url_config.ts`.
- Do not treat the role selector as authorization; server RBAC is authoritative.
- Do not expose raw server/transport error prose, stack traces, or internal details in UI or logs.
- Do not add default credentials, demo-fill buttons, or prefilled password values (even behind env flags).
- Do not use raw `fetch`/`axios`, magic HTTP status integers, `alert()`, `confirm()`, placeholder handlers, or auto-submission.
- Do not add nested child business feature folders beneath `auth_sign_in/`.
