# Manager manager-dashboard Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| dashboard-overview | `DASHBOARD.OVERVIEW.VIEWED` | `VIEWED` |
| dashboard-reports | `DASHBOARD.REPORTS.GENERATED` | `GENERATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| dashboard-overview | 5: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `PaginationQueryDto` |
| dashboard-reports | 5: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `PaginationQueryDto` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| dashboard-overview | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| dashboard-reports | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
