# PublicAuth auth-password-reset Domain Backend Feature Map

## Domain Purpose
`auth-password-reset` is a Tier-3 aggregator (`auth-password-reset.module.ts`) wrapping the autonomous `password-reset` sub-module with zero loose business code in the domain root (Rule 0A.2).

## Endpoint Inventory
- `POST /auth/reset-password` (proxied from frontend `/api/auth/reset-password`) — owned by `password-reset`
