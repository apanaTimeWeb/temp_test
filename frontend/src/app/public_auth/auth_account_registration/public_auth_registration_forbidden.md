# Public Auth Account Registration — Forbidden Patterns

- Never store, log, or leak passwords, emails, phones, or request payloads in browser storage, URLs, or telemetry.
- Never submit `confirmPassword` in the registration API payload.
- Never hardcode endpoint URLs outside `config/public_auth_registration_url_config.ts` or import sibling submodule code/configs.
- Never create parent `shared/`/`common/` business folders or barrel files (`index.ts`).
- Never use standalone feature `*.css` files, `!important` overrides, hardcoded hex/RGB colors, or raw Tailwind palette classes.
- Never use solid fill tokens (`text-danger`, `text-success`, `text-warning`, `text-info`) as body text — use `-text` variants (`text-danger-text`, etc.) and `text-text-primary`/`text-text-secondary`.
- Never render raw backend exception messages, stack traces, or untrusted server prose.
- Never render mock demo-fill buttons or prefilled demo defaults in registration forms.
- Never treat client-side navigation or post-success URL as authorization.
- Never alter any of the six visible fields or post-success destination (`/auth/login?registered=1`) without explicit approval.
