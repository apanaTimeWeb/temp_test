# PublicAuth auth-sign-in Domain Backend Feature Map

## Domain Purpose
auth-sign-in is a Tier-3 aggregator (auth-sign-in.module.ts) wrapping sign-in with zero loose business code in the domain root (Rule 0A.2).

## Endpoint Inventory
- `POST /api/v1/auth/login` (sign-in)
