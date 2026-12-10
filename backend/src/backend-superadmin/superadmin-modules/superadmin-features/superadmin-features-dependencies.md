# Superadmin superadmin-features Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| features-overview | `FEATURES.PLATFORM_DEFAULT.TOGGLED` | `PLATFORM_DEFAULT_TOGGLED` |
| features-overview | `FEATURES.PLAN_ENTITLEMENT.UPDATED` | `PLAN_ENTITLEMENT_UPDATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| features-overview | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| features-tenant-overrides | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| features-overview | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `typeorm`, `zod` |
| features-tenant-overrides | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm`, `zod` |
