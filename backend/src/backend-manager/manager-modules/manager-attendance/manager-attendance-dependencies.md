# Manager manager-attendance Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| attendance-absentee-report | `manager.attendance.absentee.parent_notified` | `PARENT_NOTIFIED` |
| attendance-daily | `manager.attendance.daily.marked` | `MARKED` |
| attendance-daily | `manager.attendance.daily.bulk_marked` | `BULK_MARKED` |
| attendance-qr-scanner | `manager.attendance.qr.checked_in` | `CHECKED_IN` |
| attendance-qr-scanner | `manager.attendance.qr.checked_out` | `CHECKED_OUT` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| attendance-absentee-report | none |
| attendance-daily | none |
| attendance-monthly-history | none |
| attendance-qr-scanner | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| attendance-absentee-report | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| attendance-daily | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| attendance-monthly-history | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| attendance-qr-scanner | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
