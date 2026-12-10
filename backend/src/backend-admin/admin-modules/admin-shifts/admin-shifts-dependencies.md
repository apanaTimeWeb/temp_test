# Admin admin-shifts Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| shifts-management | `ADMIN.SHIFTS_MANAGEMENT.CREATED` | `CREATED` |
| shifts-management | `ADMIN.SHIFTS_MANAGEMENT.UPDATED` | `UPDATED` |
| shifts-management | `ADMIN.SHIFTS_MANAGEMENT.DELETED` | `DELETED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| shifts-gap | none |
| shifts-management | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| shifts-gap | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm` |
| shifts-management | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
