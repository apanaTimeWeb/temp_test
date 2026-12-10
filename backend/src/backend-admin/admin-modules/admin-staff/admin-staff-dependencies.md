# Admin admin-staff Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| staff-attendance | `admin.staff.attendance.marked` | `MARKED` |
| staff-attendance | `admin.staff.attendance.regularized` | `REGULARIZED` |
| staff-attendance | `admin.staff.roster.saved` | `ROSTER_SAVED` |
| staff-attendance | `admin.staff.leave.requested` | `LEAVE_REQUESTED` |
| staff-attendance | `admin.staff.leave.decided` | `LEAVE_DECIDED` |
| staff-directory | `admin.staff.created` | `CREATED` |
| staff-directory | `admin.staff.updated` | `UPDATED` |
| staff-directory | `admin.staff.status_changed` | `STATUS_CHANGED` |
| staff-directory | `admin.staff.deleted` | `DELETED` |
| staff-payroll | `admin.staff.payroll.created` | `CREATED` |
| staff-payroll | `admin.staff.payroll.disbursed` | `DISBURSED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| staff-attendance | none |
| staff-directory | none |
| staff-payroll | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| staff-attendance | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| staff-directory | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| staff-payroll | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
