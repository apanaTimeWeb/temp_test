# Manager manager-members Dependency Graph (Rule 49)

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code (verified by static import scan in each sub-module feature doc, Section 19).

## Runtime event dependencies
### Published
| Sub-module | Event | Constant |
|---|---|---|
| members-alumni | `manager.members.alumni.recorded` | `RECORDED` |
| members-directory | `manager.members.directory.status_updated` | `STATUS_UPDATED` |
| members-directory | `manager.members.directory.profile_updated` | `PROFILE_UPDATED` |
| members-enquiries | `manager.members.enquiries.created` | `CREATED` |
| members-enquiries | `manager.members.enquiries.follow_up_added` | `FOLLOW_UP_ADDED` |
| members-enquiries | `manager.members.enquiries.status_updated` | `STATUS_UPDATED` |
| members-group-admission | `manager.members.group_admission.created` | `CREATED` |
| members-id-card-generator | `manager.members.id_card.generated` | `GENERATED` |
| members-id-card-generator | `manager.members.id_card.printed` | `PRINTED` |
| members-new-admission | `manager.members.new_admission.created` | `ADMITTED` |
| members-referral-bonus | `manager.members.referral_bonus.created` | `CREATED` |
| members-referral-bonus | `manager.members.referral_bonus.approved` | `APPROVED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts |
|---|---|
| members-alumni | none |
| members-directory | none |
| members-enquiries | none |
| members-group-admission | none |
| members-id-card-generator | none |
| members-new-admission | none |
| members-referral-bonus | none |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| members-alumni | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-directory | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| members-enquiries | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| members-group-admission | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-id-card-generator | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `node:crypto`, `typeorm` |
| members-new-admission | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-referral-bonus | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
