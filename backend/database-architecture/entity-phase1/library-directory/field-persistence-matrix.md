# Library directory field-level proposal

No physical columns approved. Owner decisions pending.

## LibraryDirectoryRow
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api.ts:13-20`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| id | string | libraries.id | SERVER_ID | UUID proposed; frontend only string |
| revision | number | libraries.revision | CONCURRENCY | Nonnegative integer proposed; If-Match |
| code | string | libraries.code | PERSISTED | Scope and normalization require owner approval |
| name | string | libraries.name | PERSISTED | Directory write validation not supplied |
| city | string | libraries.city | PERSISTED | Directory write validation not supplied |
| status | string | libraries.status | PERSISTED | Do not collapse tenant suspension or trial into Active |

## SuperadminBranchRecord
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts:22-34`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| id | string | branches.id | SERVER_ID | Tenant owner; fixture ID not authoritative |
| name | string | branches.name | PERSISTED | Tenant owner |
| code | string | branches.code | PERSISTED | Unique within gym proposed |
| city | string | branches.city | PERSISTED | Tenant owner |
| address | string | branches.address | PERSISTED | Tenant owner |
| seats | number | branches.capacity | PROJECTION_OR_PERSISTED | Distinguish configured capacity vs actual seat count |
| shifts | number | tenant shift owner | PROJECTION | No extra SA shifts table |
| managerName | string? | users.display_name; branch_manager_assignments | PROJECTION | Resolve authorized assigned manager |
| managerPhone | string? | users.phone; branch_manager_assignments | PROJECTION | Sensitive contact projection |
| managerEmail | string? | users.email; branch_manager_assignments | PROJECTION | Sensitive contact projection |
| status | 'Active' / 'Maintenance' / 'Opening Soon' | branches.status | PERSISTED | Different wizard vocabulary; no silent mapping |

## SuperadminLibrariesLibrary
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes.ts:36-54`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| id | string | libraries.id | SERVER_ID | Never client-generated tenant code |
| name | string | libraries.name | PERSISTED | Render code separately, do not persist display concatenation |
| location | string | libraries.city; libraries.state; libraries.address | PROJECTION | City vs free-text location unresolved |
| branches | number | branches | PROJECTION | Count authorized branch records |
| students | number | tenant member owner | PROJECTION | Count definition pending; no fixture count |
| status | SuperadminLibrariesStatus | libraries.status | PERSISTED | Active/Maintenance view, distinct provisioning and lifecycle states |
| plan | SuperadminLibrariesPlan | saas_subscriptions; saas_plans | PROJECTION | Plan identity not free-text mutation |
| owner | string | libraries.owner_name | PERSISTED | Ownership label not access grant |
| email | string | libraries.contact_email | PERSISTED | Contact vs login identity distinct |
| phone | string | libraries.contact_phone | PERSISTED | Contact vs login identity distinct |
| gstNumber | string | libraries.tax_registration_number | PERSISTED | No fixture GST number |
| revenue | number | ledger_entries; platform_invoices | PROJECTION | LTV calculation and currency/units pending |
| joinedAt | string | libraries.created_at | PROJECTION | Registration vs provisioning time pending |
| nextRenewal | string | saas_subscriptions.renewal_date | PROJECTION | No fabricated renewal date |
| adminPanelEnabled | boolean? | platform_feature_defaults; tenant_feature_overrides; core:authorization | OWNER_DECISION | Server policy, not permission implied by switch |
| branchList | SuperadminBranchRecord[]? | branches; branch_manager_assignments | PROJECTION | No embedded duplicate branch truth |
| managerModules | Record<string,boolean>? | tenant_feature_overrides; core:authorization | OWNER_DECISION | Feature policy vs permission semantics |

## LibraryOrganizationDetails
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes.ts:4-20`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| libraryName | string | libraries.name | PERSISTED | Full wizard payload not sent |
| libraryCode | string | libraries.code | PERSISTED | User-entered code vs generated tenant ID conflict |
| legalBusinessName | string | libraries.legal_business_name | PERSISTED | Separate legal/display identity |
| ownerName | string | libraries.owner_name | PERSISTED | No inferred user role |
| contactNumber | string | libraries.contact_phone | PERSISTED | Contact not login identity |
| emailAddress | string | libraries.contact_email | PERSISTED | Validate on approved contract |
| address | string | libraries.address | PERSISTED | Protected contact details |
| city | string | libraries.city | PERSISTED | Required for minimal POST |
| state | string | libraries.state | PERSISTED | Directory POST omits |
| pincode | string | libraries.postal_code | PERSISTED | Text preserves leading zeros |
| country | string | libraries.country_code | OWNER_DECISION | Free-text country vs code needs translation |
| logoUrl | string? | approved asset reference | OWNER_DECISION | No asset upload contract; do not trust arbitrary URL |
| website | string? | libraries.website_url (proposed amendment) | OWNER_DECISION | No current column or live wizard payload; URL validation |
| timeZone | string | libraries.timezone | PERSISTED | Directory POST lacks timezone; default must be approved |
| status | 'Active' / 'Trial' / 'Suspended' | libraries.status | OWNER_DECISION | Business lifecycle distinct from DB readiness |

## LibraryMainAdminAccount
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes.ts:22-31`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| adminName | string | users.display_name | PERSISTED | Core identity |
| adminEmail | string | users.email | PERSISTED | Case/uniqueness policy pending |
| mobileNumber | string | users.phone | PERSISTED | Protected contact |
| loginId | string | users.username | OWNER_DECISION | Login identifier mapping and uniqueness pending |
| role | 'Library Admin' | role_user_assignments; roles | OWNER_DECISION | Server-authorized role mapping, not client-controlled privilege |
| passwordSetupMethod | 'secure_invitation_link' | user_invitations | REQUEST_ONLY | No password plaintext; actual invitation lifecycle pending |
| mfaEnforced | boolean | security_mfa_policies; core:authorization | OWNER_DECISION | Policy not proof of MFA enrollment |
| status | 'Invited' / 'Active' / 'Suspended' | users.status; user_invitations | OWNER_DECISION | Separate invite and identity state |

## LibraryBranchCreationItem
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes.ts:33-57`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| id | string | branches.id | REQUEST_ONLY | Browser draft ID; server generates persisted ID |
| branchName | string | branches.name | PERSISTED | Tenant owner |
| branchCode | string | branches.code | PERSISTED | Owner code validation |
| branchAddress | string | branches.address | PERSISTED | Tenant owner |
| contactNumber | string | branches.phone | PERSISTED | Branch contact not manager phone |
| branchEmail | string | branches.email | PERSISTED | Branch contact not manager email |
| branchManager | string | branch_manager_assignments; users | OWNER_DECISION | Display name cannot authorize assignment |
| openingDate | string | branches.opening_date | PERSISTED | Date parsing/semantics pending |
| workingHours | string | branches.working_hours | OWNER_DECISION | Structured scheduling contract pending |
| weeklyHolidays | string | branches.weekly_holidays | OWNER_DECISION | Structured calendar contract pending |
| logoUrl | string? | approved branch asset owner | OWNER_DECISION | No supplied upload endpoint |
| status | 'Active' / 'Setup' / 'Maintenance' | branches.status | OWNER_DECISION | Reconcile branch status vocabulary |
| allowedModules.lockers | boolean | tenant_feature_overrides | OWNER_DECISION | Server feature key and scope |
| allowedModules.members | boolean | tenant_feature_overrides | OWNER_DECISION | Server feature key and scope |
| allowedModules.seats | boolean | tenant_feature_overrides | OWNER_DECISION | Server feature key and scope |
| allowedModules.finance | boolean | tenant_feature_overrides | OWNER_DECISION | Server feature key and scope |
| allowedModules.accounts | boolean | tenant_feature_overrides | OWNER_DECISION | Server feature key and scope |
| allowedModules.communication | boolean | tenant_feature_overrides | OWNER_DECISION | Server feature key and scope |
| capacitySeats | number | branches.capacity | PERSISTED | Nonnegative capacity; not actual allocated seats |
| hasAirConditioning | boolean | tenant branch configuration owner | OWNER_DECISION | Potential branch extension; no new table implied |
| hasLockers | boolean | tenant branch configuration owner | OWNER_DECISION | Capability not locker inventory |

## LibraryProvisioningPlan
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes.ts:59-64`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| planId | string | saas_plans.id | PROJECTION | Default plan fixture is not authorized plan selection |
| planName | string | saas_plans.name | PROJECTION | Read selected plan |
| maxBranches | number | saas_plans.branch_limit | PROJECTION | Enforce by owner, not client |
| monthlyFee | number | saas_plans.monthly_minor; currency | PROJECTION | No direct conversion without unit contract |

## LibraryProvisioningResult
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes.ts:66-75`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| tenantId | string | libraries.id | SERVER_ID | Server generated and canonical |
| libraryCode | string | libraries.code | PROJECTION | Return persisted code |
| adminEmail | string | users.email; user_invitations.recipient_email | PROJECTION | Authorized recipient only |
| invitationUrl | string | user_invitations | EPHEMERAL_SECRET | Construct server-side only; not logged or persisted raw |
| invitationToken | string | user_invitations.token_digest | EPHEMERAL_SECRET | Raw token not stored; response exposure requires contract |
| provisionedAt | string | tenant_database_registries.verified_at; tenant_provisioning_attempts.occurred_at | PROJECTION | Actual server time, define semantics |
| branchesCreatedCount | number | branches; provisioning history | PROJECTION | Actual successful operations, not requested count |
| status | 'provisioned' / 'activation_pending' | tenant_database_registries.status; user_invitations | OWNER_DECISION | Do not conflate database readiness and invite activation |

## Preview edit schema
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema.ts:7-15`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| name | string trimmed 1-120 | libraries.name | PREVIEW_VALIDATION | Not approved directory PUT |
| owner | string trimmed 1-120 | libraries.owner_name | PREVIEW_VALIDATION | Not approved directory PUT |
| email | string email max254 | libraries.contact_email | PREVIEW_VALIDATION | Not approved directory PUT |
| phone | string max32 | libraries.contact_phone | PREVIEW_VALIDATION | Not approved directory PUT |
| gstNumber | string max32 | libraries.tax_registration_number | PREVIEW_VALIDATION | Not approved directory PUT |
| location | string trimmed 1-120 | libraries.city; libraries.state | PREVIEW_VALIDATION | Not approved directory PUT |
| plan | Starter / Pro / Enterprise | saas_plans; saas_subscriptions | OWNER_DECISION | Subscription change not authorized by profile editor |

## Impersonation inputs
Evidence: `app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesImpersonateModal.tsx:20-39`

| Field | Frontend type | Candidate authority | Disposition | Decision |
| --- | --- | --- | --- | --- |
| reason | string | support_access_grants.justification; audit_logs.reason | REQUEST_ONLY | Server must validate and authorize; UI value not sent |
| ticketRef | string | support_tickets.id / approved reference | REQUEST_ONLY | Resolve ticket identity; no new ticket from preview |
| library.id | string | libraries.id | REQUEST_ONLY | Target resource, never trusted tenant context |
| library.name | string | libraries.name | PROJECTION | Display only, sessionStorage not authority |
