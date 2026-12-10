// RESPONSIBILITY: TENANT_DB schema, sole owner superadmin/branches-overview.
// FLOW: SuperadminBranchesOverviewBranchMapper -> SuperadminBranchesOverviewBranchEntity -> table branches

import { Entity, Column, Unique, Check, Index, OneToMany } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';

/**
 * TENANT_DB schema, sole owner superadmin/branches-overview.
 * Maps persistence table `branches`.
 */
@Entity('branches')
@Unique('UQ_branches_library_id_code', ["libraryId","code"])
@Unique('UQ_branches_library_id_id', ["libraryId","id"])
@Check('CHK_branches_code', "length(btrim(code)) BETWEEN 2 AND 40 AND code ~ '^[A-Z0-9_-]+$'")
@Check('CHK_branches_name', "length(btrim(name)) BETWEEN 2 AND 120")
@Check('CHK_branches_city', "length(btrim(city)) >= 2")
@Check('CHK_branches_capacity', "capacity IS NULL OR capacity >= 0")
@Check('CHK_branches_shifts_count', "shifts_count IS NULL OR shifts_count BETWEEN 1 AND 24")
@Check('CHK_branches_allowed_modules', "allowed_modules IS NULL OR jsonb_typeof(allowed_modules) = 'object'")
@Check('CHK_branches_closure_notes', "closure_notes IS NULL OR length(btrim(closure_notes)) >= 5")
@Check('CHK_branches_status', "status IN ('active','suspended','deactivated','closed')")
@Check('CHK_branches_revision', "revision >= 0")
@Index('IDX_branches_library_id_status', ["libraryId","status"])
@Index('IDX_branches_library_id_created_at', ["libraryId","createdAt"])
@Index('IDX_branches_gym_active_status', ["libraryId","status","createdAt"], { where: "deleted_at IS NULL" })
@Index('IDX_branches_library_id_name', ["libraryId","name"])
@Index('IDX_branches_library_id_city', ["libraryId","city"])
export class SuperadminBranchesOverviewBranchEntity extends BaseTenantEntity {
  @Column({"name":"code","type":"text","nullable":false,"comment":"Persisted code value for branches records."})
  declare code: string;

  @Column({"name":"name","type":"text","nullable":false,"comment":"Persisted name value for branches records."})
  declare name: string;

  @Column({"name":"city","type":"text","nullable":false,"comment":"Persisted city value for branches records."})
  declare city: string;

  @Column({"name":"state","type":"text","nullable":true,"comment":"Persisted state value for branches records."})
  declare state: string | null;

  @Column({"name":"address","type":"text","nullable":true,"comment":"Persisted address value for branches records."})
  declare address: string | null;

  @Column({"name":"postal_code","type":"text","nullable":true,"comment":"Persisted postal code value for branches records."})
  declare postalCode: string | null;

  @Column({"name":"phone","type":"text","nullable":true,"comment":"Persisted phone value for branches records."})
  declare phone: string | null;

  @Column({"name":"email","type":"text","nullable":true,"comment":"Persisted email value for branches records."})
  declare email: string | null;

  @Column({"name":"opening_date","type":"date","nullable":true,"comment":"Persisted opening date value for branches records."})
  declare openingDate: string | null;

  @Column({"name":"working_hours","type":"text","nullable":true,"comment":"Persisted working hours value for branches records."})
  declare workingHours: string | null;

  @Column({"name":"weekly_holidays","type":"text","nullable":true,"comment":"Persisted weekly holidays value for branches records."})
  declare weeklyHolidays: string | null;

  @Column({"name":"capacity","type":"int","nullable":true,"comment":"Persisted capacity value for branches records."})
  declare capacity: number | null;

  @Column({"name":"shifts_count","type":"int","nullable":true,"comment":"Persisted daily operating shifts count for branches records."})
  declare shiftsCount: number | null;

  @Column({"name":"allowed_modules","type":"jsonb","nullable":true,"comment":"Persisted per-branch enabled operational module flags for branches records."})
  declare allowedModules: Record<string, boolean> | null;

  @Column({"name":"logo_url","type":"text","nullable":true,"comment":"Persisted branch branding logo URL for branches records."})
  declare logoUrl: string | null;

  @Column({"name":"closed_at","type":"timestamptz","nullable":true,"comment":"Persisted branch closure timestamp for branches records."})
  declare closedAt: Date | null;

  @Column({"name":"closure_notes","type":"text","nullable":true,"comment":"Persisted archival and safety clearance notes captured during branch closure."})
  declare closureNotes: string | null;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for branches records."})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for branches records."})
  declare revision: number;

  @OneToMany("SuperadminBranchesOverviewManagerAssignmentEntity", "branchRelation")
  declare managerAssignments: unknown[];
}
