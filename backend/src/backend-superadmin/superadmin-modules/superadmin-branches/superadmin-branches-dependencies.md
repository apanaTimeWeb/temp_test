# Superadmin superadmin-branches Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| branches-overview | `BRANCHES.BRANCH.CREATED` | `BRANCH_CREATED` |
| branches-overview | `BRANCHES.BRANCH.UPDATED` | `BRANCH_UPDATED` |
| branches-overview | `BRANCHES.BRANCH.STATUS_CHANGED` | `BRANCH_STATUS_CHANGED` |
| branches-overview | `BRANCHES.BRANCH.CLOSED` | `BRANCH_CLOSED` |
| branches-overview | `BRANCHES.BRANCH.RESTORED` | `BRANCH_RESTORED` |
| branches-overview | `BRANCHES.MANAGER.TRANSFERRED` | `MANAGER_TRANSFERRED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| branches-overview | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| branches-overview | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm`, `zod` |
