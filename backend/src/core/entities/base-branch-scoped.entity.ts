// RESPONSIBILITY: Required branch identity for BRANCH_SCOPED tenant rows.
import { Column } from 'typeorm';
import { BaseTenantEntity } from './base-tenant.entity.js';
export abstract class BaseBranchScopedEntity extends BaseTenantEntity {
  @Column({ name: 'branch_id', type: 'uuid' })
  declare branchId: string;
}
