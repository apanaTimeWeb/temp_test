# Superadmin superadmin-plans Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| plans-pricing-catalog | `PLANS.PLAN.CREATED` | `PLAN_CREATED` |
| plans-pricing-catalog | `PLANS.PLAN.UPDATED` | `PLAN_UPDATED` |
| plans-pricing-catalog | `PLANS.PLAN.ARCHIVED` | `PLAN_ARCHIVED` |
| plans-pricing-catalog | `PLANS.PLAN.ACTIVATED` | `PLAN_ACTIVATED` |
| plans-promotions | `PLANS.PROMOTION.CREATED` | `PROMOTION_CREATED` |
| plans-promotions | `PLANS.PROMOTION.UPDATED` | `PROMOTION_UPDATED` |
| plans-promotions | `PLANS.PROMOTION.REDEEMED` | `PROMOTION_REDEEMED` |
| plans-promotions | `PLANS.PROMOTION.EXPIRED` | `PROMOTION_EXPIRED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| plans-pricing-catalog | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| plans-promotions | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| plans-pricing-catalog | `@nestjs/common`, `@nestjs/swagger`, `node:crypto`, `node:net`, `typeorm`, `zod` |
| plans-promotions | `@nestjs/common`, `@nestjs/swagger`, `node:crypto`, `node:net`, `typeorm`, `zod` |
