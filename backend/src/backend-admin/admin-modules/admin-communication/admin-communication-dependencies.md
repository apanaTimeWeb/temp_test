# Admin admin-communication Dependency Graph (Rule 49)

*Last synced: 2026-12-21 against `src/core/event-registry.constants.ts` and each submodule's `contracts/required-core-contracts.json`.*

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`, schema v1)
| Sub-module | Event | Constant | Registry Location |
|---|---|---|---|
| communication-complaints | `COMMUNICATION.COMPLAINT.SUBMITTED` | `SUBMITTED` | `event-registry.constants.ts:207` |
| communication-complaints | `COMMUNICATION.COMPLAINT.STATUS_UPDATED` | `STATUS_UPDATED` | `event-registry.constants.ts:206` |
| communication-notices | `COMMUNICATION.NOTICE.CREATED` | `CREATED` | `event-registry.constants.ts:10` |
| communication-notices | `COMMUNICATION.NOTICE.UPDATED` | `UPDATED` | `event-registry.constants.ts:11` |
| communication-notices | `COMMUNICATION.NOTICE.BROADCASTED` | `BROADCASTED` | `event-registry.constants.ts:208` |
| communication-notices | `COMMUNICATION.NOTICE.DELETED` | `DELETED` | `event-registry.constants.ts:12` |
| communication-notification-center | `COMMUNICATION.NOTIFICATION.CREATED` | `CREATED` | `event-registry.constants.ts:210` |
| communication-notification-center | `COMMUNICATION.NOTIFICATION.READ` | `READ` | `event-registry.constants.ts:212` |
| communication-notification-center | `COMMUNICATION.NOTIFICATION.ALL_READ` | `ALL_READ` | `event-registry.constants.ts:209` |
| communication-notification-center | `COMMUNICATION.NOTIFICATION.DISMISSED` | `DISMISSED` | `event-registry.constants.ts:211` |
| communication-whatsapp-logs | `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` | `DISPATCHED` | `event-registry.constants.ts:213` |
| communication-whatsapp-logs | `COMMUNICATION.WHATSAPP_LOG.STATUS_UPDATED` | `STATUS_UPDATED` | `event-registry.constants.ts:214` |
| communication-whatsapp-templates | `COMMUNICATION.WHATSAPP_TEMPLATE.CREATED` | `CREATED` | `event-registry.constants.ts:215` |
| communication-whatsapp-templates | `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED` | `UPDATED` | `event-registry.constants.ts:217` |
| communication-whatsapp-templates | `COMMUNICATION.WHATSAPP_TEMPLATE.DELETED` | `DELETED` | `event-registry.constants.ts:216` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module (7 / 7 budget)
| Sub-module | Declared host contracts |
|---|---|
| communication-complaints | `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows` |
| communication-notices | `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows` |
| communication-notification-center | `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows` |
| communication-whatsapp-logs | `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows` |
| communication-whatsapp-templates | `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| communication-complaints | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-notices | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-notification-center | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-whatsapp-logs | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-whatsapp-templates | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
