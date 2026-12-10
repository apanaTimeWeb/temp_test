# Admin admin-accounting Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| accounting-financial-reports | `admin.accounting.financial_report.generated` | `GENERATED` |
| accounting-seat-gap-report | `admin.accounting.seat_gap_report.generated` | `GENERATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| accounting-daily-settlement | none |
| accounting-expenses | none |
| accounting-financial-reports | none |
| accounting-seat-gap-report | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| accounting-daily-settlement | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| accounting-expenses | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| accounting-financial-reports | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm` |
| accounting-seat-gap-report | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm` |
