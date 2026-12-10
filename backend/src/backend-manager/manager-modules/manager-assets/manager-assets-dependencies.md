# Manager manager-assets Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| assets-register | `manager.assets.register.created` | `CREATED` |
| assets-register | `manager.assets.register.updated` | `UPDATED` |
| assets-register | `manager.assets.register.deleted` | `DELETED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| assets-maintenance | none |
| assets-register | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| assets-maintenance | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| assets-register | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
