# Manager manager-navigation Domain Forbidden Invariants

## What is NEVER allowed in this domain

1. **Never put controllers, services, repositories, DTOs or entities directly in `manager-navigation/`.**
   Consequence: breaks Domain Quarantine (Rule 0A.2 item 2).
2. **Never return fake tenant/actor identities or silent empty-success responses on missing JWT context.**
   Consequence: bypasses authentication and tenant isolation (401 fail-closed required).
3. **Never allow cross-branch `branchId` query overrides.**
   Consequence: leaks another branch's notifications or profile label (403 required).
4. **Never place business navigation controllers/services back inside `manager-core/`.**
   Consequence: violates Rule 2 (role core holds framework infrastructure only).
