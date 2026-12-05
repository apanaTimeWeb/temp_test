# TENANT_DB — dependency subset only — proposed column specifications

No schema is approved or deployed. All nullable/default/type/enum/length/uniqueness proposals require owner review. Every non-base field maps to the listed frontend or rule requirement, not a verified database column. JSONB nested schema and money unit conversion remain pending.

## branches

Owner: external:tenant-branch-owner (NOT_VERIFIED). Scope: GYM_SCOPED. Evidence: app/frontend_superadmin/superadmin_branches/branches_overview/page.tsx; api/superadmin_branches_overview.api.ts:6-30,169-229; schemas/superadmin_branches_overview.schema.ts:4-19.

Tenant operational branch proposed; SA reads authorized directory, no competing write owner. Master directory index only if approved.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| gym_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| code | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| name | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| city | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| state | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| address | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| postal_code | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| phone | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| email | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| opening_date | date | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| working_hours | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| weekly_holidays | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| capacity | int | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| status | text | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| revision | int | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_branches","foreignKeys":[],"unique":[{"name":"UQ_branches_gym_id_code","columns":["gym_id","code"],"semantics":"REVIEW active partial uniqueness vs permanent uniqueness; NULL semantics pending"}],"checks":[{"name":"CHK_branches_rule_1","expression":"capacity IS NULL OR capacity>=0"},{"name":"CHK_branches_rule_2","expression":"revision>=0"}]}

**Index candidates:** [{"name":"IDX_branches_gym_id","columns":["gym_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_branches_status","columns":["status"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_branches_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]


## branch_manager_assignments

Owner: external:tenant-identity-branch-owner (NOT_VERIFIED). Scope: BRANCH_SCOPED. Evidence: app/frontend_superadmin/superadmin_branches/branches_overview/page.tsx; api/superadmin_branches_overview.api.ts:226-229; schemas/superadmin_branches_overview.schema.ts:24-29.

Global user reference logical; active assignment cardinality and transfer authority pending.

| Column | PostgreSQL type | Nullable | Default decision | Origin |
| --- | --- | --- | --- | --- |
| id | uuid | NO | approved UUID generation pending | DERIVED_RULE_58 |
| gym_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| branch_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| user_id | uuid | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| starts_at | timestamptz | NO | No DB default proposed | PROPOSED_FIELD_MAPPING |
| ends_at | timestamptz | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| reason | text | YES | No DB default proposed | PROPOSED_FIELD_MAPPING |
| created_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| updated_at | timestamptz | NO | database clock proposed | DERIVED_RULE_58_71 |
| deleted_at | timestamptz | YES | No DB default proposed | DERIVED_RULE_29_58; lifecycle approval pending |

**Constraints:** {"pk":"PK_branch_manager_assignments","foreignKeys":[{"from":"branch_manager_assignments","column":"branch_id","to":"branches","nullable":false,"sourceDatabase":"TENANT_DB","targetDatabase":"TENANT_DB","targetColumn":"id","relationType":"PROPOSED_PHYSICAL_FK","cardinality":"MANY_TO_ONE","parentOptional":false,"deleteBehavior":"RESTRICT (proposed; verify lifecycle)","constraintName":"FK_branch_manager_assignments_branches_branch_id","status":"NOT_VERIFIED","additionalGuard":"Composite tenant-consistency constraint (gym_id,branch_id) must be validated before DDL."}],"unique":[],"checks":[{"name":"CHK_branch_manager_assignments_rule_1","expression":"ends_at IS NULL OR ends_at>=starts_at"}]}

**Index candidates:** [{"name":"IDX_branch_manager_assignments_gym_id","columns":["gym_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_branch_manager_assignments_branch_id","columns":["branch_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_branch_manager_assignments_user_id","columns":["user_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_branch_manager_assignments_gym_id_branch_id","columns":["gym_id","branch_id"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"},{"name":"IDX_branch_manager_assignments_created_at","columns":["created_at"],"rationale":"FK/logical reference, scoped filter or chronological access; EXPLAIN and workload verification pending"}]

