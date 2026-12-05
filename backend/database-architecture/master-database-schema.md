# MASTER_DB — proposed column specifications

No schema is approved or deployed. All nullable/default/type/enum/length/uniqueness proposals require owner review. Every non-base field maps to the listed frontend or rule requirement, not a verified database column. JSONB nested schema and money unit conversion remain pending.

## users

Owner: core:identity (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_users/users_directory/page.tsx; api/superadmin_users_directory.api.ts:12-17; types/SuperadminUsersDirectoryTypes.ts:19.

Global identity owner proposed; no plaintext password. Unique email/login policy needs approval.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| display_name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| email | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| username | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| phone | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| password_hash | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_users","foreignKeys":[],"unique":[{"name":"UQ_users_email","columns":["email"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_users_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_users_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_users_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## libraries

Owner: core:tenant-registry (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_libraries/libraries_overview/page.tsx; api/superadmin_libraries_overview.api.ts:13-19; types/SuperadminLibrariesCreateAccountTypes.ts:4.

Canonical tenant name proposed; gymId vs libraryId mapping pending; not duplicate gyms/tenants.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| code | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| city | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| state | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| address | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| postal_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| country_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| legal_business_name | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| owner_name | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| contact_email | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| contact_phone | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| tax_registration_number | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| timezone | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_libraries","foreignKeys":[],"unique":[{"name":"UQ_libraries_code","columns":["code"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_libraries_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_libraries_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_libraries_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## tenant_database_registries

Owner: core:tenant-registry (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_libraries/libraries_overview/page.tsx; Rule 39 lifecycle and provisioning.

One database per library; no credentials; trusted DataSource routing.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| database_identifier | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| schema_version | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provisioning_attempt_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| backup_policy_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| verified_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_tenant_database_registries","foreignKeys":[{"from":"tenant_database_registries","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"ONE_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_tenant_database_registries_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_tenant_database_registries_library_id","columns":["library_id"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"},{"name":"UQ_tenant_database_registries_database_identifier","columns":["database_identifier"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_tenant_database_registries_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_tenant_database_registries_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_database_registries_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_database_registries_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## tenant_provisioning_attempts

Owner: core:tenant-registry (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_libraries/libraries_overview/page.tsx; Rule 39 lifecycle; types/SuperadminLibrariesCreateAccountTypes.ts:66.

Append-only provisioning transitions.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| attempt_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| stage | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| occurred_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| error_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_tenant_provisioning_attempts","foreignKeys":[{"from":"tenant_provisioning_attempts","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_tenant_provisioning_attempts_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_tenant_provisioning_attempts_attempt_id_stage_occurred_at","columns":["attempt_id","stage","occurred_at"],"semantics":"FULL_UNIQUENESS"}],"checks":[]}

**Index candidates:** [{"name":"IDX_tenant_provisioning_attempts_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_provisioning_attempts_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_provisioning_attempts_occurred_at","columns":["occurred_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_provisioning_attempts_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## library_profiles

Owner: libraries-profile-configuration (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/page.tsx; api/superadmin_libraries_profile_configuration.api.ts:15-20.

Conditional 1:1 profile extension OR use canonical libraries; never duplicate mutable email/timezone.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| display_name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| contact_email | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| timezone | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_library_profiles","foreignKeys":[{"from":"library_profiles","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"ONE_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_library_profiles_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_library_profiles_library_id","columns":["library_id"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_library_profiles_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_library_profiles_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_library_profiles_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## onboarding_setups

Owner: libraries-onboarding-setup (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/page.tsx; api/superadmin_libraries_onboarding_setup.api.ts:15-26; schemas/SuperadminLibrariesOnboardingSetupSchema.ts:6-36.

Draft only. Shift/seat/member plan authority remains tenant-owned.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| address | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| city | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| gst | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| seat_count | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| seat_prefix | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| shift_draft | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| plan_draft | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| workflow_view | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_onboarding_setups","foreignKeys":[{"from":"onboarding_setups","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_onboarding_setups_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_onboarding_setups_rule_1","expression":"seat_count>=0"},{"name":"CHK_onboarding_setups_rule_2","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_onboarding_setups_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_onboarding_setups_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## roles

Owner: core:authorization (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_users/users_roles_permissions/page.tsx; api/superadmin_users_roles_permissions.api.ts:12-16; types/SuperadminRolesPermissionsManagementTypes.ts:33.

Platform roles only; tenant RBAC ownership unresolved.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| role_category | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| scope | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| is_system_role | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| temporary_expiry_allowed | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_roles","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_roles_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_roles_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## permissions

Owner: core:authorization (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_users/users_roles_permissions/page.tsx; types/SuperadminRolesPermissionsManagementTypes.ts:88-99; Rule 83.

Permission catalog may be code-based; no UI-derived grants.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| permission_key | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| module_key | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| action_key | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_permissions","foreignKeys":[],"unique":[{"name":"UQ_permissions_permission_key","columns":["permission_key"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[]}

**Index candidates:** [{"name":"IDX_permissions_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## permission_role_assignments

Owner: core:authorization (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_users/users_roles_permissions/page.tsx; types/SuperadminRolesPermissionsManagementTypes.ts:33-44,88-99.

Explicit many-to-many.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| role_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| permission_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_permission_role_assignments","foreignKeys":[{"from":"permission_role_assignments","column":"role_id","to":"roles","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_permission_role_assignments_roles_role_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"permission_role_assignments","column":"permission_id","to":"permissions","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_permission_role_assignments_permissions_permission_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_permission_role_assignments_role_id_permission_id","columns":["role_id","permission_id"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[]}

**Index candidates:** [{"name":"IDX_permission_role_assignments_role_id","columns":["role_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_permission_role_assignments_permission_id","columns":["permission_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_permission_role_assignments_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## role_user_assignments

Owner: core:authorization (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_users/users_roles_permissions/page.tsx; types/SuperadminRolesPermissionsManagementTypes.ts:66-85; users_directory/types/SuperadminUsersDirectoryTypes.ts:19.

Nullable scope uniqueness and temporary grant expiry require owner approval.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| role_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| user_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| branch_ref_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| expires_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_role_user_assignments","foreignKeys":[{"from":"role_user_assignments","column":"role_id","to":"roles","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_role_user_assignments_roles_role_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"role_user_assignments","column":"user_id","to":"users","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_role_user_assignments_users_user_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"role_user_assignments","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_role_user_assignments_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_role_user_assignments_rule_1","expression":"branch_ref_id IS NULL OR library_id IS NOT NULL"}]}

**Index candidates:** [{"name":"IDX_role_user_assignments_role_id","columns":["role_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_role_user_assignments_user_id","columns":["user_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_role_user_assignments_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_role_user_assignments_branch_ref_id","columns":["branch_ref_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_role_user_assignments_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_role_user_assignments_expires_at","columns":["expires_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## user_sessions

Owner: core:identity (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_security/security_active_sessions/page.tsx; api/superadmin_security_active_sessions.api.ts:12-18; users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes.ts:46-54.

No raw token; subjectId mapping pending. SA sessions adapter is read-only.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| user_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| device | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| last_seen_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| started_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| expires_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revoked_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| session_token_hash | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_user_sessions","foreignKeys":[{"from":"user_sessions","column":"user_id","to":"users","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_user_sessions_users_user_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_user_sessions_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_user_sessions_user_id","columns":["user_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_user_sessions_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_user_sessions_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_user_sessions_expires_at","columns":["expires_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## user_login_attempts

Owner: core:identity (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_users/users_roles_permissions/page.tsx; types/SuperadminRolesPermissionsManagementTypes.ts:56-64.

Unknown subject may be null; PII retention approval.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| user_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| occurred_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| ip_address | inet | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| device | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| browser | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| failure_reason | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_user_login_attempts","foreignKeys":[{"from":"user_login_attempts","column":"user_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_user_login_attempts_users_user_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_user_login_attempts_user_id","columns":["user_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_user_login_attempts_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_user_login_attempts_occurred_at","columns":["occurred_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_user_login_attempts_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## user_mfa_enrollments

Owner: core:identity (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_security/security_mfa/page.tsx; types/SuperadminSecurityMfaPolicyPanelsComponentTypes.ts:7-17.

Secret in approved encrypted custody; no plaintext recovery codes.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| user_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| method | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| enrolled_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| last_verified_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| secret_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_user_mfa_enrollments","foreignKeys":[{"from":"user_mfa_enrollments","column":"user_id","to":"users","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_user_mfa_enrollments_users_user_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_user_mfa_enrollments_user_id_method","columns":["user_id","method"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[]}

**Index candidates:** [{"name":"IDX_user_mfa_enrollments_user_id","columns":["user_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_user_mfa_enrollments_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_user_mfa_enrollments_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## saas_plans

Owner: plans-pricing-catalog (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/page.tsx; api/superadmin_plans_pricing_catalog.api.ts:12-19; types/SuperadminPlansPricingCatalogTypes.ts:33-57.

Optional UI-only fields pending. Storage units and tier rules unresolved.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| monthly_minor | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| yearly_minor | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| half_yearly_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| branch_limit | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| member_limit | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| admin_limit | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| staff_limit | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| storage_limit_bytes | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sms_credits | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| whatsapp_credits | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| api_access | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| export_access | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| advanced_reports | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| backup_policy | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| support_level | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| free_trial | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| trial_days | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| tier_type | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| active | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_saas_plans","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_saas_plans_rule_1","expression":"monthly_minor>=0"},{"name":"CHK_saas_plans_rule_2","expression":"yearly_minor>=0"},{"name":"CHK_saas_plans_rule_3","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_saas_plans_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## saas_promotions

Owner: plans-promotions (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_plans/plans_promotions/page.tsx; api/superadmin_plans_promotions.api.ts:12-17; types/SuperadminPlansPromotionsTypes.ts:25-34.

Discount, applicability/redemption lifecycle pending. Do not infer formatted discount strings.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| code | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| active | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| discount_kind | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| discount_amount_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| discount_percent | numeric(7,4) | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| expires_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| max_uses | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_saas_promotions","foreignKeys":[],"unique":[{"name":"UQ_saas_promotions_code","columns":["code"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_saas_promotions_rule_1","expression":"revision>=0"},{"name":"CHK_saas_promotions_rule_2","expression":"max_uses IS NULL OR max_uses>=0"}]}

**Index candidates:** [{"name":"IDX_saas_promotions_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_saas_promotions_expires_at","columns":["expires_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## saas_subscriptions

Owner: subscriptions-overview (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/page.tsx; api/superadmin_subscriptions_overview.api.ts:13-26; subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api.ts:12-19.

Overview uses tenant/plan strings and mrr; active-subscriber exposes IDs. Freeze mapping, currency and lifecycle.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| plan_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| billing_cycle | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| starts_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| expires_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| renewal_date | date | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| recurring_amount_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| grace_period_days | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| auto_renewal | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| discount_percent | numeric(7,4) | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_saas_subscriptions","foreignKeys":[{"from":"saas_subscriptions","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_saas_subscriptions_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"saas_subscriptions","column":"plan_id","to":"saas_plans","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_saas_subscriptions_saas_plans_plan_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_saas_subscriptions_rule_1","expression":"expires_at IS NULL OR expires_at>=starts_at"},{"name":"CHK_saas_subscriptions_rule_2","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_saas_subscriptions_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_saas_subscriptions_plan_id","columns":["plan_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_saas_subscriptions_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_saas_subscriptions_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_saas_subscriptions_expires_at","columns":["expires_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## platform_invoices

Owner: billing-invoices (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx; api/superadmin_billing_invoices.api.ts:17-34; types/SuperadminBillingInvoicesTypes.ts:20-53.

Tenant/subscription links and invoice numbering scope pending; balances from ledger, not direct mutation.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| subscription_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| invoice_number | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| amount_minor | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| payment_status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| issued_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| due_date | date | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| subtotal_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| discount_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| tax_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| billing_name | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| billing_address | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| tax_registration_number | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| contact_email | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| contact_phone | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_platform_invoices","foreignKeys":[{"from":"platform_invoices","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_platform_invoices_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"platform_invoices","column":"subscription_id","to":"saas_subscriptions","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_platform_invoices_saas_subscriptions_subscription_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_platform_invoices_invoice_number","columns":["invoice_number"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_platform_invoices_rule_1","expression":"amount_minor>=0"},{"name":"CHK_platform_invoices_rule_2","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_platform_invoices_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_platform_invoices_subscription_id","columns":["subscription_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_platform_invoices_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_platform_invoices_issued_at","columns":["issued_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## platform_invoice_items

Owner: billing-invoices (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx; types/SuperadminBillingInvoicesTypes.ts:12-18,20-53.

Line items UI-only; rounding, tax and finalization contract pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| invoice_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| quantity | numeric(18,4) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| unit_rate_minor | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| line_amount_minor | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sac_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_platform_invoice_items","foreignKeys":[{"from":"platform_invoice_items","column":"invoice_id","to":"platform_invoices","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_platform_invoice_items_platform_invoices_invoice_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_platform_invoice_items_rule_1","expression":"quantity>0"},{"name":"CHK_platform_invoice_items_rule_2","expression":"unit_rate_minor>=0"},{"name":"CHK_platform_invoice_items_rule_3","expression":"line_amount_minor>=0"}]}

**Index candidates:** [{"name":"IDX_platform_invoice_items_invoice_id","columns":["invoice_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_platform_invoice_items_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## ledger_accounts

Owner: core:platform-financial-ledger (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx; Rule 119; types/SuperadminBillingInvoicesTypes.ts:55-68.

Approve accounting chart and owner first.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| account_code | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| account_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_ledger_accounts","foreignKeys":[{"from":"ledger_accounts","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_ledger_accounts_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_ledger_accounts_account_code_currency","columns":["account_code","currency"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[]}

**Index candidates:** [{"name":"IDX_ledger_accounts_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_ledger_accounts_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_ledger_accounts_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## ledger_journals

Owner: core:platform-financial-ledger (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx; Rule 119 atomic balanced journal; Rule 109.

Header candidate; atomic balance per currency, correction by reversal only.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| journal_reference | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| occurred_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| source_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| source_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reversal_of_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_ledger_journals","foreignKeys":[{"from":"ledger_journals","column":"reversal_of_id","to":"ledger_journals","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_ledger_journals_ledger_journals_reversal_of_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_ledger_journals_journal_reference","columns":["journal_reference"],"semantics":"FULL_UNIQUENESS"}],"checks":[]}

**Index candidates:** [{"name":"IDX_ledger_journals_reversal_of_id","columns":["reversal_of_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_ledger_journals_occurred_at","columns":["occurred_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_ledger_journals_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## ledger_entries

Owner: core:platform-financial-ledger (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx; Rule 119 journal_id/account_id/direction/amount_minor_units.

Financial authority NOT_VERIFIED. Master SaaS ledger only; tenant ledger separate owner. Equal debit/credit, currency consistency, append-only.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| journal_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| account_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| direction | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| amount_minor_units | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_ledger_entries","foreignKeys":[{"from":"ledger_entries","column":"journal_id","to":"ledger_journals","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_ledger_entries_ledger_journals_journal_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"ledger_entries","column":"account_id","to":"ledger_accounts","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_ledger_entries_ledger_accounts_account_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_ledger_entries_rule_1","expression":"direction IN ('DEBIT','CREDIT')"},{"name":"CHK_ledger_entries_rule_2","expression":"amount_minor_units>0"}]}

**Index candidates:** [{"name":"IDX_ledger_entries_journal_id","columns":["journal_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_ledger_entries_account_id","columns":["account_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_ledger_entries_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## payment_transaction_receipts

Owner: billing-invoices (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx; types/SuperadminBillingInvoicesTypes.ts:55-68.

Provider receipt conditional; current transactions tab derives invoices. No new API/provider authority.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| invoice_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| journal_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provider_reference | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| payment_method | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provider_key | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| amount_minor | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| fee_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| occurred_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_payment_transaction_receipts","foreignKeys":[{"from":"payment_transaction_receipts","column":"invoice_id","to":"platform_invoices","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_payment_transaction_receipts_platform_invoices_invoice_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"payment_transaction_receipts","column":"journal_id","to":"ledger_journals","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_payment_transaction_receipts_ledger_journals_journal_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_payment_transaction_receipts_rule_1","expression":"amount_minor>=0"}]}

**Index candidates:** [{"name":"IDX_payment_transaction_receipts_invoice_id","columns":["invoice_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_payment_transaction_receipts_journal_id","columns":["journal_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_payment_transaction_receipts_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_payment_transaction_receipts_occurred_at","columns":["occurred_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_payment_transaction_receipts_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## feature_definitions

Owner: core:feature-governance (NOT_VERIFIED). Scope: MASTER_GLOBAL. Evidence: app/frontend_superadmin/superadmin_features/features_overview/page.tsx; types/superadmin_features_overview.types.ts:7-16.

May be code registry; no unverified endpoint grants.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| feature_key | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| category | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| minimum_plan_tier | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| endpoint_patterns | jsonb | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_feature_definitions","foreignKeys":[],"unique":[{"name":"UQ_feature_definitions_feature_key","columns":["feature_key"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[]}

**Index candidates:** [{"name":"IDX_feature_definitions_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## platform_feature_defaults

Owner: features-overview (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_features/features_overview/page.tsx; types/superadmin_features_overview.types.ts:18-24.

Plan entitlements vs named tiers must reconcile; shared enforcement core.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| feature_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| platform_default | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| starter_plan_allowed | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| professional_plan_allowed | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| enterprise_plan_allowed | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_platform_feature_defaults","foreignKeys":[{"from":"platform_feature_defaults","column":"feature_id","to":"feature_definitions","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"ONE_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_platform_feature_defaults_feature_definitions_feature_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_platform_feature_defaults_feature_id","columns":["feature_id"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_platform_feature_defaults_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_platform_feature_defaults_feature_id","columns":["feature_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_platform_feature_defaults_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## tenant_feature_overrides

Owner: features-tenant-overrides (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_features/features_overview/page.tsx; types/superadmin_features_overview.types.ts:26-39.

Branch UUID logical; authorize targets, active unique scope pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| branch_ref_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| feature_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| override_status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| updated_by_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| expires_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_tenant_feature_overrides","foreignKeys":[{"from":"tenant_feature_overrides","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_tenant_feature_overrides_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"tenant_feature_overrides","column":"feature_id","to":"feature_definitions","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_tenant_feature_overrides_feature_definitions_feature_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"tenant_feature_overrides","column":"updated_by_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_tenant_feature_overrides_users_updated_by_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_tenant_feature_overrides_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_feature_overrides_branch_ref_id","columns":["branch_ref_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_feature_overrides_feature_id","columns":["feature_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_feature_overrides_updated_by_id","columns":["updated_by_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_feature_overrides_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_tenant_feature_overrides_expires_at","columns":["expires_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## quota_requests

Owner: usage-quota-requests (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_usage/usage_quota_requests/page.tsx; types/SuperadminUsageQuotaRequestsTypes.ts:16-40.

State transition, units, actual quota authority and add-on billing pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| resource_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| current_usage | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| current_limit | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| requested_limit | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| unit | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| business_justification | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| submitted_by_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| submitted_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reviewed_by_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reviewed_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| review_notes | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| rejection_reason | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| addon_fee_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_quota_requests","foreignKeys":[{"from":"quota_requests","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_quota_requests_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"quota_requests","column":"submitted_by_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_quota_requests_users_submitted_by_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"quota_requests","column":"reviewed_by_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_quota_requests_users_reviewed_by_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_quota_requests_rule_1","expression":"current_usage>=0"},{"name":"CHK_quota_requests_rule_2","expression":"current_limit>=0"},{"name":"CHK_quota_requests_rule_3","expression":"requested_limit>=0"}]}

**Index candidates:** [{"name":"IDX_quota_requests_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_quota_requests_submitted_by_id","columns":["submitted_by_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_quota_requests_reviewed_by_id","columns":["reviewed_by_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_quota_requests_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_quota_requests_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## security_ip_rules

Owner: security-ip-firewall (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_security/security_ip_firewall/page.tsx; api/superadmin_security_ip_firewall.api.ts:12-18,30-34.

CIDR normalization and rule precedence pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| ip_range | cidr | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| rule_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| added_by_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_security_ip_rules","foreignKeys":[{"from":"security_ip_rules","column":"added_by_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_security_ip_rules_users_added_by_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_security_ip_rules_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_security_ip_rules_added_by_id","columns":["added_by_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_security_ip_rules_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## security_login_policies

Owner: security-login-security (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_security/security_login_security/page.tsx; api/superadmin_security_login_security.api.ts:12-18,30-36.

Confirm units; settings_general securityPolicy must delegate to canonical owner.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| max_failed | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| lock_duration_minutes | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| session_timeout_minutes | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| force_logout | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_security_login_policies","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_security_login_policies_rule_1","expression":"max_failed>0"},{"name":"CHK_security_login_policies_rule_2","expression":"lock_duration_minutes>=0"},{"name":"CHK_security_login_policies_rule_3","expression":"session_timeout_minutes>0"},{"name":"CHK_security_login_policies_rule_4","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_security_login_policies_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## security_password_policies

Owner: security-password-policy (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_security/security_password_policy/page.tsx; api/superadmin_security_password_policy.api.ts:12-18,30-36.

General settings overlap; single canonical policy.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| require_upper | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| require_symbol | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| require_numbers | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| min_length | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| expiry_days | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_security_password_policies","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_security_password_policies_rule_1","expression":"min_length>0"},{"name":"CHK_security_password_policies_rule_2","expression":"expiry_days>=0"},{"name":"CHK_security_password_policies_rule_3","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_security_password_policies_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## security_mfa_policies

Owner: security-mfa (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_security/security_mfa/page.tsx; api/superadmin_security_mfa.api.ts:12-18,30-36; types/SuperadminSecurityMfaPolicyPanelsComponentTypes.ts:19.

Policy only, identity core owns enrollment and secret.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| enabled | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| method | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| enforce_superadmins_only | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| grace_period_days | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| require_for_admins | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| step_up_auth | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_security_mfa_policies","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_security_mfa_policies_rule_1","expression":"grace_period_days>=0"},{"name":"CHK_security_mfa_policies_rule_2","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_security_mfa_policies_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## security_threat_records

Owner: security-threats (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_security/security_threats/page.tsx; api/superadmin_security_threats.api.ts:12-18,30-31.

Incident workflow distinct from immutable audit.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| category | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| severity | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| detected_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_security_threat_records","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_security_threat_records_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_security_threat_records_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_security_threat_records_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_security_threat_records_detected_at","columns":["detected_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## backup_schedules

Owner: backup-operations (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_backup_operations/page.tsx; types/superadmin_data_backup_operations.types.ts:4-17.

Storage/key custody approval; last run derived.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| frequency | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| cron_expression | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| scope | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| storage_target | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| retention_days | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| encryption_standard | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| is_active | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| next_run_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_backup_schedules","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_backup_schedules_rule_1","expression":"retention_days>0"}]}

**Index candidates:** [{"name":"IDX_backup_schedules_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_backup_schedules_next_run_at","columns":["next_run_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## backup_executions

Owner: backup-operations (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_backup_operations/page.tsx; types/superadmin_data_backup_operations.types.ts:4-25; data_restore_operations/types/superadmin_data_restore_operations.types.ts:19-38.

Job metadata, not live backup authority.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| schedule_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| snapshot_label | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| scope | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| started_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| completed_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| requested_by_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_backup_executions","foreignKeys":[{"from":"backup_executions","column":"schedule_id","to":"backup_schedules","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_backup_executions_backup_schedules_schedule_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"backup_executions","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_backup_executions_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"backup_executions","column":"requested_by_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_backup_executions_users_requested_by_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_backup_executions_rule_1","expression":"completed_at IS NULL OR completed_at>=started_at"}]}

**Index candidates:** [{"name":"IDX_backup_executions_schedule_id","columns":["schedule_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_backup_executions_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_backup_executions_requested_by_id","columns":["requested_by_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_backup_executions_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_backup_executions_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## backup_snapshots

Owner: backup-operations (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_restore_operations/page.tsx; types/superadmin_data_restore_operations.types.ts:19-38.

Restore reads snapshot; no public storage credentials/URLs.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| execution_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| snapshot_number | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| scope | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| size_bytes | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sha256_checksum | char(64) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| encryption_algorithm | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| storage_ref | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| verification_status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| retention_expires_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| database_version | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| schema_migration_version | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| total_records | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_backup_snapshots","foreignKeys":[{"from":"backup_snapshots","column":"execution_id","to":"backup_executions","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_backup_snapshots_backup_executions_execution_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"backup_snapshots","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_backup_snapshots_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_backup_snapshots_snapshot_number","columns":["snapshot_number"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_backup_snapshots_rule_1","expression":"size_bytes>=0"}]}

**Index candidates:** [{"name":"IDX_backup_snapshots_execution_id","columns":["execution_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_backup_snapshots_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_backup_snapshots_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## restore_executions

Owner: restore-operations (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_restore_operations/page.tsx; types/superadmin_data_restore_operations.types.ts:54-71.

No destructive restore authority implied.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| snapshot_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| target_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| target_library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| started_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| estimated_completion_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| point_in_time | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| operator_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sandbox_isolation_verified | bool | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| audit_log_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_restore_executions","foreignKeys":[{"from":"restore_executions","column":"snapshot_id","to":"backup_snapshots","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_restore_executions_backup_snapshots_snapshot_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"restore_executions","column":"target_library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_restore_executions_libraries_target_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"restore_executions","column":"operator_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_restore_executions_users_operator_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"restore_executions","column":"audit_log_id","to":"audit_logs","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_restore_executions_audit_logs_audit_log_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_restore_executions_snapshot_id","columns":["snapshot_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_restore_executions_target_library_id","columns":["target_library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_restore_executions_operator_id","columns":["operator_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_restore_executions_audit_log_id","columns":["audit_log_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_restore_executions_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_restore_executions_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## restore_drills

Owner: restore-operations (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_data/data_restore_operations/page.tsx; types/superadmin_data_restore_operations.types.ts:40-52.

Completed drill evidence, no production access.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| snapshot_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| executed_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| duration_seconds | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| simulated_rto_minutes | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| checksum_match | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| tenant_isolation_pass | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| notes | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| operator_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_restore_drills","foreignKeys":[{"from":"restore_drills","column":"snapshot_id","to":"backup_snapshots","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_restore_drills_backup_snapshots_snapshot_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"restore_drills","column":"operator_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_restore_drills_users_operator_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_restore_drills_rule_1","expression":"duration_seconds>=0"},{"name":"CHK_restore_drills_rule_2","expression":"simulated_rto_minutes>=0"}]}

**Index candidates:** [{"name":"IDX_restore_drills_snapshot_id","columns":["snapshot_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_restore_drills_operator_id","columns":["operator_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_restore_drills_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_restore_drills_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## import_preflights

Owner: import-migration (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_import_migration/page.tsx; types/superadmin_data_import_migration.types.ts:19-38,59-66.

Possibly temporary cache rather than table. No raw uploaded data.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| entity_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| duplicate_strategy | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| file_ref | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| file_size_bytes | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| total_rows | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| valid_rows | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| invalid_rows | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| duplicate_rows | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| can_proceed | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| expires_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_import_preflights","foreignKeys":[{"from":"import_preflights","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_import_preflights_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_import_preflights_rule_1","expression":"file_size_bytes>=0"},{"name":"CHK_import_preflights_rule_2","expression":"total_rows>=0"},{"name":"CHK_import_preflights_rule_3","expression":"valid_rows>=0"},{"name":"CHK_import_preflights_rule_4","expression":"invalid_rows>=0"},{"name":"CHK_import_preflights_rule_5","expression":"duplicate_rows>=0"}]}

**Index candidates:** [{"name":"IDX_import_preflights_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_preflights_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_preflights_expires_at","columns":["expires_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## import_batches

Owner: import-migration (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_import_migration/page.tsx; types/superadmin_data_import_migration.types.ts:40-57,68-74.

Tenant owner writes through approved workflow; rollback authority pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| preflight_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| batch_number | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| entity_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| file_ref | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| total_records | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| imported_records | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| failed_records | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| duplicate_records | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| rollback_snapshot_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| error_artifact_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| completed_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| operator_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_import_batches","foreignKeys":[{"from":"import_batches","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_import_batches_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"import_batches","column":"preflight_id","to":"import_preflights","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_import_batches_import_preflights_preflight_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"import_batches","column":"rollback_snapshot_id","to":"backup_snapshots","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_import_batches_backup_snapshots_rollback_snapshot_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"import_batches","column":"operator_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_import_batches_users_operator_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_import_batches_batch_number","columns":["batch_number"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_import_batches_rule_1","expression":"total_records>=0"},{"name":"CHK_import_batches_rule_2","expression":"imported_records>=0"},{"name":"CHK_import_batches_rule_3","expression":"failed_records>=0"},{"name":"CHK_import_batches_rule_4","expression":"duplicate_records>=0"}]}

**Index candidates:** [{"name":"IDX_import_batches_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_batches_preflight_id","columns":["preflight_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_batches_rollback_snapshot_id","columns":["rollback_snapshot_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_batches_operator_id","columns":["operator_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_batches_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_batches_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## import_validation_issues

Owner: import-migration (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_import_migration/page.tsx; types/superadmin_data_import_migration.types.ts:19-25.

May be artifact; redact values.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| preflight_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| batch_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| row_number | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| field | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| message | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| severity | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| duplicate_identifier | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_import_validation_issues","foreignKeys":[{"from":"import_validation_issues","column":"preflight_id","to":"import_preflights","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_import_validation_issues_import_preflights_preflight_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"import_validation_issues","column":"batch_id","to":"import_batches","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_import_validation_issues_import_batches_batch_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_import_validation_issues_rule_1","expression":"row_number>0"},{"name":"CHK_import_validation_issues_rule_2","expression":"preflight_id IS NOT NULL OR batch_id IS NOT NULL"}]}

**Index candidates:** [{"name":"IDX_import_validation_issues_preflight_id","columns":["preflight_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_validation_issues_batch_id","columns":["batch_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_import_validation_issues_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## export_jobs

Owner: export-management (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_export_management/page.tsx; types/superadmin_data_export_management.types.ts:17-36,54-62; Rule 110.

Async metadata; signed URL generated on access, no plaintext encryption password.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| export_number | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| scope | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| branch_ref_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| format | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| entities | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| size_bytes | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sha256_checksum | char(64) | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| artifact_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| progress_percent | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| expires_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| requested_by_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| error_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_export_jobs","foreignKeys":[{"from":"export_jobs","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_export_jobs_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"export_jobs","column":"requested_by_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_export_jobs_users_requested_by_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_export_jobs_export_number","columns":["export_number"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_export_jobs_rule_1","expression":"progress_percent BETWEEN 0 AND 100"},{"name":"CHK_export_jobs_rule_2","expression":"size_bytes IS NULL OR size_bytes>=0"}]}

**Index candidates:** [{"name":"IDX_export_jobs_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_export_jobs_branch_ref_id","columns":["branch_ref_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_export_jobs_requested_by_id","columns":["requested_by_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_export_jobs_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_export_jobs_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_export_jobs_expires_at","columns":["expires_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## retention_rules

Owner: data-archival-retention-policy (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_archive_retention/page.tsx; types/superadmin_data_archive_retention.types.ts:17-29,46-52.

Legal retention overrides purge; general settings overlap.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| entity_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| retention_period_days | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| post_retention_action | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| target_storage_tier | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| is_enabled | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| auto_purge_schedule | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| next_run_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_retention_rules","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_retention_rules_rule_1","expression":"retention_period_days>0"}]}

**Index candidates:** [{"name":"IDX_retention_rules_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_retention_rules_next_run_at","columns":["next_run_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## archive_records

Owner: data-archival-retention-policy (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_data/data_archive_retention/page.tsx; types/superadmin_data_archive_retention.types.ts:31-44.

Logical source ref; no duplicate source entity or irreversible purge.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| retention_rule_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| entity_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| record_identifier | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| summary | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| archived_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| storage_tier | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| storage_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| size_bytes | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| original_created_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| purge_scheduled_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_archive_records","foreignKeys":[{"from":"archive_records","column":"library_id","to":"libraries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_archive_records_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"archive_records","column":"retention_rule_id","to":"retention_rules","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_archive_records_retention_rules_retention_rule_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_archive_records_rule_1","expression":"size_bytes>=0"}]}

**Index candidates:** [{"name":"IDX_archive_records_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_archive_records_retention_rule_id","columns":["retention_rule_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_archive_records_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## legal_holds

Owner: data-archival-retention-policy (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_data/data_archive_retention/page.tsx; types/superadmin_data_archive_retention.types.ts:17-44; toggleLegalHold.

Append-only hold/release proposed; state derived.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| archive_record_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| action | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| actor_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| occurred_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_legal_holds","foreignKeys":[{"from":"legal_holds","column":"archive_record_id","to":"archive_records","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_legal_holds_archive_records_archive_record_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"legal_holds","column":"actor_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_legal_holds_users_actor_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_legal_holds_archive_record_id","columns":["archive_record_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_legal_holds_actor_id","columns":["actor_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_legal_holds_occurred_at","columns":["occurred_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_legal_holds_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## integration_providers

Owner: integrations-providers (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx; types/superadmin_integrations_overview.types.ts:22-33,112-117.

Secret refs only; provider scope pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| category | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provider_key | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| environment | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| is_enabled | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| credential_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| notes | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| last_ping_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_integration_providers","foreignKeys":[],"unique":[{"name":"UQ_integration_providers_provider_key_environment","columns":["provider_key","environment"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[]}

**Index candidates:** [{"name":"IDX_integration_providers_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_integration_providers_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## plan_provider_entitlements

Owner: integration-entitlements-plan-access (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx; types/superadmin_integrations_overview.types.ts:96-101.

Many-to-many; approved plan/provider identifiers.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| plan_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provider_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| allowed | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_plan_provider_entitlements","foreignKeys":[{"from":"plan_provider_entitlements","column":"plan_id","to":"saas_plans","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_plan_provider_entitlements_saas_plans_plan_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"plan_provider_entitlements","column":"provider_id","to":"integration_providers","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_plan_provider_entitlements_integration_providers_provider_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_plan_provider_entitlements_plan_id_provider_id","columns":["plan_id","provider_id"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[]}

**Index candidates:** [{"name":"IDX_plan_provider_entitlements_plan_id","columns":["plan_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_plan_provider_entitlements_provider_id","columns":["provider_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_plan_provider_entitlements_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## api_keys

Owner: api-access-keys (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx; types/superadmin_integrations_overview.types.ts:60-71,126-136.

No raw key; approved secure one-time secret return.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| key_prefix | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| key_hash | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| role_scope | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| last_used_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| ip_allowlist | jsonb | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| rate_limit_rpm | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| rotated_from_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revoked_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_api_keys","foreignKeys":[{"from":"api_keys","column":"rotated_from_id","to":"api_keys","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_api_keys_api_keys_rotated_from_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_api_keys_key_hash","columns":["key_hash"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_api_keys_rule_1","expression":"rate_limit_rpm IS NULL OR rate_limit_rpm>0"}]}

**Index candidates:** [{"name":"IDX_api_keys_rotated_from_id","columns":["rotated_from_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_api_keys_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_api_keys_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## api_rate_limit_policies

Owner: api-rate-limits-policy (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx; types/superadmin_integrations_overview.types.ts:73-79.

Redis counters not SQL; policy scope and precedence pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| requests_per_minute | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| daily_quota | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| burst_limit | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| enforce_ip_allowlist | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| global_ip_allowlist | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_api_rate_limit_policies","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_api_rate_limit_policies_rule_1","expression":"requests_per_minute>0"},{"name":"CHK_api_rate_limit_policies_rule_2","expression":"daily_quota>=0"},{"name":"CHK_api_rate_limit_policies_rule_3","expression":"burst_limit>0"}]}

**Index candidates:** [{"name":"IDX_api_rate_limit_policies_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## webhook_endpoints

Owner: webhooks-endpoints (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx; types/superadmin_integrations_overview.types.ts:35-45,119-124.

SSRF, event contracts, secret custody required.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| url | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| event_names | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| secret_ref | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| is_active | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| last_delivered_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_webhook_endpoints","foreignKeys":[],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_webhook_endpoints_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## webhook_deliveries

Owner: webhook-deliveries-retries (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx; types/superadmin_integrations_overview.types.ts:47-58.

No payload snippets in logs; event reference must match event identity; link pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| webhook_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| event_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| event_name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status_code | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| error_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| attempt_count | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| max_attempts | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| last_attempt_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| next_retry_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_webhook_deliveries","foreignKeys":[{"from":"webhook_deliveries","column":"webhook_id","to":"webhook_endpoints","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_webhook_deliveries_webhook_endpoints_webhook_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"webhook_deliveries","column":"event_id","to":"events_log","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_webhook_deliveries_events_log_event_id","status":"NOT_VERIFIED","additionalGuard":"Resolve event_id vs row id explicitly before FK."}],"unique":[],"checks":[{"name":"CHK_webhook_deliveries_rule_1","expression":"attempt_count>=0"},{"name":"CHK_webhook_deliveries_rule_2","expression":"max_attempts>0"}]}

**Index candidates:** [{"name":"IDX_webhook_deliveries_webhook_id","columns":["webhook_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_webhook_deliveries_event_id","columns":["event_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_webhook_deliveries_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## webhook_delivery_attempts

Owner: webhook-deliveries-retries (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx; types/superadmin_integrations_overview.types.ts:47-58; Rule 61.

Immutable attempt history candidate.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| delivery_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| attempt_number | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| attempted_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status_code | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| error_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_webhook_delivery_attempts","foreignKeys":[{"from":"webhook_delivery_attempts","column":"delivery_id","to":"webhook_deliveries","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_webhook_delivery_attempts_webhook_deliveries_delivery_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_webhook_delivery_attempts_delivery_id_attempt_number","columns":["delivery_id","attempt_number"],"semantics":"FULL_UNIQUENESS"}],"checks":[{"name":"CHK_webhook_delivery_attempts_rule_1","expression":"attempt_number>0"}]}

**Index candidates:** [{"name":"IDX_webhook_delivery_attempts_delivery_id","columns":["delivery_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_webhook_delivery_attempts_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## integration_diagnostic_events

Owner: core:observability (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_integrations/integrations_overview/page.tsx; types/superadmin_integrations_overview.types.ts:81-94; Rule 14.

May be observability backend not SQL. No raw request/response bodies.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| provider_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| occurred_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| direction | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| method | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| route_template | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status_code | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| latency_ms | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| request_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_integration_diagnostic_events","foreignKeys":[{"from":"integration_diagnostic_events","column":"provider_id","to":"integration_providers","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_integration_diagnostic_events_integration_providers_7f589ca9","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_integration_diagnostic_events_rule_1","expression":"latency_ms IS NULL OR latency_ms>=0"}]}

**Index candidates:** [{"name":"IDX_integration_diagnostic_events_provider_id","columns":["provider_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_integration_diagnostic_events_occurred_at","columns":["occurred_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_integration_diagnostic_events_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## notices

Owner: communication-notices (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_communication/communication_notices/page.tsx; types/SuperadminCommunicationNoticesTypes.ts:3-12; api/superadmin_communication_notices_read.api.ts:56-71.

Shared notice endpoint requires cross-role owner decision.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| title | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| message | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| valid_till | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| posted_by_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| posted_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_notices","foreignKeys":[{"from":"notices","column":"posted_by_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_notices_users_posted_by_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_notices_posted_by_id","columns":["posted_by_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notices_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notices_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## notice_audiences

Owner: communication-notices (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_communication/communication_notices/page.tsx; broadcastSuperadminCommunicationNotice; Rule 40.

Persist audience only if contract requires; no assumed broadcast recipients.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| notice_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| branch_ref_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| target_role | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_notice_audiences","foreignKeys":[{"from":"notice_audiences","column":"notice_id","to":"notices","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_notice_audiences_notices_notice_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"notice_audiences","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_notice_audiences_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_notice_audiences_rule_1","expression":"branch_ref_id IS NULL OR library_id IS NOT NULL"}]}

**Index candidates:** [{"name":"IDX_notice_audiences_notice_id","columns":["notice_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notice_audiences_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notice_audiences_branch_ref_id","columns":["branch_ref_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notice_audiences_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## notifications

Owner: notifications-overview-dispatch (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_communication/communication_notification_center/page.tsx; types/SuperadminCommunicationNotificationCenterNotificationTypes.ts:45-72,148-166; Rule 111.

Recipient-level read/delivery semantics and idempotency scope pending; persist before publish.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| category | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| title | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| message | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| target_scope | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| target_library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| target_user_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| target_role | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| channels | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| priority | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| idempotency_key | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sent_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| delivered_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| read_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| failure_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| retry_count | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| max_retries | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_notifications","foreignKeys":[{"from":"notifications","column":"target_library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_notifications_libraries_target_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"notifications","column":"target_user_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_notifications_users_target_user_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_notifications_idempotency_key","columns":["idempotency_key"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_notifications_rule_1","expression":"retry_count>=0"},{"name":"CHK_notifications_rule_2","expression":"max_retries>=0"}]}

**Index candidates:** [{"name":"IDX_notifications_target_library_id","columns":["target_library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notifications_target_user_id","columns":["target_user_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notifications_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notifications_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## notification_templates

Owner: notifications-templates (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_communication/communication_notification_center/page.tsx; types/SuperadminCommunicationNotificationCenterNotificationTypes.ts:85-102.

Template uniqueness/provider semantics pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| category | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| default_priority | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| supported_channels | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| variables | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| active | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| modified_by_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_notification_templates","foreignKeys":[{"from":"notification_templates","column":"modified_by_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_notification_templates_users_modified_by_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_notification_templates_modified_by_id","columns":["modified_by_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notification_templates_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## notification_template_channels

Owner: notifications-templates (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_communication/communication_notification_center/page.tsx; types/SuperadminCommunicationNotificationCenterNotificationTypes.ts:74-83,85-102.

One variant per channel; vendor authority pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| template_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| channel | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| enabled | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| subject | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| body | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provider_template_id | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provider_template_status | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_notification_template_channels","foreignKeys":[{"from":"notification_template_channels","column":"template_id","to":"notification_templates","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_notification_template_channels_notification_templat_9b1de4bf","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_notification_template_channels_template_id_channel","columns":["template_id","channel"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[]}

**Index candidates:** [{"name":"IDX_notification_template_channels_template_id","columns":["template_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notification_template_channels_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## notification_delivery_attempts

Owner: notifications-delivery-logs (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_communication/communication_notification_center/page.tsx; types/SuperadminCommunicationNotificationCenterNotificationTypes.ts:45-72,104-146.

Cost/provider authority pending; no mutable retry history.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| notification_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| channel | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| attempt_number | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| attempted_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| failure_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provider_reference | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| cost_minor | bigint | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_notification_delivery_attempts","foreignKeys":[{"from":"notification_delivery_attempts","column":"notification_id","to":"notifications","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_notification_delivery_attempts_notifications_notification_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_notification_delivery_attempts_notification_id_chan_bf787ca5","columns":["notification_id","channel","attempt_number"],"semantics":"FULL_UNIQUENESS"}],"checks":[{"name":"CHK_notification_delivery_attempts_rule_1","expression":"attempt_number>0"},{"name":"CHK_notification_delivery_attempts_rule_2","expression":"cost_minor IS NULL OR cost_minor>=0"}]}

**Index candidates:** [{"name":"IDX_notification_delivery_attempts_notification_id","columns":["notification_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notification_delivery_attempts_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_notification_delivery_attempts_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## support_tickets

Owner: support-tickets (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_support/support_tickets/page.tsx; api/superadmin_support_tickets_overview.api.ts:13-18,31; types/SuperadminSupportTicketsOverviewTypes.ts:69-103.

Adapter create supports subject/description/priority only; broader lifecycle unverified.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| subject | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| description | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| priority | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| category | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| assignee_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sla_due_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| contact_user_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| resolved_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_support_tickets","foreignKeys":[{"from":"support_tickets","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_tickets_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"support_tickets","column":"assignee_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_tickets_users_assignee_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"support_tickets","column":"contact_user_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_tickets_users_contact_user_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_support_tickets_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_support_tickets_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_tickets_assignee_id","columns":["assignee_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_tickets_contact_user_id","columns":["contact_user_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_tickets_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_tickets_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## support_ticket_messages

Owner: support-tickets (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_support/support_tickets/page.tsx; types/SuperadminSupportTicketsOverviewTypes.ts:30-39.

UI-only; prevent internal note leakage.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| ticket_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sender_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sender_role | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| body | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| is_internal_note | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| sent_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_support_ticket_messages","foreignKeys":[{"from":"support_ticket_messages","column":"ticket_id","to":"support_tickets","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_ticket_messages_support_tickets_ticket_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"support_ticket_messages","column":"sender_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_ticket_messages_users_sender_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_support_ticket_messages_ticket_id","columns":["ticket_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_ticket_messages_sender_id","columns":["sender_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_ticket_messages_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## support_ticket_attachments

Owner: support-tickets (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_support/support_tickets/page.tsx; types/SuperadminSupportTicketsOverviewTypes.ts:23-28,30-39.

No verified upload endpoint. Secure storage and MIME validation.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| ticket_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| message_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| storage_ref | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| display_name | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| mime_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| size_bytes | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| uploaded_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_support_ticket_attachments","foreignKeys":[{"from":"support_ticket_attachments","column":"ticket_id","to":"support_tickets","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_ticket_attachments_support_tickets_ticket_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"support_ticket_attachments","column":"message_id","to":"support_ticket_messages","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_ticket_attachments_support_ticket_messages__ac0e008c","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[{"name":"CHK_support_ticket_attachments_rule_1","expression":"size_bytes>=0"}]}

**Index candidates:** [{"name":"IDX_support_ticket_attachments_ticket_id","columns":["ticket_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_ticket_attachments_message_id","columns":["message_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_ticket_attachments_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## support_ticket_escalations

Owner: support-tickets (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_support/support_tickets/page.tsx; types/SuperadminSupportTicketsOverviewTypes.ts:41-55.

UI-only escalation, reopen and support access authority not verified.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| ticket_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| escalated_to | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| actor_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| escalated_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_support_ticket_escalations","foreignKeys":[{"from":"support_ticket_escalations","column":"ticket_id","to":"support_tickets","nullable":false,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_ticket_escalations_support_tickets_ticket_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"support_ticket_escalations","column":"actor_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_support_ticket_escalations_users_actor_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_support_ticket_escalations_ticket_id","columns":["ticket_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_ticket_escalations_actor_id","columns":["actor_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_support_ticket_escalations_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## audit_logs

Owner: core:audit (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_system/system_audit_logs/page.tsx; api/superadmin_audit_logs_overview.api.ts:13-19; types/SuperadminAuditLogsOverviewTypes.ts:9-25.

System/security alias same owner; tenant-origin logs stay at origin. Redaction and legal retention.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| actor_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| operation | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| occurred_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| outcome | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| resource_type | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| resource_id | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| request_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_audit_logs","foreignKeys":[{"from":"audit_logs","column":"actor_id","to":"users","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_audit_logs_users_actor_id","status":"NOT_VERIFIED","additionalGuard":null},{"from":"audit_logs","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_audit_logs_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[],"checks":[]}

**Index candidates:** [{"name":"IDX_audit_logs_actor_id","columns":["actor_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_audit_logs_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_audit_logs_occurred_at","columns":["occurred_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_audit_logs_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## events_log

Owner: core:event-infrastructure (NOT_VERIFIED). Scope: IMMUTABLE_AUDIT. Evidence: app/frontend_superadmin/superadmin_dashboard/dashboard_overview/page.tsx; Rule 118 immutable domain analytics.

Master events only; tenant events at origin. No ungrounded KPI formula.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| event_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| event_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| aggregate_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| aggregate_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| occurred_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_id | uuid | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| schema_version | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| payload | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |

**Constraints:** {"pk":"PK_events_log","foreignKeys":[{"from":"events_log","column":"library_id","to":"libraries","nullable":true,"sourceDatabase":"MASTER_DB","targetDatabase":"MASTER_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":true,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_events_log_libraries_library_id","status":"NOT_VERIFIED","additionalGuard":null}],"unique":[{"name":"UQ_events_log_event_id","columns":["event_id"],"semantics":"FULL_UNIQUENESS"}],"checks":[{"name":"CHK_events_log_rule_1","expression":"schema_version>0"}]}

**Index candidates:** [{"name":"IDX_events_log_library_id","columns":["library_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_events_log_occurred_at","columns":["occurred_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_events_log_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## outbox_events

Owner: core:event-infrastructure (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_dashboard/dashboard_overview/page.tsx; Rules 111,118 transactional outbox.

Master outbox; tenant equivalent shared core. No competing SA copy; cleanup lifecycle pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| event_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| event_type | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| aggregate_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| payload | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| schema_version | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| available_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| published_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| attempt_count | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_outbox_events","foreignKeys":[],"unique":[{"name":"UQ_outbox_events_event_id","columns":["event_id"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_outbox_events_rule_1","expression":"attempt_count>=0"},{"name":"CHK_outbox_events_rule_2","expression":"schema_version>0"}]}

**Index candidates:** [{"name":"IDX_outbox_events_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_outbox_events_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## platform_settings

Owner: settings-general (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_settings/settings_general/page.tsx; schemas/SuperadminSettingsGeneralSchema.ts:6-116.

Do not persist fixture emergency bypass key. Security, retention, backup and branding delegate to canonical owners. JSON structure review pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| platform_name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| platform_logo_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| favicon_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| support_email | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| support_phone | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| timezone | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| default_language | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| branch_defaults | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| upload_restrictions | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| maintenance_policy | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| subscription_grace_defaults | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| provider_preferences | jsonb | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_platform_settings","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_platform_settings_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_platform_settings_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## branding_settings

Owner: settings-branding (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_settings/settings_branding/page.tsx; api/superadmin_settings_branding.api.ts:13-17,30-31.

Full branding UI exceeds adapter; platform vs tenant owner pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| display_name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| primary_color | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_branding_settings","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_branding_settings_rule_1","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_branding_settings_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## library_configuration_defaults

Owner: settings-library-configuration (NOT_VERIFIED). Scope: PLATFORM_SCOPED. Evidence: app/frontend_superadmin/superadmin_settings/settings_library_configuration/page.tsx; api/superadmin_settings_general_settings_library_configuration.api.ts:13-32,45-46.

API lacks libraryId; platform defaults vs tenant operational configuration unresolved. Monetary units conversion pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| app_name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| primary_color | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| secondary_color | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| grace_period_days | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| penalty_minor_per_day | bigint | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| currency | char(3) | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| enable_late_fees | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| days_before | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| enable_auto_suspend | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| enable_auto_restore | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| upi_identifier_ref | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| accept_cash | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| accept_upi | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| accept_card | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| accept_bank | bool | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| library_timezone | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_library_configuration_defaults","foreignKeys":[],"unique":[],"checks":[{"name":"CHK_library_configuration_defaults_rule_1","expression":"grace_period_days>=0"},{"name":"CHK_library_configuration_defaults_rule_2","expression":"penalty_minor_per_day>=0"},{"name":"CHK_library_configuration_defaults_rule_3","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_library_configuration_defaults_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]

