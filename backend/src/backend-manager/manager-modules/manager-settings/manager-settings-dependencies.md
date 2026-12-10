# Manager manager-settings Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
No events published.

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| settings-branch-info | none |
| settings-help-support | none |
| settings-security | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| settings-branch-info | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| settings-help-support | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| settings-security | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
