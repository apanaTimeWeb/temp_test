# Password Recovery — Forbidden Patterns

- Do not add request fields beyond `identity` without an approved backend contract.
- Do not invent an endpoint, resend/cooldown/expiry policy, OTP issue flow, or delivery claim.
- Do not confirm whether an account exists.
- Do not display raw server messages or technical transport details.
- Do not place identity or secrets in URL query/hash state, browser storage, or logs.
- Do not hardcode endpoint URLs outside `config/public_auth_password_recovery_url_config.ts` or import sibling submodule code/configs.
- Do not use standalone feature `*.css` files, `!important` overrides, hardcoded hex/RGB colors, or raw Tailwind palette classes.
- Do not use solid fill tokens (`text-danger`, `text-success`, `text-warning`, `text-info`) as body text — use `-text` variants and `text-text-primary`/`text-text-secondary`.
- Do not render mock demo-fill buttons or prefilled demo defaults.
- Do not create or imply a session, token, or authenticated state from recovery acceptance.
