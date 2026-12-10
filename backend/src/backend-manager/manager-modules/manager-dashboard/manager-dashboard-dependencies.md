# Manager manager-dashboard Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| dashboard-overview | `manager.dashboard.overview.loaded` | `LOADED` |
| dashboard-reports | `manager.dashboard.reports.generated` | `GENERATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| dashboard-overview | none |
| dashboard-reports | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| dashboard-overview | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| dashboard-reports | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
