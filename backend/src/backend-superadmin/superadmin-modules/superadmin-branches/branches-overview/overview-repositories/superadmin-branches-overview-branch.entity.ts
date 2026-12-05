// RESPONSIBILITY: TENANT_DB schema, sole owner superadmin/branches-overview.
import { Entity, Column, Unique, Check, Index } from 'typeorm';
import { BaseTenantEntity } from '../../../../../core/entities/base-tenant.entity.js';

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
  @Column({"name":"code","type":"text","nullable":false})
  declare code: string;

  @Column({"name":"name","type":"text","nullable":false})
  declare name: string;

  @Column({"name":"city","type":"text","nullable":false})
  declare city: string;

  @Column({"name":"state","type":"text","nullable":true})
  declare state: string | null;

  @Column({"name":"address","type":"text","nullable":true})
  declare address: string | null;

  @Column({"name":"postal_code","type":"text","nullable":true})
  declare postalCode: string | null;

  @Column({"name":"phone","type":"text","nullable":true})
  declare phone: string | null;

  @Column({"name":"email","type":"text","nullable":true})
  declare email: string | null;

  @Column({"name":"opening_date","type":"date","nullable":true})
  declare openingDate: string | null;

  @Column({"name":"working_hours","type":"text","nullable":true})
  declare workingHours: string | null;

  @Column({"name":"weekly_holidays","type":"text","nullable":true})
  declare weeklyHolidays: string | null;

  @Column({"name":"capacity","type":"int","nullable":true})
  declare capacity: number | null;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false})
  declare revision: number;
}
