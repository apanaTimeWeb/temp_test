# Superadmin superadmin-security Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
No events published.

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| security-active-sessions | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| security-audit-logs | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| security-ip-firewall | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| security-login-security | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| security-mfa | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| security-overview | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| security-password-policy | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| security-threats | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| security-active-sessions | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm` |
| security-audit-logs | `@nestjs/common`, `@nestjs/swagger` |
| security-ip-firewall | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm`, `zod` |
| security-login-security | `@nestjs/common`, `@nestjs/swagger`, `typeorm`, `zod` |
| security-mfa | `@nestjs/common`, `@nestjs/swagger`, `typeorm`, `zod` |
| security-overview | `@nestjs/common`, `@nestjs/swagger` |
| security-password-policy | `@nestjs/common`, `@nestjs/swagger`, `typeorm`, `zod` |
| security-threats | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm`, `zod` |
