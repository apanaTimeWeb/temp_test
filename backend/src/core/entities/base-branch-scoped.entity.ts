// RESPONSIBILITY: Required branch identity for BRANCH_SCOPED tenant rows.
import { Column } from 'typeorm';
import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';
/**
 * Required branch identity for BRANCH_SCOPED tenant rows.
 */
export abstract class BaseBranchScopedEntity extends BaseTenantEntity {
  @Column({ name: 'branch_id', type: 'uuid' ,comment:"Persisted branch id value for records."})
  declare branchId: string;
}
