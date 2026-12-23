# Superadmin superadmin-subscriptions Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| subscriptions-overview | `SUBSCRIPTIONS.SUBSCRIPTION.CREATED` | `SUBSCRIPTION_CREATED` |
| subscriptions-overview | `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED` | `SUBSCRIPTION_UPDATED` |
| subscriptions-overview | `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED` | `SUBSCRIPTION_ACTION_APPLIED` |
| subscriptions-overview | `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` | `SUBSCRIPTION_RENEWED` |
| subscriptions-overview | `SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED` | `SUBSCRIPTION_SUSPENDED` |
| subscriptions-overview | `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED` | `SUBSCRIPTION_CANCELLED` |
| subscriptions-overview | `SUBSCRIPTIONS.SUBSCRIPTION.WHATSAPP_DISPATCHED` | `SUBSCRIPTION_WHATSAPP_DISPATCHED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| subscriptions-overview | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| subscriptions-overview | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `node:net`, `typeorm`, `zod` |
