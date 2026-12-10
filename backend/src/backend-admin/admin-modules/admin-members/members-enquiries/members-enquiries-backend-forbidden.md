# Admin members-enquiries Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (members-blacklist, members-coupons, members-directory, members-plans) from members-enquiries.**
   Consequence: The Backend Sub-Module ZIP Guarantee breaks: members-enquiries can no longer be compiled/repaired in isolation and a change in a sibling silently alters members-enquiries behaviour.
   Rule: 0A.2 items 4 & 7, Gate 3

2. **Never create `admin-members/common/`, `admin-members/shared/` or loose business files at the admin-members root.**
   Consequence: Shared folders re-introduce hidden coupling between sub-modules and make the domain quarantine invalid.
   Rule: 0A.2 item 3, Critical Structure Gate

3. **Never call AdminMembersEnquiriesRepository (tables admin_enquiries, admin_enquiry_follow_ups, branches) from controllers such as AdminMembersEnquiriesCommandController; only services of members-enquiries may call it.**
   Consequence: Bypassing the service skips permission checks, idempotency and audit/outbox steps, so writes can happen without authorization or an audit trail.
   Rule: 7, 8 (Orchestrator/Repository), 89

4. **Never place SQL, ORM query builders or `new Map()` business state inside service or controller classes.**
   Consequence: Persistence logic outside members-enquiries's repositories cannot be reviewed for parameterization and soft-delete filtering, and in-memory state is lost/duplicated across instances.
   Rule: 7, 89, 29

5. **Never read the acting user, role or `libraryId` used for authorization from the request body/query; use the verified actor from the guard (JwtAuthGuard, RolesGuard).**
   Consequence: A client could impersonate another actor or tenant and read/write data it is not entitled to (P0 tenant-isolation failure).
   Rule: 0G, 83

6. **Never drop the Idempotency-Key handling on PATCH /api/v1/admin/crm/:id/status.**
   Consequence: Client/network retries will create duplicate invoices/records/side effects.
   Rule: 103

7. **Never return ORM entities (`AdminMembersEnquiriesEnquiryEntity`, `AdminMembersEnquiriesFollowUpEntity`) from services or controllers; map to domain/response objects first.**
   Consequence: A column rename or lazy relation leaks into API responses and breaks the frozen contract.
   Rule: 89
