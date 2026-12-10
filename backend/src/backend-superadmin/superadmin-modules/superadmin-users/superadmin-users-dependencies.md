# Superadmin superadmin-users Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| users-directory | `USERS.DIRECTORY.USER_CREATED` | `USER_CREATED` |
| users-directory | `USERS.DIRECTORY.USER_UPDATED` | `USER_UPDATED` |
| users-directory | `USERS.DIRECTORY.WHATSAPP_DISPATCHED` | `WHATSAPP_DISPATCHED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| users-directory | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| users-roles-permissions | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| users-security-accounts | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| users-directory | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `node:net`, `typeorm`, `zod` |
| users-roles-permissions | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:net`, `typeorm`, `zod` |
| users-security-accounts | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:net`, `typeorm`, `zod` |
