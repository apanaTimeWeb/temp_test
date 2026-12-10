# PublicAuth auth-password-recovery Domain Backend Feature Map

## Domain Purpose
auth-password-recovery is a Tier-3 aggregator (auth-password-recovery.module.ts) wrapping password-recovery with zero loose business code in the domain root (Rule 0A.2).

## Endpoint Inventory
- `POST /api/v1/auth/forgot-password` (password-recovery)
