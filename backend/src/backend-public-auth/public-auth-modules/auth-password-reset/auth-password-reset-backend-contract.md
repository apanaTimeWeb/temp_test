# PublicAuth auth-password-reset Domain Contract Index

- Backend route: `POST /auth/reset-password` (`password-reset/password-reset-backend-contract.md`)
- Frontend proxy rewrite (`frontend/next.config.mjs`): `POST /api/auth/reset-password` → `${backendUrl}/auth/reset-password`
