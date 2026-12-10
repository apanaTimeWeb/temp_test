# Manager manager-lockers Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| lockers-management | `manager.lockers.allotted` | `ALLOTTED` |
| lockers-management | `manager.lockers.released` | `RELEASED` |
| lockers-management | `manager.lockers.lost_key_reported` | `LOST_KEY_REPORTED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| lockers-management | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| lockers-management | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
