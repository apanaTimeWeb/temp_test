# Manager manager-assets Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| assets-maintenance | `ACCOUNTING.EXPENSE.CREATED` | `EXPENSE_CREATED` |
| assets-maintenance | `ASSETS.REGISTER.UPDATED` | `ASSET_UPDATED` |
| assets-register | `ASSETS.REGISTER.CREATED` | `CREATED` |
| assets-register | `ASSETS.REGISTER.DELETED` | `DELETED` |
| assets-register | `ASSETS.REGISTER.UPDATED` | `UPDATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| assets-maintenance | 7: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger` |
| assets-register | 7: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| assets-maintenance | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| assets-register | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
