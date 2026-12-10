# Superadmin superadmin-libraries Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| libraries-onboarding-setup | `LIBRARIES.ONBOARDING.SAVED` | `ONBOARDING_SAVED` |
| libraries-onboarding-setup | `LIBRARIES.ONBOARDING.COMPLETED` | `ONBOARDING_COMPLETED` |
| libraries-onboarding-setup | `LIBRARIES.ONBOARDING.SKIPPED` | `ONBOARDING_SKIPPED` |
| libraries-overview | `LIBRARIES.LIBRARY.CREATED` | `LIBRARY_CREATED` |
| libraries-overview | `LIBRARIES.LIBRARY.UPDATED` | `LIBRARY_UPDATED` |
| libraries-overview | `LIBRARIES.LIBRARY.STATUS_CHANGED` | `LIBRARY_STATUS_CHANGED` |
| libraries-overview | `LIBRARIES.ACCOUNT.CREATED` | `LIBRARY_ACCOUNT_CREATED` |
| libraries-overview | `LIBRARIES.MODULES.UPDATED` | `LIBRARY_MODULES_UPDATED` |
| libraries-profile-configuration | `LIBRARIES.PROFILE.UPDATED` | `PROFILE_UPDATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| libraries-onboarding-setup | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| libraries-overview | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| libraries-profile-configuration | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| libraries-onboarding-setup | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `node:net`, `typeorm`, `zod` |
| libraries-overview | `@nestjs/common`, `@nestjs/swagger`, `node:net`, `typeorm`, `zod` |
| libraries-profile-configuration | `@nestjs/common`, `@nestjs/swagger`, `node:net`, `typeorm`, `zod` |
