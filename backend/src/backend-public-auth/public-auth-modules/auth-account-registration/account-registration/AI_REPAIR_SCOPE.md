# AI Repair Scope & Boundary Contract: account-registration

## 1. Allowed Writable Scope
- `src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/**`

## 2. Consumed Core Contracts (Budget <= 7)
1. `ApiResponse<T>`
2. `MasterDataSource` (`public.users`, `public.roles`, `public.role_user_assignments`, `public.public_auth_registrations`)
3. `PinoLogger`
