// RESPONSIBILITY: TENANT_DB schema, sole owner superadmin/branches-overview.
import { Entity, Column, Unique, Check, Index, OneToMany } from 'typeorm';
import { BaseTenantEntity } from '../../../../../core/entities/base-tenant.entity.js';

/**
 * TENANT_DB schema, sole owner superadmin/branches-overview.
 * Maps persistence table `branches`.
 */
@Entity('branches')
@Unique('UQ_branches_gym_id_code', ["gymId","code"])
@Unique('UQ_branches_gym_id_id', ["gymId","id"])
@Check('CHK_branches_code', "length(btrim(code)) BETWEEN 2 AND 40 AND code ~ '^[A-Z0-9_-]+$'")
@Check('CHK_branches_name', "length(btrim(name)) BETWEEN 2 AND 120")
@Check('CHK_branches_city', "length(btrim(city)) >= 2")
@Check('CHK_branches_capacity', "capacity IS NULL OR capacity >= 0")
@Check('CHK_branches_status', "status IN ('active','suspended','deactivated','closed')")
@Check('CHK_branches_revision', "revision >= 0")
@Index('IDX_branches_gym_id_status', ["gymId","status"])
@Index('IDX_branches_gym_id_created_at', ["gymId","createdAt"])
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

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for branches records."})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for branches records."})
  declare revision: number;

  @OneToMany("SuperadminBranchesOverviewManagerAssignmentEntity", "branchRelation")
  declare managerAssignments: unknown[];
}
