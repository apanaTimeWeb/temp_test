# Manager manager-accounting Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| accounting-daily-settlement | `ACCOUNTING.DAILY_SETTLEMENT.CREATED` | `CREATED` |
| accounting-daily-settlement | `ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED` | `DISCREPANCY_FLAGGED` |
| accounting-expenses | `ACCOUNTING.EXPENSE.CREATED` | `CREATED` |
| accounting-expenses | `ACCOUNTING.EXPENSE.DELETED` | `DELETED` |
| accounting-seat-gap-report | `ADMIN.SEATS_MATRIX.SHIFT_UPDATED` | `SHIFT_UPDATED` |
| accounting-seat-gap-report | `ADMIN.SEATS_MATRIX.STATUS_UPDATED` | `SEAT_STATUS_UPDATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| accounting-daily-settlement | 7: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger` |
| accounting-expenses | 7: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger` |
| accounting-seat-gap-report | 7: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| accounting-daily-settlement | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| accounting-expenses | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| accounting-seat-gap-report | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
