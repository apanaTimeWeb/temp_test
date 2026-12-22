# PublicAuth auth-account-registration Domain Backend Feature Map

## Domain Purpose
`auth-account-registration` is a Tier-3 aggregator (`auth-account-registration.module.ts`) wrapping the autonomous `account-registration` sub-module with zero loose business code in the domain root (Rule 0A.2).

## Endpoint Inventory
- `POST /auth/signup` (proxied from frontend `/api/auth/signup`) — owned by `account-registration`
