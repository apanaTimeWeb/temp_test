# Active module candidate — libraries-overview (pre-freeze)

Status: BLOCKED_BY_FRONTEND_CONTRACT_CONFLICT. V6.4 Stage 1 freeze gate NOT CLEARED. No backend implementation for this module inspected or edited during this discovery batch. Exact sources below relative to app/frontend_superadmin/superadmin_libraries/libraries_overview/.

## Direct frontend API evidence
`api/superadmin_libraries_overview.api.ts` lines 12–19: LibraryDirectoryRow = id:string, revision:number, code:string, name:string, city:string, status:string. Lines 27–53: GET /api/v1/superadmin/libraries/directory -> ApiResponse<LibraryDirectoryRow[]>; POST same path -> Omit<LibraryDirectoryRow,id/revision>; PUT /api/v1/superadmin/libraries/directory/{id} same payload, If-Match revision, idempotency key. Frontend methods are observed, server not verified. Auth, exact error/status codes, pagination, ID type semantics and ownership need freeze.

## Field-level persistence mapping
| Field | Proposed authority | Type/meaning | Evidence status |
| --- | --- | --- | --- |
| id | core libraries.id | uuid candidate; frontend string not UUID proof | DIRECT_CLIENT_FIELD; NOT_FROZEN |
| revision | core libraries.revision | integer revision; If-Match | DIRECT_CLIENT_FIELD; NOT_FROZEN |
| code | core libraries.code | text; uniqueness/case scope pending | DIRECT_CLIENT_FIELD; NOT_FROZEN |
| name | core libraries.name | text; preview schema max 120 | DIRECT_CLIENT_FIELD; NOT_FROZEN |
| city | core libraries.city | text | DIRECT_CLIENT_FIELD; NOT_FROZEN |
| status | core libraries.status | frontend string; no canonical enum; hook collapses all except Maintenance to Active | DIRECT_CLIENT_FIELD; NOT_FROZEN |
| owner,email,phone,gstNumber,location,plan | libraries / subscriptions / owner contracts | preview edit schema lines 6–15; lengths 120,254,32,32,120 for relevant strings; not write payload | UI_REQUIREMENT_ONLY |
| branches,students,revenue,nextRenewal | tenant branch/member owners, ledger and subscriptions | read projections; no independent source table | UI_REQUIREMENT_ONLY |
| libraryName,libraryCode,legalBusinessName,ownerName,contactNumber,emailAddress,address,city,state,pincode,country,logoUrl,website,timeZone,status | core tenant identity/provisioning + approved asset contract | types/SuperadminLibrariesCreateAccountTypes.ts:4–20 | WIZARD_UI_ONLY |
| adminName,adminEmail,mobileNumber,loginId,role,passwordSetupMethod,mfaEnforced,status | core identity and conditional invitation/role assignment | types:23–30; no inferred credentials or grants | WIZARD_UI_ONLY |
| branches provisioning fields and allowedModules | tenant branch + feature owner | types:34–58; no SA competing table | WIZARD_UI_ONLY |
| tenantId,invitationUrl,invitationToken,provisionedAt,branchesCreatedCount,status | server-generated response of approved provisioning workflow | types:67–74; browser preview NOT real token/UUID | WIZARD_UI_ONLY |

## Conflict evidence
- Feature spec lines 39–43 states BLOCKED_BY_SUPPLIED_SCOPE and no network requests, whereas API lines 4–10 declares live available. This is a documented contradiction; not silent freeze.
- Hook lines 25–45 fills returned row with fixtures, collapses status; empty response does not clear fixture state. Lines 56–61 updateLibrary is local-only. Lines 63–68 send minimal POST. Lines 70–91 toggle status using minimal PUT then local state. Lines 94 exposes error:null. UI cannot establish complete persisted data or failure semantics.
- Create wizard component lines 81–99 uses a browser timeout and generateProvisioningPayload; utility lines 65–116 creates synthetic tenant/invitation IDs and sample revenue, students, branch details. Server MUST NOT reuse those values as authorization, monetary or tenant authority.
- Edit schema max lengths/validation apply to preview only; no authoritative backend contract. No full wizard create API, branch provisioning API, role grant, auth/session issuance or secure invitation provider verified.

## Decision gate
Propose core canonical library ID (UUID) and directory projection over approved owner. Approve core tenant registry, unique library code semantics, exact status enum, revisions, trusted actor authorization, and separate resumable server provisioning/invitation contract. No change to frontend fields or existing API names without mutual approval. No business table implemented or frozen.
