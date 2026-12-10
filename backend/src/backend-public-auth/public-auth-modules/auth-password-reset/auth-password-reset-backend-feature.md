# PublicAuth auth-password-reset Domain Backend Feature Map

## Domain Purpose
auth-password-reset is a Tier-3 aggregator (auth-password-reset.module.ts) wrapping password-reset with zero loose business code in the domain root (Rule 0A.2).

## Endpoint Inventory
- `POST /api/v1/auth/reset-password` (password-reset)
