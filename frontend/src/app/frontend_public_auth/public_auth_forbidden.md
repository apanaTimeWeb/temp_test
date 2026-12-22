# Public Auth Forbidden Patterns

1. Never bundle default or reusable credentials as production defaults or claim synthetic credentials are real accounts.
2. Never prefill a password, OTP, or recovery challenge, and never render mock demo-fill buttons in any auth form.
3. Never create a base64/unsigned/client-generated value and call it an authenticated access token.
4. Never write auth tokens, OTPs, passwords, or user identity to `localStorage`/`sessionStorage`, URL state, logs, or analytics.
5. Never show success for login, recovery, reset, or signup before a valid `ApiResponse<T>` envelope reports `success: true`.
6. Never call `fetch`/`axios` directly from any submodule. All network operations must go through host `apiFetch` at `@/lib/api`.
7. Never invent production endpoint paths or response shapes. Each submodule owns its typed routes/API map in `config/[role]_[submodule].url_config.ts`.
8. Never send mutation requests without a UUIDv4 `Idempotency-Key`; reuse the key for a retry of the same intent and rotate on change.
9. Never treat the selected frontend role as authorization. Server-side session, CSRF, RBAC, and redirect verification remain authoritative.
10. Never expose raw server messages, stack traces, or transport details to users.
11. Never use empty anchors (`href="#"`), `window.alert`/`window.confirm`, inline `style` objects, standalone CSS files, `!important`, hardcoded hex/RGB colors, or semantic opacity hacks.
12. Never use gradients for auth CTAs or surfaces under the design contract.
13. Never omit accessible labels, focus visibility, Tab/Shift+Tab focus traps in dialogs, Escape dismissal/restore, 44×44px touch targets, or `motion-safe:`/`motion-reduce:` guards.
14. Never add backend or React Native implementation files to this web frontend domain.
15. Never create shared/common business buckets, sibling business imports, barrel files (`index.ts`), or duplicate route trees.
16. Never mark API-backed flows production-ready until live runtime verification against running `:3000`/`:4000` servers has passed.
