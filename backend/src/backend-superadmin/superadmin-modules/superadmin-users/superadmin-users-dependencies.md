# Superadmin superadmin-users Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. `users-directory` imports no sibling or other-domain business code.

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| users-directory | `USERS.DIRECTORY.USER_CREATED` | `USER_CREATED` |
| users-directory | `USERS.DIRECTORY.USER_UPDATED` | `USER_UPDATED` |
| users-directory | `IDENTITY.USER.DELETED` | `USER_DELETED` |
| users-directory | `USERS.DIRECTORY.WHATSAPP_DISPATCHED` | `WHATSAPP_DISPATCHED` |
| users-directory | `USERS.SECURITY_ACCOUNT.LOCKED` | `ACCOUNT_LOCKED` |
| users-directory | `USERS.SECURITY_ACCOUNT.UNLOCKED` | `ACCOUNT_UNLOCKED` |
| users-directory | `USERS.SECURITY_ACCOUNT.PASSWORD_RESET` | `PASSWORD_RESET` |
| users-directory | `USERS.SECURITY_ACCOUNT.MFA_RESET` | `MFA_RESET` |
| users-directory | `USERS.SECURITY_ACCOUNT.SESSION_REVOKED` | `SESSION_REVOKED` |
| users-directory | `USERS.SECURITY_ACCOUNT.ALL_SESSIONS_REVOKED` | `ALL_SESSIONS_REVOKED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| users-directory | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| users-directory | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `node:net`, `typeorm`, `zod` |
