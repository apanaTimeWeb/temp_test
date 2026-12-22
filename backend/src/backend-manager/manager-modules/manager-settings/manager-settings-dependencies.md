# Manager manager-settings Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| settings-branch-info | `ADMIN.SETTINGS_BRANCHES.UPDATED` | `UPDATED` |
| settings-help-support | `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` | `TICKET_CREATED` |
| settings-security | `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED` | `PASSWORD_CHANGED` |
| settings-security | `ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED` | `OTHER_SESSIONS_REVOKED` |
| settings-security | `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED` | `POLICY_UPDATED` |
| settings-security | `ADMIN.SETTINGS_SECURITY.SESSION_REVOKED` | `SESSION_REVOKED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| settings-branch-info | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| settings-help-support | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| settings-security | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `CoreAuthorizationContextService`, `PaginationQueryDto`, `TypeORM DataSource` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| settings-branch-info | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| settings-help-support | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| settings-security | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm`, `zod` |
