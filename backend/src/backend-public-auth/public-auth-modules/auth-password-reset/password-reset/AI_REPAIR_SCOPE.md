# AI Repair Scope & Boundary Contract: password-reset

## 1. Allowed Writable Scope
- `src/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/**`

## 2. Consumed Core Contracts (Budget <= 7)
1. `ApiResponse<T>`
2. `MasterDataSource` (`public.password_reset_otps`, `public.users`, `public.user_sessions`)
3. `PinoLogger`
