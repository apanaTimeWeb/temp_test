# Manager settings-branch-info Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or `@Module` from sibling sub-modules (`settings-help-support`, `settings-security`).**
   Rule: `0A.2`, Gate 3.

2. **Never create `manager-settings/common/`, `manager-settings/shared/` or loose files at the domain root.**
   Rule: `0A.2`, Critical Structure Gate.

3. **Never allow cross-branch read or update by trusting `query.branchId` or `dto.branchId` over verified JWT `actorBranchId`.**
   Cross-branch mismatch must throw `403 FORBIDDEN`.
   Rule: `0G`, `83`.

4. **Never log, audit, or emit raw `wifiPassword`, `supportEmail`, `supportPhone`, or secrets in `audit_logs`, `outbox_events`, or `?format=rag`.**
   Only record `wifiPasswordChanged: boolean` in audit/outbox payloads.
   Rule: `17`, `117`.

5. **Never place SQL or ORM query builders inside controllers or services, and never skip `revision = revision + 1` on `admin_branch_settings` updates.**
   Rule: `7`, `89`, `ADR-001`.

6. **Never exceed live PG column widths (`wifi_password varchar(120)`, `wifi_ssid varchar(120)`, `wifi_frequency varchar(80)`, `support_email varchar(254)`).**
   Rule: `ADR-001`.
