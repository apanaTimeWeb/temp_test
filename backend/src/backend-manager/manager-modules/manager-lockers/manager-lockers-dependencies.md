# Manager manager-lockers Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| lockers-management | `ADMIN.LOCKERS_MATRIX.CREATED` | `CREATED` |
| lockers-management | `ADMIN.LOCKERS_MATRIX.UPDATED` | `UPDATED` |
| lockers-management | `FINANCE.SECURITY_DEPOSIT.SETTLED` | `DEPOSIT_SETTLED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| lockers-management | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| lockers-management | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
