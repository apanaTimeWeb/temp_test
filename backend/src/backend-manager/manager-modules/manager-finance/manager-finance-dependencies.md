# Manager manager-finance Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| finance-auto-suspend | `manager.finance.auto_suspend.suspended` | `SUSPENDED` |
| finance-auto-suspend | `manager.finance.auto_suspend.reinstated` | `REINSTATED` |
| finance-fines-payments | `manager.finance.fines.waived` | `WAIVED` |
| finance-fines-payments | `manager.finance.fines.collected` | `COLLECTED` |
| finance-payment-promises | `manager.finance.payment_promises.created` | `CREATED` |
| finance-payment-promises | `manager.finance.payment_promises.updated` | `UPDATED` |
| finance-payment-promises | `manager.finance.payment_promises.marked_paid` | `MARKED_PAID` |
| finance-renewals | `manager.finance.renewals.renewed` | `RENEWED` |
| finance-renewals | `manager.finance.renewals.reminder_sent` | `REMINDER_SENT` |
| finance-security-deposits | `manager.finance.security_deposits.refunded` | `REFUNDED` |
| finance-security-deposits | `manager.finance.security_deposits.deducted` | `DEDUCTED` |
| finance-subscriptions | `manager.finance.subscriptions.cancelled` | `CANCELLED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| finance-auto-suspend | none |
| finance-collect-fee | none |
| finance-fines-payments | none |
| finance-payment-promises | none |
| finance-renewals | none |
| finance-security-deposits | none |
| finance-subscriptions | none |
| finance-trust-scores | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| finance-auto-suspend | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| finance-collect-fee | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-fines-payments | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-payment-promises | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-renewals | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-security-deposits | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| finance-subscriptions | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| finance-trust-scores | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
