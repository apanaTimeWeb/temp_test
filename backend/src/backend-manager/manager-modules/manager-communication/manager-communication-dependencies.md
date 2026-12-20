# Manager manager-communication Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| communication-complaints | `COMMUNICATION.COMPLAINT.STATUS_UPDATED` | `STATUS_UPDATED` |
| communication-complaints | `COMMUNICATION.COMPLAINT.SUBMITTED` | `SUBMITTED` |
| communication-notification-center | `COMMUNICATION.NOTIFICATION.ALL_READ` | `ALL_READ` |
| communication-notification-center | `COMMUNICATION.NOTIFICATION.CREATED` | `CREATED` |
| communication-notification-center | `COMMUNICATION.NOTIFICATION.DISMISSED` | `DISMISSED` |
| communication-notification-center | `COMMUNICATION.NOTIFICATION.READ` | `READ` |
| communication-whatsapp-logs | `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` | `DISPATCHED` |
| communication-whatsapp-templates | `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` | `LOG_DISPATCHED` |
| communication-whatsapp-templates | `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED` | `UPDATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| communication-complaints | 7: `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger` |
| communication-notification-center | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |
| communication-whatsapp-logs | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |
| communication-whatsapp-templates | 7: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| communication-complaints | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-notification-center | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-whatsapp-logs | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-whatsapp-templates | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
