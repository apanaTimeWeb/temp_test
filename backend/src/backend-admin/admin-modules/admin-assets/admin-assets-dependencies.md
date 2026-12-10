# Admin admin-assets Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| assets-register | `admin.assets.created` | `CREATED` |
| assets-register | `admin.assets.updated` | `UPDATED` |
| assets-register | `admin.assets.amc_updated` | `AMC_UPDATED` |
| assets-register | `admin.assets.deleted` | `DELETED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| assets-register | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| assets-register | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
