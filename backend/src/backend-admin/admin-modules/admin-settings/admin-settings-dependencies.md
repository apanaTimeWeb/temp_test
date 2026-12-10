# Admin admin-settings Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| settings-branches | `ADMIN.SETTINGS_BRANCHES.UPDATED` | `UPDATED` |
| settings-profile | `ADMIN.SETTINGS_PROFILE.UPDATED` | `UPDATED` |
| settings-security | `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED` | `POLICY_UPDATED` |
| settings-support | `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` | `TICKET_CREATED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| settings-branches | none |
| settings-profile | none |
| settings-security | none |
| settings-support | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| settings-branches | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| settings-profile | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| settings-security | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| settings-support | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
