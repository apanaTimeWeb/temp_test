# PublicAuth auth-sign-in Domain Backend Feature Map

## Domain Purpose
`auth-sign-in` is a Tier-3 aggregator (`auth-sign-in.module.ts`) wrapping `sign-in` (`sign-in/sign-in.module.ts`) with zero loose business code in the domain root (Rule 0A.2).

## Endpoint Inventory
- `POST /auth/login` (`sign-in`)
- `POST /auth/refresh` (`sign-in`)
- `POST /auth/logout` (`sign-in`)
