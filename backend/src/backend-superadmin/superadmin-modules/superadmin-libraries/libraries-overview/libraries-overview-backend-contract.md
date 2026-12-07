# Libraries Overview backend contract

The screen at `frontend/src/app/frontend_superadmin/superadmin_libraries/libraries_overview` defines the target behavior. The 15 sample records in `mocks/fixtures`, `SuperadminLibrariesOverviewTypes.ts`, the page client and its panel components establish the required fields and interactions. The hook currently keeps fixtures in React state. The backend is partially implemented.

## Directory reads

Paths below are relative to `/api/v1/superadmin/libraries/directory`.

| GET path | Runtime permission | Returned fields |
| --- | --- | --- |
| Directory root | LIST | id, revision, code, name, city, status |
| `/plans` | LIST and READ_PLAN_DIRECTORY | Directory fields, location, joinedAt, current plan metadata and nextRenewal |
| `/:libraryId/organization` | READ_ORGANIZATION | id, revision, owner, email, phone, gstNumber |

Lists use page 1–10,000 and limit 1–100. Both return numbered pagination metadata. The plan directory accepts the screen's plan and status filter labels case-insensitively, including `all`. Search covers library name, city/state, code and owner. Nonempty search also requires SEARCH_OWNER and records an audit event. Organization reads audit successful disclosures. Unknown organizations return 404 after authorization.

The first fixture displays Lucknow, Uttar Pradesh. The backend joins city and state, using city alone when state is absent. The backend currently interprets joinedAt as the UTC creation date of the library record. The subscription renewal date is returned as a calendar date. A missing current subscription produces null plan and renewal. The GST field is the tax registration number of an Indian organization, otherwise null. Draft, trial, suspended and custom-tier records can exist outside the frontend's current enum ranges.

## Remaining screen coverage

| UI requirement | Data owner or outstanding integration |
| --- | --- |
| Branch count, branch list, seats, shifts and manager contact | Tenant-scoped branch directory and manager assignment. A platform-wide projection needs tenant authorization and a registered read path. |
| Student count | Tenant membership records. The registered tenant schema currently contains branches and manager assignments. |
| Lifetime revenue | User-defined as platform subscription payments collected from the library less settled refunds, lifetime. Use a currency-specific minor-unit total. Current payment-receipt and credit-note entities are conditional. A credit note or generic journal reversal alone does not establish cash refunded. |
| Admin panel flag and per-manager module toggles | Feature entitlement and access policy owners. Browser booleans are inputs to an authorized command. |
| Editing, Active/Maintenance toggle, cloning, provisioning, branch and module changes | The preview mutates local state. Internal draft commands exist. These HTTP write workflows and frontend integration remain pending. |

## Registration and verification

The host registers the read module when `PLANS_HOST_CONFIG_JSON.platform.libraries` supplies unique createPermission, replacePermission, listPermission, detailPermission, planDirectoryPermission and organizationReadPermission keys. ownerSearchPermission enables the additional authorization check for search. Configure existing permission keys and grant only those required by each role. The host readiness check verifies the required columns and configured permissions.

Build from backend with `node node_modules/typescript/bin/tsc -p tsconfig.plans-host.json`. The directory HTTP tests exercise Nest routing. The opt-in host test requires a new empty disposable PostgreSQL database and isolated Redis. It runs master migrations, seeds synthetic grants, starts the actual host, and verifies populated and empty reads, audit, permission denial, filters, renewal and session revocation. See `overview-tests/integration/superadmin-libraries-overview-host.test.mjs` for its environment contract.
