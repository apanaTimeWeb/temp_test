# PublicAuth auth-account-registration Domain Backend Feature Map

## Domain Purpose
auth-account-registration is a Tier-3 aggregator (auth-account-registration.module.ts) wrapping account-registration with zero loose business code in the domain root (Rule 0A.2).

## Endpoint Inventory
- `POST /api/v1/auth/signup` (account-registration)
