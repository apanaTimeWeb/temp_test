# Manager members-referral-bonus Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (members-alumni, members-directory, members-enquiries, members-group-admission, members-id-card-generator, members-new-admission) from members-referral-bonus.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: members-referral-bonus can no longer be compiled/repaired in isolation and a change in a sibling silently alters members-referral-bonus behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `manager-members/common/`, `manager-members/shared/` or loose business files at the manager-members root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call ManagerMembersReferralBonusRepository (tables admin_referral_payout_vouchers, admin_referrals, admin_members) from controllers such as ManagerMembersReferralBonusCommandController; only services of members-referral-bonus may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside members-referral-bonus's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (JwtAuthGuard, RolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never emit event names as inline strings; use the constants (`manager.members.referral_bonus.created`, `manager.members.referral_bonus.approved`) and keep the `DOMAIN.ENTITY.ACTION` format.**
   Consequence: Consumers and the host event-registry aggregation will miss or mis-route the event.
   Rule: 50, 0A.2 item 7
