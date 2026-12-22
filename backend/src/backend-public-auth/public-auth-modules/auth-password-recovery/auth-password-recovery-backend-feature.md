# PublicAuth auth-password-recovery Domain Backend Feature Map

## Domain Purpose
`auth-password-recovery` is a Tier-3 aggregator (`auth-password-recovery.module.ts`) wrapping the autonomous `password-recovery` sub-module with zero loose business code in the domain root (Rule 0A.2).

## Endpoint Inventory
- `POST /auth/forgot-password` (proxied from frontend `/api/auth/forgot-password`) — owned by `password-recovery`
