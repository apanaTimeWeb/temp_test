# Superadmin superadmin-billing Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| billing-invoices | `BILLING.INVOICE.CREATED` | `INVOICE_CREATED` |
| billing-invoices | `BILLING.INVOICE.UPDATED` | `INVOICE_UPDATED` |
| billing-invoices | `BILLING.CREDIT_NOTE.ISSUED` | `CREDIT_NOTE_ISSUED` |
| billing-invoices | `BILLING.FAILURE_POLICY.UPDATED` | `PAYMENT_FAILURE_POLICY_UPDATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| billing-invoices | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| billing-outstanding-revenue-reports | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |
| billing-transactions-ledger | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| billing-invoices | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm`, `zod` |
| billing-outstanding-revenue-reports | `@nestjs/common`, `@nestjs/swagger` |
| billing-transactions-ledger | `@nestjs/common`, `@nestjs/swagger` |
