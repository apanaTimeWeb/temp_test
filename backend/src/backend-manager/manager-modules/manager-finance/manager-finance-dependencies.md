# Manager manager-finance Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| finance-auto-suspend | `FINANCE.AUTO_SUSPEND.EXECUTED` | `EXECUTED` |
| finance-auto-suspend | `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED` | `MEMBER_RESTORED` |
| finance-collect-fee | `FINANCE.PAYMENT.CREATED` | `PAYMENT_CREATED` |
| finance-fines-payments | `FINANCE.PAYMENT.CREATED` | `PAYMENT_CREATED` |
| finance-payment-promises | `FINANCE.PAYMENT.CREATED` | `PAYMENT_CREATED` |
| finance-renewals | `COMMUNICATION.NOTIFICATION.CREATED` | `NOTIFICATION_CREATED` |
| finance-renewals | `FINANCE.PAYMENT.CREATED` | `PAYMENT_CREATED` |
| finance-renewals | `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` | `SUBSCRIPTION_RENEWED` |
| finance-security-deposits | `FINANCE.REFUND.CREATED` | `REFUND_CREATED` |
| finance-security-deposits | `FINANCE.SECURITY_DEPOSIT.SETTLED` | `DEPOSIT_SETTLED` |
| finance-subscriptions | `FINANCE.PAYMENT.CREATED` | `PAYMENT_CREATED` |
| finance-subscriptions | `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED` | `CANCELLED` |
| finance-subscriptions | `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` | `RENEWED` |
| finance-subscriptions | `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED` | `UPDATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| finance-auto-suspend | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |
| finance-collect-fee | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |
| finance-fines-payments | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |
| finance-payment-promises | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |
| finance-renewals | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |
| finance-security-deposits | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |
| finance-subscriptions | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| finance-trust-scores | 6: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| finance-auto-suspend | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-collect-fee | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-fines-payments | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-payment-promises | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-renewals | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-security-deposits | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-subscriptions | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-trust-scores | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
