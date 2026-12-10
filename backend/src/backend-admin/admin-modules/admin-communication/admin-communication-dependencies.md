# Admin admin-communication Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| communication-complaints | `admin.communication.complaint.submitted` | `SUBMITTED` |
| communication-complaints | `admin.communication.complaint.status_updated` | `STATUS_UPDATED` |
| communication-notices | `admin.communication.notice.created` | `CREATED` |
| communication-notices | `admin.communication.notice.deleted` | `DELETED` |
| communication-notification-center | `admin.communication.notification.created` | `CREATED` |
| communication-notification-center | `admin.communication.notification.read` | `READ` |
| communication-notification-center | `admin.communication.notification.all_read` | `ALL_READ` |
| communication-whatsapp-logs | `admin.communication.whatsapp_log.dispatched` | `DISPATCHED` |
| communication-whatsapp-logs | `admin.communication.whatsapp_log.status_updated` | `STATUS_UPDATED` |
| communication-whatsapp-templates | `admin.communication.whatsapp_template.created` | `CREATED` |
| communication-whatsapp-templates | `admin.communication.whatsapp_template.updated` | `UPDATED` |
| communication-whatsapp-templates | `admin.communication.whatsapp_template.deleted` | `DELETED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| communication-complaints | none |
| communication-notices | none |
| communication-notification-center | none |
| communication-whatsapp-logs | none |
| communication-whatsapp-templates | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| communication-complaints | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-notices | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-notification-center | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-whatsapp-logs | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| communication-whatsapp-templates | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
