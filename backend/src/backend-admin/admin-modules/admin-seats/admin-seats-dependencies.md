# Admin admin-seats Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| seats-management | `ADMIN.SEATS_MANAGEMENT.CREATED` | `CREATED` |
| seats-management | `ADMIN.SEATS_MANAGEMENT.UPDATED` | `UPDATED` |
| seats-management | `ADMIN.SEATS_MANAGEMENT.DELETED` | `DELETED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| seats-management | none |
| seats-matrix | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| seats-management | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| seats-matrix | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
