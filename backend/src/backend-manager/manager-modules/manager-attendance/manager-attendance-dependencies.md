# Manager manager-attendance Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| attendance-absentee-report | `COMMUNICATION.NOTIFICATION.DISPATCHED` | `PARENT_NOTIFIED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| attendance-absentee-report | 7: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger` |
| attendance-daily | 7: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger` |
| attendance-monthly-history | 5: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `DatabaseConnection` |
| attendance-qr-scanner | 6: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `AuditLogger` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| attendance-absentee-report | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| attendance-daily | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| attendance-monthly-history | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| attendance-qr-scanner | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
