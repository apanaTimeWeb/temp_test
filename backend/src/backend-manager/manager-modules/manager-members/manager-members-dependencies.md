# Manager manager-members Dependency Graph (Rule 49)

Synced from live source on `2026-12-21`.

## Cross-domain code dependencies
None. Sub-modules in this domain import no sibling or other-domain business code.

## Runtime event dependencies
### Published (registered in `src/core/event-registry.constants.ts`)
| Sub-module | Event | Constant |
|---|---|---|
| members-alumni | `ADMIN.LOCKERS_MATRIX.UPDATED` | `LOCKER_UPDATED` |
| members-alumni | `ADMIN.MEMBERS_DIRECTORY.UPDATED` | `MEMBER_UPDATED` |
| members-alumni | `FINANCE.SECURITY_DEPOSIT.SETTLED` | `DEPOSIT_SETTLED` |
| members-directory | `ADMIN.LOCKERS_MATRIX.UPDATED` | `LOCKER_UPDATED` |
| members-directory | `ADMIN.MEMBERS_DIRECTORY.UPDATED` | `MEMBER_UPDATED` |
| members-directory | `ADMIN.SEATS_MATRIX.STATUS_UPDATED` | `SEAT_STATUS_UPDATED` |
| members-directory | `FINANCE.SECURITY_DEPOSIT.SETTLED` | `DEPOSIT_SETTLED` |
| members-enquiries | `MEMBER.ENQUIRY.CREATED` | `CREATED` |
| members-enquiries | `MEMBER.ENQUIRY.FOLLOW_UP_ADDED` | `FOLLOW_UP_ADDED` |
| members-enquiries | `MEMBER.ENQUIRY.STATUS_UPDATED` | `STATUS_UPDATED` |
| members-group-admission | `ADMIN.LOCKERS_MATRIX.UPDATED` | `LOCKER_UPDATED` |
| members-group-admission | `ADMIN.MEMBERS_DIRECTORY.CREATED` | `MEMBER_CREATED` |
| members-group-admission | `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED` | `SEAT_ALLOCATED` |
| members-group-admission | `FINANCE.PAYMENT.CREATED` | `PAYMENT_CREATED` |
| members-id-card-generator | `MEMBER.ID_CARD.GENERATED` | `GENERATED` |
| members-id-card-generator | `MEMBER.ID_CARD.PRINTED` | `PRINTED` |
| members-new-admission | `ADMIN.LOCKERS_MATRIX.UPDATED` | `LOCKER_UPDATED` |
| members-new-admission | `ADMIN.MEMBERS_DIRECTORY.CREATED` | `MEMBER_CREATED` |
| members-new-admission | `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED` | `SEAT_ALLOCATED` |
| members-new-admission | `FINANCE.PAYMENT.CREATED` | `PAYMENT_CREATED` |
| members-new-admission | `FINANCE.SECURITY_DEPOSIT.CREATED` | `DEPOSIT_CREATED` |
| members-new-admission | `MEMBER.COUPON.UPDATED` | `COUPON_UPDATED` |
| members-new-admission | `MEMBER.ENQUIRY.STATUS_UPDATED` | `ENQUIRY_UPDATED` |
| members-referral-bonus | `ADMIN.MEMBERS_DIRECTORY.UPDATED` | `MEMBER_UPDATED` |
| members-referral-bonus | `FINANCE.REFERRAL.CREATED` | `CREATED` |
| members-referral-bonus | `FINANCE.REFERRAL.DELETED` | `DELETED` |
| members-referral-bonus | `FINANCE.REFERRAL.VOUCHER_ISSUED` | `VOUCHER_ISSUED` |

### Consumed
No event consumers are declared by any sub-module in this domain.

## Host/core contracts per sub-module
| Sub-module | Declared host contracts (`contracts/required-core-contracts.json`) |
|---|---|
| members-alumni | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| members-directory | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| members-enquiries | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| members-group-admission | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| members-id-card-generator | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |
| members-new-admission | 6: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `TypeORM DataSource` |
| members-referral-bonus | 7: `JwtAuthGuard`, `RolesGuard`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`, `TypeORM DataSource` |

## External packages per sub-module
| Sub-module | Packages |
|---|---|
| members-alumni | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-directory | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-enquiries | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-group-admission | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-id-card-generator | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-new-admission | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
| members-referral-bonus | `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `node:crypto`, `typeorm` |
