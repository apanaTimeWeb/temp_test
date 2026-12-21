# PublicAuth auth-password-recovery Domain Contract Index

- Backend route: `POST /auth/forgot-password` (`password-recovery/password-recovery-backend-contract.md`)
- Frontend proxy rewrite (`frontend/next.config.mjs`): `POST /api/auth/forgot-password` → `${backendUrl}/auth/forgot-password`
