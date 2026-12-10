# Superadmin superadmin-accounting Dependency Graph (Rule 49)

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
| accounting-financial-ledger | `ApiResponse`, `AuthGuard`, `DataSource`, `PinoLogger` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| accounting-financial-ledger | `@nestjs/common`, `@nestjs/swagger`, `node:crypto`, `typeorm` |
