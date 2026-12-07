# AI Repair Scope & Boundary Contract: password-recovery

## 1. Allowed Writable Scope
- `src/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/**`

## 2. Consumed Core Contracts (Budget <= 7)
1. `ApiResponse<T>`
2. `MasterDataSource` (`public.users`, `public.password_reset_otps`)
3. `PinoLogger`
