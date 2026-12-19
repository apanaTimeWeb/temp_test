# Password Reset — Forbidden Patterns

- Do not add a separate OTP verification, resend, expiry, attempt, or cooldown endpoint without an approved backend contract.
- Do not add fields to the reset request beyond the frozen `{ otp, newPassword }` payload.
- Do not send `confirmPassword`.
- Do not put OTP, passwords, or secrets in URL state, browser storage, logs, or analytics.
- Do not expose raw server messages or transport details to users.
- Do not hardcode endpoint URLs outside `config/public_auth_password_reset_url_config.ts` or import sibling submodule code/configs.
- Do not use standalone feature `*.css` files, `!important` overrides, hardcoded hex/RGB colors, or raw Tailwind palette classes.
- Do not use solid fill tokens (`text-danger`, `text-success`, `text-warning`, `text-info`) as body text — use `-text` variants and `text-text-primary`/`text-text-secondary`.
- Do not render mock demo-fill buttons or prefilled demo defaults.
- Do not remove paste, arrow-key, backspace, labels, validation, pending lock, retry, or completion behavior.
