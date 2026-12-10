# Manager manager-accounting Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| accounting-daily-settlement | `manager.accounting.daily_settlement.settled` | `SETTLED` |
| accounting-expenses | `manager.accounting.expenses.created` | `CREATED` |
| accounting-expenses | `manager.accounting.expenses.deleted` | `DELETED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| accounting-daily-settlement | none |
| accounting-expenses | none |
| accounting-seat-gap-report | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| accounting-daily-settlement | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| accounting-expenses | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| accounting-seat-gap-report | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
