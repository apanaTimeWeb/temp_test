# Superadmin superadmin-analytics Dependency Graph (Rule 49)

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
| analytics-billing-reports | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| analytics-platform-reports | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| analytics-security-reports | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| analytics-usage-reports | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| analytics-billing-reports | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm` |
| analytics-platform-reports | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm` |
| analytics-security-reports | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm` |
| analytics-usage-reports | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm` |
