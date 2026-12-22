# Manager manager-seats Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| seats-matrix | `ADMIN.MEMBERS_DIRECTORY.UPDATED` | `MEMBER_UPDATED` |
| seats-matrix | `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED` | `SEAT_ALLOCATED` |
| seats-matrix | `ADMIN.SEATS_MATRIX.SEAT_CREATED` | `SEAT_CREATED` |
| seats-matrix | `ADMIN.SEATS_MATRIX.SEAT_VACATED` | `SEAT_VACATED` |
| seats-matrix | `ADMIN.SEATS_MATRIX.SHIFT_UPDATED` | `SHIFT_UPDATED` |
| seats-matrix | `ADMIN.SEATS_MATRIX.STATUS_UPDATED` | `STATUS_UPDATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| seats-history | 6: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| seats-matrix | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| seats-history | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| seats-matrix | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
